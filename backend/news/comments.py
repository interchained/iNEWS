"""
iNEWS Comments System
X meets Medium: Threaded discussions with clean UX
"""
import redis.asyncio as redis
from typing import Dict, List, Optional
import json
from datetime import datetime
import uuid

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


async def create_comment(
    post_id: str,
    author: str,
    content: str,
    parent_id: Optional[str] = None
) -> Dict:
    """
    Create a new comment or reply
    Returns comment data with ID
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Generate unique comment ID
        comment_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat()
        
        # Build comment data
        comment_data = {
            "id": comment_id,
            "post_id": post_id,
            "author": author,
            "content": content,
            "parent_id": parent_id or "",
            "created_at": timestamp,
            "updated_at": timestamp,
            "deleted": "false",
            "edited": "false"
        }
        
        # Store comment
        comment_key = f"inews:comment:{comment_id}"
        await redis_client.hset(comment_key, mapping=comment_data)
        
        # Add to post's comment list (sorted by timestamp)
        post_comments_key = f"inews:post:{post_id}:comments"
        await redis_client.zadd(post_comments_key, {comment_id: datetime.utcnow().timestamp()})
        
        # If it's a reply, add to parent's replies
        if parent_id:
            parent_replies_key = f"inews:comment:{parent_id}:replies"
            await redis_client.zadd(parent_replies_key, {comment_id: datetime.utcnow().timestamp()})
        
        # Increment comment count on post
        post_key = f"inews:blog:post:{post_id}"
        await redis_client.hincrby(post_key, "comments_count", 1)
        
        # Track author's comments
        author_comments_key = f"inews:user:{author}:comments"
        await redis_client.zadd(author_comments_key, {comment_id: datetime.utcnow().timestamp()})
        
        # ✨ NEW: Extract and index hashtags from comment content
        from news.search import extract_hashtags
        hashtags = extract_hashtags(content)
        if hashtags:
            comment_timestamp = datetime.utcnow().timestamp()
            for hashtag in hashtags:
                # Add comment to hashtag's post list (using post_id so hashtag pages work)
                await redis_client.zadd(f"inews:hashtag:{hashtag}:posts", {post_id: comment_timestamp})
                
                # Track hashtag usage count
                await redis_client.incr(f"inews:hashtag:{hashtag}:count")
            
            # Store hashtags on the comment itself
            await redis_client.set(
                f"inews:comment:{comment_id}:hashtags",
                json.dumps(hashtags)
            )
        
        return comment_data
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_comment(comment_id: str) -> Optional[Dict]:
    """Get single comment by ID"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        comment_key = f"inews:comment:{comment_id}"
        comment_data = await redis_client.hgetall(comment_key)
        
        if not comment_data:
            return None
        
        return comment_data
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_post_comments(
    post_id: str,
    limit: int = 100,
    offset: int = 0
) -> List[Dict]:
    """
    Get ALL comments for a post (including nested replies)
    Returns all comments so frontend can organize threading client-side
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get comment IDs (newest first)
        post_comments_key = f"inews:post:{post_id}:comments"
        comment_ids = await redis_client.zrevrange(post_comments_key, offset, offset + limit - 1)
        
        comments = []
        for comment_id in comment_ids:
            comment = await get_comment(comment_id)
            if comment:
                # Enrich author data with profile info
                username = comment.get("author")
                if username:
                    user_key = f"inews:user:{username}"
                    user_data = await redis_client.hgetall(user_key)
                    selected_avatar = user_data.get("selected_avatar")
                    
                    comment["author"] = {
                        "username": username,
                        "display_name": user_data.get("display_name") or username,
                        "avatar_url": user_data.get("avatar_url") or "",
                        "selected_avatar": int(selected_avatar) if selected_avatar else None,
                        "role": user_data.get("role") or "user"
                    }
                
                # Count replies
                replies_key = f"inews:comment:{comment_id}:replies"
                reply_count = await redis_client.zcard(replies_key)
                comment["reply_count"] = reply_count
                
                comments.append(comment)
        
        return comments
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_comment_replies(
    comment_id: str,
    limit: int = 20,
    offset: int = 0
) -> List[Dict]:
    """
    Get all replies to a comment
    Returns oldest first (conversation flow)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get reply IDs (oldest first for natural reading)
        replies_key = f"inews:comment:{comment_id}:replies"
        reply_ids = await redis_client.zrange(replies_key, offset, offset + limit - 1)
        
        replies = []
        for reply_id in reply_ids:
            reply = await get_comment(reply_id)
            if reply and reply.get("deleted") == "false":
                # Enrich author data with profile info
                username = reply.get("author")
                if username:
                    user_key = f"inews:user:{username}"
                    user_data = await redis_client.hgetall(user_key)
                    selected_avatar = user_data.get("selected_avatar")
                    
                    reply["author"] = {
                        "username": username,
                        "display_name": user_data.get("display_name") or username,
                        "avatar_url": user_data.get("avatar_url") or "",
                        "selected_avatar": int(selected_avatar) if selected_avatar else None,
                        "role": user_data.get("role") or "user"
                    }
                
                # Count nested replies
                nested_replies_key = f"inews:comment:{reply_id}:replies"
                nested_count = await redis_client.zcard(nested_replies_key)
                reply["reply_count"] = nested_count
                
                replies.append(reply)
        
        return replies
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def update_comment(comment_id: str, content: str, author: str) -> bool:
    """
    Update comment content (author only)
    Returns True if successful
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        comment_key = f"inews:comment:{comment_id}"
        comment_data = await redis_client.hgetall(comment_key)
        
        if not comment_data:
            return False
        
        # Verify author
        if comment_data.get("author") != author:
            return False
        
        # Update content and mark as edited
        await redis_client.hset(comment_key, "content", content)
        await redis_client.hset(comment_key, "edited", "true")
        await redis_client.hset(comment_key, "updated_at", datetime.utcnow().isoformat())
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def delete_comment(comment_id: str, author: str, is_admin: bool = False) -> bool:
    """
    Soft-delete comment (author or admin)
    Returns True if successful
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        comment_key = f"inews:comment:{comment_id}"
        comment_data = await redis_client.hgetall(comment_key)
        
        if not comment_data:
            return False
        
        # Verify author or admin
        if comment_data.get("author") != author and not is_admin:
            return False
        
        # Soft delete (preserve for moderation)
        await redis_client.hset(comment_key, "deleted", "true")
        await redis_client.hset(comment_key, "updated_at", datetime.utcnow().isoformat())
        
        # Decrement comment count on post
        post_id = comment_data.get("post_id")
        if post_id:
            post_key = f"inews:blog:post:{post_id}"
            await redis_client.hincrby(post_key, "comments_count", -1)
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_comment_count(post_id: str) -> int:
    """Get total comment count for a post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_comments_key = f"inews:post:{post_id}:comments"
        count = await redis_client.zcard(post_comments_key)
        
        return count
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_user_comment_count(username: str) -> int:
    """Get total comment count for a user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        author_comments_key = f"inews:user:{username}:comments"
        count = await redis_client.zcard(author_comments_key)
        
        return count
    
    finally:
        if redis_client:
            await redis_client.aclose()


