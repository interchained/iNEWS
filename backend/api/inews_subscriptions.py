"""
iNEWS Premium Subscription System
USDx-based monthly/annual subscriptions with auto-renewal
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
import redis.asyncio as redis
import uuid
import os

from api.inews_auth import get_current_inews_user, require_inews_role
from news.atomic_balance import USDxCreatorBalanceManager
from news.database import NewsCreatorDatabase, NewsTransaction

router = APIRouter()

def get_redis_url():
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

# ============================================================================
# Tier Definitions
# ============================================================================

async def get_premium_tier_config():
    """Get premium tier configuration with dynamic pricing from admin settings"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        settings_key = "inews:config:platform_settings"
        settings_data = await redis_client.hgetall(settings_key)
        
        # Get pricing from admin settings (defaults: $9.99/month, $99.99/year)
        monthly_price = float(settings_data.get("premium_subscription_monthly", 9.99)) if settings_data else 9.99
        yearly_price = float(settings_data.get("premium_subscription_yearly", 99.99)) if settings_data else 99.99
        
        return {
            "id": "premium",
            "name": "Premium",
            "description": "Unlock all premium features",
            "features": [
                "✨ Premium badge on profile",
                "📊 Advanced analytics dashboard",
                "🎯 Priority Oracle AI responses (50/hr vs 10/hr)",
                "💰 Higher earnings multiplier (1.5x)",
                "🎨 Custom profile themes",
                "📈 Detailed engagement insights",
                "🔔 Priority notifications",
                "💬 Access to premium-only content"
            ],
            "monthly_price": monthly_price,
            "annual_price": yearly_price,
            "monthly_price_usdx": monthly_price,
            "annual_price_usdx": yearly_price
        }
    finally:
        if redis_client:
            await redis_client.aclose()

# ============================================================================
# Request/Response Models
# ============================================================================

class SubscribeRequest(BaseModel):
    billing_period: str  # "monthly" or "annual"

class SubscriptionStatus(BaseModel):
    is_premium: bool
    tier: Optional[str]
    billing_period: Optional[str]
    start_date: Optional[str]
    end_date: Optional[str]
    auto_renew: bool
    days_remaining: Optional[int]

# ============================================================================
# Public Endpoints
# ============================================================================

@router.get("/tier")
async def get_premium_tier():
    """Get premium tier details with dynamic pricing (public)"""
    tier = await get_premium_tier_config()
    return {
        "success": True,
        "tier": tier
    }

# ============================================================================
# Authenticated Endpoints
# ============================================================================

