"""
iNEWS Notifications API
Provides endpoints for managing user notifications
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from news.auth import get_current_inews_user
from news import notifications as notif_service

router = APIRouter(prefix="/api/inews/notifications", tags=["iNEWS Notifications"])

# Response Models
class NotificationResponse(BaseModel):
    id: str
    type: str
    title: str
    message: str
    actor_username: Optional[str] = None
    actor_display_name: Optional[str] = None
    actor_avatar: Optional[str] = None
    post_id: Optional[str] = None
    post_slug: Optional[str] = None
    amount: Optional[float] = None
    metadata: Dict[str, Any] = {}
    read: bool
    created_at: str

class UnreadCountResponse(BaseModel):
    success: bool
    count: int

class NotificationsListResponse(BaseModel):
    success: bool
    notifications: List[NotificationResponse]
    total: int
    unread_count: int

class MarkReadRequest(BaseModel):
    notification_id: str

# Endpoints

@router.get("/unread-count", response_model=UnreadCountResponse)
async def get_unread_count(current_user: dict = Depends(get_current_inews_user)):
    """Get the count of unread notifications for the current user"""
    try:
        count = notif_service.get_unread_count(current_user['username'])
        return {
            "success": True,
            "count": count
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get unread count: {str(e)}"
        )

@router.get("/list", response_model=NotificationsListResponse)
async def list_notifications(
    limit: int = 50,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get all notifications for the current user"""
    try:
        username = current_user['username']
        notifications = notif_service.get_user_notifications(username, limit, offset)
        unread_count = notif_service.get_unread_count(username)
        
        return {
            "success": True,
            "notifications": notifications,
            "total": len(notifications),
            "unread_count": unread_count
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get notifications: {str(e)}"
        )

@router.post("/mark-read")
async def mark_notification_read(
    request: MarkReadRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Mark a specific notification as read"""
    try:
        username = current_user['username']
        success = notif_service.mark_as_read(username, request.notification_id)
        
        return {
            "success": success,
            "message": "Notification marked as read"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to mark notification as read: {str(e)}"
        )

@router.post("/mark-all-read")
async def mark_all_read(current_user: dict = Depends(get_current_inews_user)):
    """Mark all notifications as read"""
    try:
        username = current_user['username']
        success = notif_service.mark_all_as_read(username)
        
        return {
            "success": success,
            "message": "All notifications marked as read"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to mark all as read: {str(e)}"
        )

@router.delete("/delete/{notification_id}")
async def delete_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Delete a specific notification"""
    try:
        username = current_user['username']
        success = notif_service.delete_notification(username, notification_id)
        
        return {
            "success": success,
            "message": "Notification deleted"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete notification: {str(e)}"
        )

@router.delete("/clear-all")
async def clear_all_notifications(current_user: dict = Depends(get_current_inews_user)):
    """Clear all notifications"""
    try:
        username = current_user['username']
        success = notif_service.clear_all_notifications(username)
        
        return {
            "success": success,
            "message": "All notifications cleared"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to clear notifications: {str(e)}"
        )
