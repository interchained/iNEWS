"""
Advanced Analytics APIs for Advertising Platform
Detailed campaign analytics for advertisers and platform-wide metrics for admins
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, List
from datetime import datetime, timedelta
import redis.asyncio as redis
import os
from collections import defaultdict

from api.inews_auth import get_current_inews_user
from news.ad_analytics import AdAnalytics
from news.ad_billing import AdBillingManager

router = APIRouter()

def get_redis_url():
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

# ============================================================================
# Advertiser Analytics - Detailed Campaign Performance
# ============================================================================

@router.get("/ads/analytics/{ad_id}")
async def get_campaign_analytics(
    ad_id: str,
    user: dict = Depends(get_current_inews_user)
):
    """
    Get detailed analytics for a specific ad campaign
    - Time series data (impressions/clicks by hour)
    - Device breakdown
    - User type breakdown (authenticated vs anonymous)
    - CTR trends
    - Cost analysis
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Verify ownership
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await redis_client.hgetall(ad_key)
        
        if not ad_data:
            raise HTTPException(status_code=404, detail="Campaign not found")
        
        # Check ownership (user must own the ad or be admin)
        if ad_data.get("advertiser") != user["username"] and user.get("role") != "super_admin":
            raise HTTPException(status_code=403, detail="Not authorized to view this campaign")
        
        analytics = AdAnalytics(redis_client)
        
        # Get all impression and click events
        impressions_key = f"inews:ad:{ad_id}:impressions"
        clicks_key = f"inews:ad:{ad_id}:clicks"
        
        impression_events = await redis_client.zrange(impressions_key, 0, -1)
        click_events = await redis_client.zrange(clicks_key, 0, -1)
        
        # Parse events
        import json
        
        hourly_impressions = defaultdict(int)
        hourly_clicks = defaultdict(int)
        device_impressions = defaultdict(int)
        device_clicks = defaultdict(int)
        auth_impressions = {"authenticated": 0, "anonymous": 0}
        auth_clicks = {"authenticated": 0, "anonymous": 0}
        
        for event_str in impression_events:
            try:
                event = json.loads(event_str)
                timestamp = datetime.fromisoformat(event["timestamp"])
                hour_key = timestamp.strftime("%Y-%m-%d %H:00")
                hourly_impressions[hour_key] += 1
                
                device = event.get("device_type", "unknown")
                device_impressions[device] += 1
                
                if event.get("user_id"):
                    auth_impressions["authenticated"] += 1
                else:
                    auth_impressions["anonymous"] += 1
            except:
                pass
        
        for event_str in click_events:
            try:
                event = json.loads(event_str)
                timestamp = datetime.fromisoformat(event["timestamp"])
                hour_key = timestamp.strftime("%Y-%m-%d %H:00")
                hourly_clicks[hour_key] += 1
                
                device = event.get("device_type", "unknown")
                device_clicks[device] += 1
                
                if event.get("user_id"):
                    auth_clicks["authenticated"] += 1
                else:
                    auth_clicks["anonymous"] += 1
            except:
                pass
        
        # Build time series (last 7 days, hourly)
        now = datetime.utcnow()
        time_series = []
        for i in range(168):  # 7 days * 24 hours
            hour = now - timedelta(hours=168-i)
            hour_key = hour.strftime("%Y-%m-%d %H:00")
            time_series.append({
                "hour": hour_key,
                "impressions": hourly_impressions.get(hour_key, 0),
                "clicks": hourly_clicks.get(hour_key, 0),
                "ctr": round((hourly_clicks.get(hour_key, 0) / max(hourly_impressions.get(hour_key, 1), 1)) * 100, 2)
            })
        
        # Calculate costs
        billing = AdBillingManager(redis_client)
        rates = await billing.get_platform_rates()
        
        total_impressions = sum(hourly_impressions.values())
        total_clicks = sum(hourly_clicks.values())
        
        impression_cost = total_impressions * rates["ppi_rate"]
        click_cost = total_clicks * rates["ppc_rate"]
        total_cost = impression_cost + click_cost
        
        # Device breakdown
        device_stats = []
        for device in ["mobile", "tablet", "desktop", "unknown"]:
            imp_count = device_impressions.get(device, 0)
            click_count = device_clicks.get(device, 0)
            device_stats.append({
                "device": device,
                "impressions": imp_count,
                "clicks": click_count,
                "ctr": round((click_count / max(imp_count, 1)) * 100, 2)
            })
        
        return {
            "success": True,
            "campaign": {
                "id": ad_id,
                "title": ad_data.get("title", ""),
                "status": ad_data.get("status", ""),
                "created_at": ad_data.get("created_at", ""),
                "end_date": ad_data.get("end_date", ""),
            },
            "overview": {
                "total_impressions": total_impressions,
                "total_clicks": total_clicks,
                "overall_ctr": round((total_clicks / max(total_impressions, 1)) * 100, 2),
                "total_cost": round(total_cost, 2),
                "impression_cost": round(impression_cost, 4),
                "click_cost": round(click_cost, 4),
                "avg_cost_per_click": round(click_cost / max(total_clicks, 1), 4),
            },
            "time_series": time_series,
            "device_breakdown": device_stats,
            "user_breakdown": {
                "impressions": auth_impressions,
                "clicks": auth_clicks,
            },
            "current_rates": {
                "daily_minimum": rates["daily_minimum_usdx"],
                "ppc_rate": rates["ppc_rate"],
                "ppi_rate": rates["ppi_rate"],
            },
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[GetCampaignAnalytics] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

# ============================================================================
# Admin Analytics - Platform-wide Performance
# ============================================================================

@router.get("/admin/ads/analytics/platform")
async def get_platform_analytics(
    user: dict = Depends(get_current_inews_user)
):
    """
    Platform-wide advertising analytics (admin only)
    - Total revenue over time
    - Top performing campaigns
    - All active campaigns with performance
    - Revenue breakdown (PPC vs PPI)
    """
    if user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all ads
        all_ad_keys = []
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(cursor, match="inews:ad:*", count=100)
            all_ad_keys.extend([k for k in keys if not k.endswith(":impressions") and not k.endswith(":clicks")])
            if cursor == 0:
                break
        
        # Filter to actual ad records (not analytics keys)
        ad_ids = [key.split(":")[-1] for key in all_ad_keys if key.count(":") == 2]
        
        total_revenue = 0
        total_impressions = 0
        total_clicks = 0
        active_count = 0
        paused_count = 0
        depleted_count = 0
        
        campaigns_list = []
        
        billing = AdBillingManager(redis_client)
        rates = await billing.get_platform_rates()
        
        for ad_id in ad_ids:
            ad_key = f"inews:ad:{ad_id}"
            ad_data = await redis_client.hgetall(ad_key)
            
            if not ad_data:
                continue
            
            impressions = int(ad_data.get("impression_count", 0))
            clicks = int(ad_data.get("click_count", 0))
            spend = float(ad_data.get("total_spend", 0))
            status = ad_data.get("status", "unknown")
            
            total_revenue += spend
            total_impressions += impressions
            total_clicks += clicks
            
            if status == "active":
                active_count += 1
            elif status == "paused":
                paused_count += 1
            elif status == "depleted":
                depleted_count += 1
            
            ctr = round((clicks / max(impressions, 1)) * 100, 2)
            
            campaigns_list.append({
                "id": ad_id,
                "title": ad_data.get("title", ""),
                "advertiser": ad_data.get("advertiser", ""),
                "status": status,
                "impressions": impressions,
                "clicks": clicks,
                "ctr": ctr,
                "spend": round(spend, 2),
                "created_at": ad_data.get("created_at", ""),
            })
        
        # Sort by spend (top performers)
        campaigns_list.sort(key=lambda x: x["spend"], reverse=True)
        
        # Calculate revenue breakdown (estimate based on current rates)
        avg_impression_revenue = total_impressions * rates["ppi_rate"]
        avg_click_revenue = total_clicks * rates["ppc_rate"]
        
        return {
            "success": True,
            "platform_overview": {
                "total_revenue": round(total_revenue, 2),
                "total_impressions": total_impressions,
                "total_clicks": total_clicks,
                "overall_ctr": round((total_clicks / max(total_impressions, 1)) * 100, 2),
                "active_campaigns": active_count,
                "paused_campaigns": paused_count,
                "depleted_campaigns": depleted_count,
                "total_campaigns": len(ad_ids),
            },
            "revenue_breakdown": {
                "impression_revenue": round(avg_impression_revenue, 2),
                "click_revenue": round(avg_click_revenue, 2),
                "ppi_rate": rates["ppi_rate"],
                "ppc_rate": rates["ppc_rate"],
            },
            "top_campaigns": campaigns_list[:10],
            "all_campaigns": campaigns_list,
            "current_rates": rates,
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[GetPlatformAnalytics] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()
