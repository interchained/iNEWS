"""
Provider factory for dynamically routing VPS operations to the correct hosting provider.
"""

from typing import Literal, Optional
from .base_provider import BaseProviderClient
from .contabo_client import ContaboClient
from .cloudblast_client import CloudblastClient
from .digitalocean_client import DigitalOceanClient
from .ovhcloud_client import OVHCloudClient


ProviderName = Literal["contabo", "cloudblast", "digitalocean", "ovhcloud"]


def get_provider_client(provider_name: ProviderName) -> BaseProviderClient:
    """
    Get the appropriate provider client instance based on provider name.
    
    Args:
        provider_name: Provider identifier ("contabo", "cloudblast", or "ovhcloud")
    
    Returns:
        Provider client instance implementing BaseProviderClient
    
    Raises:
        ValueError: If provider_name is invalid or credentials are missing
    
    Example:
        >>> client = get_provider_client("contabo")
        >>> instances = await client.list_instances()
    """
    if provider_name == "contabo":
        return ContaboClient()
    elif provider_name == "cloudblast":
        return CloudblastClient()
    elif provider_name == "digitalocean":
        return DigitalOceanClient()
    elif provider_name == "ovhcloud":
        return OVHCloudClient()
    else:
        raise ValueError(f"Unknown provider: {provider_name}. Supported: contabo, cloudblast, digitalocean, ovhcloud")


async def test_provider_credentials(provider_name: ProviderName) -> dict:
    """
    Test if provider credentials are valid and API is accessible.
    
    Args:
        provider_name: Provider to test
    
    Returns:
        Dict with test results:
        {
            "provider": "contabo",
            "success": True,
            "message": "Connection successful"
        }
    """
    try:
        client = get_provider_client(provider_name)
        success = await client.healthcheck()
        
        return {
            "provider": provider_name,
            "success": success,
            "message": "Connection successful" if success else "Connection failed"
        }
    except ValueError as e:
        return {
            "provider": provider_name,
            "success": False,
            "message": f"Configuration error: {str(e)}"
        }
    except Exception as e:
        return {
            "provider": provider_name,
            "success": False,
            "message": f"Connection error: {str(e)}"
        }


def get_available_providers() -> list[dict]:
    """
    Get list of all available providers with their configuration status.
    
    Returns:
        List of dicts containing provider info:
        [
            {
                "id": "contabo",
                "name": "Contabo",
                "configured": True,
                "color": "blue"
            },
            ...
        ]
    """
    import os
    
    providers = [
        {
            "id": "contabo",
            "name": "Contabo",
            "configured": all([
                os.getenv("CONTABO_CLIENT_ID"),
                os.getenv("CONTABO_CLIENT_SECRET"),
                os.getenv("CONTABO_API_USER"),
                os.getenv("CONTABO_API_PASSWORD")
            ]),
            "color": "blue",
            "description": "European VPS provider with custom images"
        },
        {
            "id": "cloudblast",
            "name": "Cloudblast",
            "configured": bool(os.getenv("CLOUDBLAST_API_KEY")),
            "color": "purple",
            "description": "Amsterdam-based VPS with hourly billing"
        },
        {
            "id": "digitalocean",
            "name": "DigitalOcean",
            "configured": bool(os.getenv("DIGITALOCEAN_API_TOKEN")),
            "color": "cyan",
            "description": "Global cloud platform with SSH setup"
        },
        {
            "id": "ovhcloud",
            "name": "OVHcloud",
            "configured": all([
                os.getenv("OVHCLOUD_APP_KEY"),
                os.getenv("OVHCLOUD_APP_SECRET"),
                os.getenv("OVHCLOUD_CONSUMER_KEY")
            ]),
            "color": "orange",
            "description": "Global enterprise VPS provider"
        }
    ]
    
    return providers