# ==============================================================================
# Admin Moderation Functions
# ==============================================================================

async def flag_comment(
    comment_id: str,
    moderator: str,
    reason: str
) -> bool:
    """
    Flag comment for moderation review
    Returns True if successful
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        comment_key = f"inews:comment:{comment_id}"
        comment_data = await redis_client.hgetall(comment_key)
        
        if not comment_data:
            return False
        
        # Add moderation fields
        await redis_client.hset(comment_key, "flagged", "true")
        await redis_client.hset(comment_key, "flag_reason", reason)
        await redis_client.hset(comment_key, "flagged_by", moderator)
        await redis_client.hset(comment_key, "flagged_at", datetime.utcnow().isoformat())
        
        # Add to flagged comments list
        flagged_key = "inews:comments:flagged"
        await redis_client.zadd(flagged_key, {comment_id: datetime.utcnow().timestamp()})
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def unflag_comment(comment_id: str) -> bool:
    """
    Remove flag from comment
    Returns True if successful
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        comment_key = f"inews:comment:{comment_id}"
        comment_data = await redis_client.hgetall(comment_key)
        
        if not comment_data:
            return False
        
        # Remove moderation fields
        await redis_client.hset(comment_key, "flagged", "false")
        await redis_client.hdel(comment_key, "flag_reason", "flagged_by", "flagged_at")
        
        # Remove from flagged list
        flagged_key = "inews:comments:flagged"
        await redis_client.zrem(flagged_key, comment_id)
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def restore_comment(comment_id: str, moderator: str) -> bool:
    """
    Restore a deleted comment (admin only)
    Returns True if successful
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        comment_key = f"inews:comment:{comment_id}"
        comment_data = await redis_client.hgetall(comment_key)
        
        if not comment_data:
            return False
        
        # Only restore if actually deleted (prevent count inflation)
        was_deleted = comment_data.get("deleted") == "true"
        if not was_deleted:
            return False  # Already active, nothing to do
        
        # Restore comment
        await redis_client.hset(comment_key, "deleted", "false")
        await redis_client.hset(comment_key, "restored_by", moderator)
        await redis_client.hset(comment_key, "restored_at", datetime.utcnow().isoformat())
        
        # Increment comment count on post ONLY if was deleted
        post_id = comment_data.get("post_id")
        if post_id:
            post_key = f"inews:blog:post:{post_id}"
            await redis_client.hincrby(post_key, "comments_count", 1)
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_all_comments(
    limit: int = 50,
    offset: int = 0,
    filter_type: str = "all"
) -> List[Dict]:
    """
    Get all comments across all posts (admin only)
    filter_type: all, flagged, deleted, active
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        all_comments = []
        
        if filter_type == "flagged":
            # Get flagged comments (already sorted)
            flagged_key = "inews:comments:flagged"
            comment_ids = await redis_client.zrevrange(flagged_key, 0, -1)  # Get all first
        else:
            # Get all comments by scanning
            cursor = 0
            comment_ids = []
            while True:
                cursor, keys = await redis_client.scan(
                    cursor=cursor,
                    match="inews:comment:*",
                    count=100
                )
                for key in keys:
                    if ":replies" not in key:
                        comment_id = key.split(":")[-1]
                        comment_ids.append(comment_id)
                
                if cursor == 0:
                    break
        
        # Fetch comment data and apply filters
        for comment_id in comment_ids:
            comment = await get_comment(comment_id)
            if comment:
                deleted = comment.get("deleted") == "true"
                flagged = comment.get("flagged") == "true"
                
                # Apply filter
                if filter_type == "deleted" and not deleted:
                    continue
                elif filter_type == "active" and deleted:
                    continue
                elif filter_type == "flagged" and not flagged:
                    continue
                
                # Add post title for context
                post_id = comment.get("post_id")
                if post_id:
                    from .blog import get_blog_post
                    post = await get_blog_post(post_id)
                    if post:
                        comment["post_title"] = post.get("title", "Unknown")
                
                all_comments.append(comment)
        
        # Sort all comments by timestamp (newest first)
        all_comments.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        
        # Apply pagination AFTER sorting
        return all_comments[offset:offset + limit]
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_moderation_stats() -> Dict:
    """Get moderation statistics"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Count flagged comments
        flagged_key = "inews:comments:flagged"
        flagged_count = await redis_client.zcard(flagged_key)
        
        # Count all comments (scan-based, expensive)
        total_count = 0
        deleted_count = 0
        active_count = 0
        
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor=cursor,
                match="inews:comment:*",
                count=100
            )
            for key in keys:
                if ":replies" not in key:
                    total_count += 1
                    comment_data = await redis_client.hgetall(key)
                    if comment_data.get("deleted") == "true":
                        deleted_count += 1
                    else:
                        active_count += 1
            
            if cursor == 0:
                break
        
        return {
            "total": total_count,
            "active": active_count,
            "deleted": deleted_count,
            "flagged": flagged_count
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()
