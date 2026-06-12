"""
iNEWS Creator Dashboard API
Real-time analytics, earnings tracking, content performance
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import redis.asyncio as redis

from news.auth import get_current_inews_user
from news.blog import get_blog_posts, get_blog_post
from news.earnings import get_post_earnings
from news.atomic_balance import USDxCreatorBalanceManager


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


router = APIRouter(prefix="/api/inews/dashboard", tags=["iNEWS Creator Dashboard"])


@router.get("/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_inews_user)):
    """
    Get creator dashboard stats
    - Total earnings, balance
    - Content metrics (posts, views, likes, comments)
    - Recent performance
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        # Get balance & earnings directly from Redis
        balance_key = f"inews:balance:{username}"
        balance_data = await redis_client.hgetall(balance_key)
        
        balance = float(balance_data.get("balance", 0)) if balance_data else 0.0
        total_earned = float(balance_data.get("total_earned", 0)) if balance_data else 0.0
        total_penalized = float(balance_data.get("total_penalized", 0)) if balance_data else 0.0
        total_paid_out = float(balance_data.get("total_paid_out", 0)) if balance_data else 0.0
        
        # Get all creator's posts
        posts = await get_blog_posts(author=username, limit=1000)
        
        # Calculate aggregate metrics
        total_posts = len(posts)
        total_views = 0
        total_likes = 0
        total_dislikes = 0
        total_comments = 0
        
        for post in posts:
            total_views += int(post.get("views", 0))
            total_likes += int(post.get("likes", 0))
            total_dislikes += int(post.get("dislikes", 0))
            total_comments += int(post.get("comment_count", 0))
        
        # Calculate engagement rate
        engagement_rate = 0.0
        if total_views > 0:
            total_engagements = total_likes + total_comments
            engagement_rate = (total_engagements / total_views) * 100
        
        # Get recent earnings (last 7 days)
        recent_earnings = await _get_recent_earnings(redis_client, username, days=7)
        
        return {
            "success": True,
            "stats": {
                "earnings": {
                    "balance": round(balance, 2),
                    "total_earned": round(total_earned, 2),
                    "total_penalized": round(abs(total_penalized), 2),
                    "total_paid_out": round(total_paid_out, 2),
                    "net_earnings": round(total_earned - abs(total_penalized), 2)
                },
                "content": {
                    "total_posts": total_posts,
                    "total_views": total_views,
                    "total_likes": total_likes,
                    "total_dislikes": total_dislikes,
                    "total_comments": total_comments,
                    "engagement_rate": round(engagement_rate, 2)
                },
                "recent": {
                    "last_7_days_earnings": round(recent_earnings, 2)
                }
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch dashboard stats: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/posts")
async def get_dashboard_posts(
    limit: int = 20,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get creator's posts with performance metrics
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        # Get creator's posts
        posts = await get_blog_posts(author=username, limit=limit, offset=offset)
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Enrich with earnings data
        enriched_posts = []
        for post in posts:
            post_id = post["id"]
            
            # Get post earnings breakdown
            earnings = await get_post_earnings(post_id)
            
            enriched_posts.append({
                **post,
                "earnings": {
                    "total": round(earnings.get("total", 0), 2),
                    "views": round(earnings.get("views", 0), 2),
                    "likes": round(earnings.get("likes", 0), 2),
                    "dislikes": round(earnings.get("dislikes", 0), 2),
                    "comments": round(earnings.get("comments", 0), 2)
                }
            })
        
        return {
            "success": True,
            "posts": enriched_posts,
            "count": len(enriched_posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch dashboard posts: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/earnings-chart")
async def get_earnings_chart(
    days: int = 30,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get daily earnings for chart visualization
    Returns last N days of earnings data
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get transaction history from database
        from news.database import NewsCreatorDatabase
        db = NewsCreatorDatabase(redis_client)
        transactions = await db.get_user_transactions(username, limit=1000)
        
        # Group by date
        daily_earnings = {}
        for tx in transactions:
            if tx.type == "earnings":  # Fixed: was "earning", should be "earnings"
                # Get date from datetime object
                date_str = tx.created_at.strftime("%Y-%m-%d")
                
                if date_str not in daily_earnings:
                    daily_earnings[date_str] = 0.0
                
                daily_earnings[date_str] += tx.amount
        
        # Generate chart data for last N days
        chart_data = []
        today = datetime.now()
        
        for i in range(days - 1, -1, -1):
            date = today - timedelta(days=i)
            date_str = date.strftime("%Y-%m-%d")
            earnings = daily_earnings.get(date_str, 0.0)
            
            chart_data.append({
                "date": date_str,
                "earnings": round(earnings, 2),
                "label": date.strftime("%b %d")
            })
        
        return {
            "success": True,
            "chart_data": chart_data,
            "total_period_earnings": round(sum(day["earnings"] for day in chart_data), 2)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch earnings chart: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/top-posts")
async def get_top_performing_posts(
    metric: str = "earnings",  # earnings, views, likes, engagement
    limit: int = 5,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get creator's top performing posts
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        # Get all posts
        posts = await get_blog_posts(author=username, limit=1000)
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Enrich with earnings
        enriched_posts = []
        for post in posts:
            earnings = await get_post_earnings(post["id"])
            
            # Calculate engagement score
            views = post.get("views", 0)
            likes = post.get("likes", 0)
            comments = post.get("comment_count", 0)
            engagement_score = likes + (comments * 2)  # Comments weighted more
            
            enriched_posts.append({
                **post,
                "total_earnings": earnings.get("total", 0),
                "engagement_score": engagement_score
            })
        
        # Sort by metric
        if metric == "earnings":
            sorted_posts = sorted(enriched_posts, key=lambda x: x["total_earnings"], reverse=True)
        elif metric == "views":
            sorted_posts = sorted(enriched_posts, key=lambda x: x.get("views", 0), reverse=True)
        elif metric == "likes":
            sorted_posts = sorted(enriched_posts, key=lambda x: x.get("likes", 0), reverse=True)
        elif metric == "engagement":
            sorted_posts = sorted(enriched_posts, key=lambda x: x["engagement_score"], reverse=True)
        else:
            sorted_posts = enriched_posts
        
        # Return top N
        top_posts = sorted_posts[:limit]
        
        return {
            "success": True,
            "metric": metric,
            "posts": [
                {
                    "id": p["id"],
                    "title": p["title"],
                    "slug": p.get("slug", ""),
                    "category": p.get("category", "News"),
                    "views": p.get("views", 0),
                    "likes": p.get("likes", 0),
                    "comments": p.get("comment_count", 0),
                    "earnings": round(p["total_earnings"], 2),
                    "engagement_score": p["engagement_score"],
                    "created_at": p.get("created_at", "")
                }
                for p in top_posts
            ]
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch top posts: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


# ==============================================================================
# Helper Functions
# ==============================================================================

async def _get_recent_earnings(
    redis_client: redis.Redis,
    username: str,
    days: int = 7
) -> float:
    """Calculate total earnings from last N days"""
    try:
        balance_manager = USDxCreatorBalanceManager(redis_client)
        transactions = await balance_manager.get_transaction_history(username, limit=500)
        
        # Calculate date threshold
        threshold_date = datetime.now() - timedelta(days=days)
        
        recent_earnings = 0.0
        for tx in transactions:
            if tx["type"] in ["earnings", "tip_received"]:
                # Parse transaction date
                created_at = tx["created_at"]
                if "T" in created_at:
                    tx_date = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                else:
                    continue
                
                if tx_date >= threshold_date:
                    recent_earnings += tx["amount"]
        
        return recent_earnings
    
    except Exception as e:
        print(f"[Dashboard] Error calculating recent earnings: {e}")
        return 0.0
