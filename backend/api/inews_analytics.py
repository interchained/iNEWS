"""
iNEWS Analytics API - Real-time Traffic & Page View Analytics
"""
from fastapi import APIRouter, HTTPException, Depends, Request
from news.auth import require_inews_role
from news.analytics import (
    track_page_view,
    get_hot_pages,
    get_live_traffic,
    get_page_stats,
    get_traffic_timeline,
    get_hourly_traffic,
    get_analytics_summary
)
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/inews/analytics", tags=["iNEWS Analytics"])


class PageViewRequest(BaseModel):
    page_path: str
    user_agent: Optional[str] = None


@router.post("/track")
async def track_view(
    request: PageViewRequest,
    http_request: Request
):
    """
    Track a page view (public endpoint)
    Called from frontend on every page load
    """
    try:
        # Get username if authenticated
        username = None
        try:
            # Try to get current user from cookies
            from news.auth import get_current_inews_user
            user = await get_current_inews_user(http_request)
            username = user.get("username") if user else None
        except:
            pass  # Not authenticated, track as anonymous
        
        # Get IP address
        ip_address = (
            http_request.headers.get("x-forwarded-for", "").split(",")[0].strip() or
            http_request.headers.get("x-real-ip", "") or
            http_request.client.host if http_request.client else "127.0.0.1"
        )
        
        # Track the view
        success = await track_page_view(
            username=username,
            page_path=request.page_path,
            ip_address=ip_address,
            user_agent=request.user_agent
        )
        
        return {
            "success": success,
            "tracked": request.page_path
        }
        
    except Exception as e:
        # Don't fail hard on tracking errors
        return {"success": False, "error": str(e)}


@router.get("/hot-pages")
async def hot_pages(
    limit: int = 20,
    current_user: dict = Depends(require_inews_role("admin"))
):
    """
    Get most visited pages (admin only)
    """
    try:
        pages = await get_hot_pages(limit=limit)
        return {
            "success": True,
            "pages": pages
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get hot pages: {str(e)}")


@router.get("/live-traffic")
async def live_traffic(
    current_user: dict = Depends(require_inews_role("admin"))
):
    """
    Get current live traffic across all pages (admin only)
    Returns: {total_live, pages: [{page, count, visitors}]}
    """
    try:
        data = await get_live_traffic()
        return {
            "success": True,
            **data
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get live traffic: {str(e)}")


@router.get("/page-stats/{page_path:path}")
async def page_stats(
    page_path: str,
    current_user: dict = Depends(require_inews_role("admin"))
):
    """
    Get detailed stats for a specific page (admin only)
    """
    try:
        stats = await get_page_stats(page_path)
        return {
            "success": True,
            "stats": stats
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get page stats: {str(e)}")


@router.get("/timeline")
async def traffic_timeline(
    days: int = 7,
    current_user: dict = Depends(require_inews_role("admin"))
):
    """
    Get daily traffic timeline for the last N days (admin only)
    """
    try:
        timeline = await get_traffic_timeline(days=days)
        return {
            "success": True,
            "timeline": timeline
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get timeline: {str(e)}")


@router.get("/hourly")
async def hourly_traffic(
    hours: int = 24,
    current_user: dict = Depends(require_inews_role("admin"))
):
    """
    Get hourly traffic for the last N hours (admin only)
    """
    try:
        data = await get_hourly_traffic(hours=hours)
        return {
            "success": True,
            "hourly": data
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get hourly traffic: {str(e)}")


@router.get("/summary")
async def analytics_summary(
    current_user: dict = Depends(require_inews_role("admin"))
):
    """
    Get comprehensive analytics summary (admin only)
    Platform-wide statistics
    """
    try:
        summary = await get_analytics_summary()
        return {
            "success": True,
            **summary
        }
        
    except Exception as e:
        raise HTTPException(500, f"Failed to get summary: {str(e)}")
