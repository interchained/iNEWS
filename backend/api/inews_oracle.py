"""
iNEWS Oracle AI API
Comprehensive market intelligence assistant with tiered rate limiting
"""
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime, timedelta
import redis.asyncio as redis

from news.auth import get_current_inews_user, get_optional_inews_user
from news.oracle_ai import oracle_ai, GEMINI_AVAILABLE, GROQ_AVAILABLE

router = APIRouter(prefix="/api/inews/oracle", tags=["iNEWS Oracle AI"])

# Tiered Rate Limits (requests per hour)
# Premium tier is activated when users have active subscriptions in Redis:
# Key: inews:subscription:{username}
# Fields: is_active (true/false), tier (subscription tier name), end_date (ISO datetime)
RATE_LIMITS = {
    "anonymous": 3,      # Not logged in
    "user": 10,         # Logged in free users
    "premium": 50,      # Premium subscribers with active subscriptions
    "admin": None       # Unlimited for admins
}

class ChatRequest(BaseModel):
    message: str
    conversation_history: Optional[List[Dict]] = []

async def get_redis():
    """Get Redis connection"""
    from config import settings
    return await redis.from_url(
        f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
        decode_responses=True
    )

async def check_user_subscription(username: str, db) -> Optional[str]:
    """
    Check if user has an active iNEWS premium subscription
    Returns: tier name if premium, None otherwise
    """
    try:
        # Check for active subscription in Redis
        sub_key = f"inews:subscription:{username}"
        sub_data = await db.hgetall(sub_key)
        
        if sub_data:
            is_active = sub_data.get("is_active", "false") == "true"
            tier = sub_data.get("tier", "")
            
            if is_active and tier:
                # Check expiration
                end_date_str = sub_data.get("end_date", "")
                if end_date_str:
                    try:
                        end_date = datetime.fromisoformat(end_date_str)
                        if end_date > datetime.utcnow():
                            return tier  # Return tier name for premium users
                    except Exception:
                        pass
        
        return None
    except Exception:
        return None

async def check_rate_limit(request: Request, user: Optional[Dict] = None) -> Dict:
    """
    Check rate limit for Oracle AI requests
    Returns: {"allowed": bool, "tier": str, "remaining": int, "message": str}
    """
    db = await get_redis()
    
    try:
        # Determine user tier
        if user:
            role = user.get("role", "user")
            username = user.get("username", "")
            
            if role == "admin":
                tier = "admin"
                limit = None
            else:
                # Check if user has premium subscription
                subscription_tier = await check_user_subscription(username, db)
                if subscription_tier:
                    tier = "premium"
                    limit = RATE_LIMITS["premium"]
                else:
                    tier = "user"
                    limit = RATE_LIMITS["user"]
        else:
            # Anonymous user
            tier = "anonymous"
            limit = RATE_LIMITS["anonymous"]
            username = f"ip:{request.client.host if request.client else 'unknown'}"
    
        # No limit for admins
        if limit is None:
            return {
                "allowed": True,
                "tier": tier,
                "remaining": "unlimited",
                "message": ""
            }
        
        # Check rate limit in Redis
        current_hour = datetime.utcnow().strftime("%Y-%m-%d-%H")
        rate_key = f"inews:oracle:ratelimit:{username}:{current_hour}"
        
        count = await db.get(rate_key)
        count = int(count) if count else 0
        
        if count >= limit:
            return {
                "allowed": False,
                "tier": tier,
                "remaining": 0,
                "message": f"🚫 Rate limit exceeded. {tier.capitalize()} users: {limit} requests/hour. "
                          f"{'Try again in an hour or log in for higher limits.' if tier == 'anonymous' else 'Try again next hour or upgrade to premium for more requests.'}"
            }
        
        # Increment counter
        await db.incr(rate_key)
        await db.expire(rate_key, 3600)  # 1 hour TTL
        
        return {
            "allowed": True,
            "tier": tier,
            "remaining": limit - count - 1,
            "message": ""
        }
    
    finally:
        await db.aclose()