@router.get("/status")
async def get_subscription_status(
    current_user: dict = Depends(get_current_inews_user)
):
    """Get current user's subscription status"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        sub_key = f"inews:subscription:{current_user['username']}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if not sub_data or sub_data.get("is_active") != "true":
            return {
                "success": True,
                "status": SubscriptionStatus(
                    is_premium=False,
                    tier=None,
                    billing_period=None,
                    start_date=None,
                    end_date=None,
                    auto_renew=False,
                    days_remaining=None
                )
            }
        
        # Safely parse dates
        try:
            end_date = datetime.fromisoformat(sub_data["end_date"])
            start_date = datetime.fromisoformat(sub_data["start_date"])
        except (KeyError, ValueError) as e:
            print(f"Error parsing subscription dates for {current_user['username']}: {e}")
            return {
                "success": True,
                "status": SubscriptionStatus(
                    is_premium=False,
                    tier=None,
                    billing_period=None,
                    start_date=None,
                    end_date=None,
                    auto_renew=False,
                    days_remaining=None
                )
            }
        
        days_remaining = (end_date - datetime.utcnow()).days
        
        # Check if expired
        if end_date <= datetime.utcnow():
            # Mark as inactive
            await redis_client.hset(sub_key, "is_active", "false")
            return {
                "success": True,
                "status": SubscriptionStatus(
                    is_premium=False,
                    tier=None,
                    billing_period=None,
                    start_date=None,
                    end_date=None,
                    auto_renew=False,
                    days_remaining=None
                )
            }
        
        return {
            "success": True,
            "status": SubscriptionStatus(
                is_premium=True,
                tier=sub_data.get("tier", "premium"),
                billing_period=sub_data.get("billing_period", "monthly"),
                start_date=start_date.isoformat(),
                end_date=end_date.isoformat(),
                auto_renew=sub_data.get("auto_renew", "true") == "true",
                days_remaining=days_remaining
            )
        }
    
    except Exception as e:
        print(f"Error getting subscription status for {current_user['username']}: {e}")
        return {
            "success": True,
            "status": SubscriptionStatus(
                is_premium=False,
                tier=None,
                billing_period=None,
                start_date=None,
                end_date=None,
                auto_renew=False,
                days_remaining=None
            )
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/status/{username}")
async def get_user_subscription_status(
    username: str,
    current_user: dict = Depends(require_inews_role("super_admin"))
):
    """Get any user's subscription status (admins only)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        sub_key = f"inews:subscription:{username}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if not sub_data or sub_data.get("is_active") != "true":
            return {
                "success": True,
                "status": SubscriptionStatus(
                    is_premium=False,
                    tier=None,
                    billing_period=None,
                    start_date=None,
                    end_date=None,
                    auto_renew=False,
                    days_remaining=None
                )
            }
        
        # Safely parse dates
        try:
            end_date = datetime.fromisoformat(sub_data["end_date"])
            start_date = datetime.fromisoformat(sub_data["start_date"])
        except (KeyError, ValueError) as e:
            print(f"Error parsing subscription dates for {username}: {e}")
            return {
                "success": True,
                "status": SubscriptionStatus(
                    is_premium=False,
                    tier=None,
                    billing_period=None,
                    start_date=None,
                    end_date=None,
                    auto_renew=False,
                    days_remaining=None
                )
            }
        
        days_remaining = (end_date - datetime.utcnow()).days
        
        # Check if expired
        if end_date <= datetime.utcnow():
            return {
                "success": True,
                "status": SubscriptionStatus(
                    is_premium=False,
                    tier=None,
                    billing_period=None,
                    start_date=None,
                    end_date=None,
                    auto_renew=False,
                    days_remaining=None
                )
            }
        
        return {
            "success": True,
            "status": SubscriptionStatus(
                is_premium=True,
                tier=sub_data.get("tier", "premium"),
                billing_period=sub_data.get("billing_period", "monthly"),
                start_date=start_date.isoformat(),
                end_date=end_date.isoformat(),
                auto_renew=sub_data.get("auto_renew", "true") == "true",
                days_remaining=days_remaining
            )
        }
    
    except Exception as e:
        print(f"Error getting subscription status for {username}: {e}")
        return {
            "success": True,
            "status": SubscriptionStatus(
                is_premium=False,
                tier=None,
                billing_period=None,
                start_date=None,
                end_date=None,
                auto_renew=False,
                days_remaining=None
            )
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.post("/subscribe")
async def subscribe_to_premium(
    request: SubscribeRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Subscribe to premium using USDx balance"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_manager = USDxCreatorBalanceManager(redis_client)
        db = NewsCreatorDatabase(redis_client)
        
        # Validate billing period
        if request.billing_period not in ["monthly", "annual"]:
            raise HTTPException(400, "Invalid billing period. Must be 'monthly' or 'annual'")
        
        # Get dynamic pricing from admin settings
        tier_config = await get_premium_tier_config()
        price = tier_config["monthly_price_usdx"] if request.billing_period == "monthly" else tier_config["annual_price_usdx"]
        days = 30 if request.billing_period == "monthly" else 365
        
        # Check existing subscription
        sub_key = f"inews:subscription:{current_user['username']}"
        existing_sub = await redis_client.hgetall(sub_key)
        
        if existing_sub and existing_sub.get("is_active") == "true":
            # Check if not expired
            try:
                end_date = datetime.fromisoformat(existing_sub["end_date"])
                if end_date > datetime.utcnow():
                    raise HTTPException(400, "You already have an active premium subscription")
            except:
                pass
        
        # Deduct from balance
        success, new_balance, tx_id, actual_deducted = await balance_manager.deduct_balance(
            user_id=current_user["username"],
            amount=price,
            description=f"Premium subscription ({request.billing_period})",
            transaction_type="subscription"
        )
        
        if not success:
            raise HTTPException(402, f"Insufficient USDx balance. Required: ${price:.2f} USDx")
        
        # Create subscription
        start_date = datetime.utcnow()
        end_date = start_date + timedelta(days=days)
        
        subscription_data = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["username"],
            "tier": "premium",
            "billing_period": request.billing_period,
            "price_paid": str(price),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "is_active": "true",
            "auto_renew": "true",
            "created_at": datetime.utcnow().isoformat(),
            "payment_method": "usdx"
        }
        
        # Save subscription
        await redis_client.hset(sub_key, mapping=subscription_data)
        
        # Save to subscription history
        history_key = f"inews:subscription_history:{current_user['username']}"
        await redis_client.lpush(
            history_key,
            f"{start_date.isoformat()}|{end_date.isoformat()}|{request.billing_period}|${price:.2f}"
        )
        
        print(f"✅ [iNEWS] {current_user['username']} subscribed to Premium ({request.billing_period}) for ${price:.2f} USDx")
        
        return {
            "success": True,
            "message": f"Successfully subscribed to Premium ({request.billing_period})!",
            "subscription": {
                "tier": "premium",
                "billing_period": request.billing_period,
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "price_paid": price,
                "new_balance": new_balance
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to subscribe: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.post("/cancel")
async def cancel_subscription(
    current_user: dict = Depends(get_current_inews_user)
):
    """Cancel premium subscription (disables auto-renewal)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        sub_key = f"inews:subscription:{current_user['username']}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if not sub_data or sub_data.get("is_active") != "true":
            raise HTTPException(404, "No active subscription found")
        
        # Disable auto-renewal (subscription continues until end_date)
        await redis_client.hset(sub_key, "auto_renew", "false")
        await redis_client.hset(sub_key, "cancelled_at", datetime.utcnow().isoformat())
        
        end_date = datetime.fromisoformat(sub_data["end_date"])
        
        print(f"✅ [iNEWS] {current_user['username']} cancelled Premium auto-renewal")
        
        return {
            "success": True,
            "message": f"Auto-renewal cancelled. Your premium benefits will continue until {end_date.strftime('%B %d, %Y')}",
            "end_date": end_date.isoformat()
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to cancel subscription: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.post("/reactivate")
async def reactivate_subscription(
    current_user: dict = Depends(get_current_inews_user)
):
    """Reactivate auto-renewal for cancelled subscription"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        sub_key = f"inews:subscription:{current_user['username']}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if not sub_data or sub_data.get("is_active") != "true":
            raise HTTPException(404, "No active subscription found")
        
        if sub_data.get("auto_renew") == "true":
            raise HTTPException(400, "Subscription is already set to auto-renew")
        
        # Re-enable auto-renewal
        await redis_client.hset(sub_key, "auto_renew", "true")
        await redis_client.hdel(sub_key, "cancelled_at")
        
        print(f"✅ [iNEWS] {current_user['username']} reactivated Premium auto-renewal")
        
        return {
            "success": True,
            "message": "Auto-renewal reactivated successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to reactivate subscription: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/history")
async def get_subscription_history(
    current_user: dict = Depends(get_current_inews_user)
):
    """Get subscription payment history"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        history_key = f"inews:subscription_history:{current_user['username']}"
        history_raw = await redis_client.lrange(history_key, 0, -1)
        
        history = []
        for item in history_raw:
            parts = item.split("|")
            if len(parts) == 4:
                history.append({
                    "start_date": parts[0],
                    "end_date": parts[1],
                    "billing_period": parts[2],
                    "amount_paid": parts[3]
                })
        
        return {
            "success": True,
            "history": history
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to get history: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()
