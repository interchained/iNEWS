"""
iNEWS Analytics - Page View Tracking & Traffic Analytics
Redis-based real-time analytics system
"""
import redis.asyncio as redis
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import json
from collections import defaultdict

def get_redis_url() -> str:
    """Get Redis connection URL from environment"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


async def track_page_view(
    username: Optional[str],
    page_path: str,
    ip_address: str,
    user_agent: Optional[str] = None
) -> bool:
    """
    Track a page view in Redis
    Stores: page views, unique visitors, live traffic
    Returns: True if tracked successfully
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        now = datetime.utcnow()
        timestamp = now.isoformat()
        date_key = now.strftime("%Y-%m-%d")
        hour_key = now.strftime("%Y-%m-%d-%H")
        
        # 1. Increment total page views for this page
        await redis_client.hincrby("analytics:page_views", page_path, 1)
        
        # 2. Increment daily page views
        await redis_client.hincrby(f"analytics:daily:{date_key}", page_path, 1)
        await redis_client.expire(f"analytics:daily:{date_key}", 86400 * 90)  # 90 days
        
        # 3. Increment hourly page views (for charts)
        await redis_client.hincrby(f"analytics:hourly:{hour_key}", page_path, 1)
        await redis_client.expire(f"analytics:hourly:{hour_key}", 86400 * 7)  # 7 days
        
        # 4. Track unique visitors by IP (24h window per page)
        visitor_key = f"analytics:visitors:{page_path}:{date_key}"
        await redis_client.sadd(visitor_key, ip_address)
        await redis_client.expire(visitor_key, 86400 * 2)  # 2 days
        
        # 5. Live traffic (users currently viewing - 5 min window)
        live_key = f"analytics:live:{page_path}"
        visitor_data = {
            "username": username or "Anonymous",
            "ip": ip_address,
            "timestamp": timestamp,
            "user_agent": user_agent or "Unknown"
        }
        await redis_client.zadd(
            live_key,
            {json.dumps(visitor_data): now.timestamp()}
        )
        # Remove entries older than 5 minutes
        five_min_ago = (now - timedelta(minutes=5)).timestamp()
        await redis_client.zremrangebyscore(live_key, "-inf", five_min_ago)
        await redis_client.expire(live_key, 600)  # 10 min expiry
        
        # 6. Track by username (if authenticated)
        if username:
            await redis_client.hincrby(f"analytics:user_views:{username}", page_path, 1)
        
        return True
        
    except Exception as e:
        print(f"❌ Analytics tracking error: {str(e)}")
        return False
    finally:
        await redis_client.aclose()


async def get_hot_pages(limit: int = 20) -> List[Dict]:
    """
    Get most visited pages (all time)
    Returns list of {page, views} sorted by views
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        # Get all page views
        page_views = await redis_client.hgetall("analytics:page_views")
        
        # Sort by views
        sorted_pages = sorted(
            [{"page": page, "views": int(views)} for page, views in page_views.items()],
            key=lambda x: x["views"],
            reverse=True
        )
        
        return sorted_pages[:limit]
        
    except Exception as e:
        print(f"❌ Hot pages error: {str(e)}")
        return []
    finally:
        await redis_client.aclose()


async def get_live_traffic() -> Dict:
    """
    Get current live traffic across all pages
    Returns: {total_live, pages: [{page, count, visitors}]}
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        # Get all live traffic keys
        live_keys = await redis_client.keys("analytics:live:*")
        
        total_live = 0
        pages_data = []
        
        for key in live_keys:
            page_path = key.replace("analytics:live:", "")
            
            # Get all visitors in last 5 minutes
            visitors = await redis_client.zrange(key, 0, -1)
            visitor_count = len(visitors)
            total_live += visitor_count
            
            if visitor_count > 0:
                # Parse visitor data
                visitor_list = []
                for v in visitors:
                    try:
                        data = json.loads(v)
                        visitor_list.append(data)
                    except:
                        pass
                
                pages_data.append({
                    "page": page_path,
                    "count": visitor_count,
                    "visitors": visitor_list
                })
        
        # Sort by count
        pages_data.sort(key=lambda x: x["count"], reverse=True)
        
        return {
            "total_live": total_live,
            "pages": pages_data
        }
        
    except Exception as e:
        print(f"❌ Live traffic error: {str(e)}")
        return {"total_live": 0, "pages": []}
    finally:
        await redis_client.aclose()