# Public endpoint (anonymous + authenticated)
@router.post("/chat")
async def chat_with_oracle(
    request_body: ChatRequest,
    request: Request,
    user: Optional[dict] = Depends(get_optional_inews_user)
):
    """
    Chat with Oracle AI about crypto markets
    Rate limited by tier: Anonymous (3/hr), Logged In (10/hr), Premium (50/hr), Admin (unlimited)
    """
    if not GROQ_AVAILABLE and not GEMINI_AVAILABLE:
        raise HTTPException(503, "Oracle AI service unavailable")
    
    # User is now properly authenticated via cookie or header by get_optional_inews_user
    print(f"[Oracle Auth Debug] ✅ User authenticated via Depends: {user}")
    
    # Check rate limit
    rate_check = await check_rate_limit(request, user)
    
    if not rate_check["allowed"]:
        raise HTTPException(429, rate_check["message"])
    
    # Extract auth token for function calling (if authenticated)
    auth_token = None
    if user:
        # Get token from cookie or header for function calling
        from news.auth import extract_inews_token
        from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
        
        credentials = None
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            credentials = HTTPAuthorizationCredentials(
                scheme="Bearer",
                credentials=auth_header.replace("Bearer ", "")
            )
        
        auth_token = extract_inews_token(request, credentials)
    
    # Chat with Oracle AI (pass auth_token for function calling)
    # Note: oracle_ai.chat() returns user-friendly error messages, not exceptions
    response = await oracle_ai.chat(
        user_question=request_body.message,
        conversation_history=request_body.conversation_history,
        auth_token=auth_token
    )
    
    return {
        "success": True,
        "response": response,
        "rate_limit": {
            "tier": rate_check["tier"],
            "remaining": rate_check["remaining"],
            "limit": RATE_LIMITS.get(rate_check["tier"], "unlimited")
        },
        "capabilities": {
            "function_calling": auth_token is not None,
            "actions": ["follow", "unfollow", "search_creators", "get_profile"] if auth_token else []
        }
    }

@router.get("/status")
async def get_oracle_status(request: Request):
    """Get Oracle AI status and rate limit info"""
    
    # Try to get user
    user = None
    auth_header = request.headers.get("authorization")
    if auth_header and auth_header.startswith("Bearer "):
        try:
            token = auth_header.replace("Bearer ", "")
            from jose import jwt
            from config import settings
            
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            if payload.get("aud") == "inews":
                user = {"username": payload.get("sub"), "role": payload.get("role")}
        except Exception:
            pass
    
    rate_check = await check_rate_limit(request, user)
    
    return {
        "available": GROQ_AVAILABLE or GEMINI_AVAILABLE,
        "primary_ai": "Groq" if GROQ_AVAILABLE else "Gemini",
        "tier": rate_check["tier"],
        "rate_limit": {
            "limit": RATE_LIMITS.get(rate_check["tier"], "unlimited"),
            "remaining": rate_check["remaining"]
        },
        "capabilities": [
            "Real-time price data from 67+ exchanges",
            "Combined order book analysis",
            "Arbitrage opportunity detection",
            "VWAP calculations",
            "Market depth analysis",
            "Trading intelligence"
        ]
    }

@router.get("/suggestions")
async def get_suggestions():
    """Get pre-built question suggestions"""
    return {
        "suggestions": [
            {
                "id": "btc_price",
                "title": "What's the current BTC price?",
                "message": "What's the current Bitcoin price and how does it compare across exchanges?"
            },
            {
                "id": "arbitrage",
                "title": "Any arbitrage opportunities?",
                "message": "Show me the best arbitrage opportunities right now"
            },
            {
                "id": "orderbook",
                "title": "Analyze BTC order book",
                "message": "Analyze the current Bitcoin order book depth and spread"
            },
            {
                "id": "market_overview",
                "title": "Market overview",
                "message": "Give me an overview of the current crypto market for BTC, ETH, and BNB"
            },
            {
                "id": "vwap",
                "title": "Explain VWAP",
                "message": "What is VWAP and why does iNEWS use it instead of simple averages?"
            },
            {
                "id": "trading_strategy",
                "title": "Trading insights",
                "message": "Based on current market conditions, what should traders watch for?"
            }
        ]
    }
