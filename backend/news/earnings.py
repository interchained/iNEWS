"""
iNEWS Creator Earnings Engine
Calculates earnings from engagement (views, likes, comments, etc.)
Uses atomic balance operations to prevent race conditions
"""
import redis.asyncio as redis
from typing import Dict, Optional
from datetime import datetime
from .atomic_balance import USDxCreatorBalanceManager


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


# ==============================================================================
# Earnings Configuration (Admin-Configurable Rates)
# ==============================================================================

DEFAULT_EARNINGS_RATES = {
    "view": "0.01337",                    # $0.01337 per unique view
    "like": "0.03333",                    # $0.03333 per like (author earns) - DEPRECATED (free reactions)
    "like_cost": "0.01666",               # $0.01666 cost to like - DEPRECATED (free reactions)
    "dislike": "-0.01337",                # -$0.01337 penalty (used by flag system only)
    "dislike_cost": "0.01337",            # DEPRECATED (free reactions)
    "premium_emoji": "0.05000",           # $0.05 per premium emoji (author earns) - NEW
    "premium_emoji_cost": "0.02500"       # $0.025 cost for premium emoji (reactor pays) - NEW
    # 💬 COMMENTS ARE FREE - No costs, no earnings
    # 👍👎 BASIC REACTIONS ARE FREE - No costs, no earnings (prevents inflation)
    # 🔥💎⚡🚀👑 PREMIUM EMOJIS - Premium-only, costs USDx, earns USDx
}


async def get_earnings_rates() -> Dict[str, float]:
    """
    Get current earnings rates (admin-configurable)
    Returns default rates if not configured
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get rates from Redis
        rates_key = "inews:config:earnings_rates"
        rates_data = await redis_client.hgetall(rates_key)
        
        if rates_data:
            return {
                "view": float(rates_data.get("view", DEFAULT_EARNINGS_RATES["view"])),
                "like": float(rates_data.get("like", DEFAULT_EARNINGS_RATES["like"])),
                "like_cost": float(rates_data.get("like_cost", DEFAULT_EARNINGS_RATES["like_cost"])),
                "dislike": float(rates_data.get("dislike", DEFAULT_EARNINGS_RATES["dislike"])),
                "dislike_cost": float(rates_data.get("dislike_cost", DEFAULT_EARNINGS_RATES["dislike_cost"])),
                "premium_emoji": float(rates_data.get("premium_emoji", DEFAULT_EARNINGS_RATES["premium_emoji"])),
                "premium_emoji_cost": float(rates_data.get("premium_emoji_cost", DEFAULT_EARNINGS_RATES["premium_emoji_cost"]))
            }
        else:
            # No config yet, return defaults
            return {
                "view": float(DEFAULT_EARNINGS_RATES["view"]),
                "like": float(DEFAULT_EARNINGS_RATES["like"]),
                "like_cost": float(DEFAULT_EARNINGS_RATES["like_cost"]),
                "dislike": float(DEFAULT_EARNINGS_RATES["dislike"]),
                "dislike_cost": float(DEFAULT_EARNINGS_RATES["dislike_cost"]),
                "premium_emoji": float(DEFAULT_EARNINGS_RATES["premium_emoji"]),
                "premium_emoji_cost": float(DEFAULT_EARNINGS_RATES["premium_emoji_cost"])
            }
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def set_earnings_rates(rates: Dict[str, float]) -> bool:
    """
    Set earnings rates (admin only)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        rates_key = "inews:config:earnings_rates"
        rates_data = {
            "view": str(rates.get("view", DEFAULT_EARNINGS_RATES["view"])),
            "like": str(rates.get("like", DEFAULT_EARNINGS_RATES["like"])),
            "like_cost": str(rates.get("like_cost", DEFAULT_EARNINGS_RATES["like_cost"])),
            "dislike": str(rates.get("dislike", DEFAULT_EARNINGS_RATES["dislike"])),
            "dislike_cost": str(rates.get("dislike_cost", DEFAULT_EARNINGS_RATES["dislike_cost"])),
            "premium_emoji": str(rates.get("premium_emoji", DEFAULT_EARNINGS_RATES["premium_emoji"])),
            "premium_emoji_cost": str(rates.get("premium_emoji_cost", DEFAULT_EARNINGS_RATES["premium_emoji_cost"]))
        }
        
        await redis_client.hset(rates_key, mapping=rates_data)
        return True
    
    except Exception as e:
        print(f"[Earnings] Error setting rates: {e}")
        return False
    
    finally:
        if redis_client:
            await redis_client.aclose()


# ==============================================================================
# Earnings Tracking
# ==============================================================================

