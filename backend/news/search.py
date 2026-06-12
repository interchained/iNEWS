"""
iNEWS Search System
Global search across posts, users, and hashtags
"""
import redis.asyncio as redis
from typing import List, Dict, Optional, Set
import re
import json
from datetime import datetime, timedelta

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

def extract_hashtags(text: str) -> List[str]:
    """
    Extract hashtags from text
    Returns lowercase hashtags without # symbol
    Example: "#Bitcoin and #Crypto" -> ["bitcoin", "crypto"]
    """
    # Match #word (letters, numbers, underscore) but not just numbers
    pattern = r'#([a-zA-Z][a-zA-Z0-9_]*)'
    matches = re.findall(pattern, text)
    # Return unique lowercase hashtags
    return list(set([match.lower() for match in matches]))

async def index_post_hashtags(post_id: str, title: str, content: str):
    """
    Extract and index hashtags from post title and content
    Stores in Redis for fast hashtag lookups
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Extract hashtags from both title and content
        all_hashtags = extract_hashtags(f"{title} {content}")
        
        if not all_hashtags:
            return []
        
        timestamp = datetime.utcnow().timestamp()
        
        # Index each hashtag
        for hashtag in all_hashtags:
            # Add post to hashtag's post list (sorted by timestamp)
            await redis_client.zadd(f"inews:hashtag:{hashtag}:posts", {post_id: timestamp})
            
            # Track hashtag usage count
            await redis_client.incr(f"inews:hashtag:{hashtag}:count")
        
        # Store hashtags on the post itself
        await redis_client.set(
            f"inews:post:{post_id}:hashtags",
            json.dumps(all_hashtags)
        )
        
        return all_hashtags
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_post_hashtags(post_id: str) -> List[str]:
    """Get hashtags for a specific post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        data = await redis_client.get(f"inews:post:{post_id}:hashtags")
        return json.loads(data) if data else []
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def search_posts_by_hashtag(hashtag: str, limit: int = 50, offset: int = 0) -> List[str]:
    """
    Get posts containing a specific hashtag
    Returns list of post IDs sorted by newest first
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Normalize hashtag (remove # if present, lowercase)
        clean_hashtag = hashtag.lstrip('#').lower()
        
        # Get post IDs from sorted set (newest first)
        post_ids = await redis_client.zrevrange(
            f"inews:hashtag:{clean_hashtag}:posts",
            offset,
            offset + limit - 1
        )
        
        return post_ids
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_trending_hashtags(limit: int = 20) -> List[Dict]:
    """
    Get trending hashtags sorted by usage count
    Returns list of {hashtag, count}
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all hashtag count keys
        cursor = 0
        hashtags = []
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:hashtag:*:count",
                count=100
            )
            
            for key in keys:
                # Extract hashtag name from key
                hashtag = key.replace("inews:hashtag:", "").replace(":count", "")
                count = await redis_client.get(key)
                
                if count:
                    hashtags.append({
                        "hashtag": hashtag,
                        "count": int(count)
                    })
            
            if cursor == 0:
                break
        
        # Sort by count descending
        hashtags.sort(key=lambda x: x["count"], reverse=True)
        
        return hashtags[:limit]
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def search_posts(query: str, limit: int = 50) -> List[Dict]:
    """
    Search posts by title or content
    Basic text matching (case-insensitive)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all published posts
        post_ids = await redis_client.zrevrange("inews:blog:posts:published", 0, -1)
        
        results = []
        query_lower = query.lower()
        
        for post_id in post_ids:
            # Get post data
            post_key = f"inews:blog:post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            
            if not post_data:
                continue
            
            # Check if query matches title or content
            title = post_data.get("title", "").lower()
            content = post_data.get("content", "").lower()
            author = post_data.get("author", "").lower()
            
            if query_lower in title or query_lower in content or query_lower in author:
                # Parse tags
                post_data["tags"] = json.loads(post_data.get("tags", "[]"))
                results.append(post_data)
            
            if len(results) >= limit:
                break
        
        return results
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def search_users(query: str, limit: int = 50) -> List[Dict]:
    """
    Search users by username or display name
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all user keys
        cursor = 0
        results = []
        seen_usernames = set()  # Track seen usernames to prevent duplicates
        query_lower = query.lower()
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                # Skip transaction keys and other non-user keys
                # Only process keys with exactly 3 parts: inews:user:username
                if key.count(':') != 2:
                    continue
                
                try:
                    user_data = await redis_client.hgetall(key)
                except Exception:
                    # Skip corrupted/wrong-type keys
                    continue
                
                if not user_data:
                    continue
                
                username = user_data.get("username", "").lower()
                display_name = user_data.get("display_name", "").lower()
                bio = user_data.get("bio", "").lower()
                
                # Skip duplicates (case-insensitive)
                if username in seen_usernames:
                    continue
                
                if query_lower in username or query_lower in display_name or query_lower in bio:
                    results.append(user_data)
                    seen_usernames.add(username)
                
                if len(results) >= limit:
                    break
            
            if cursor == 0 or len(results) >= limit:
                break
        
        return results[:limit]
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def search_threads(query: str, limit: int = 50) -> List[Dict]:
    """Search threads by name, description"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all thread keys
        cursor = 0
        results = []
        query_lower = query.lower()
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:thread:*",
                count=100
            )
            
            for key in keys:
                # Skip metadata keys
                if ":members:" in key or ":post_count" in key or ":moderators:" in key:
                    continue
                
                try:
                    thread_data = await redis_client.hgetall(key)
                except Exception:
                    # Skip corrupted/wrong-type keys
                    continue
                
                if not thread_data:
                    continue
                
                name = thread_data.get("name", "").lower()
                description = thread_data.get("description", "").lower()
                
                if query_lower in name or query_lower in description:
                    results.append(thread_data)
                
                if len(results) >= limit:
                    break
            
            if cursor == 0 or len(results) >= limit:
                break
        
        return results[:limit]
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def search_comments(query: str, limit: int = 50) -> List[Dict]:
    """Search comments by content and enrich with post data"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all comment keys
        cursor = 0
        results = []
        query_lower = query.lower()
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:comment:*",
                count=100
            )
            
            for key in keys:
                try:
                    comment_data = await redis_client.hgetall(key)
                except Exception:
                    # Skip corrupted/wrong-type keys
                    continue
                
                if not comment_data:
                    continue
                
                content = comment_data.get("content", "").lower()
                author = comment_data.get("author", "").lower()
                
                if query_lower in content or query_lower in author:
                    # Enrich with post data
                    post_id = comment_data.get("post_id")
                    if post_id:
                        try:
                            post_data = await redis_client.hgetall(f"inews:blog:post:{post_id}")
                            if post_data:
                                comment_data["post_title"] = post_data.get("title", "")
                                comment_data["post_slug"] = post_data.get("slug", "")
                        except Exception:
                            # If post data unavailable, continue anyway
                            pass
                    
                    results.append(comment_data)
                
                if len(results) >= limit:
                    break
            
            if cursor == 0 or len(results) >= limit:
                break
        
        return results[:limit]
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_posts_by_category(category: str, limit: int = 50) -> List[Dict]:
    """Get all posts in a specific category"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get post IDs from category sorted set (newest first)
        post_ids = await redis_client.zrevrange(
            f"inews:blog:category:{category}",
            0,
            limit - 1
        )
        
        posts = []
        for post_id in post_ids:
            post_key = f"inews:blog:post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            
            if post_data and post_data.get("status") == "published":
                post_data["tags"] = json.loads(post_data.get("tags", "[]"))
                posts.append(post_data)
        
        return posts
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_all_categories() -> List[Dict]:
    """Get all categories with post counts"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all category keys
        cursor = 0
        categories = []
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:blog:category:*",
                count=100
            )
            
            for key in keys:
                # Extract category name from key
                category = key.replace("inews:blog:category:", "")
                
                # Get post count for this category
                count = await redis_client.zcard(key)
                
                if count > 0:
                    categories.append({
                        "category": category,
                        "count": count
                    })
            
            if cursor == 0:
                break
        
        # Sort by count descending
        categories.sort(key=lambda x: x["count"], reverse=True)
        
        return categories
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def global_search(query: str, search_type: str = "all", limit: int = 20, category: Optional[str] = None) -> Dict:
    """
    Global search across posts, users, hashtags, threads, comments, and categories
    
    Args:
        query: Search query string
        search_type: "all", "posts", "users", "hashtags", "threads", "comments", "categories"
        limit: Max results per category
        category: Optional category filter for posts
    
    Returns:
        {
            "posts": [...],
            "users": [...],
            "hashtags": [...],
            "threads": [...],
            "comments": [...],
            "categories": [...]
        }
    """
    results = {
        "posts": [],
        "users": [],
        "hashtags": [],
        "threads": [],
        "comments": [],
        "categories": []
    }
    
    # Check if query is a hashtag
    is_hashtag = query.startswith("#")
    
    if search_type in ["all", "posts"]:
        if is_hashtag:
            # Search by hashtag
            post_ids = await search_posts_by_hashtag(query, limit=limit)
            # Get post details
            redis_client = None
            try:
                redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
                for post_id in post_ids:
                    post_key = f"inews:blog:post:{post_id}"
                    post_data = await redis_client.hgetall(post_key)
                    if post_data and post_data.get("status") == "published":
                        post_data["tags"] = json.loads(post_data.get("tags", "[]"))
                        results["posts"].append(post_data)
            finally:
                if redis_client:
                    await redis_client.aclose()
        else:
            # Text search
            results["posts"] = await search_posts(query, limit=limit)
    
    if search_type in ["all", "users"]:
        results["users"] = await search_users(query, limit=limit)
    
    if search_type in ["all", "hashtags"]:
        # Get trending hashtags that match query
        all_hashtags = await get_trending_hashtags(limit=100)
        query_lower = query.lstrip('#').lower()
        results["hashtags"] = [
            h for h in all_hashtags
            if query_lower in h["hashtag"]
        ][:limit]
    
    if search_type in ["all", "threads"]:
        results["threads"] = await search_threads(query, limit=limit)
    
    if search_type in ["all", "comments"]:
        results["comments"] = await search_comments(query, limit=limit)
    
    if search_type in ["all", "categories"]:
        # Get all categories
        all_categories = await get_all_categories()
        query_lower = query.lower()
        results["categories"] = [
            c for c in all_categories
            if query_lower in c["category"].lower()
        ][:limit]
    
    # Apply category filter to posts if specified
    if category and results["posts"]:
        results["posts"] = [
            p for p in results["posts"]
            if p.get("category", "").lower() == category.lower()
        ]
    
    return results

