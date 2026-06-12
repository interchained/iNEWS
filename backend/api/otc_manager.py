"""
OTC Rate Management System
Automatically calculates ITC/USDx exchange rates based on real supply dynamics.

Formula: otc_rate = (ITC_reserve / USDx_supply) × adjustment_factor
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List
import redis.asyncio as redis
import json
import os
from datetime import datetime, timedelta
from decimal import Decimal

from news.auth import require_inews_role

router = APIRouter()

# Redis connection
redis_client: Optional[redis.Redis] = None

async def get_redis():
    global redis_client
    if redis_client is None:
        redis_db = int(os.getenv("REDIS_DB", "8"))
        redis_client = redis.Redis(host='localhost', port=6379, db=redis_db, decode_responses=True)
    return redis_client


# ============================================================================
# REDIS KEYS
# ============================================================================
OTC_ITC_RESERVE = "otc:itc_reserve"           # ITC allocated for OTC swaps
OTC_USDX_SUPPLY = "otc:usdx_supply"           # Total minted USDx in circulation
OTC_ADJUSTMENT_FACTOR = "otc:adjustment_factor"  # Volatility damper (0.95-1.05)
OTC_RATE_HISTORY = "otc:rate_history"         # Sorted set: timestamp → rate
OTC_PAUSED = "otc:paused"                     # Emergency pause flag


# ============================================================================
# PYDANTIC MODELS
# ============================================================================
class OTCStats(BaseModel):
    itc_reserve: float
    usdx_supply: float
    adjustment_factor: float
    current_rate: float
    paused: bool
    last_updated: str


class RateHistoryPoint(BaseModel):
    timestamp: int
    rate: float
    itc_reserve: float
    usdx_supply: float


class AdjustITCRequest(BaseModel):
    amount: float = Field(..., description="New ITC reserve amount")
    reason: str = Field(..., description="Admin adjustment reason")


class AdjustFactorRequest(BaseModel):
    factor: float = Field(..., ge=0.95, le=1.05, description="Adjustment factor (0.95-1.05)")
    reason: str = Field(..., description="Admin adjustment reason")


class WalletBalanceCheck(BaseModel):
    wallet_balance: float
    reserve_balance: float
    difference: float
    is_valid: bool
    message: str


# ============================================================================
# CORE RATE CALCULATION ENGINE
# ============================================================================
async def calculate_otc_rate(r: redis.Redis) -> float:
    """
    Calculate OTC rate using the formula:
    otc_rate = (ITC_reserve / USDx_supply) × adjustment_factor
    
    Returns the ITC value per 1 USDx (how much ITC users get when redeeming USDx)
    """
    try:
        # Get values from Redis
        itc_reserve = float(await r.get(OTC_ITC_RESERVE) or "0")
        usdx_supply = float(await r.get(OTC_USDX_SUPPLY) or "1")  # Avoid division by zero
        adjustment_factor = float(await r.get(OTC_ADJUSTMENT_FACTOR) or "1.0")
        
        # Prevent division by zero
        if usdx_supply == 0:
            usdx_supply = 1
        
        # Calculate rate
        rate = (itc_reserve / usdx_supply) * adjustment_factor
        
        return round(rate, 8)
    except Exception as e:
        print(f"Error calculating OTC rate: {e}")
        return 0.0


async def record_rate_history(r: redis.Redis, rate: float):
    """Record rate in history with timestamp"""
    try:
        timestamp = int(datetime.utcnow().timestamp())
        
        # Get current values for history
        itc_reserve = float(await r.get(OTC_ITC_RESERVE) or "0")
        usdx_supply = float(await r.get(OTC_USDX_SUPPLY) or "0")
        
        history_data = {
            "rate": rate,
            "itc_reserve": itc_reserve,
            "usdx_supply": usdx_supply
        }
        
        # Store in sorted set with timestamp as score
        await r.zadd(OTC_RATE_HISTORY, {json.dumps(history_data): timestamp})
        
        # Keep only last 30 days
        thirty_days_ago = timestamp - (30 * 24 * 60 * 60)
        await r.zremrangebyscore(OTC_RATE_HISTORY, 0, thirty_days_ago)
        
    except Exception as e:
        print(f"Error recording rate history: {e}")


# ============================================================================
# USDX SUPPLY TRACKING
# ============================================================================
async def increment_usdx_supply(r: redis.Redis, amount: float, source: str = "unknown"):
    """
    Increment USDx supply when new USDx is minted.
    Sources: deposits, blog_rewards, comment_rewards, tip_earnings, engagement_bonuses
    """
    try:
        current_supply = float(await r.get(OTC_USDX_SUPPLY) or "0")
        new_supply = current_supply + amount
        await r.set(OTC_USDX_SUPPLY, str(new_supply))
        
        # Recalculate and record rate
        new_rate = await calculate_otc_rate(r)
        await record_rate_history(r, new_rate)
        
        print(f"✅ USDx supply increased by {amount} ({source}): {current_supply} → {new_supply}")
        return new_supply
    except Exception as e:
        print(f"Error incrementing USDx supply: {e}")
        return 0.0


async def decrement_usdx_supply(r: redis.Redis, amount: float, source: str = "unknown"):
    """
    Decrement USDx supply when USDx is burned/removed.
    Sources: otc_withdrawals, admin_burns
    """
    try:
        current_supply = float(await r.get(OTC_USDX_SUPPLY) or "0")
        new_supply = max(0, current_supply - amount)
        await r.set(OTC_USDX_SUPPLY, str(new_supply))
        
        # Recalculate and record rate
        new_rate = await calculate_otc_rate(r)
        await record_rate_history(r, new_rate)
        
        print(f"✅ USDx supply decreased by {amount} ({source}): {current_supply} → {new_supply}")
        return new_supply
    except Exception as e:
        print(f"Error decrementing USDx supply: {e}")
        return 0.0


# ============================================================================
# ITC RESERVE TRACKING
# ============================================================================
async def decrement_itc_reserve(r: redis.Redis, amount: float, source: str = "unknown"):
    """
    Decrement ITC reserve when ITC is withdrawn.
    Sources: otc_withdrawals
    """
    try:
        current_reserve = float(await r.get(OTC_ITC_RESERVE) or "0")
        new_reserve = max(0, current_reserve - amount)
        await r.set(OTC_ITC_RESERVE, str(new_reserve))
        
        # Recalculate and record rate
        new_rate = await calculate_otc_rate(r)
        await record_rate_history(r, new_rate)
        
        print(f"✅ ITC reserve decreased by {amount:.2f} ITC ({source}): {current_reserve:.2f} → {new_reserve:.2f} ITC")
        print(f"💱 New OTC rate: {new_rate} USDx per ITC")
        return new_reserve
    except Exception as e:
        print(f"Error decrementing ITC reserve: {e}")
        return 0.0


# ============================================================================
# INITIALIZATION
# ============================================================================
async def initialize_otc_system(r: redis.Redis):
    """Initialize OTC system with default values if not set"""
    try:
        # Set defaults if not exists
        if not await r.exists(OTC_ITC_RESERVE):
            await r.set(OTC_ITC_RESERVE, "10000")  # Default 10,000 ITC reserve
            print("✅ Initialized ITC reserve: 10,000 ITC")
        
        if not await r.exists(OTC_USDX_SUPPLY):
            await r.set(OTC_USDX_SUPPLY, "1000")  # Default 1,000 USDx supply
            print("✅ Initialized USDx supply: 1,000 USDx")
        
        if not await r.exists(OTC_ADJUSTMENT_FACTOR):
            await r.set(OTC_ADJUSTMENT_FACTOR, "1.0")  # Default neutral factor
            print("✅ Initialized adjustment factor: 1.0")
        
        if not await r.exists(OTC_PAUSED):
            await r.set(OTC_PAUSED, "false")
            print("✅ Initialized OTC status: active")
        
        # Calculate and record initial rate
        initial_rate = await calculate_otc_rate(r)
        await record_rate_history(r, initial_rate)
        print(f"✅ Initial OTC rate: {initial_rate} USDx per ITC")
        
    except Exception as e:
        print(f"Error initializing OTC system: {e}")


# ============================================================================
# ADMIN ENDPOINTS
# ============================================================================
@router.get("/api/admin/otc/stats")
async def get_otc_stats(current_user: dict = Depends(require_inews_role("admin", "super_admin"))):
    """Get current OTC pool balances and rate"""
    try:
        r = await get_redis()
        
        itc_reserve = float(await r.get(OTC_ITC_RESERVE) or "0")
        usdx_supply = float(await r.get(OTC_USDX_SUPPLY) or "0")
        adjustment_factor = float(await r.get(OTC_ADJUSTMENT_FACTOR) or "1.0")
        paused = (await r.get(OTC_PAUSED) or "false") == "true"
        current_rate = await calculate_otc_rate(r)
        
        return {
            "itc_reserve": itc_reserve,
            "usdx_supply": usdx_supply,
            "adjustment_factor": adjustment_factor,
            "current_rate": current_rate,
            "paused": paused,
            "last_updated": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/admin/otc/adjust-itc")
async def adjust_itc_reserve(
    request: AdjustITCRequest,
    current_user: dict = Depends(require_inews_role("super_admin", "super_admin"))
):
    """Adjust ITC reserve amount"""
    try:
        r = await get_redis()
        
        old_reserve = float(await r.get(OTC_ITC_RESERVE) or "0")
        await r.set(OTC_ITC_RESERVE, str(request.amount))
        
        # Recalculate rate and record
        new_rate = await calculate_otc_rate(r)
        await record_rate_history(r, new_rate)
        
        return {
            "success": True,
            "old_reserve": old_reserve,
            "new_reserve": request.amount,
            "new_rate": new_rate,
            "reason": request.reason,
            "updated_by": current_user.get("username")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/admin/otc/adjust-factor")
async def adjust_factor(
    request: AdjustFactorRequest,
    current_user: dict = Depends(require_inews_role("super_admin", "super_admin"))
):
    """Adjust volatility damper factor (0.95-1.05)"""
    try:
        r = await get_redis()
        
        old_factor = float(await r.get(OTC_ADJUSTMENT_FACTOR) or "1.0")
        await r.set(OTC_ADJUSTMENT_FACTOR, str(request.factor))
        
        # Recalculate rate and record
        new_rate = await calculate_otc_rate(r)
        await record_rate_history(r, new_rate)
        
        return {
            "success": True,
            "old_factor": old_factor,
            "new_factor": request.factor,
            "new_rate": new_rate,
            "reason": request.reason,
            "updated_by": current_user.get("username")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/admin/otc/toggle-pause")
async def toggle_pause(current_user: dict = Depends(require_inews_role("super_admin", "super_admin"))):
    """Emergency pause/unpause OTC withdrawals"""
    try:
        r = await get_redis()
        
        current_paused = (await r.get(OTC_PAUSED) or "false") == "true"
        new_paused = not current_paused
        await r.set(OTC_PAUSED, "true" if new_paused else "false")
        
        return {
            "success": True,
            "paused": new_paused,
            "message": "OTC withdrawals paused" if new_paused else "OTC withdrawals active",
            "updated_by": current_user.get("username")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/admin/otc/history")
async def get_rate_history(
    days: int = 30,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get rate history for charting"""
    try:
        r = await get_redis()
        
        # Calculate timestamp for N days ago
        start_timestamp = int((datetime.utcnow() - timedelta(days=days)).timestamp())
        
        # Get all history from sorted set
        history_raw = await r.zrangebyscore(
            OTC_RATE_HISTORY,
            start_timestamp,
            "+inf",
            withscores=True
        )
        
        history = []
        for data_json, timestamp in history_raw:
            data = json.loads(data_json)
            history.append({
                "timestamp": int(timestamp),
                "rate": data["rate"],
                "itc_reserve": data["itc_reserve"],
                "usdx_supply": data["usdx_supply"]
            })
        
        return {
            "history": history,
            "count": len(history)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# PUBLIC ENDPOINT (for withdrawal modal)
# ============================================================================
@router.get("/api/inews/wallet/otc-rate")
async def get_current_otc_rate():
    """Get current OTC rate for withdrawals (public endpoint)"""
    try:
        r = await get_redis()
        
        # Check if OTC is paused
        paused = (await r.get(OTC_PAUSED) or "false") == "true"
        if paused:
            raise HTTPException(status_code=503, detail="OTC withdrawals are temporarily paused")
        
        rate = await calculate_otc_rate(r)
        
        return {
            "rate": rate,
            "formula": "1 ITC = (ITC_reserve / USDx_supply) × adjustment_factor",
            "timestamp": datetime.utcnow().isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
