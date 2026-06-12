"""
iNEWS Notifications System
Handles creation, storage, and retrieval of user notifications
"""

import redis
import json
import os
import re
from datetime import datetime
from typing import List, Dict, Optional, Set
import uuid

# Redis connection
REDIS_DB = int(os.getenv("REDIS_DB", "8"))
r = redis.Redis(host='localhost', port=6379, db=REDIS_DB, decode_responses=True)

# Notification types
class NotificationType:
    LIKE = "like"
    DISLIKE = "dislike"
    COMMENT = "comment"
    TIP = "tip"
    EARNING = "earning"
    FOLLOW = "follow"
    MENTION = "mention"

def create_notification(
    user: str,
    notification_type: str,
    title: str,
    message: str,
    actor_username: Optional[str] = None,
    actor_display_name: Optional[str] = None,
    actor_avatar: Optional[str] = None,
    post_id: Optional[str] = None,
    post_slug: Optional[str] = None,
    amount: Optional[float] = None,
    metadata: Optional[Dict] = None
) -> str:
    """Create a new notification for a user"""
    
    notification_id = str(uuid.uuid4())
    notification = {
        "id": notification_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "actor_username": actor_username,
        "actor_display_name": actor_display_name or actor_username,
        "actor_avatar": actor_avatar,
        "post_id": post_id,
        "post_slug": post_slug,
        "amount": amount,
        "metadata": metadata or {},
        "read": False,
        "created_at": datetime.now().isoformat()
    }
    
    # Store notification
    r.hset(f"inews:notification:{notification_id}", mapping={
        k: json.dumps(v) if isinstance(v, (dict, list)) else str(v) if v is not None else ""
        for k, v in notification.items()
    })
    
    # Add to user's notification list (sorted by timestamp)
    timestamp = datetime.now().timestamp()
    r.zadd(f"inews:user:{user}:notifications", {notification_id: timestamp})
    
    # Increment unread count
    r.incr(f"inews:user:{user}:unread_count")
    
    return notification_id

def get_user_notifications(user: str, limit: int = 50, offset: int = 0) -> List[Dict]:
    """Get all notifications for a user (newest first)"""
    
    # Get notification IDs from sorted set (newest first)
    notification_ids = r.zrevrange(
        f"inews:user:{user}:notifications",
        offset,
        offset + limit - 1
    )
    
    notifications = []
    for notif_id in notification_ids:
        notif_data = r.hgetall(f"inews:notification:{notif_id}")
        if notif_data:
            # Parse JSON fields
            notification = {}
            for k, v in notif_data.items():
                if k in ['metadata']:
                    try:
                        notification[k] = json.loads(v) if v else {}
                    except:
                        notification[k] = {}
                elif k in ['read']:
                    notification[k] = v.lower() == 'true'
                elif k in ['amount']:
                    try:
                        notification[k] = float(v) if v else None
                    except:
                        notification[k] = None
                else:
                    notification[k] = v if v else None
            
            notifications.append(notification)
    
    return notifications

def get_unread_count(user: str) -> int:
    """Get count of unread notifications for a user"""
    count = r.get(f"inews:user:{user}:unread_count")
    return int(count) if count else 0

def mark_as_read(user: str, notification_id: str) -> bool:
    """Mark a specific notification as read"""
    
    # Update notification
    r.hset(f"inews:notification:{notification_id}", "read", "true")
    
    # Decrement unread count (don't go below 0)
    current = get_unread_count(user)
    if current > 0:
        r.decr(f"inews:user:{user}:unread_count")
    
    return True

def mark_all_as_read(user: str) -> bool:
    """Mark all notifications as read for a user"""
    
    # Get all notification IDs
    notification_ids = r.zrange(f"inews:user:{user}:notifications", 0, -1)
    
    # Mark each as read
    for notif_id in notification_ids:
        r.hset(f"inews:notification:{notif_id}", "read", "true")
    
    # Reset unread count
    r.set(f"inews:user:{user}:unread_count", 0)
    
    return True