async def get_trending_posts(limit: int = 50, hours: int = 24) -> List[Dict]:
    """
    Get trending posts based on engagement velocity
    
    Algorithm:
    - Calculate engagement score: (likes + comments * 2) / hours_since_published
    - Only consider posts from last N hours
    - Sort by engagement velocity (descending)
    
    Args:
        limit: Maximum posts to return
        hours: Time window to consider (default 24 hours)
    
    Returns:
        List of trending posts with engagement scores
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Calculate cutoff timestamp
        cutoff_time = datetime.utcnow() - timedelta(hours=hours)
        cutoff_timestamp = cutoff_time.timestamp()
        
        # Get all posts from timeline (newest first)
        cursor = 0
        trending_posts = []
        now = datetime.utcnow().timestamp()
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:blog:post:*",
                count=100
            )
            
            for key in keys:
                post_data = await redis_client.hgetall(key)
                
                if not post_data or post_data.get("status") != "published":
                    continue
                
                # Parse created_at timestamp
                created_at_str = post_data.get("created_at", "")
                try:
                    created_at = datetime.fromisoformat(created_at_str.replace('Z', '+00:00'))
                    created_timestamp = created_at.timestamp()
                except:
                    continue
                
                # Skip posts older than cutoff
                if created_timestamp < cutoff_timestamp:
                    continue
                
                # Calculate hours since published
                hours_since = max((now - created_timestamp) / 3600, 0.1)  # Avoid division by zero
                
                # Get engagement metrics
                likes = int(post_data.get("likes", 0))
                comments_count = int(post_data.get("comments_count", 0))
                views = int(post_data.get("views", 0))
                
                # Calculate engagement velocity
                # Formula: (likes + comments*2) / hours_since_published
                # Comments weighted 2x because they're more valuable
                engagement_score = (likes + (comments_count * 2)) / hours_since
                
                # Add view factor (bonus for views)
                view_bonus = min(views / 1000, 5)  # Cap at 5 bonus points
                total_score = engagement_score + view_bonus
                
                # Parse tags
                post_data["tags"] = json.loads(post_data.get("tags", "[]"))
                post_data["engagement_score"] = round(total_score, 2)
                post_data["engagement_velocity"] = round(engagement_score, 2)
                
                trending_posts.append(post_data)
            
            if cursor == 0:
                break
        
        # Sort by engagement score (descending)
        trending_posts.sort(key=lambda x: x.get("engagement_score", 0), reverse=True)
        
        return trending_posts[:limit]
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_latest_posts(limit: int = 50) -> List[Dict]:
    """
    Get latest published posts (newest first)
    Simple chronological sort
    
    Args:
        limit: Maximum posts to return
    
    Returns:
        List of latest posts
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get posts from timeline sorted set (newest first)
        post_ids = await redis_client.zrevrange(
            "inews:blog:timeline",
            0,
            limit - 1
        )
        
        posts = []
        for post_id in post_ids:
            post_key = f"inews:blog:post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            
            if post_data and post_data.get("status") == "published":
                post_data["tags"] = json.loads(post_data.get("tags", "[]"))
                posts.append(post_data)
        
        return posts
    
    finally:
        if redis_client:
            await redis_client.aclose()
