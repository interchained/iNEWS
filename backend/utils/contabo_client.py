import os
import base64
import time
import uuid
from typing import Optional, Dict, Any
import httpx
from datetime import datetime, timedelta
from .base_provider import BaseProviderClient

class ContaboClient(BaseProviderClient):
    """
    Contabo API client for managing VPS instances.
    
    Supports:
    - OAuth2 authentication
    - VPS instance creation from custom images
    - Instance status monitoring
    - Instance deletion
    """
    
    BASE_URL = "https://api.contabo.com/v1"
    AUTH_URL = "https://auth.contabo.com/auth/realms/contabo/protocol/openid-connect/token"
    
    @property
    def provider_name(self) -> str:
        """Return the provider identifier"""
        return "contabo"
    
    def __init__(self):
        self.client_id = os.getenv("CONTABO_CLIENT_ID")
        self.client_secret = os.getenv("CONTABO_CLIENT_SECRET")
        self.api_user = os.getenv("CONTABO_API_USER")
        self.api_password = os.getenv("CONTABO_API_PASSWORD")
        
        if not all([self.client_id, self.client_secret, self.api_user, self.api_password]):
            raise ValueError("Missing Contabo API credentials in environment variables")
        
        self.access_token: Optional[str] = None
        self.token_expires_at: Optional[datetime] = None
    
    async def _get_access_token(self) -> str:
        """Get or refresh OAuth2 access token."""
        if self.access_token and self.token_expires_at and datetime.now() < self.token_expires_at:
            return self.access_token
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                self.AUTH_URL,
                data={
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "username": self.api_user,
                    "password": self.api_password,
                    "grant_type": "password"
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
            
            if response.status_code != 200:
                raise Exception(f"Contabo auth failed: {response.text}")
            
            data = response.json()
            self.access_token = data["access_token"]
            expires_in = data.get("expires_in", 3600)
            self.token_expires_at = datetime.now() + timedelta(seconds=expires_in - 60)
            
            return self.access_token
    
    async def _make_request(self, method: str, endpoint: str, **kwargs) -> Dict[str, Any]:
        """Make authenticated API request to Contabo."""
        token = await self._get_access_token()
        
        headers = kwargs.pop("headers", {})
        headers["Authorization"] = f"Bearer {token}"
        headers["Content-Type"] = "application/json"
        headers["x-request-id"] = str(uuid.uuid4())
        
        url = f"{self.BASE_URL}{endpoint}"
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.request(method, url, headers=headers, **kwargs)
            
            if response.status_code not in [200, 201, 202]:
                raise Exception(f"Contabo API error ({response.status_code}): {response.text}")
            
            return response.json()
    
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
        Create a new VPS instance from custom image.
        
        Args:
            hostname: Hostname/display name for the instance
            product_id: Product type (V91 for NVMe, V92 for SSD)
            image_id: Custom image ID from Contabo
            region: Deployment region (EU, US, ASIA)
            ssh_keys: SSH keys (not used by Contabo, kept for interface compatibility)
            user_data: Cloud-init script (will be base64 encoded)
            **kwargs: Additional parameters (unused)
        
        Returns:
            Dict containing instance details including instanceId and IP address
        """
        payload = {
            "imageId": image_id,
            "productId": product_id,
            "region": region,
            "period": 1,  # Month-to-month
            "displayName": hostname or f"INOP-Managed-{int(time.time())}"
        }
        
        if user_data:
            payload["userData"] = base64.b64encode(user_data.encode()).decode()
        
        result = await self._make_request("POST", "/compute/instances", json=payload)
        
        return result
    
    async def shutdown_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Shutdown a VPS instance.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Dict containing shutdown confirmation
        """
        # Shutdown endpoint doesn't accept a body - use /actions/shutdown endpoint
        token = await self._get_access_token()
        headers = {
            "Authorization": f"Bearer {token}",
            "x-request-id": str(uuid.uuid4())
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.BASE_URL}/compute/instances/{instance_id}/actions/shutdown",
                headers=headers
            )
            response.raise_for_status()
            return response.json()
    
    async def reboot_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Reboot (restart) a VPS instance.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Dict containing reboot confirmation
        """
        token = await self._get_access_token()
        headers = {
            "Authorization": f"Bearer {token}",
            "x-request-id": str(uuid.uuid4())
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.BASE_URL}/compute/instances/{instance_id}/actions/restart",
                headers=headers
            )
            response.raise_for_status()
            return response.json()
    
    async def cancel_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Cancel/delete a VPS instance.
        Automatically shuts down the instance first if it's running.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Dict containing cancellation confirmation
        """
        import asyncio
        
        # Check current status
        try:
            instance_data = await self.get_instance(instance_id)
            data = instance_data.get("data", [])
            if data and len(data) > 0:
                status = data[0].get("status", "unknown")
                
                # Shutdown if not already stopped
                if status != "stopped" and status != "unknown":
                    print(f"🛑 Instance {instance_id} is {status}, shutting down first...")
                    try:
                        await self.shutdown_instance(instance_id)
                        print(f"✅ Shutdown initiated, waiting 5 seconds...")
                        await asyncio.sleep(5)
                    except Exception as shutdown_error:
                        print(f"⚠️ Shutdown failed: {shutdown_error}, proceeding to cancel anyway...")
                else:
                    print(f"✅ Instance already stopped (status: {status})")
        except Exception as status_error:
            print(f"⚠️ Could not check status: {status_error}, proceeding to cancel...")
        
        # Set cancel date to tomorrow in UTC (Contabo requires future dates)
        # ISO 8601 format: YYYY-MM-DDTHH:MM:SSZ
        cancel_date = (datetime.utcnow() + timedelta(days=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
        
        result = await self._make_request(
            "POST", 
            f"/compute/instances/{instance_id}/cancel",
            json={"cancelDate": cancel_date}
        )
        return result
    
    async def get_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Get instance details including IP address and status.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Dict containing instance details
        """
        result = await self._make_request("GET", f"/compute/instances/{instance_id}")
        return result
    
    async def delete_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Delete a VPS instance.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Dict containing deletion confirmation
        """
        result = await self._make_request("DELETE", f"/compute/instances/{instance_id}")
        return result
    
    async def get_instance_ip(self, instance_id: str) -> Optional[str]:
        """
        Get the public IP address of an instance.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Public IP address as string or None if not available
        """
        instance_data = await self.get_instance(instance_id)
        
        data = instance_data.get("data", [])
        if data and len(data) > 0:
            ip_config = data[0].get("ipConfig", {})
            print(f"🔍 DEBUG ipConfig: {ip_config}")
            
            v4_ips = ip_config.get("v4", [])
            print(f"🔍 DEBUG v4_ips type: {type(v4_ips)}, value: {v4_ips}")
            
            # Handle both list and dict formats
            if isinstance(v4_ips, list) and len(v4_ips) > 0:
                return v4_ips[0].get("ip")
            elif isinstance(v4_ips, dict):
                # If v4_ips is a dict, try to extract IP directly
                return v4_ips.get("ip")
        
        return None
    
    async def get_instance_status(self, instance_id: str) -> str:
        """
        Get the current status of an instance.
        
        Args:
            instance_id: Contabo instance ID
        
        Returns:
            Status string (e.g., "running", "installing", "stopped")
        """
        instance_data = await self.get_instance(instance_id)
        
        data = instance_data.get("data", [])
        if data and len(data) > 0:
            return data[0].get("status", "unknown")
        
        return "unknown"
    
    async def list_instances(self) -> list:
        """
        List all VPS instances.
        
        Returns:
            List of instance dictionaries with details
        """
        page = 1
        page_size = 100
        all_instances = []
        
        while True:
            result = await self._make_request(
                "GET", 
                f"/compute/instances?page={page}&size={page_size}"
            )
            
            instances = result.get("data", [])
            all_instances.extend(instances)
            
            pagination = result.get("_pagination", {})
            total_pages = pagination.get("totalPages", 1)
            
            if page >= total_pages:
                break
            
            page += 1
        
        return all_instances
    
    async def get_products(self) -> Dict[str, Any]:
        """
        Get available Contabo products/plans.
        
        Returns:
            Dict containing available products
        """
        # Contabo doesn't have a products endpoint - return static list
        return {
            "data": [
                {"id": "V91", "name": "Cloud VPS 10 NVMe", "type": "nvme"},
                {"id": "V92", "name": "Cloud VPS 10 SSD", "type": "ssd"}
            ]
        }
    
    async def get_image_by_name(self, image_name: str) -> Optional[str]:
        """
        Fetch all custom images and find the image ID by name.
        
        Args:
            image_name: Name of the custom image (e.g., "INOP_P2P")
        
        Returns:
            Image ID (UUID) if found, None otherwise
        """
        page = 1
        page_size = 100
        
        while True:
            result = await self._make_request(
                "GET", 
                f"/compute/images?page={page}&size={page_size}"
            )
            
            images = result.get("data", [])
            
            for image in images:
                if image.get("name") == image_name:
                    return image.get("imageId")
            
            pagination = result.get("_pagination", {})
            total_pages = pagination.get("totalPages", 1)
            
            if page >= total_pages:
                break
            
            page += 1
        
        return None
