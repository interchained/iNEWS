"""
iNEWS Bookmarks API
REST endpoints for bookmark management
"""
from fastapi import APIRouter, HTTPException, Depends, Query, Request
from pydantic import BaseModel
from typing import Optional

from news.bookmarks import (
    bookmark_post,
    unbookmark_post,
    is_bookmarked,
    get_user_bookmarks,
    get_bookmark_count,
    get_post_bookmark_count
)
from news.auth import get_current_inews_user, get_optional_inews_user

router = APIRouter(prefix="/api/inews/bookmarks", tags=["iNEWS Bookmarks"])

class BookmarkRequest(BaseModel):
    post_id: str

@router.post("/add")
async def add_bookmark(
    bookmark_request: BookmarkRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Bookmark a post
    
    Example: POST /api/inews/bookmarks/add
    Body: {"post_id": "abc123"}
    """
    try:
        username = current_user.get("username")
        added = await bookmark_post(username, bookmark_request.post_id)
        
        if added:
            return {
                "success": True,
                "message": "Post bookmarked successfully"
            }
        else:
            return {
                "success": False,
                "message": "Post already bookmarked"
            }
    
    except ValueError as e:
        raise HTTPException(404, str(e))
    except Exception as e:
        raise HTTPException(500, f"Failed to bookmark post: {str(e)}")

@router.post("/remove")
async def remove_bookmark(
    bookmark_request: BookmarkRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Remove bookmark from a post
    
    Example: POST /api/inews/bookmarks/remove
    Body: {"post_id": "abc123"}
    """
    try:
        username = current_user.get("username")
        removed = await unbookmark_post(username, bookmark_request.post_id)
        
        if removed:
            return {
                "success": True,
                "message": "Bookmark removed successfully"
            }
        else:
            return {
                "success": False,
                "message": "Post was not bookmarked"
            }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to remove bookmark: {str(e)}")

@router.get("/check/{post_id}")
async def check_bookmark(
    post_id: str,
    current_user: Optional[dict] = Depends(get_optional_inews_user)
):
    """
    Check if user has bookmarked a post
    Returns false if not authenticated
    
    Example: GET /api/inews/bookmarks/check/abc123
    """
    try:
        # If not authenticated, return false
        if not current_user:
            return {
                "success": True,
                "post_id": post_id,
                "is_bookmarked": False
            }
        
        username = current_user.get("username")
        bookmarked = await is_bookmarked(username, post_id)
        
        return {
            "success": True,
            "post_id": post_id,
            "is_bookmarked": bookmarked
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to check bookmark: {str(e)}")

@router.get("/my-bookmarks")
async def get_my_bookmarks(
    current_user: dict = Depends(get_current_inews_user),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0)
):
    """
    Get all bookmarked posts for current user
    
    Example: GET /api/inews/bookmarks/my-bookmarks?limit=20&offset=0
    """
    try:
        username = current_user.get("username")
        posts = await get_user_bookmarks(username, limit=limit, offset=offset)
        total = await get_bookmark_count(username)
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts),
            "total": total,
            "limit": limit,
            "offset": offset
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch bookmarks: {str(e)}")

@router.get("/count")
async def get_my_bookmark_count(
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get total bookmark count for current user
    
    Example: GET /api/inews/bookmarks/count
    """
    try:
        username = current_user.get("username")
        count = await get_bookmark_count(username)
        
        return {
            "success": True,
            "count": count
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch bookmark count: {str(e)}")

@router.get("/post/{post_id}/count")
async def get_post_bookmarks(post_id: str):
    """
    Get bookmark count for a specific post
    
    Example: GET /api/inews/bookmarks/post/abc123/count
    """
    try:
        count = await get_post_bookmark_count(post_id)
        
        return {
            "success": True,
            "post_id": post_id,
            "bookmarks": count
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch post bookmark count: {str(e)}")
