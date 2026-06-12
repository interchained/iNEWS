from fastapi import APIRouter, HTTPException, Depends, Request
from database import RedisDB
from auth import require_role
from datetime import datetime, timedelta
from typing import List, Dict, Any

router = APIRouter()

@router.get("/admin/active-users")
async def get_active_users(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Get users active in the last 15 minutes"""
    db = RedisDB(request.app.state.redis)
    
    all_users = await db.get_all_users()
    now = datetime.utcnow()
    active_threshold = now - timedelta(minutes=15)
    
    active_users = []
    for user in all_users:
        if user.last_activity:
            last_activity = datetime.fromisoformat(user.last_activity)
            if last_activity >= active_threshold:
                active_users.append({
                    "username": user.display_name,
                    "email": user.email,
                    "role": user.role,
                    "last_activity": user.last_activity,
                    "last_ip": user.last_ip,
                    "is_online": True
                })
    
    return {
        "active_count": len(active_users),
        "users": active_users
    }

@router.get("/admin/user-sessions")
async def get_user_sessions(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Get all user session data"""
    db = RedisDB(request.app.state.redis)
    
    all_users = await db.get_all_users()
    now = datetime.utcnow()
    active_threshold = now - timedelta(minutes=15)
    
    sessions = []
    for user in all_users:
        is_online = False
        if user.last_activity:
            last_activity = datetime.fromisoformat(user.last_activity)
            is_online = last_activity >= active_threshold
        
        sessions.append({
            "username": user.display_name,
            "email": user.email,
            "role": user.role,
            "last_login": user.last_login,
            "last_activity": user.last_activity,
            "last_ip": user.last_ip,
            "login_count": user.login_count,
            "is_online": is_online,
            "created_at": user.created_at
        })
    
    # Sort by last activity (most recent first)
    sessions.sort(key=lambda x: x["last_activity"] or "1970-01-01", reverse=True)
    
    return {
        "total_users": len(sessions),
        "sessions": sessions
    }

@router.get("/admin/platform-stats")
async def get_platform_stats(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Get overall platform analytics"""
    db = RedisDB(request.app.state.redis)
    
    # Get all users
    all_users = await db.get_all_users()
    now = datetime.utcnow()
    active_threshold = now - timedelta(minutes=15)
    day_threshold = now - timedelta(days=1)
    week_threshold = now - timedelta(days=7)
    
    # Calculate active users
    online_now = 0
    active_today = 0
    active_week = 0
    total_logins = 0
    unique_ips = set()
    
    for user in all_users:
        total_logins += user.login_count
        if user.last_ip:
            unique_ips.add(user.last_ip)
        
        if user.last_activity:
            last_activity = datetime.fromisoformat(user.last_activity)
            if last_activity >= active_threshold:
                online_now += 1
            if last_activity >= day_threshold:
                active_today += 1
            if last_activity >= week_threshold:
                active_week += 1
    
    # Get subscription stats
    all_subscriptions = await db.get_all_subscriptions()
    active_subscriptions = [s for s in all_subscriptions if s.is_active]
    
    # Calculate revenue (total from active subscriptions)
    total_revenue = 0
    for subscription in active_subscriptions:
        tier = await db.get_subscription_tier(subscription.tier_id)
        if tier:
            total_revenue += tier.price_usd
    
    # Get node stats
    all_nodes = await db.get_all_nodes()
    active_nodes = [n for n in all_nodes if n.is_active]
    
    # Role distribution
    role_counts = {
        "super_admin": sum(1 for u in all_users if u.role == "super_admin"),
        "moderator": sum(1 for u in all_users if u.role == "moderator"),
        "operator": sum(1 for u in all_users if u.role == "operator")
    }
    
    return {
        "users": {
            "total": len(all_users),
            "online_now": online_now,
            "active_today": active_today,
            "active_week": active_week,
            "by_role": role_counts
        },
        "activity": {
            "total_logins": total_logins,
            "unique_ips": len(unique_ips),
            "avg_logins_per_user": round(total_logins / len(all_users), 2) if all_users else 0
        },
        "subscriptions": {
            "total": len(all_subscriptions),
            "active": len(active_subscriptions),
            "total_revenue": round(total_revenue, 2)
        },
        "nodes": {
            "total": len(all_nodes),
            "active": len(active_nodes)
        }
    }

@router.get("/admin/activity-timeline")
async def get_activity_timeline(
    request: Request,
    days: int = 7,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Get daily activity timeline for the last N days"""
    db = RedisDB(request.app.state.redis)
    
    all_users = await db.get_all_users()
    now = datetime.utcnow()
    
    # Generate timeline
    timeline = []
    for i in range(days):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        active_count = 0
        for user in all_users:
            if user.last_activity:
                last_activity = datetime.fromisoformat(user.last_activity)
                if day_start <= last_activity < day_end:
                    active_count += 1
        
        timeline.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "active_users": active_count
        })
    
    timeline.reverse()  # Oldest first
    return {
        "timeline": timeline
    }
