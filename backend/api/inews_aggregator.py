"""
iNEWS Aggregator API - Serves cached exchange data from Redis
"""
from fastapi import APIRouter, HTTPException, Depends, Query
import redis.asyncio as aioredis
import json
import os
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from auth import get_current_user
from news.aggregator import WORKING_EXCHANGES

router = APIRouter(prefix="/api/inews/aggregator", tags=["iNEWS Aggregator"])

# Redis configuration
REDIS_HOST = "localhost"
REDIS_PORT = 6379
REDIS_DB = int(os.getenv("REDIS_DB", "8"))

async def get_redis_client():
    """Get Redis client"""
    return await aioredis.from_url(
        f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
        decode_responses=True
    )

@router.get("/ticker/{symbol}")
async def get_ticker(symbol: str):
    """Get combined ticker data for a symbol (e.g., BTC, ETH, BNB)
    
    Special handling for ITC: Returns combined ITC/WITC data with both native and wrapped coin info
    """
    try:
        redis_client = await get_redis_client()
        try:
            # Special case for ITC - return combined data for comparison page
            if symbol.lower() == "itc":
                combined_data = await redis_client.get(f"iNEWS:ticker:itc_combined")
                if combined_data:
                    return json.loads(combined_data)
                # Fallback to regular ITC data if combined not available
            
            # Convert BTC -> btc_usdt
            coin_key = f"{symbol.lower()}_usdt"
            data = await redis_client.get(f"iNEWS:ticker:{coin_key}")
            
            if not data:
                raise HTTPException(404, f"No ticker data found for {symbol}")
            
            return json.loads(data)
        finally:
            await redis_client.close()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Error fetching ticker: {str(e)}")

@router.get("/orderbook/{symbol}")
async def get_orderbook(symbol: str):
    """Get combined order book for a symbol (e.g., BTC, ETH, BNB)"""
    try:
        redis_client = await get_redis_client()
        try:
            # Convert BTC -> btc_usdt
            coin_key = f"{symbol.lower()}_usdt"
            data = await redis_client.get(f"iNEWS:orderbook:{coin_key}")
            
            if not data:
                raise HTTPException(404, f"No orderbook data found for {symbol}")
            
            return json.loads(data)
        finally:
            await redis_client.close()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Error fetching orderbook: {str(e)}")

@router.get("/arbitrage/{symbol}")
async def get_arbitrage(symbol: str):
    """Get arbitrage opportunities for a symbol (e.g., BTC, ETH, BNB)"""
    try:
        redis_client = await get_redis_client()
        try:
            # Convert BTC -> btc_usdt
            coin_key = f"{symbol.lower()}_usdt"
            data = await redis_client.get(f"iNEWS:arbitrage:{coin_key}")
            
            if not data:
                return {"symbol": symbol, "opportunities": []}
            
            opportunities = json.loads(data)
            return {"symbol": symbol, "opportunities": opportunities}
        finally:
            await redis_client.close()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Error fetching arbitrage: {str(e)}")

