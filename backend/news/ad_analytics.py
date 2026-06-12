"""
iNEWS Advertising Platform - Analytics Tracking
Track impressions, clicks, and user metadata for comprehensive analytics
"""
import redis.asyncio as redis
from typing import Dict, List, Optional
from datetime import datetime
import json
import uuid
import os

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


class AdAnalytics:
    """
    Track and analyze ad performance
    Stores impressions, clicks, and user metadata
    """
    
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    async def track_impression(
        self,
        ad_id: str,
        user_metadata: Dict
    ) -> str:
        """
        Track ad impression with user metadata
        Returns: event_id
        """
        event_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat()
        
        # Store impression event
        impression_data = {
            "event_id": event_id,
            "ad_id": ad_id,
            "timestamp": timestamp,
            "user_id": user_metadata.get("user_id", "anonymous"),
            "ip_address": user_metadata.get("ip_address", "unknown"),
            "user_agent": user_metadata.get("user_agent", "unknown"),
            "referrer": user_metadata.get("referrer", ""),
            "device_type": user_metadata.get("device_type", "unknown"),
        }
        
        # Add to impressions sorted set (sorted by timestamp)
        impressions_key = f"inews:ad:{ad_id}:impressions"
        await self.redis.zadd(
            impressions_key,
            {json.dumps(impression_data): datetime.utcnow().timestamp()}
        )
        
        # Increment counter
        ad_key = f"inews:ad:{ad_id}"
        await self.redis.hincrby(ad_key, "impression_count", 1)
        
        # Track hourly impressions for analytics
        hour_key = datetime.utcnow().strftime("%Y-%m-%d-%H")
        hourly_key = f"inews:ad:{ad_id}:impressions:hourly:{hour_key}"
        await self.redis.incr(hourly_key)
        await self.redis.expire(hourly_key, 7 * 86400)  # Keep for 7 days
        
        return event_id
    
    async def track_click(
        self,
        ad_id: str,
        user_metadata: Dict
    ) -> str:
        """
        Track ad click with user metadata
        Returns: event_id
        """
        event_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat()
        
        # Store click event
        click_data = {
            "event_id": event_id,
            "ad_id": ad_id,
            "timestamp": timestamp,
            "user_id": user_metadata.get("user_id", "anonymous"),
            "ip_address": user_metadata.get("ip_address", "unknown"),
            "user_agent": user_metadata.get("user_agent", "unknown"),
            "referrer": user_metadata.get("referrer", ""),
            "device_type": user_metadata.get("device_type", "unknown"),
        }
        
        # Add to clicks sorted set (sorted by timestamp)
        clicks_key = f"inews:ad:{ad_id}:clicks"
        await self.redis.zadd(
            clicks_key,
            {json.dumps(click_data): datetime.utcnow().timestamp()}
        )
        
        # Increment counter
        ad_key = f"inews:ad:{ad_id}"
        await self.redis.hincrby(ad_key, "click_count", 1)
        
        # Track hourly clicks for analytics
        hour_key = datetime.utcnow().strftime("%Y-%m-%d-%H")
        hourly_key = f"inews:ad:{ad_id}:clicks:hourly:{hour_key}"
        await self.redis.incr(hourly_key)
        await self.redis.expire(hourly_key, 7 * 86400)  # Keep for 7 days
        
        return event_id
    
    async def get_ad_stats(self, ad_id: str) -> Dict:
        """
        Get comprehensive ad statistics
        Returns: {impressions, clicks, ctr, total_spend, cpm, cpc, etc}
        """
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await self.redis.hgetall(ad_key)
        
        if not ad_data:
            return {}
        
        impressions = int(ad_data.get("impression_count", b"0").decode() if isinstance(ad_data.get("impression_count"), bytes) else ad_data.get("impression_count", "0"))
        clicks = int(ad_data.get("click_count", b"0").decode() if isinstance(ad_data.get("click_count"), bytes) else ad_data.get("click_count", "0"))
        total_spend = float(ad_data.get("total_spend", b"0.0").decode() if isinstance(ad_data.get("total_spend"), bytes) else ad_data.get("total_spend", "0.0"))
        
        # Calculate metrics
        ctr = (clicks / impressions * 100) if impressions > 0 else 0.0
        cpm = (total_spend / impressions * 1000) if impressions > 0 else 0.0
        cpc = (total_spend / clicks) if clicks > 0 else 0.0
        
        return {
            "ad_id": ad_id,
            "impressions": impressions,
            "clicks": clicks,
            "ctr": round(ctr, 2),
            "total_spend": round(total_spend, 4),
            "cpm": round(cpm, 4),
            "cpc": round(cpc, 4),
        }
    
    async def get_recent_impressions(
        self,
        ad_id: str,
        limit: int = 100
    ) -> List[Dict]:
        """Get recent impressions with user metadata"""
        impressions_key = f"inews:ad:{ad_id}:impressions"
        
        # Get last N impressions (most recent first)
        raw_impressions = await self.redis.zrevrange(
            impressions_key,
            0,
            limit - 1,
            withscores=False
        )
        
        impressions = []
        for item in raw_impressions:
            try:
                data = json.loads(item.decode() if isinstance(item, bytes) else item)
                impressions.append(data)
            except (json.JSONDecodeError, AttributeError):
                continue
        
        return impressions
    
    async def get_recent_clicks(
        self,
        ad_id: str,
        limit: int = 100
    ) -> List[Dict]:
        """Get recent clicks with user metadata"""
        clicks_key = f"inews:ad:{ad_id}:clicks"
        
        # Get last N clicks (most recent first)
        raw_clicks = await self.redis.zrevrange(
            clicks_key,
            0,
            limit - 1,
            withscores=False
        )
        
        clicks = []
        for item in raw_clicks:
            try:
                data = json.loads(item.decode() if isinstance(item, bytes) else item)
                clicks.append(data)
            except (json.JSONDecodeError, AttributeError):
                continue
        
        return clicks
    
    async def get_hourly_stats(
        self,
        ad_id: str,
        hours: int = 24
    ) -> List[Dict]:
        """
        Get hourly impression/click stats for last N hours
        Returns: [{hour, impressions, clicks}, ...]
        """
        stats = []
        now = datetime.utcnow()
        
        for i in range(hours):
            # Calculate hour timestamp
            hour_offset = hours - i - 1
            target_hour = datetime(
                now.year, now.month, now.day, now.hour
            ).timestamp() - (hour_offset * 3600)
            target_dt = datetime.fromtimestamp(target_hour)
            hour_key = target_dt.strftime("%Y-%m-%d-%H")
            
            impressions_key = f"inews:ad:{ad_id}:impressions:hourly:{hour_key}"
            clicks_key = f"inews:ad:{ad_id}:clicks:hourly:{hour_key}"
            
            impressions = int(await self.redis.get(impressions_key) or "0")
            clicks = int(await self.redis.get(clicks_key) or "0")
            
            stats.append({
                "hour": hour_key,
                "impressions": impressions,
                "clicks": clicks,
            })
        
        return stats
