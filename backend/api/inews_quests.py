"""
iNEWS Quest API - Welcome Bonus & Gamified Onboarding Endpoints
"""
from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, ValidationError
from typing import Optional, List

from api.inews_auth import get_current_inews_user, require_inews_role
from news.quests import (
    get_quest_progress,
    complete_task,
    claim_welcome_bonus,
    get_quest_tiers,
    calculate_total_points,
    # verify_twitter_follow,  # COMMENTED OUT: Twitter verification disabled (API cost)
    verify_wallet_email,
    check_wallet_email_uniqueness,
    verify_read_article,
    verify_comment_post,
    verify_write_article,
    verify_check_market,
    verify_view_drops,
    verify_join_telegram,
    admin_reset_quest,
    WELCOME_BONUS_AMOUNT
)

router = APIRouter(prefix="/api/inews/quest", tags=["iNEWS Quest"])


# Request/Response Models
class TaskVerificationRequest(BaseModel):
    task_id: str
    twitter_handle: Optional[str] = None  # For twitter_follow task
    wallet_email: Optional[str] = None  # For wallet_email task (changed from EmailStr to allow more flexibility)
    
    class Config:
        extra = "allow"  # Allow extra fields from frontend


class ClaimBonusRequest(BaseModel):
    twitter_handle: Optional[str] = None  # Optional: for additional anti-abuse tracking


class AdminResetRequest(BaseModel):
    username: str