@router.get("/vwap/history/{symbol}")
async def get_vwap_history(
    symbol: str,
    timespan: Optional[str] = Query("1H", description="Time range: 1H, 6H, 24H, 7D, 30D, ALL")
):
    """Get historical VWAP data for sparkline charts (e.g., BTC, ETH, BNB)
    
    Timespans:
    - 1H: Last 1 hour (for sparklines)
    - 6H: Last 6 hours
    - 24H: Last 24 hours
    - 7D: Last 7 days
    - 30D: Last 30 days
    - ALL: All historical data
    """
    try:
        redis_client = await get_redis_client()
        try:
            # Convert BTC -> btc_usdt
            coin_key = f"{symbol.lower()}_usdt"
            history_key = f"iNEWS:vwap_history:{coin_key}"
            
            # Calculate time range
            now = datetime.utcnow().timestamp()
            time_ranges = {
                "1H": now - 3600,           # 1 hour
                "6H": now - 21600,          # 6 hours
                "24H": now - 86400,         # 24 hours
                "7D": now - 604800,         # 7 days
                "30D": now - 2592000,       # 30 days
                "ALL": 0                    # All data
            }
            
            min_time = time_ranges.get(timespan.upper(), time_ranges["1H"])
            
            # Fetch data from Redis sorted set (score = timestamp)
            raw_data = await redis_client.zrangebyscore(
                history_key,
                min_time,
                now,
                withscores=False
            )
            
            if not raw_data:
                return {
                    "symbol": symbol,
                    "timespan": timespan,
                    "data": [],
                    "count": 0
                }
            
            # Parse JSON members
            data_points = []
            for item in raw_data:
                try:
                    point = json.loads(item)
                    data_points.append({
                        "time": point["time"],
                        "value": point["value"]
                    })
                except:
                    continue
            
            # Sort by time (should already be sorted by Redis, but ensure it)
            data_points.sort(key=lambda x: x["time"])
            
            return {
                "symbol": symbol,
                "timespan": timespan,
                "data": data_points,
                "count": len(data_points)
            }
        finally:
            await redis_client.close()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Error fetching VWAP history: {str(e)}")

# ========== ADMIN ENDPOINTS FOR EXCHANGE MANAGEMENT ==========

@router.get("/admin/exchanges")
async def get_all_exchanges(current_user: Dict = Depends(get_current_user)):
    """Get list of all exchanges with their active/excluded status (super_admin only)"""
    if current_user.get("role") != "super_admin":
        raise HTTPException(403, "Admin access required")
    
    try:
        redis_client = await get_redis_client()
        try:
            # Get excluded exchanges set from Redis
            excluded = await redis_client.smembers("iNEWS:config:excluded_exchanges")
            excluded_set = set(excluded) if excluded else set()
            
            # Build list with status
            exchanges = [
                {
                    "id": ex,
                    "name": ex.capitalize(),
                    "active": ex not in excluded_set,
                    "excluded": ex in excluded_set
                }
                for ex in sorted(WORKING_EXCHANGES)
            ]
            
            return {
                "total": len(WORKING_EXCHANGES),
                "active": len([e for e in exchanges if e["active"]]),
                "excluded": len(excluded_set),
                "exchanges": exchanges
            }
        finally:
            await redis_client.close()
    except Exception as e:
        raise HTTPException(500, f"Error fetching exchanges: {str(e)}")

@router.post("/admin/exchanges/{exchange_id}/exclude")
async def exclude_exchange(exchange_id: str, current_user: Dict = Depends(get_current_user)):
    """Exclude/pause an exchange from data feeds (super_admin only)"""
    if current_user.get("role") != "super_admin":
        raise HTTPException(403, "Admin access required")
    
    if exchange_id not in WORKING_EXCHANGES:
        raise HTTPException(404, f"Exchange {exchange_id} not found in working exchanges list")
    
    try:
        redis_client = await get_redis_client()
        try:
            # Add to excluded set
            await redis_client.sadd("iNEWS:config:excluded_exchanges", exchange_id)
            return {"success": True, "message": f"{exchange_id} excluded from data feeds"}
        finally:
            await redis_client.close()
    except Exception as e:
        raise HTTPException(500, f"Error excluding exchange: {str(e)}")

@router.post("/admin/exchanges/{exchange_id}/include")
async def include_exchange(exchange_id: str, current_user: Dict = Depends(get_current_user)):
    """Re-include/unpause an exchange in data feeds (super_admin only)"""
    if current_user.get("role") != "super_admin":
        raise HTTPException(403, "Admin access required")
    
    if exchange_id not in WORKING_EXCHANGES:
        raise HTTPException(404, f"Exchange {exchange_id} not found in working exchanges list")
    
    try:
        redis_client = await get_redis_client()
        try:
            # Remove from excluded set
            await redis_client.srem("iNEWS:config:excluded_exchanges", exchange_id)
            return {"success": True, "message": f"{exchange_id} re-included in data feeds"}
        finally:
            await redis_client.close()
    except Exception as e:
        raise HTTPException(500, f"Error including exchange: {str(e)}")