async def get_page_stats(page_path: str) -> Dict:
    """
    Get detailed stats for a specific page
    Returns: {total_views, unique_visitors, live_now}
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        now = datetime.utcnow()
        date_key = now.strftime("%Y-%m-%d")
        
        # Total views (all time)
        total_views = await redis_client.hget("analytics:page_views", page_path)
        total_views = int(total_views) if total_views else 0
        
        # Unique visitors today
        visitor_key = f"analytics:visitors:{page_path}:{date_key}"
        unique_today = await redis_client.scard(visitor_key)
        
        # Live now (last 5 minutes)
        live_key = f"analytics:live:{page_path}"
        live_now = await redis_client.zcard(live_key)
        
        return {
            "page": page_path,
            "total_views": total_views,
            "unique_visitors_today": unique_today,
            "live_now": live_now
        }
        
    except Exception as e:
        print(f"❌ Page stats error: {str(e)}")
        return {"page": page_path, "total_views": 0, "unique_visitors_today": 0, "live_now": 0}
    finally:
        await redis_client.aclose()


async def get_traffic_timeline(days: int = 7) -> List[Dict]:
    """
    Get daily traffic timeline for the last N days
    Returns: [{date, total_views, unique_pages}]
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        now = datetime.utcnow()
        timeline = []
        
        for i in range(days):
            date = now - timedelta(days=i)
            date_key = date.strftime("%Y-%m-%d")
            
            # Get all page views for this day
            daily_views = await redis_client.hgetall(f"analytics:daily:{date_key}")
            
            total_views = sum(int(v) for v in daily_views.values()) if daily_views else 0
            unique_pages = len(daily_views) if daily_views else 0
            
            timeline.append({
                "date": date_key,
                "total_views": total_views,
                "unique_pages": unique_pages,
                "top_page": max(daily_views.items(), key=lambda x: int(x[1]))[0] if daily_views else None
            })
        
        timeline.reverse()  # Oldest first
        return timeline
        
    except Exception as e:
        print(f"❌ Traffic timeline error: {str(e)}")
        return []
    finally:
        await redis_client.aclose()


async def get_hourly_traffic(hours: int = 24) -> List[Dict]:
    """
    Get hourly traffic for the last N hours
    Returns: [{hour, total_views}]
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        now = datetime.utcnow()
        hourly_data = []
        
        for i in range(hours):
            hour = now - timedelta(hours=i)
            hour_key = hour.strftime("%Y-%m-%d-%H")
            
            # Get all page views for this hour
            hourly_views = await redis_client.hgetall(f"analytics:hourly:{hour_key}")
            
            total_views = sum(int(v) for v in hourly_views.values()) if hourly_views else 0
            
            hourly_data.append({
                "hour": hour.strftime("%Y-%m-%d %H:00"),
                "total_views": total_views
            })
        
        hourly_data.reverse()  # Oldest first
        return hourly_data
        
    except Exception as e:
        print(f"❌ Hourly traffic error: {str(e)}")
        return []
    finally:
        await redis_client.aclose()


async def get_analytics_summary() -> Dict:
    """
    Get comprehensive analytics summary
    Returns: Platform-wide statistics
    """
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    try:
        now = datetime.utcnow()
        date_key = now.strftime("%Y-%m-%d")
        
        # Total page views (all time)
        all_views = await redis_client.hgetall("analytics:page_views")
        total_views = sum(int(v) for v in all_views.values()) if all_views else 0
        total_pages = len(all_views) if all_views else 0
        
        # Today's views
        today_views = await redis_client.hgetall(f"analytics:daily:{date_key}")
        views_today = sum(int(v) for v in today_views.values()) if today_views else 0
        
        # Live traffic
        live_data = await get_live_traffic()
        
        # Hot pages
        hot_pages = await get_hot_pages(limit=10)
        
        return {
            "total_views": total_views,
            "total_pages": total_pages,
            "views_today": views_today,
            "live_users": live_data["total_live"],
            "hot_pages": hot_pages
        }
        
    except Exception as e:
        print(f"❌ Analytics summary error: {str(e)}")
        return {
            "total_views": 0,
            "total_pages": 0,
            "views_today": 0,
            "live_users": 0,
            "hot_pages": []
        }
    finally:
        await redis_client.aclose()
