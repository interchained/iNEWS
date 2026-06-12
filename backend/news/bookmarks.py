"""
iNEWS Bookmarks System
Save/unsave posts for later reading
"""
import redis.asyncio as redis
from typing import List, Dict
import json
from datetime import datetime

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

async def bookmark_post(username: str, post_id: str) -> bool:
    """
    Bookmark a post for a user
    
    Args:
        username: Username of the user
        post_id: ID of the post to bookmark
    
    Returns:
        True if bookmarked, False if already bookmarked
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if post exists
        post_exists = await redis_client.exists(f"inews:blog:post:{post_id}")
        if not post_exists:
            raise ValueError(f"Post {post_id} not found")
        
        # Add to user's bookmarks sorted set (timestamp as score)
        timestamp = datetime.utcnow().timestamp()
        added = await redis_client.zadd(
            f"inews:user:{username}:bookmarks",
            {post_id: timestamp}
        )
        
        # Increment post bookmark count
        if added:
            await redis_client.hincrby(f"inews:blog:post:{post_id}", "bookmarks", 1)
        
        return added > 0
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def unbookmark_post(username: str, post_id: str) -> bool:
    """
    Remove bookmark from a post
    
    Args:
        username: Username of the user
        post_id: ID of the post to unbookmark
    
    Returns:
        True if unbookmarked, False if wasn't bookmarked
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Remove from user's bookmarks
        removed = await redis_client.zrem(
            f"inews:user:{username}:bookmarks",
            post_id
        )
        
        # Decrement post bookmark count
        if removed:
            await redis_client.hincrby(f"inews:blog:post:{post_id}", "bookmarks", -1)
        
        return removed > 0
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def is_bookmarked(username: str, post_id: str) -> bool:
    """
    Check if a user has bookmarked a post
    
    Args:
        username: Username of the user
        post_id: ID of the post
    
    Returns:
        True if bookmarked, False otherwise
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        score = await redis_client.zscore(
            f"inews:user:{username}:bookmarks",
            post_id
        )
        
        return score is not None
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_user_bookmarks(username: str, limit: int = 50, offset: int = 0) -> List[Dict]:
    """
    Get all bookmarked posts for a user (newest first)
    
    Args:
        username: Username of the user
        limit: Maximum posts to return
        offset: Offset for pagination
    
    Returns:
        List of bookmarked posts with full post data
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get bookmarked post IDs (newest first)
        post_ids = await redis_client.zrevrange(
            f"inews:user:{username}:bookmarks",
            offset,
            offset + limit - 1
        )
        
        posts = []
        for post_id in post_ids:
            post_key = f"inews:blog:post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            
            if post_data and post_data.get("status") == "published":
                # Parse tags
                post_data["tags"] = json.loads(post_data.get("tags", "[]"))
                post_data["is_bookmarked"] = True
                posts.append(post_data)
        
        return posts
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_bookmark_count(username: str) -> int:
    """
    Get total number of bookmarks for a user
    
    Args:
        username: Username of the user
    
    Returns:
        Total bookmark count
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        count = await redis_client.zcard(f"inews:user:{username}:bookmarks")
        return count or 0
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_post_bookmark_count(post_id: str) -> int:
    """
    Get number of bookmarks for a specific post
    
    Args:
        post_id: ID of the post
    
    Returns:
        Bookmark count
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_data = await redis_client.hget(f"inews:blog:post:{post_id}", "bookmarks")
        return int(post_data) if post_data else 0
    
    finally:
        if redis_client:
            await redis_client.aclose()
