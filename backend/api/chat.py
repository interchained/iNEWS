from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from jose import jwt
from config import settings
from database import RedisDB
import time

router = APIRouter(prefix="/chat", tags=["chat"])
security = HTTPBearer()

class SendMessageRequest(BaseModel):
    message: str

class ModerateUserRequest(BaseModel):
    target_username: str
    duration_minutes: Optional[int] = None

class TipRequest(BaseModel):
    recipient_username: str
    amount: float

async def get_current_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        role: str = payload.get("role")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return {"username": username, "role": role}
    except:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

async def require_admin(current_user: dict = Depends(get_current_user_from_token)):
    if current_user["role"] not in ["super_admin", "moderator"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

@router.post("/send")
async def send_message(
    request: Request,
    data: SendMessageRequest,
    current_user: dict = Depends(get_current_user_from_token)
):
    db = RedisDB(request.app.state.redis)
    username = current_user["username"]
    
    if not data.message or not data.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    
    if len(data.message) > 500:
        raise HTTPException(status_code=400, detail="Message too long (max 500 characters)")
    
    is_silenced = await db.is_user_silenced(username)
    if is_silenced:
        raise HTTPException(status_code=403, detail="You are silenced and cannot send messages")
    
    is_banned = await db.is_user_banned(username)
    if is_banned:
        raise HTTPException(status_code=403, detail="You are banned from chat")
    
    # Rate limiting: 5 second cooldown between messages (atomic operation)
    rate_limit_key = f"chat_cooldown:{username}"
    
    # Use atomic SET NX (set if not exists) to prevent race conditions
    # Returns True if key was set, False if key already existed
    cooldown_set = await request.app.state.redis.set(
        rate_limit_key, 
        str(time.time()), 
        ex=5,  # Expire in 5 seconds
        nx=True  # Only set if key doesn't exist
    )
    
    if not cooldown_set:
        # Key already exists - user is in cooldown
        ttl = await request.app.state.redis.ttl(rate_limit_key)
        remaining = max(1, ttl)  # Ensure at least 1 second shown
        raise HTTPException(
            status_code=429, 
            detail=f"Please wait {remaining} second{'s' if remaining != 1 else ''} before sending another message"
        )
    
    message_id = await db.add_chat_message(username, data.message.strip(), current_user.get("role", "operator"))
    
    return {"success": True, "message_id": message_id}

@router.get("/messages")
async def get_messages(
    request: Request,
    limit: int = 50,
    before: Optional[float] = None,
    current_user: dict = Depends(get_current_user_from_token)
):
    db = RedisDB(request.app.state.redis)
    messages = await db.get_chat_messages(limit, before_timestamp=before)
    return {"messages": messages}

@router.delete("/message/{message_id}")
async def delete_message(
    request: Request,
    message_id: str,
    current_user: dict = Depends(require_admin)
):
    db = RedisDB(request.app.state.redis)
    await db.delete_chat_message(message_id)
    return {"success": True}

@router.post("/silence")
async def silence_user(
    request: Request,
    data: ModerateUserRequest,
    current_user: dict = Depends(require_admin)
):
    db = RedisDB(request.app.state.redis)
    duration = data.duration_minutes or 60
    await db.silence_user(data.target_username, duration)
    return {"success": True, "message": f"{data.target_username} silenced for {duration} minutes"}

@router.post("/unsilence")
async def unsilence_user(
    request: Request,
    data: ModerateUserRequest,
    current_user: dict = Depends(require_admin)
):
    db = RedisDB(request.app.state.redis)
    await db.unsilence_user(data.target_username)
    return {"success": True, "message": f"{data.target_username} unsilenced"}

@router.post("/ban")
async def ban_user(
    request: Request,
    data: ModerateUserRequest,
    current_user: dict = Depends(require_admin)
):
    db = RedisDB(request.app.state.redis)
    await db.ban_user(data.target_username)
    return {"success": True, "message": f"{data.target_username} banned from chat"}

@router.post("/unban")
async def unban_user(
    request: Request,
    data: ModerateUserRequest,
    current_user: dict = Depends(require_admin)
):
    db = RedisDB(request.app.state.redis)
    await db.unban_user(data.target_username)
    return {"success": True, "message": f"{data.target_username} unbanned"}

@router.get("/moderation-status/{username}")
async def get_moderation_status(
    request: Request,
    username: str,
    current_user: dict = Depends(require_admin)
):
    db = RedisDB(request.app.state.redis)
    is_silenced = await db.is_user_silenced(username)
    is_banned = await db.is_user_banned(username)
    
    return {
        "username": username,
        "is_silenced": is_silenced,
        "is_banned": is_banned
    }

@router.post("/tip")
async def tip_user(
    request: Request,
    data: TipRequest,
    current_user: dict = Depends(get_current_user_from_token)
):
    """Tip another user with IGP from current cycle"""
    db = RedisDB(request.app.state.redis)
    sender = current_user["username"]
    recipient_username = data.recipient_username.lower()  # Normalize to lowercase
    
    # Validate tip request
    if sender == recipient_username:
        raise HTTPException(status_code=400, detail="Cannot tip yourself")
    
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Tip amount must be positive")
    
    # Check if recipient exists
    recipient = await db.get_user(recipient_username)
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient not found")
    
    # Check if recipient has registered nodes (node operators only)
    recipient_nodes = await db.get_operator_nodes(recipient_username)
    if not recipient_nodes:
        raise HTTPException(
            status_code=400, 
            detail="Recipient must be a registered node operator to receive tips"
        )
    
    # Get sender's total IGP
    sender_nodes = await db.get_operator_nodes(sender)
    if not sender_nodes:
        raise HTTPException(status_code=400, detail="You need to register at least one node to send tips")
    
    total_points = 0.0
    for node in sender_nodes:
        IGP = await db.get_node_points(node.id)
        if IGP:
            total_points += IGP.total_points
    
    # Check if sender has enough IGP
    if total_points < data.amount:
        raise HTTPException(
            status_code=400, 
            detail=f"Insufficient balance. You have {total_points:.2f} IGP available"
        )
    
    # Perform the tip (deduct from sender, add to recipient)
    amount_per_node = data.amount / len(sender_nodes)
    
    for node in sender_nodes:
        IGP = await db.get_node_points(node.id)
        if IGP and IGP.total_points > 0:
            deduct_amount = min(amount_per_node, IGP.total_points)
            IGP.total_points -= deduct_amount
            await db.update_node_points(IGP)
    
    # Add to recipient's nodes proportionally (already validated they have nodes above)
    amount_per_recipient_node = data.amount / len(recipient_nodes)
    for node in recipient_nodes:
        IGP = await db.get_node_points(node.id)
        if IGP:
            IGP.total_points += amount_per_recipient_node
            await db.update_node_points(IGP)
    
    return {
        "success": True,
        "message": f"Tipped {data.amount:.2f} IGP to {recipient.display_name or recipient_username}"
    }
