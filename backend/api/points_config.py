from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from auth import require_role
from database import RedisDB

router = APIRouter()

class PointsConfig(BaseModel):
    points_per_hour: float = 100.0  # P2P online rate
    uptime_bonus_enabled: bool = True
    referral_bonus_percentage: float = 10.0  # Referral bonus % (only for premium subscribers)

@router.get("/config")
async def get_points_config(request: Request, current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))):
    """Get current IGP configuration"""
    db = RedisDB(request.app.state.redis)
    config = await db.redis.hgetall("IGP:config")
    
    if not config:
        # Return defaults if not set
        default_config = PointsConfig()
        return default_config.model_dump()
    
    return {
        "points_per_hour": float(config.get("points_per_hour", 100.0)),
        "uptime_bonus_enabled": config.get("uptime_bonus_enabled", "true") == "true",
        "referral_bonus_percentage": float(config.get("referral_bonus_percentage", 10.0))
    }

@router.post("/config")
async def update_points_config(
    config: PointsConfig,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Update IGP configuration (super_admin only)"""
    db = RedisDB(request.app.state.redis)
    
    # Store configuration in Redis
    await db.redis.hset("IGP:config", "points_per_hour", str(config.points_per_hour))
    await db.redis.hset("IGP:config", "uptime_bonus_enabled", "true" if config.uptime_bonus_enabled else "false")
    await db.redis.hset("IGP:config", "referral_bonus_percentage", str(config.referral_bonus_percentage))
    
    return {
        "message": "IGP configuration updated successfully",
        "config": config.model_dump()
    }

@router.get("/public/summary")
async def get_public_points_summary(request: Request):
    """Public endpoint for points summary - no authentication required"""
    db = RedisDB(request.app.state.redis)
    config = await db.redis.hgetall("IGP:config")
    
    if not config:
        # Return defaults if not set
        return {
            "points_per_hour": 100.0,
            "uptime_bonus_enabled": True,
            "referral_bonus_percentage": 10.0
        }
    
    return {
        "points_per_hour": float(config.get("points_per_hour", 100.0)),
        "uptime_bonus_enabled": config.get("uptime_bonus_enabled", "true") == "true",
        "referral_bonus_percentage": float(config.get("referral_bonus_percentage", 10.0))
    }

@router.get("/summary")
async def get_points_summary(request: Request, current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))):
    """Get a summary of the IGP distribution model"""
    config = await get_points_config(request, current_user)
    
    return {
        "points_per_hour": config["points_per_hour"],
        "breakdown": {
            "uptime_bonus": {
                "enabled": config["uptime_bonus_enabled"],
                "description": "Bonus based on uptime ratio vs network leader"
            }
        }
    }