def delete_notification(user: str, notification_id: str) -> bool:
    """Delete a specific notification"""
    
    # Check if it's unread
    notif_data = r.hgetall(f"inews:notification:{notification_id}")
    if notif_data and notif_data.get('read', 'false').lower() == 'false':
        # Decrement unread count
        current = get_unread_count(user)
        if current > 0:
            r.decr(f"inews:user:{user}:unread_count")
    
    # Remove from user's list
    r.zrem(f"inews:user:{user}:notifications", notification_id)
    
    # Delete notification data
    r.delete(f"inews:notification:{notification_id}")
    
    return True

def clear_all_notifications(user: str) -> bool:
    """Clear all notifications for a user"""
    
    # Get all notification IDs
    notification_ids = r.zrange(f"inews:user:{user}:notifications", 0, -1)
    
    # Delete each notification
    for notif_id in notification_ids:
        r.delete(f"inews:notification:{notif_id}")
    
    # Clear the list
    r.delete(f"inews:user:{user}:notifications")
    r.set(f"inews:user:{user}:unread_count", 0)
    
    return True

def extract_mentions(text: str) -> Set[str]:
    """
    Extract all @mentions from text
    Supports both @username and @{username} formats
    Returns a set of unique usernames (without @ symbol)
    """
    # Match both @username and @{username} patterns
    # \w+ matches word characters (letters, digits, underscores)
    pattern = r'@\{(\w+)\}|@(\w+)'
    matches = re.findall(pattern, text)
    
    # Flatten the matches (each match is a tuple of groups)
    # Filter out empty strings and convert to set for uniqueness
    usernames = set()
    for match in matches:
        # match is a tuple like ('username', '') or ('', 'username')
        username = match[0] if match[0] else match[1]
        if username:
            usernames.add(username.lower())  # Store lowercase for consistency
    
    return usernames

def user_exists(username: str) -> bool:
    """Check if a user exists in the system"""
    # Check if user profile exists in Redis
    return r.exists(f"inews:user:{username.lower()}") > 0

def create_mention_notifications(
    content: str,
    actor_username: str,
    actor_display_name: Optional[str] = None,
    actor_avatar: Optional[str] = None,
    post_id: Optional[str] = None,
    post_slug: Optional[str] = None,
    comment_id: Optional[str] = None,
    post_type: str = "post",  # "post", "comment", or "wall_post"
    profile_username: Optional[str] = None  # For wall posts
) -> List[str]:
    """
    Extract mentions from content and create notifications for mentioned users
    Returns list of notification IDs created
    
    Args:
        content: The text content to scan for mentions
        actor_username: Username of the person who mentioned others
        actor_display_name: Display name of the actor
        actor_avatar: Avatar URL of the actor
        post_id: ID of the post (for blog posts or wall posts)
        post_slug: Slug of the post (for blog posts)
        comment_id: ID of the comment (if this is a comment mention)
        post_type: Type of content ("post", "comment", or "wall_post")
        profile_username: Username of profile owner (for wall posts)
    
    Returns:
        List of notification IDs created
    """
    mentioned_users = extract_mentions(content)
    notification_ids = []
    
    # Remove the actor from mentions (can't mention yourself for notification)
    mentioned_users.discard(actor_username.lower())
    
    for username in mentioned_users:
        # Only create notification if user exists
        if not user_exists(username):
            continue
        
        # Determine title and message based on type
        if post_type == "comment":
            title = f"@{actor_username} mentioned you in a comment"
            message_preview = content[:80] + ('...' if len(content) > 80 else '')
            metadata = {
                "comment_id": comment_id,
                "mention_type": "comment"
            }
        elif post_type == "wall_post":
            title = f"@{actor_username} mentioned you in a wall post"
            message_preview = content[:80] + ('...' if len(content) > 80 else '')
            metadata = {
                "wall_post_id": post_id,
                "profile_username": profile_username,
                "mention_type": "wall_post"
            }
        else:  # blog post
            title = f"@{actor_username} mentioned you in a post"
            message_preview = content[:80] + ('...' if len(content) > 80 else '')
            metadata = {
                "mention_type": "blog_post"
            }
        
        # Create notification
        notif_id = create_notification(
            user=username,
            notification_type=NotificationType.MENTION,
            title=title,
            message=message_preview,
            actor_username=actor_username,
            actor_display_name=actor_display_name,
            actor_avatar=actor_avatar,
            post_id=post_id,
            post_slug=post_slug,
            metadata=metadata
        )
        
        notification_ids.append(notif_id)
    
    return notification_ids
