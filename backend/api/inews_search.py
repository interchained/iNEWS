"""
iNEWS Search API
Global search across posts, users, and hashtags
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional, Literal

from news.search import (
    global_search,
    search_posts,
    search_users,
    search_posts_by_hashtag,
    get_trending_hashtags,
    get_post_hashtags,
    get_posts_by_category,
    get_all_categories,
    get_trending_posts,
    get_latest_posts
)
from news.blog import get_blog_post

router = APIRouter(prefix="/api/inews", tags=["iNEWS Search"])

@router.get("/search")
async def search(
    q: str = Query(..., min_length=1, description="Search query"),
    type: Literal["all", "posts", "users", "hashtags", "threads", "comments", "categories"] = "all",
    limit: int = Query(20, ge=1, le=100),
    category: Optional[str] = Query(None, description="Filter posts by category")
):
    """
    Global search endpoint - Search EVERYTHING on iNEWS!
    
    Examples:
    - /api/inews/search?q=bitcoin - Search everything
    - /api/inews/search?q=bitcoin&type=posts - Search only posts
    - /api/inews/search?q=#crypto - Search by hashtag
    - /api/inews/search?q=john&type=users - Search only users
    - /api/inews/search?q=trading&type=threads - Search threads
    - /api/inews/search?q=great&type=comments - Search comments
    - /api/inews/search?q=news&type=categories - Search categories
    - /api/inews/search?q=bitcoin&category=News - Search posts in News category
    """
    try:
        results = await global_search(q, search_type=type, limit=limit, category=category)
        
        return {
            "success": True,
            "query": q,
            "type": type,
            "results": results,
            "total": {
                "posts": len(results.get("posts", [])),
                "users": len(results.get("users", [])),
                "hashtags": len(results.get("hashtags", [])),
                "threads": len(results.get("threads", [])),
                "comments": len(results.get("comments", [])),
                "categories": len(results.get("categories", []))
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Search failed: {str(e)}")

@router.get("/search/hashtag/{hashtag}")
async def get_hashtag_posts(
    hashtag: str,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0)
):
    """
    Get all posts containing a specific hashtag
    
    Example: /api/inews/search/hashtag/crypto
    """
    try:
        # Get post IDs
        post_ids = await search_posts_by_hashtag(hashtag, limit=limit, offset=offset)
        
        # Get full post details
        posts = []
        for post_id in post_ids:
            post = await get_blog_post(post_id)
            if post and post.get("status") == "published":
                posts.append(post)
        
        return {
            "success": True,
            "hashtag": hashtag.lstrip('#'),
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch hashtag posts: {str(e)}")

@router.get("/search/trending/hashtags")
async def trending_hashtags(limit: int = Query(20, ge=1, le=100)):
    """
    Get trending hashtags sorted by usage count
    
    Example: /api/inews/search/trending/hashtags
    """
    try:
        hashtags = await get_trending_hashtags(limit=limit)
        
        return {
            "success": True,
            "hashtags": hashtags,
            "count": len(hashtags)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch trending hashtags: {str(e)}")

@router.get("/search/post/{post_id}/hashtags")
async def get_hashtags_for_post(post_id: str):
    """
    Get all hashtags for a specific post
    
    Example: /api/inews/search/post/abc123/hashtags
    """
    try:
        hashtags = await get_post_hashtags(post_id)
        
        return {
            "success": True,
            "post_id": post_id,
            "hashtags": hashtags,
            "count": len(hashtags)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch post hashtags: {str(e)}")

@router.get("/categories")
async def list_categories():
    """
    Get all post categories with counts
    
    Example: /api/inews/search/categories
    """
    try:
        categories = await get_all_categories()
        
        return {
            "success": True,
            "categories": categories,
            "count": len(categories)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch categories: {str(e)}")

@router.get("/category/{category}")
async def get_category_posts(
    category: str,
    limit: int = Query(50, ge=1, le=100)
):
    """
    Get all posts in a specific category
    
    Example: /api/inews/search/category/News
    """
    try:
        posts = await get_posts_by_category(category, limit=limit)
        
        return {
            "success": True,
            "category": category,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch category posts: {str(e)}")

@router.get("/trending")
async def get_trending(
    limit: int = Query(50, ge=1, le=100),
    hours: int = Query(24, ge=1, le=168, description="Time window in hours (max 7 days)")
):
    """
    Get trending posts based on engagement velocity
    
    Algorithm: (likes + comments*2) / hours_since_published
    
    Example: /api/inews/search/trending?limit=20&hours=24
    """
    try:
        posts = await get_trending_posts(limit=limit, hours=hours)
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts),
            "time_window_hours": hours
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch trending posts: {str(e)}")

@router.get("/latest")
async def get_latest(
    limit: int = Query(50, ge=1, le=100)
):
    """
    Get latest published posts (newest first)
    
    Example: /api/inews/search/latest?limit=20
    """
    try:
        posts = await get_latest_posts(limit=limit)
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch latest posts: {str(e)}")
