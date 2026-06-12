from fastapi import APIRouter, HTTPException
import httpx
from typing import Dict, Any

router = APIRouter(prefix="/network-stats", tags=["network-stats"])

EXPLORER_BASE = "https://explorer.interchained.com/api"

@router.get("/all")
async def get_all_network_stats() -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=10.0) as client:
        results = {
            "height": None,
            "volume24h": None,
            "circulatingSupply": None,
            "hashrate": None,
            "success": True,
            "errors": []
        }
        
        try:
            response = await client.get(f"{EXPLORER_BASE}/blocks/tip")
            if response.status_code == 200:
                data = response.json()
                results["height"] = data.get("height")
        except Exception as e:
            results["errors"].append(f"Height fetch failed: {str(e)}")
        
        try:
            response = await client.get(f"{EXPLORER_BASE}/tx/volume/24h")
            if response.status_code == 200:
                data = response.json()
                results["volume24h"] = float(data.get("24h", 0))
        except Exception as e:
            results["errors"].append(f"Volume fetch failed: {str(e)}")
        
        try:
            response = await client.get(f"{EXPLORER_BASE}/blockchain/coins")
            if response.status_code == 200:
                data = response.json()
                results["circulatingSupply"] = float(data.get("supply", 0))
        except Exception as e:
            results["errors"].append(f"Supply fetch failed: {str(e)}")
        
        try:
            response = await client.get(f"{EXPLORER_BASE}/mining/hashrate")
            if response.status_code == 200:
                data = response.json()
                one_day = data.get("1Day", {})
                results["hashrate"] = one_day.get("val")
        except Exception as e:
            results["errors"].append(f"Hashrate fetch failed: {str(e)}")
        
        return results