@router.get("/status")
async def get_quest_status(
    current_user: dict = Depends(get_current_inews_user),
    request: Request = None
):
    """
    Get current quest progress for authenticated user
    Returns tier structure, completed tasks, and bonus claim status
    Auto-initializes quest for existing users who don't have it
    """
    try:
        username = current_user["username"]
        email = current_user.get("email", "")
        
        # Get user's progress
        progress = await get_quest_progress(username)
        
        if not progress:
            # Auto-initialize quest for existing users
            # Get IP from request or use placeholder
            ip_address = request.client.host if request and request.client else "127.0.0.1"
            
            from news.quests import initialize_quest
            progress = await initialize_quest(username, email, ip_address)
            
            print(f"✅ Auto-initialized quest for existing user: {username}")
        
        # Return full quest status
        return {
            "initialized": True,
            "username": progress["username"],
            "started_at": progress["started_at"],
            "completed_tasks": progress["completed_tasks"],
            "total_points": progress["total_points"],
            "total_points_available": calculate_total_points(),
            "bonus_claimed": progress.get("bonus_claimed", False),
            "bonus_claimed_at": progress.get("bonus_claimed_at"),
            "bonus_amount": progress.get("bonus_amount", WELCOME_BONUS_AMOUNT),
            "tiers": {
                "tier_1_social": {
                    **get_quest_tiers()["tier_1_social"],
                    "completed": progress.get("tier_1_social", False)
                },
                "tier_2_engagement": {
                    **get_quest_tiers()["tier_2_engagement"],
                    "completed": progress.get("tier_2_engagement", False)
                },
                "tier_3_explore": {
                    **get_quest_tiers()["tier_3_explore"],
                    "completed": progress.get("tier_3_explore", False)
                }
            },
            "welcome_bonus": WELCOME_BONUS_AMOUNT
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get quest status: {str(e)}")


@router.post("/verify-task")
async def verify_task(
    request: TaskVerificationRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Verify and complete a quest task
    Handles special verification for Twitter and Wallet tasks
    """
    try:
        # Validate request
        if not request.task_id:
            raise HTTPException(400, "Task ID is required")
        
        username = current_user["username"]
        task_id = request.task_id
        
        # COMMENTED OUT: Twitter verification disabled (API cost prohibitive)
        # if task_id == "twitter_follow":
        #     if not request.twitter_handle:
        #         raise HTTPException(400, "Twitter handle required for this task")
        #     
        #     # Verify Twitter follows (partner accounts are configured in Redis)
        #     twitter_success, twitter_msg = await verify_twitter_follow(
        #         request.twitter_handle
        #     )
        #     
        #     if not twitter_success:
        #         raise HTTPException(400, twitter_msg)
        
        # Task-specific validation
        wallet_email_verified = None
        
        # Tier 1: Social Verification
        if task_id == "wallet_email":
            if not request.wallet_email:
                raise HTTPException(400, "Wallet email required for this task")
            
            # Check if wallet email is unique (not used by another user)
            wallet_email_unique, existing_user = await check_wallet_email_uniqueness(request.wallet_email)
            if not wallet_email_unique and existing_user != username:
                # Only block if ANOTHER user already used this wallet email
                raise HTTPException(400, f"This wallet email has already been used for quest verification by user: {existing_user}")
            
            # Wallet API endpoint
            wallet_api_url = "https://wallet.interchained.org/check_exists.php"
            
            # Verify wallet email exists on wallet.interchained.org
            wallet_success, wallet_msg = await verify_wallet_email(
                request.wallet_email,
                wallet_api_url
            )
            
            if not wallet_success:
                raise HTTPException(400, wallet_msg)
            
            # Store verified wallet email and register it ATOMICALLY to prevent duplicates
            wallet_email_verified = request.wallet_email.lower().strip()
            
            # Import Redis to register wallet email immediately
            from news.quests import get_redis_url
            import redis.asyncio as redis
            redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
            try:
                # Use SETNX (SET if Not eXists) to atomically lock the wallet email
                # Returns True if key was set, False if key already exists
                was_set = await redis_client.setnx(f"quest:wallet_email:{wallet_email_verified}", username)
                
                if not was_set:
                    # Key already exists - check if it's owned by this user
                    existing_owner = await redis_client.get(f"quest:wallet_email:{wallet_email_verified}")
                    if existing_owner != username:
                        raise HTTPException(400, f"This wallet email has already been used for quest verification by user: {existing_owner}")
                    # If owned by same user, allow (e.g., retrying the same task)
            finally:
                await redis_client.aclose()
        
        # Tier 2: Engagement Tasks
        elif task_id == "read_article":
            success, message = await verify_read_article(username)
            if not success:
                raise HTTPException(400, message)
        
        elif task_id == "comment_post":
            success, message = await verify_comment_post(username)
            if not success:
                raise HTTPException(400, message)
        
        elif task_id == "write_article":
            success, message = await verify_write_article(username)
            if not success:
                raise HTTPException(400, message)
        
        # Tier 3: Explore iNEWS Tasks
        elif task_id == "check_market":
            success, message = await verify_check_market(username)
            if not success:
                raise HTTPException(400, message)
        
        elif task_id == "view_drops":
            success, message = await verify_view_drops(username)
            if not success:
                raise HTTPException(400, message)
        
        elif task_id == "join_telegram":
            success, message = await verify_join_telegram(username)
            if not success:
                raise HTTPException(400, message)
        
        # Complete the task
        success, message, updated_progress = await complete_task(username, task_id, wallet_email_verified)
        
        if not success:
            raise HTTPException(400, message)
        
        return {
            "success": True,
            "message": message,
            "progress": {
                "completed_tasks": updated_progress["completed_tasks"],
                "total_points": updated_progress["total_points"],
                "tier_1_social": updated_progress.get("tier_1_social", False),
                "tier_2_engagement": updated_progress.get("tier_2_engagement", False),
                "tier_3_explore": updated_progress.get("tier_3_explore", False),
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Task verification failed: {str(e)}")


@router.post("/claim-bonus")
async def claim_bonus(
    request: ClaimBonusRequest,
    current_user: dict = Depends(get_current_inews_user),
    http_request: Request = None
):
    """
    Claim $20.74 USDx welcome bonus
    Requires all quest tiers completed
    Uses atomic operations with anti-abuse protection
    """
    try:
        username = current_user["username"]
        
        # Get user data
        from news.auth import get_inews_user_from_db
        user_data = await get_inews_user_from_db(username)
        
        if not user_data:
            raise HTTPException(404, "User not found")
        
        email = user_data.get("email")
        
        # Get IP address from request
        ip_address = "127.0.0.1"  # Default fallback
        if http_request:
            # Try to get real IP from headers (behind proxy)
            ip_address = (
                http_request.headers.get("x-forwarded-for", "").split(",")[0].strip() or
                http_request.headers.get("x-real-ip", "") or
                http_request.client.host if http_request.client else "127.0.0.1"
            )
        
        # Claim bonus with anti-abuse checks
        success, message = await claim_welcome_bonus(
            username,
            email,
            ip_address,
            request.twitter_handle
        )
        
        if not success:
            raise HTTPException(400, message)
        
        return {
            "success": True,
            "message": message,
            "bonus_amount": WELCOME_BONUS_AMOUNT
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Bonus claim failed: {str(e)}")


@router.get("/tiers")
async def get_tiers():
    """
    Get quest tier structure (public endpoint)
    """
    return {
        "tiers": get_quest_tiers(),
        "total_points": calculate_total_points(),
        "welcome_bonus": WELCOME_BONUS_AMOUNT
    }


@router.post("/track-visit/{page}")
async def track_page_visit(
    page: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Track page visits for quest completion
    Valid pages: market, drops, profile
    """
    try:
        username = current_user["username"]
        
        # Validate page name
        valid_pages = ["market", "drops", "profile"]
        if page not in valid_pages:
            raise HTTPException(400, f"Invalid page. Must be one of: {', '.join(valid_pages)}")
        
        # Set visit flag in Redis
        from news.quests import get_redis_url
        import redis.asyncio as redis
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        try:
            visit_key = f"quest:visit:{page}:{username}"
            await redis_client.set(visit_key, "1", ex=86400 * 365)  # 1 year expiry
            
            return {
                "success": True,
                "message": f"Page visit tracked: {page}"
            }
        finally:
            await redis_client.aclose()
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to track page visit: {str(e)}")


@router.post("/admin/reset")
async def admin_reset(
    request: AdminResetRequest,
    current_user: dict = Depends(require_inews_role("super_admin"))
):
    """
    Admin endpoint: Reset quest progress for a user
    SECURITY: Only super_admin can call this
    """
    try:
        admin_username = current_user["username"]
        target_username = request.username
        
        success, message = await admin_reset_quest(target_username, admin_username)
        
        if not success:
            raise HTTPException(400, message)
        
        return {
            "success": True,
            "message": message
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Quest reset failed: {str(e)}")
