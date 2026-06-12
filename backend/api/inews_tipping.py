"""
iNEWS Tipping System API
Send USDx tips to creators on their profiles and posts
Uses atomic balance operations to prevent race conditions
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import redis.asyncio as redis
from datetime import datetime

from news.auth import get_current_inews_user
from news.atomic_balance import USDxCreatorBalanceManager
from news.blog import get_blog_post


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


router = APIRouter(prefix="/inews/tips", tags=["iNEWS Tipping"])


class SendTipRequest(BaseModel):
    recipient_username: str
    amount: float
    message: Optional[str] = ""
    post_id: Optional[str] = None  # If tipping on a specific post


class TipResponse(BaseModel):
    success: bool
    message: str
    tip_id: Optional[str] = None
    new_balance: Optional[float] = None


@router.post("/send", response_model=TipResponse)
async def send_tip(
    request: SendTipRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Send a USDx tip to another creator
    Atomically debits sender and credits recipient
    """
    sender_username = current_user["username"]
    redis_client = None
    
    try:
        # Validation
        if request.amount <= 0:
            raise HTTPException(400, "Tip amount must be greater than 0")
        
        if request.amount > 1000:
            raise HTTPException(400, "Maximum tip amount is $1000")
        
        if sender_username == request.recipient_username:
            raise HTTPException(400, "Cannot tip yourself")
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        # Check sender has sufficient balance
        sender_balance = await balance_manager.get_balance(sender_username)
        
        if sender_balance < request.amount:
            raise HTTPException(
                400, 
                f"Insufficient balance. You have ${sender_balance:.2f}, need ${request.amount:.2f}"
            )
        
        # Verify recipient exists
        recipient_key = f"inews:user:{request.recipient_username}"
        recipient_exists = await redis_client.exists(recipient_key)
        
        if not recipient_exists:
            raise HTTPException(404, "Recipient not found")
        
        # If tipping on a post, verify post exists and belongs to recipient
        if request.post_id:
            post = await get_blog_post(request.post_id)
            if not post:
                raise HTTPException(404, "Post not found")
            
            if post.get("author") != request.recipient_username:
                raise HTTPException(
                    400, 
                    f"Post does not belong to {request.recipient_username}"
                )
        
        # Debit sender atomically
        debit_success, new_sender_balance, debit_tx_id = await balance_manager.deduct_tip(
            user_id=sender_username,
            amount=request.amount,
            description=f"Tip to @{request.recipient_username}" + (f" on post" if request.post_id else ""),
            reference_id=request.post_id or request.recipient_username
        )
        
        if not debit_success:
            raise HTTPException(500, "Failed to send tip. Please try again.")
        
        # Credit recipient atomically
        credit_success, new_recipient_balance, credit_tx_id = await balance_manager.add_tip(
            user_id=request.recipient_username,
            amount=request.amount,
            description=f"Tip from @{sender_username}" + (f" on post" if request.post_id else ""),
            reference_id=sender_username
        )
        
        if not credit_success:
            # Refund sender if credit failed
            await balance_manager.add_tip(
                user_id=sender_username,
                amount=request.amount,
                description=f"Refund: Failed tip to @{request.recipient_username}",
                reference_id=debit_tx_id
            )
            raise HTTPException(500, "Failed to send tip. Amount refunded.")
        
        # Create tip record
        tip_id = credit_tx_id
        tip_key = f"inews:tip:{tip_id}"
        tip_data = {
            "id": tip_id,
            "sender": sender_username,
            "recipient": request.recipient_username,
            "amount": str(request.amount),
            "message": request.message or "",
            "post_id": request.post_id or "",
            "created_at": datetime.utcnow().isoformat(),
            "sender_tx_id": debit_tx_id,
            "recipient_tx_id": credit_tx_id
        }
        
        await redis_client.hset(tip_key, mapping=tip_data)
        
        # Add to sender's sent tips list
        sender_tips_key = f"inews:user:{sender_username}:tips:sent"
        await redis_client.zadd(
            sender_tips_key,
            {tip_id: datetime.utcnow().timestamp()}
        )
        
        # Add to recipient's received tips list
        recipient_tips_key = f"inews:user:{request.recipient_username}:tips:received"
        await redis_client.zadd(
            recipient_tips_key,
            {tip_id: datetime.utcnow().timestamp()}
        )
        
        # If tipping on a post, add to post's tips list
        if request.post_id:
            post_tips_key = f"inews:post:{request.post_id}:tips"
            await redis_client.zadd(
                post_tips_key,
                {tip_id: datetime.utcnow().timestamp()}
            )
        
        # Create notification for recipient
        from news.notifications import create_notification, NotificationType
        from news.profiles import CreatorProfileManager
        
        # Get sender profile for notification
        profile_manager = CreatorProfileManager(redis_client)
        sender_profile_obj = await profile_manager.get_profile(sender_username)
        sender_profile = {
            "display_name": sender_profile_obj.display_name if sender_profile_obj else sender_username,
            "avatar_url": sender_profile_obj.avatar_url if sender_profile_obj else None
        } if sender_profile_obj else {}
        
        # Get post details if tipping on a post
        post_slug = None
        if request.post_id:
            post = await get_blog_post(request.post_id)
            if post:
                post_slug = post.get("slug")
        
        create_notification(
            user=request.recipient_username,
            notification_type=NotificationType.TIP,
            title=f"{sender_username} sent you a tip!",
            message=request.message or f"You received ${request.amount:.2f} USDx",
            actor_username=sender_username,
            actor_display_name=sender_profile.get("display_name") if sender_profile else None,
            actor_avatar=sender_profile.get("avatar_url") if sender_profile else None,
            post_id=request.post_id,
            post_slug=post_slug,
            amount=request.amount,
            metadata={"tip_id": tip_id}
        )
        
        return TipResponse(
            success=True,
            message=f"Successfully sent ${request.amount:.2f} to @{request.recipient_username}!",
            tip_id=tip_id,
            new_balance=new_sender_balance
        )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Tipping] Error sending tip: {e}")
        raise HTTPException(500, f"Failed to send tip: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/received")
