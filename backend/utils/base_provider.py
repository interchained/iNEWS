"""
Base provider interface for VPS hosting providers.
All provider clients (Contabo, Cloudblast, OVHCloud) must implement this interface.
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from datetime import datetime


class BaseProviderClient(ABC):
    """Abstract base class for VPS provider clients"""
    
    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Return the provider identifier (contabo, cloudblast, ovhcloud)"""
        pass
    
    @abstractmethod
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
        
        Args:
            hostname: Hostname for the instance
            product_id: Provider-specific product/plan identifier
            image_id: Operating system image identifier
            region: Datacenter region/location code
            ssh_keys: List of SSH public keys for access
            user_data: Cloud-init user data script
            **kwargs: Additional provider-specific parameters
            
        Returns:
            Dict containing instance details including instance_id
        """
        pass
    
    @abstractmethod
    async def get_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Get instance details including status and IP address.
        
        Args:
            instance_id: Provider-specific instance identifier
            
        Returns:
            Dict containing instance details (id, status, ip_address, etc.)
        """
        pass
    
    @abstractmethod
    async def list_instances(self) -> Dict[str, Any]:
        """
        List all instances in the account.
        
        Returns:
            Dict containing list of instances
        """
        pass
    
    @abstractmethod
    async def shutdown_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Shutdown (power off) a running instance.
        
        Args:
            instance_id: Provider-specific instance identifier
            
        Returns:
            Dict containing shutdown confirmation
        """
        pass
    
    @abstractmethod
    async def reboot_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Reboot (restart) a running instance.
        
        Args:
            instance_id: Provider-specific instance identifier
            
        Returns:
            Dict containing reboot confirmation
        """
        pass
    
    @abstractmethod
    async def cancel_instance(self, instance_id: str) -> Dict[str, Any]:
        """
        Cancel/delete an instance. Should handle shutdown automatically if needed.
        
        Args:
            instance_id: Provider-specific instance identifier
            
        Returns:
            Dict containing cancellation confirmation
        """
        pass
    
    @abstractmethod
    async def get_products(self) -> Dict[str, Any]:
        """
        Get available products/plans for ordering.
        
        Returns:
            Dict containing available products and their specifications
        """
        pass
    
    async def get_instance_status(self, instance_id: str) -> str:
        """
        Get the current status of an instance (running, stopped, etc.).
        Default implementation uses get_instance().
        
        Args:
            instance_id: Provider-specific instance identifier
            
        Returns:
            Status string (provider-specific format)
        """
        instance = await self.get_instance(instance_id)
        return instance.get("status", "unknown")
    
    async def get_instance_ip(self, instance_id: str) -> Optional[str]:
        """
        Get the IP address of an instance.
        Default implementation uses get_instance().
        
        Args:
            instance_id: Provider-specific instance identifier
            
        Returns:
            IP address string or None if not available
        """
        instance = await self.get_instance(instance_id)
        return instance.get("ip_address") or instance.get("ipAddress")
    
    async def healthcheck(self) -> bool:
        """
        Verify API credentials and connectivity.
        
        Returns:
            True if credentials are valid and API is accessible
        """
        try:
            await self.list_instances()
            return True
        except Exception:
            return False
