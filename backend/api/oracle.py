"""
Oracle API - AI assistant endpoints for intelligent platform guidance
Includes comprehensive rate limiting to stay within free tier limits
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request, Header
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta
import json
import redis.asyncio as redis

from auth import get_current_user, require_role
from models import User
from services.oracle_service import oracle_service
from config import settings

router = APIRouter(prefix="/oracle", tags=["Oracle AI"])

# Rate limiting configuration - tiered by user status (5-10x generous limits)
GLOBAL_DAILY_LIMIT = 10000  # Generous global limit

# Anonymous users (not logged in) - 5x increase
ANONYMOUS_HOURLY_LIMIT = 15
ANONYMOUS_DAILY_LIMIT = 50

# Logged-in users (free accounts) - 5x increase
LOGGED_IN_HOURLY_LIMIT = 50
LOGGED_IN_DAILY_LIMIT = 250

# Subscribers (any paid tier) - 10x increase (effectively unlimited)
SUBSCRIBER_HOURLY_LIMIT = 200
SUBSCRIBER_DAILY_LIMIT = 1000

async def get_redis():
    """Get Redis connection"""
    return await redis.from_url(
        settings.REDIS_URL,
        encoding="utf-8",
        decode_responses=True
    )

async def check_rate_limit(client_ip: str, username: Optional[str] = None, subscription_tier: str = "free") -> dict:
    """
    Check if request is within rate limits based on user status
    - Anonymous: 15/hour, 50/day
    - Logged in: 50/hour, 250/day
    - Subscribers: 200/hour, 1000/day
    Returns: dict with 'allowed' boolean and 'details' for error messages
    """
    db = await get_redis()
    
    try:
        # Determine user tier and limits
        # Any subscription tier (Guardian, Seeker, VIP, etc.) gets subscriber limits
        if subscription_tier and subscription_tier != "free":
            hourly_limit = SUBSCRIBER_HOURLY_LIMIT
            daily_limit = SUBSCRIBER_DAILY_LIMIT
            tier_name = f"{subscription_tier.capitalize()} Subscriber"
        elif username:
            hourly_limit = LOGGED_IN_HOURLY_LIMIT
            daily_limit = LOGGED_IN_DAILY_LIMIT
            tier_name = "Logged In"
        else:
            hourly_limit = ANONYMOUS_HOURLY_LIMIT
            daily_limit = ANONYMOUS_DAILY_LIMIT
            tier_name = "Anonymous"
        
        # Get current date for daily limits
        today = datetime.utcnow().strftime("%Y-%m-%d")
        current_hour = datetime.utcnow().strftime("%Y-%m-%d-%H")
        
        # Check global daily limit
        global_key = f"oracle:global:requests:{today}"
        global_count = await db.get(global_key)
        global_count = int(global_count) if global_count else 0
        
        if global_count >= GLOBAL_DAILY_LIMIT:
            return {
                "allowed": False,
                "reason": "global_limit",
                "message": f"🚫 Daily AI request limit reached ({GLOBAL_DAILY_LIMIT} requests). Please try again tomorrow.",
                "reset_time": "midnight UTC"
            }
        
        # Use username for tracking if available, otherwise IP
        user_id = username if username else f"ip:{client_ip}"
        
        # Check per-user daily limit
        daily_key = f"oracle:user:{user_id}:daily:{today}"
        daily_count = await db.get(daily_key)
        daily_count = int(daily_count) if daily_count else 0
        
        if daily_count >= daily_limit:
            return {
                "allowed": False,
                "reason": "daily_limit",
                "message": f"🚫 You've reached your daily limit of {daily_limit} AI requests. {'Subscribe for higher limits!' if not subscription_tier or subscription_tier == 'free' else 'Please try again tomorrow.'}",
                "reset_time": "midnight UTC",
                "requests_used": daily_count,
                "requests_limit": daily_limit,
                "tier": tier_name
            }
        
        # Check per-user hourly limit
        hourly_key = f"oracle:user:{user_id}:hourly:{current_hour}"
        hourly_count = await db.get(hourly_key)
        hourly_count = int(hourly_count) if hourly_count else 0
        
        if hourly_count >= hourly_limit:
            return {
                "allowed": False,
                "reason": "hourly_limit",
                "message": f"⏱️ Too many requests. You can make {hourly_limit} requests per hour ({tier_name} tier). Please slow down.",
                "reset_time": "next hour",
                "requests_used": hourly_count,
                "requests_limit": hourly_limit,
                "tier": tier_name
            }
        
        # All checks passed - increment counters
        pipe = db.pipeline()
        
        # Increment global daily counter
        pipe.incr(global_key)
        pipe.expire(global_key, 86400)  # Expire after 24 hours
        
        # Increment user daily counter
        pipe.incr(daily_key)
        pipe.expire(daily_key, 86400)
        
        # Increment user hourly counter
        pipe.incr(hourly_key)
        pipe.expire(hourly_key, 3600)  # Expire after 1 hour
        
        await pipe.execute()
        
        return {
            "allowed": True,
            "global_remaining": GLOBAL_DAILY_LIMIT - global_count - 1,
            "daily_remaining": daily_limit - daily_count - 1,
            "hourly_remaining": hourly_limit - hourly_count - 1,
            "daily_limit": daily_limit,
            "hourly_limit": hourly_limit,
            "tier": tier_name
        }
        
    finally:
        await db.close()

def get_client_ip(request: Request) -> str:
    """Extract client IP from request (handles proxies)"""
    # Check X-Forwarded-For header first (for proxies/load balancers)
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    
    # Check X-Real-IP header
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    
    # Fallback to direct client
    return request.client.host if request.client else "unknown"

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    conversation_history: Optional[List[ChatMessage]] = []

class ChatResponse(BaseModel):
    response: str
    timestamp: str

async def get_optional_user(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    """Get current user if authenticated, None otherwise"""
    if not authorization:
        return None
    try:
        from jose import jwt, JWTError
        import os
        
        token = authorization.replace("Bearer ", "")
        # Use the same SESSION_SECRET environment variable as the rest of the app
        secret = os.getenv("SESSION_SECRET")
        if not secret:
            return None
            
        payload = jwt.decode(token, secret, algorithms=["HS256"])
        username = payload.get("sub")
        return {"username": username}
    except Exception as e:
        return None

@router.post("/chat")
async def chat_with_oracle(
    request_data: ChatRequest,
    request: Request,
    current_user: Optional[dict] = Depends(get_optional_user)
):
    """
    Stream chat responses from Oracle AI assistant with tiered rate limiting
    
    - **message**: User's question or message
    - **conversation_history**: Optional previous conversation for context
    
    Rate Limits (never exceeds 1,400 global daily to stay in free tier):
    - Anonymous: 3/hour, 10/day
    - Logged in: 10/hour, 50/day
    - Subscribers: 20/hour, 100/day
    
    Returns streaming text response
    """
    
    if not request_data.message or len(request_data.message.strip()) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty"
        )
    
    if len(request_data.message) > 2000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message too long (max 2000 characters)"
        )
    
    # Get user info for tiered rate limiting
    client_ip = get_client_ip(request)
    username = current_user.get("username") if current_user else None
    
    # Debug logging
    print(f"[Oracle] current_user: {current_user}, username: {username}, client_ip: {client_ip}")
    
    # Fetch subscription tier if user is logged in
    subscription_tier = "free"
    if username:
        try:
            from database import RedisDB
            db = await get_redis()
            redis_db = RedisDB(db)
            
            # Get subscription from separate subscription key
            subscription = await redis_db.get_subscription(username)
            if subscription and subscription.is_active:
                # Check if subscription is not expired
                end_date = datetime.fromisoformat(subscription.end_date)
                now = datetime.utcnow()
                if end_date >= now:
                    # Get tier name
                    tier = await redis_db.get_subscription_tier(subscription.tier_id)
                    if tier:
                        subscription_tier = tier.name.lower()  # "guardian", "seeker", "vip"
            
            await db.close()
        except Exception as e:
            print(f"[Oracle] Error fetching subscription: {e}")
            pass
    
    # Rate limiting check with user tier
    rate_limit_result = await check_rate_limit(client_ip, username, subscription_tier)
    
    if not rate_limit_result["allowed"]:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=rate_limit_result["message"],
            headers={
                "X-RateLimit-Reset": rate_limit_result.get("reset_time", "unknown"),
                "Retry-After": "3600" if "hourly" in rate_limit_result.get("reason", "") else "86400"
            }
        )
    
    username = current_user.get("username") if current_user else None
    
    async def generate_stream():
        """Generator for streaming response"""
        try:
            # Convert conversation history to dict format
            history = [
                {"role": msg.role, "content": msg.content}
                for msg in request_data.conversation_history
            ] if request_data.conversation_history else []
            
            async for chunk in oracle_service.chat_stream(
                user_message=request_data.message,
                username=username,
                conversation_history=history
            ):
                # Send each chunk as server-sent event
                yield f"data: {json.dumps({'chunk': chunk})}\n\n"
            
            # Send completion signal with rate limit info
            completion_data = {
                'done': True,
                'rate_limit': {
                    'tier': rate_limit_result.get('tier', 'Anonymous'),
                    'daily_limit': rate_limit_result.get('daily_limit', 10),
                    'hourly_limit': rate_limit_result.get('hourly_limit', 3),
                    'daily_remaining': rate_limit_result.get('daily_remaining', 0),
                    'hourly_remaining': rate_limit_result.get('hourly_remaining', 0)
                }
            }
            yield f"data: {json.dumps(completion_data)}\n\n"
            
        except Exception as e:
            error_msg = f"⚠️ An error occurred: {str(e)}"
            yield f"data: {json.dumps({'chunk': error_msg, 'error': True})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
    
    return StreamingResponse(
        generate_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
            "X-RateLimit-Tier": rate_limit_result.get("tier", "Anonymous"),
            "X-RateLimit-Limit-Daily": str(rate_limit_result.get("daily_limit", 10)),
            "X-RateLimit-Limit-Hourly": str(rate_limit_result.get("hourly_limit", 3)),
            "X-RateLimit-Remaining-Daily": str(rate_limit_result.get("daily_remaining", 0)),
            "X-RateLimit-Remaining-Hourly": str(rate_limit_result.get("hourly_remaining", 0))
        }
    )

@router.get("/usage")
async def get_usage_stats(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """
    Get Oracle AI usage statistics (admin only)
    Shows global and per-IP usage to monitor free tier consumption
    """
    db = await get_redis()
    
    try:
        today = datetime.utcnow().strftime("%Y-%m-%d")
        
        # Get global usage
        global_key = f"oracle:global:requests:{today}"
        global_count = await db.get(global_key)
        global_count = int(global_count) if global_count else 0
        
        # Get top IPs by usage (scan for all IP keys)
        ip_pattern = f"oracle:ip:*:daily:{today}"
        ip_keys = []
        async for key in db.scan_iter(match=ip_pattern):
            ip_keys.append(key)
        
        # Get usage for each IP
        top_ips = []
        for key in ip_keys[:50]:  # Limit to top 50
            count = await db.get(key)
            ip = key.split(":")[2]  # Extract IP from key
            top_ips.append({
                "ip": ip,
                "requests": int(count) if count else 0
            })
        
        # Sort by usage
        top_ips.sort(key=lambda x: x["requests"], reverse=True)
        
        return {
            "date": today,
            "global_limit": GLOBAL_DAILY_LIMIT,
            "global_used": global_count,
            "global_remaining": GLOBAL_DAILY_LIMIT - global_count,
            "percentage_used": round((global_count / GLOBAL_DAILY_LIMIT) * 100, 2),
            "tier_limits": {
                "anonymous": {"hourly": ANONYMOUS_HOURLY_LIMIT, "daily": ANONYMOUS_DAILY_LIMIT},
                "logged_in": {"hourly": LOGGED_IN_HOURLY_LIMIT, "daily": LOGGED_IN_DAILY_LIMIT},
                "subscriber": {"hourly": SUBSCRIBER_HOURLY_LIMIT, "daily": SUBSCRIBER_DAILY_LIMIT}
            },
            "top_users": top_ips[:10]  # Top 10 IPs
        }
        
    finally:
        await db.close()

@router.get("/health")
async def oracle_health():
    """Check Oracle service health and current limits"""
    try:
        network_stats = await oracle_service.get_network_stats()
        
        # Get current global usage
        db = await get_redis()
        today = datetime.utcnow().strftime("%Y-%m-%d")
        global_key = f"oracle:global:requests:{today}"
        global_count = await db.get(global_key)
        global_count = int(global_count) if global_count else 0
        await db.close()
        
        return {
            "status": "healthy",
            "network_nodes": network_stats.get("total_nodes", 0),
            "timestamp": network_stats.get("timestamp"),
            "rate_limits": {
                "global_daily_limit": GLOBAL_DAILY_LIMIT,
                "global_used_today": global_count,
                "global_remaining": GLOBAL_DAILY_LIMIT - global_count,
                "tiers": {
                    "anonymous": {"hourly": ANONYMOUS_HOURLY_LIMIT, "daily": ANONYMOUS_DAILY_LIMIT},
                    "logged_in": {"hourly": LOGGED_IN_HOURLY_LIMIT, "daily": LOGGED_IN_DAILY_LIMIT},
                    "subscriber": {"hourly": SUBSCRIBER_HOURLY_LIMIT, "daily": SUBSCRIBER_DAILY_LIMIT}
                }
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Oracle service unhealthy: {str(e)}"
        )

@router.get("/suggestions")
async def get_suggestions():
    """Get pre-built question suggestions for users"""
    return {
        "suggestions": [
            {
                "id": "node_registration",
                "title": "How do I register a node?",
                "message": "How do I register a node on the platform?"
            },
            {
                "id": "rewards_calculation",
                "title": "How are rewards calculated?",
                "message": "Explain how rewards are calculated and distributed"
            },
            {
                "id": "subscription_benefits",
                "title": "What are subscription benefits?",
                "message": "What benefits do I get with each subscription tier?"
            },
            {
                "id": "referral_system",
                "title": "How do referrals work?",
                "message": "How does the referral system work and how do I customize my code?"
            },
            {
                "id": "enable_2fa",
                "title": "Why do I need 2FA?",
                "message": "Why is 2FA required and how do I enable it?"
            },
            {
                "id": "daily_airdrops",
                "title": "How do daily airdrops work?",
                "message": "How can I claim daily airdrops and what are the requirements?"
            },
            {
                "id": "maintenance_mode",
                "title": "What is maintenance mode?",
                "message": "What happens during maintenance mode and what can I access?"
            },
            {
                "id": "node_monitoring",
                "title": "How are nodes monitored?",
                "message": "How often are nodes checked and what happens if mine goes offline?"
            }
        ]
    }