async def get_received_tips(
    limit: int = 20,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get tips received by current user"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get received tips
        tips_key = f"inews:user:{username}:tips:received"
        tip_ids = await redis_client.zrevrange(tips_key, offset, offset + limit - 1)
        
        tips = []
        for tip_id in tip_ids:
            tip_key = f"inews:tip:{tip_id}"
            tip_data = await redis_client.hgetall(tip_key)
            
            if tip_data:
                tips.append({
                    "id": tip_data.get("id", ""),
                    "sender": tip_data.get("sender", ""),
                    "amount": float(tip_data.get("amount", 0)),
                    "message": tip_data.get("message", ""),
                    "post_id": tip_data.get("post_id", ""),
                    "created_at": tip_data.get("created_at", "")
                })
        
        return {
            "success": True,
            "tips": tips,
            "count": len(tips)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch tips: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/sent")
async def get_sent_tips(
    limit: int = 20,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get tips sent by current user"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get sent tips
        tips_key = f"inews:user:{username}:tips:sent"
        tip_ids = await redis_client.zrevrange(tips_key, offset, offset + limit - 1)
        
        tips = []
        for tip_id in tip_ids:
            tip_key = f"inews:tip:{tip_id}"
            tip_data = await redis_client.hgetall(tip_key)
            
            if tip_data:
                tips.append({
                    "id": tip_data.get("id", ""),
                    "recipient": tip_data.get("recipient", ""),
                    "amount": float(tip_data.get("amount", 0)),
                    "message": tip_data.get("message", ""),
                    "post_id": tip_data.get("post_id", ""),
                    "created_at": tip_data.get("created_at", "")
                })
        
        return {
            "success": True,
            "tips": tips,
            "count": len(tips)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch tips: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/post/{post_id}")
async def get_post_tips(post_id: str, limit: int = 10):
    """Get tips for a specific post (public)"""
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get post tips
        tips_key = f"inews:post:{post_id}:tips"
        tip_ids = await redis_client.zrevrange(tips_key, 0, limit - 1)
        
        tips = []
        total_tips = 0.0
        
        for tip_id in tip_ids:
            tip_key = f"inews:tip:{tip_id}"
            tip_data = await redis_client.hgetall(tip_key)
            
            if tip_data:
                amount = float(tip_data.get("amount", 0))
                total_tips += amount
                
                tips.append({
                    "id": tip_data.get("id", ""),
                    "sender": tip_data.get("sender", ""),
                    "amount": amount,
                    "message": tip_data.get("message", ""),
                    "created_at": tip_data.get("created_at", "")
                })
        
        return {
            "success": True,
            "tips": tips,
            "total_tips": round(total_tips, 2),
            "tip_count": len(tips)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch post tips: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/stats")
async def get_tip_stats(current_user: dict = Depends(get_current_inews_user)):
    """Get tipping statistics for current user"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all received tips
        received_key = f"inews:user:{username}:tips:received"
        received_tip_ids = await redis_client.zrange(received_key, 0, -1)
        
        # Get all sent tips
        sent_key = f"inews:user:{username}:tips:sent"
        sent_tip_ids = await redis_client.zrange(sent_key, 0, -1)
        
        # Calculate totals
        total_received = 0.0
        total_sent = 0.0
        
        for tip_id in received_tip_ids:
            tip_data = await redis_client.hgetall(f"inews:tip:{tip_id}")
            if tip_data:
                total_received += float(tip_data.get("amount", 0))
        
        for tip_id in sent_tip_ids:
            tip_data = await redis_client.hgetall(f"inews:tip:{tip_id}")
            if tip_data:
                total_sent += float(tip_data.get("amount", 0))
        
        return {
            "success": True,
            "stats": {
                "total_received": round(total_received, 2),
                "total_sent": round(total_sent, 2),
                "tips_received_count": len(received_tip_ids),
                "tips_sent_count": len(sent_tip_ids)
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch tip stats: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()
