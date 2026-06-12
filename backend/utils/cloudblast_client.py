import os
import uuid
import asyncio
from typing import Optional, Dict, Any
import httpx
from .base_provider import BaseProviderClient
from .ssh_setup import setup_node_via_ssh


class CloudblastClient(BaseProviderClient):
    """
    Cloudblast.io API client for managing VPS instances.
    
    Supports:
    - API key authentication
    - VPS instance creation
    - Instance lifecycle management (start, stop, delete)
    - Hourly postpaid billing
    """
    
    BASE_URL = "https://console.cloudblast.io/api/public"
    
    @property
    def provider_name(self) -> str:
        """Return the provider identifier"""
        return "cloudblast"
    
    def __init__(self):
        self.api_key = os.getenv("CLOUDBLAST_API_KEY")
        
        if not self.api_key:
            raise ValueError("Missing CLOUDBLAST_API_KEY environment variable")
    
    async def _make_request(self, method: str, endpoint: str, **kwargs) -> Dict[str, Any]:
        """Make authenticated API request to Cloudblast."""
        url = f"{self.BASE_URL}{endpoint}"
        
        # Add authKey to request body for authentication
        if method in ["POST", "PUT", "DELETE"]:
            json_data = kwargs.get('json', {})
            json_data['authKey'] = self.api_key
            kwargs['json'] = json_data
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.request(method, url, **kwargs)
            
            if response.status_code not in [200, 201, 202]:
                raise Exception(f"Cloudblast API error ({response.status_code}): {response.text}")
            
            return response.json()
    
    async def create_instance(
        self,
        hostname: str,
        product_id: str = "20",
        image_id: str = "",
        region: str = "1",
        ssh_keys: Optional[list] = None,
        user_data: Optional[str] = None,
        setup_via_ssh: bool = False,
        ssh_setup_params: Optional[Dict[str, Any]] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a new VPS instance.
        
        Args:
            hostname: Hostname for the instance
            product_id: Product ID (default: "20" for VMA21)
            image_id: Template UUID (will fetch Ubuntu 24.04 if not provided)
            region: Location ID (default: "1" for Amsterdam)
            ssh_keys: List of SSH public keys
            user_data: Cloud-init user data script
            setup_via_ssh: If True, runs SSH-based setup after provisioning
            ssh_setup_params: Parameters for SSH setup (username, tier, etc.)
            **kwargs: Additional Cloudblast-specific parameters
        
        Returns:
            Dict containing server details: {
                "result": true,
                "server": {
                    "id": 12,
                    "server_id": 14,
                    "status": "active",
                    "root_password": "!SkfnW3Fmnwi",
                    ...
                }
            }
        """
        # If no image_id provided, use Ubuntu 20.04
        if not image_id:
            image_id = "cd09c376-283d-46fe-b7da-4d5e3829c9d9"  # Ubuntu 20.04
            print(f"🐧 Using Ubuntu 20.04 template ({image_id})")
        
        payload = {
            "plan_id": int(product_id),
            "hostname": hostname,
            "template_uuid": image_id,
            "location_id": int(region)
        }
        
        if user_data:
            payload["user_data"] = user_data
        
        result = await self._make_request("POST", "/create-server", json=payload)
        
        # Extract server details from response
        if result.get("result") and "server" in result:
            server = result["server"]
            # Prioritize server_id (actual instance ID) over id (database record ID)
            instance_id = str(server.get("server_id") or server.get("id"))
            ip_address = server.get("ip_address") or server.get("ip")
            root_password = server.get("root_password")
            
            # Normalize response
            response = {
                "instance_id": instance_id,
                "ip_address": ip_address,
                "status": server.get("status"),
                "root_password": root_password,
                "hostname": hostname,
                "raw_response": result
            }
            
            # If SSH setup requested, wait for IP and run setup
            if setup_via_ssh and ssh_setup_params:
                print(f"🔧 SSH setup requested for instance {instance_id}")
                
                # Wait for IP address if not immediately available
                if not ip_address:
                    print(f"⏳ Waiting for IP address assignment...")
                    for attempt in range(30):  # 30 attempts = 2.5 minutes
                        await asyncio.sleep(5)
                        instance_data = await self.get_instance(instance_id)
                        ip_address = instance_data.get("ip") or instance_data.get("ip_address")
                        if ip_address:
                            print(f"✅ IP address assigned: {ip_address}")
                            response["ip_address"] = ip_address
                            break
                
                if not ip_address:
                    print(f"❌ Could not get IP address for instance {instance_id}")
                    response["ssh_setup_error"] = "No IP address available"
                    return response
                
                if not root_password:
                    print(f"❌ No root password provided by Cloudblast")
                    response["ssh_setup_error"] = "No root password"
                    return response
                
                # Run SSH setup
                print(f"🚀 Starting SSH-based node setup on {ip_address}")
                ssh_result = await setup_node_via_ssh(
                    host=ip_address,
                    password=root_password,
                    username=ssh_setup_params.get("username"),
                    tier=ssh_setup_params.get("tier"),
                    instance_id=instance_id,
                    user_id=ssh_setup_params.get("user_id"),
                    managed_node_id=ssh_setup_params.get("managed_node_id"),
                    api_url=ssh_setup_params.get("api_url")
                )
                
                response["ssh_setup_result"] = ssh_result
                
                if ssh_result.get("success"):
                    print(f"✅ SSH setup initiated successfully")
                else:
                    print(f"❌ SSH setup failed: {ssh_result.get('error')}")
            
            return response
        
        return result
    
    async def get_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Get instance details including status and IP address.
        
        Args:
            instance_id: Cloudblast server ID
        
        Returns:
            Dict containing instance details (id, status, ip, etc.)
        """
        result = await self._make_request("POST", "/servers/details", json={"server_id": int(instance_id)})
        # Return the server data directly if available
        return result.get("server", result)
    
    async def list_instances(self) -> Dict[str, Any]:
        """
        List all VPS instances.
        
        Returns:
            Dict containing list of instances
        """
        result = await self._make_request("POST", "/servers/all", json={})
        return result
    
    async def shutdown_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Shutdown (power off) a running instance.
        
        Args:
            instance_id: Cloudblast instance ID
        
        Returns:
            Dict containing shutdown confirmation
        """
        result = await self._make_request("POST", f"/instances/{instance_id}/stop")
        return result
    
    async def reboot_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Reboot (restart) a running instance.
        
        Args:
            instance_id: Cloudblast instance ID
        
        Returns:
            Dict containing reboot confirmation
        """
        result = await self._make_request("POST", f"/servers/reboot", json={"server_id": int(instance_id)})
        return result
    
    async def cancel_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Cancel/delete a VPS instance.
        
        Args:
            instance_id: Cloudblast instance ID
        
        Returns:
            Dict containing cancellation confirmation
        """
        import asyncio
        
        # Check current status and shutdown if needed
        try:
            instance_data = await self.get_instance(instance_id)
            status = instance_data.get("status", "unknown")
            
            if status != "stopped" and status != "unknown":
                print(f"🛑 Instance {instance_id} is {status}, shutting down first...")
                try:
                    await self.shutdown_instance(instance_id)
                    print(f"✅ Shutdown initiated, waiting 5 seconds...")
                    await asyncio.sleep(5)
                except Exception as shutdown_error:
                    print(f"⚠️ Shutdown failed: {shutdown_error}, proceeding to delete anyway...")
            else:
                print(f"✅ Instance already stopped (status: {status})")
        except Exception as status_error:
            print(f"⚠️ Could not check status: {status_error}, proceeding to delete...")
        
        # Delete the instance
        result = await self._make_request("POST", "/delete-server", json={"server_id": int(instance_id)})
        return result
    
    async def get_products(self) -> Dict[str, Any]:
        """
        Get available Cloudblast products/plans.
        
        Returns:
            Dict containing available products
        """
        # Return static list based on Cloudblast pricing
        # Can be enhanced to call actual API if they add a products endpoint
        return {
            "data": [
                {"id": "vm.pico", "name": "VM Pico", "cpu": 1, "ram_gb": 1, "disk_gb": 20},
                {"id": "vm.small", "name": "VM Small", "cpu": 2, "ram_gb": 2, "disk_gb": 40},
                {"id": "vm.medium", "name": "VM Medium", "cpu": 4, "ram_gb": 4, "disk_gb": 80}
            ]
        }
    
    async def get_instance_ip(self, instance_id: str) -> Optional[str]:
        """
        Get the public IP address of an instance.
        
        Args:
            instance_id: Cloudblast instance ID
        
        Returns:
            Public IP address as string or None if not available
        """
        instance_data = await self.get_instance(instance_id)
        return instance_data.get("ip") or instance_data.get("ip_address")
    
    async def get_instance_status(self, instance_id: str) -> str:
        """
        Get the current status of an instance.
        
        Args:
            instance_id: Cloudblast instance ID
        
        Returns:
            Status string (e.g., "running", "stopped", "provisioning")
        """
        instance_data = await self.get_instance(instance_id)
        return instance_data.get("status", "unknown")
