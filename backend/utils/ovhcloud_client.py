import os
from typing import Optional, Dict, Any
import ovh
from .base_provider import BaseProviderClient


class OVHCloudClient(BaseProviderClient):
    """
    OVHcloud API client using the official python-ovh library.
    
    Supports:
    - Application Key authentication (triplet: app_key, app_secret, consumer_key)
    - VPS instance management
    - Multi-region support (EU, US, CA)
    - Instance lifecycle operations
    
    Docs: https://github.com/ovh/python-ovh
    """
    
    @property
    def provider_name(self) -> str:
        """Return the provider identifier"""
        return "ovhcloud"
    
    def __init__(self):
        self.application_key = os.getenv("OVHCLOUD_APP_KEY")
        self.application_secret = os.getenv("OVHCLOUD_APP_SECRET")
        self.consumer_key = os.getenv("OVHCLOUD_CONSUMER_KEY")
        
        # Force ovh-us endpoint (user's credentials are for US region)
        # User can override by setting OVHCLOUD_ENDPOINT=ovh-us in secrets
        endpoint_from_env = os.getenv("OVHCLOUD_ENDPOINT", "ovh-us")
        self.endpoint = "ovh-us" if endpoint_from_env == "ovh-eu" else endpoint_from_env
        
        if not all([self.application_key, self.application_secret, self.consumer_key]):
            raise ValueError("Missing OVHcloud API credentials in environment variables")
        
        self.client = ovh.Client(
            endpoint=self.endpoint,
            application_key=self.application_key,
            application_secret=self.application_secret,
            consumer_key=self.consumer_key,
        )
    
    async def create_instance(
        self,
        hostname: str,
        product_id: str,
        image_id: str,
        region: str,
        ssh_keys: Optional[list] = None,
        user_data: Optional[str] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a new VPS instance.
        
        Note: OVHcloud VPS must be ordered through their website/order API first.
        This method is primarily for reinstalling existing VPS instances.
        
        Args:
            hostname: Hostname for the instance
            product_id: VPS service name (e.g., "vps-123456.vps.ovh.net")
            image_id: OS template identifier
            region: Not used (VPS region set at order time)
            ssh_keys: SSH keys (will be set if supported)
            user_data: Not supported by OVH VPS API
            **kwargs: Additional parameters
        
        Returns:
            Dict containing reinstall task details
        """
        result = self.client.post(f'/vps/{product_id}/reinstall', templateId=image_id)
        return {
            "instance_id": product_id,
            "hostname": hostname,
            "status": "reinstalling",
            "raw_response": result
        }
    
    async def get_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Get instance (VPS service) details.
        
        Args:
            instance_id: VPS service name (e.g., "vps-123456.vps.ovh.net")
        
        Returns:
            Dict containing VPS details (state, IPs, etc.)
        """
        result = self.client.get(f'/vps/{instance_id}')
        
        try:
            ips = self.client.get(f'/vps/{instance_id}/ips')
            result["ips"] = ips
        except:
            result["ips"] = []
        
        return result
    
    async def list_instances(self) -> Dict[str, Any]:
        """
        List all VPS services in the account.
        
        Returns:
            Dict containing list of VPS service names
        """
        services = self.client.get('/vps')
        
        detailed_services = []
        for service_name in services:
            try:
                service_info = self.client.get(f'/vps/{service_name}')
                service_info['service_name'] = service_name
                detailed_services.append(service_info)
            except:
                pass
        
        return {"data": detailed_services}
    
    async def shutdown_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Shutdown (stop) a VPS instance.
        
        Args:
            instance_id: VPS service name
        
        Returns:
            Dict containing task details
        """
        result = self.client.post(f'/vps/{instance_id}/stop')
        return result
    
    async def reboot_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Reboot (restart) a VPS instance.
        
        Args:
            instance_id: VPS service name
        
        Returns:
            Dict containing task details
        """
        result = self.client.post(f'/vps/{instance_id}/reboot')
        return result
    
    async def cancel_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Cancel/terminate a VPS service.
        
        Note: OVHcloud requires calling the /service/{serviceId}/terminate endpoint.
        
        Args:
            instance_id: VPS service name
        
        Returns:
            Dict containing termination confirmation
        """
        import asyncio
        
        try:
            instance_data = await self.get_instance(instance_id)
            status = instance_data.get("state", "unknown")
            
            if status not in ["stopped", "unknown"]:
                print(f"🛑 Instance {instance_id} is {status}, shutting down first...")
                try:
                    await self.shutdown_instance(instance_id)
                    print(f"✅ Shutdown initiated, waiting 5 seconds...")
                    await asyncio.sleep(5)
                except Exception as shutdown_error:
                    print(f"⚠️ Shutdown failed: {shutdown_error}, proceeding to terminate anyway...")
        except Exception as status_error:
            print(f"⚠️ Could not check status: {status_error}, proceeding to terminate...")
        
        try:
            service_info = self.client.get(f'/vps/{instance_id}/serviceInfos')
            service_id = service_info.get("serviceId")
            
            if service_id:
                result = self.client.post(f'/service/{service_id}/terminate')
                return result
            else:
                raise Exception("Could not find service ID for termination")
        except Exception as e:
            print(f"⚠️ Termination failed: {e}")
            return {"error": str(e), "message": "OVHcloud termination requires service ID"}
    
    async def get_products(self) -> Dict[str, Any]:
        """
        Get available OVHcloud VPS products.
        
        Returns:
            Dict containing available products
        """
        return {
            "data": [
                {"id": "vps-starter", "name": "VPS Starter", "cpu": 1, "ram_gb": 2, "disk_gb": 20},
                {"id": "vps-value", "name": "VPS Value", "cpu": 2, "ram_gb": 4, "disk_gb": 80},
                {"id": "vps-essential", "name": "VPS Essential", "cpu": 4, "ram_gb": 8, "disk_gb": 160}
            ]
        }
    
    async def get_instance_ip(self, instance_id: str) -> Optional[str]:
        """
        Get the public IP address of a VPS.
        
        Args:
            instance_id: VPS service name
        
        Returns:
            Primary IP address or None
        """
        try:
            ips = self.client.get(f'/vps/{instance_id}/ips')
            if ips and len(ips) > 0:
                return ips[0]
        except:
            pass
        return None
    
    async def get_instance_status(self, instance_id: str) -> str:
        """
        Get the current state of a VPS.
        
        Args:
            instance_id: VPS service name
        
        Returns:
            Status string (e.g., "running", "stopped")
        """
        try:
            instance_data = await self.get_instance(instance_id)
            return instance_data.get("state", "unknown")
        except:
            pass
        return "unknown"