async def credit_view_earning(
    author_username: str,
    post_id: str,
    post_title: str
) -> tuple[bool, float]:
    """
    Credit earnings for a unique view
    Returns: (success, amount_earned)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get current rates
        rates = await get_earnings_rates()
        amount = rates["view"]
        
        if amount <= 0:
            return True, 0.0  # Views disabled
        
        # Credit earnings using atomic balance manager
        balance_manager = USDxCreatorBalanceManager(redis_client)
        success, new_balance, tx_id, actual_amount = await balance_manager.add_earnings(
            user_id=author_username,
            amount=amount,
            description=f"View on '{post_title[:50]}'",
            engagement_type="view",
            post_id=post_id,
            reference_id=post_id
        )
        
        if success:
            # Track post-level earnings with ACTUAL amount applied
            await _track_post_earnings(redis_client, post_id, "view", actual_amount)
            return True, actual_amount
        
        return False, 0.0
    
    except Exception as e:
        print(f"[Earnings] Error crediting view: {e}")
        return False, 0.0
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def credit_like_earning(
    author_username: str,
    post_id: str,
    post_title: str
) -> tuple[bool, float]:
    """
    Credit earnings for a like
    Returns: (success, amount_earned)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get current rates
        rates = await get_earnings_rates()
        amount = rates["like"]
        
        if amount <= 0:
            return True, 0.0  # Likes disabled
        
        # Credit earnings
        balance_manager = USDxCreatorBalanceManager(redis_client)
        success, new_balance, tx_id, actual_amount = await balance_manager.add_earnings(
            user_id=author_username,
            amount=amount,
            description=f"Like on '{post_title[:50]}'",
            engagement_type="like",
            post_id=post_id,
            reference_id=post_id
        )
        
        if success:
            await _track_post_earnings(redis_client, post_id, "like", actual_amount)
            return True, actual_amount
        
        return False, 0.0
    
    except Exception as e:
        print(f"[Earnings] Error crediting like: {e}")
        return False, 0.0
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def deduct_dislike_penalty(
    author_username: str,
    post_id: str,
    post_title: str
) -> tuple[bool, float]:
    """
    Deduct penalty for a dislike (negative earnings)
    Returns: (success, amount_deducted)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get current rates
        rates = await get_earnings_rates()
        penalty = abs(rates["dislike"])  # Convert to positive for deduction
        
        if penalty <= 0:
            return True, 0.0  # Dislike penalties disabled
        
        # Note: We add negative earnings, which the balance manager will handle
        balance_manager = USDxCreatorBalanceManager(redis_client)
        success, new_balance, tx_id, actual_amount = await balance_manager.add_earnings(
            user_id=author_username,
            amount=-penalty,  # Negative amount
            description=f"Dislike penalty on '{post_title[:50]}'",
            engagement_type="dislike",
            post_id=post_id,
            reference_id=post_id
        )
        
        if success:
            # actual_amount is negative, so track it directly
            await _track_post_earnings(redis_client, post_id, "dislike", actual_amount)
            return True, abs(actual_amount)
        
        return False, 0.0
    
    except Exception as e:
        print(f"[Earnings] Error deducting dislike penalty: {e}")
        return False, 0.0
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def credit_comment_earning(
    commenter_username: str,
    post_id: str,
    comment_id: str,
    post_title: str
) -> tuple[bool, float]:
    """
    Credit earnings for posting a comment
    
    ⚠️ DEPRECATED: Comments are now FREE
    This function is kept for backward compatibility but always returns (True, 0.0)
    Returns: (success, amount_earned)
    """
    # 💬 COMMENTS ARE FREE - No earnings to prevent inflation bugs
    return True, 0.0


async def credit_reply_earning(
    original_author_username: str,
    post_id: str,
    comment_id: str,
    post_title: str
) -> tuple[bool, float]:
    """
    Credit earnings to original post/comment author for receiving a reply
    
    ⚠️ DEPRECATED: Comments are now FREE
    This function is kept for backward compatibility but always returns (True, 0.0)
    Returns: (success, amount_earned)
    """
    # 💬 COMMENTS ARE FREE - No earnings to prevent inflation bugs
    return True, 0.0


# ==============================================================================
# Post-Level Earnings Tracking
# ==============================================================================

async def _track_post_earnings(
    redis_client: redis.Redis,
    post_id: str,
    engagement_type: str,
    amount: float
):
    """Track cumulative earnings per post"""
    post_earnings_key = f"inews:post:{post_id}:earnings"
    
    # Increment total earnings
    await redis_client.hincrbyfloat(post_earnings_key, "total", amount)
    
    # Increment type-specific earnings
    await redis_client.hincrbyfloat(post_earnings_key, f"from_{engagement_type}", amount)
    
    # Update last earning timestamp
    await redis_client.hset(post_earnings_key, "last_earning_at", datetime.utcnow().isoformat())


async def get_post_earnings(post_id: str) -> Dict[str, float]:
    """Get total earnings breakdown for a post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_earnings_key = f"inews:post:{post_id}:earnings"
        data = await redis_client.hgetall(post_earnings_key)
        
        return {
            "total": float(data.get("total", 0)),
            "from_view": float(data.get("from_view", 0)),
            "from_like": float(data.get("from_like", 0)),
            "from_dislike": float(data.get("from_dislike", 0)),
            "from_reply": float(data.get("from_reply", 0))
        }
    
    except Exception as e:
        print(f"[Earnings] Error getting post earnings: {e}")
        return {"total": 0, "from_view": 0, "from_like": 0, "from_dislike": 0, "from_reply": 0}
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_user_total_earnings(username: str) -> float:
    """Get user's total lifetime earnings"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        balance_key = f"inews:balance:{username}"
        total_earned = await redis_client.hget(balance_key, "total_earned")
        
        return float(total_earned) if total_earned else 0.0
    
    except Exception as e:
        print(f"[Earnings] Error getting user earnings: {e}")
        return 0.0
    
    finally:
        if redis_client:
            await redis_client.aclose()
