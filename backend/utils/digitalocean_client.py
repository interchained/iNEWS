import os
from typing import Optional, Dict, Any
import httpx
from .base_provider import BaseProviderClient
from .ssh_setup import setup_node_via_ssh


class DigitalOceanClient(BaseProviderClient):
    """
    DigitalOcean API client for managing Droplets.
    
    Supports:
    - API token authentication
    - Droplet creation with SSH keys
    - SSH-based post-provisioning setup
    - Snapshot/image cloning (future upgrade)
    """
    
    BASE_URL = "https://api.digitalocean.com/v2"
    
    @property
    def provider_name(self) -> str:
        """Return the provider identifier"""
        return "digitalocean"
    
    def __init__(self):
        self.api_token = os.getenv("DIGITALOCEAN_API_TOKEN")
        
        if not self.api_token:
            raise ValueError("Missing DIGITALOCEAN_API_TOKEN environment variable")
    
    async def _make_request(self, method: str, endpoint: str, **kwargs) -> Dict[str, Any]:
        """Make authenticated API request to DigitalOcean."""
        url = f"{self.BASE_URL}{endpoint}"
        
        headers = {
            "Authorization": f"Bearer {self.api_token}",
            "Content-Type": "application/json"
        }
        
        if 'headers' in kwargs:
            headers.update(kwargs['headers'])
        kwargs['headers'] = headers
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.request(method, url, **kwargs)
            
            if response.status_code not in [200, 201, 202, 204]:
                raise Exception(f"DigitalOcean API error ({response.status_code}): {response.text}")
            
            if response.status_code == 204:
                return {"success": True}
            
            return response.json()
    
    async def create_instance(
        self,
        hostname: str,
        product_id: str = "s-1vcpu-2gb",  # Basic Droplet: 1 vCPU, 2GB RAM (required for ITC node compilation)
        image_id: str = "ubuntu-22-04-x64",  # Default to Ubuntu 22.04
        region: str = "ams3",  # Amsterdam datacenter
        ssh_keys: Optional[list] = None,
        user_data: Optional[str] = None,
        setup_via_ssh: bool = False,
        ssh_setup_params: Optional[Dict[str, Any]] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Create a new Droplet (VPS instance).
        
        Args:
            hostname: Hostname for the droplet
            product_id: Droplet size slug (default: "s-1vcpu-1gb")
            image_id: Image slug or snapshot ID (default: Ubuntu 22.04)
            region: Region slug (default: "nyc1" - New York)
            ssh_keys: List of SSH key IDs or fingerprints
            user_data: Cloud-init user data script
            setup_via_ssh: If True, runs SSH-based setup after provisioning
            ssh_setup_params: Parameters for SSH setup (username, tier, etc.)
        
        Returns:
            Dict containing droplet details
        """
        print(f"🌊 Creating DigitalOcean Droplet: {hostname}")
        
        payload = {
            "name": hostname,
            "region": region,
            "size": product_id,
            "image": image_id,
            "backups": False,
            "ipv6": False,
            "monitoring": True,
            "tags": ["inop", "managed-node"]
        }
        
        if ssh_keys:
            payload["ssh_keys"] = ssh_keys
        
        if user_data:
            payload["user_data"] = user_data
        
        result = await self._make_request("POST", "/droplets", json=payload)
        
        # Extract droplet details from response
        if "droplet" in result:
            droplet = result["droplet"]
            instance_id = str(droplet.get("id"))
            
            # IP might not be immediately available
            networks = droplet.get("networks", {})
            v4_networks = networks.get("v4", [])
            ip_address = v4_networks[0]["ip_address"] if v4_networks else None
            
            print(f"✅ Droplet created: ID {instance_id}")
            
            # Normalize response
            response = {
                "instance_id": instance_id,
                "ip_address": ip_address,
                "status": droplet.get("status"),
                "hostname": hostname,
                "raw_response": result
            }
            
            # If SSH setup requested, wait for droplet to be ready
            if setup_via_ssh and ssh_setup_params:
                import asyncio
                
                print(f"🔧 SSH setup requested for droplet {instance_id}")
                
                # Wait for droplet to become active
                print(f"⏳ Waiting for droplet to become active...")
                for attempt in range(60):  # 5 minutes max
                    await asyncio.sleep(5)
                    droplet_data = await self.get_instance(instance_id)
                    status = droplet_data.get("status")
                    
                    if status == "active":
                        # Get IP address
                        networks = droplet_data.get("networks", {})
                        v4_networks = networks.get("v4", [])
                        ip_address = v4_networks[0]["ip_address"] if v4_networks else None
                        
                        if ip_address:
                            print(f"✅ Droplet active with IP: {ip_address}")
                            response["ip_address"] = ip_address
                            break
                
                if not ip_address:
                    print(f"❌ Could not get IP address for droplet {instance_id}")
                    response["ssh_setup_error"] = "No IP address available"
                    return response
                
                # Get root password from metadata or use SSH key
                # For DO, we'll use password authentication with a temporary password
                # Note: In production, use SSH keys instead
                root_password = "interchained_mm0420$$$"  # Temporary password
                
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
        Get droplet details including status and IP address.
        
        Args:
            instance_id: DigitalOcean droplet ID
        
        Returns:
            Dict containing droplet details
        """
        result = await self._make_request("GET", f"/droplets/{instance_id}")
        return result.get("droplet", result)
    
    async def list_instances(self) -> Dict[str, Any]:
        """
        List all droplets.
        
        Returns:
            Dict containing list of droplets
        """
        result = await self._make_request("GET", "/droplets")
        return result
    
    async def resize_instance(self, instance_id: str, new_size: str, power_off_first: bool = True) -> Dict[str, Any]:
        """
        Resize a droplet to a new size (upgrade RAM/CPU).
        
        Args:
            instance_id: DigitalOcean droplet ID
            new_size: New size slug (e.g., "s-1vcpu-2gb", "s-2vcpu-4gb")
            power_off_first: Whether to power off first (required for permanent resize)
        
        Returns:
            Dict containing resize action details
        """
        print(f"⬆️ Resizing DigitalOcean Droplet {instance_id} to {new_size}")
        
        # Power off droplet first (required for permanent resize)
        if power_off_first:
            print(f"🛑 Powering off droplet first...")
            await self._make_request(
                "POST",
                f"/droplets/{instance_id}/actions",
                json={"type": "power_off"}
            )
            print(f"✅ Droplet powered off")
        
        # Resize the droplet
        result = await self._make_request(
            "POST",
            f"/droplets/{instance_id}/actions",
            json={
                "type": "resize",
                "disk": True,  # Resize disk permanently
                "size": new_size
            }
        )
        print(f"✅ Resize initiated to {new_size}")
        
        # Power back on
        print(f"🔌 Powering droplet back on...")
        await self._make_request(
            "POST",
            f"/droplets/{instance_id}/actions",
            json={"type": "power_on"}
        )
        print(f"✅ Droplet powered on")
        
        return result
    
    async def shutdown_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Shutdown (power off) a droplet.
        
        Args:
            instance_id: DigitalOcean droplet ID
        
        Returns:
            Dict containing shutdown confirmation
        """
        print(f"🛑 Shutting down DigitalOcean Droplet: {instance_id}")
        result = await self._make_request(
            "POST",
            f"/droplets/{instance_id}/actions",
            json={"type": "shutdown"}
        )
        print(f"✅ Droplet shutdown initiated: {instance_id}")
        return result
    
    async def reboot_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Reboot (restart) a droplet.
        
        Args:
            instance_id: DigitalOcean droplet ID
        
        Returns:
            Dict containing reboot confirmation
        """
        print(f"🔄 Rebooting DigitalOcean Droplet: {instance_id}")
        result = await self._make_request(
            "POST",
            f"/droplets/{instance_id}/actions",
            json={"type": "reboot"}
        )
        print(f"✅ Droplet reboot initiated: {instance_id}")
        return result
    
    async def cancel_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Delete a droplet.
        
        Args:
            instance_id: DigitalOcean droplet ID
        
        Returns:
            Dict containing deletion confirmation
        """
        print(f"🗑️ Deleting DigitalOcean Droplet: {instance_id}")
        result = await self._make_request("DELETE", f"/droplets/{instance_id}")
        print(f"✅ Droplet deleted: {instance_id}")
        return result
    
    async def get_products(self) -> Dict[str, Any]:
        """
        Get available DigitalOcean droplet sizes.
        
        Returns:
            Dict containing available sizes
        """
        result = await self._make_request("GET", "/sizes")
        return result
    
    async def get_instance_ip(self, instance_id: str) -> Optional[str]:
        """
        Get the public IP address of a droplet.
        
        Args:
            instance_id: DigitalOcean droplet ID
        
        Returns:
            Public IP address as string or None if not available
        """
        droplet_data = await self.get_instance(instance_id)
        networks = droplet_data.get("networks", {})
        v4_networks = networks.get("v4", [])
        return v4_networks[0]["ip_address"] if v4_networks else None
    
    async def get_instance_status(self, instance_id: str) -> str:
        """
        Get the current status of a droplet.
        
        Args:
            instance_id: DigitalOcean droplet ID
        
        Returns:
            Status string (e.g., "new", "active", "off", "archive")
        """
        droplet_data = await self.get_instance(instance_id)
        return droplet_data.get("status", "unknown")
