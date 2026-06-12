"""
iNEWS Advertising Platform - Round-Robin Ad Selector
Fairly distributes ad impressions across active campaigns
"""
import redis.asyncio as redis
from typing import Optional, Dict
from datetime import datetime, date
import os

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


class AdSelector:
    """
    Round-robin ad selection algorithm
    Ensures fair distribution across all eligible campaigns
    """
    
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    async def get_next_ad(self) -> Optional[Dict]:
        """
        Get next ad to display using round-robin algorithm
        Filters: status=active, balance>0, daily_spend<budget_cap, end_date>now
        Returns: Ad data dict or None if no eligible ads
        """
        # Get list of all active ad IDs
        active_ads_key = "inews:ads:active"
        ad_ids = await self.redis.smembers(active_ads_key)
        
        if not ad_ids:
            return None
        
        # Round-robin index
        index_key = "inews:ads:round_robin_index"
        current_index = int(await self.redis.get(index_key) or "0")
        
        # Convert to list for indexing
        ad_list = list(ad_ids)
        
        # Try up to len(ad_list) ads to find an eligible one
        attempts = 0
        max_attempts = len(ad_list)
        
        while attempts < max_attempts:
            # Get ad at current index (circular)
            ad_id_bytes = ad_list[current_index % len(ad_list)]
            ad_id = ad_id_bytes.decode() if isinstance(ad_id_bytes, bytes) else ad_id_bytes
            
            # Increment index for next call
            await self.redis.set(index_key, (current_index + 1) % len(ad_list))
            
            # Check if ad is eligible
            is_eligible, ad_data = await self._is_ad_eligible(ad_id)
            
            if is_eligible:
                return ad_data
            
            current_index = (current_index + 1) % len(ad_list)
            attempts += 1
        
        # No eligible ads found
        return None
    
    async def _is_ad_eligible(self, ad_id: str) -> tuple[bool, Optional[Dict]]:
        """
        Check if ad is eligible for display
        Returns: (is_eligible, ad_data)
        """
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await self.redis.hgetall(ad_key)
        
        if not ad_data:
            return False, None
        
        # Check status
        status = ad_data.get("status", "").decode() if isinstance(ad_data.get("status"), bytes) else ad_data.get("status", "")
        if status != "active":
            return False, None
        
        # Check end date
        end_date_str = ad_data.get("end_date", "").decode() if isinstance(ad_data.get("end_date"), bytes) else ad_data.get("end_date", "")
        if end_date_str:
            try:
                end_date = datetime.fromisoformat(end_date_str)
                if end_date < datetime.utcnow():
                    # Campaign expired
                    await self.redis.hset(ad_key, "status", "expired")
                    await self.redis.srem("inews:ads:active", ad_id)
                    return False, None
            except (ValueError, TypeError):
                pass
        
        # Check daily budget cap
        daily_budget_cap = float(ad_data.get("daily_budget_cap", b"999999.00").decode() if isinstance(ad_data.get("daily_budget_cap"), bytes) else ad_data.get("daily_budget_cap", "999999.00"))
        today = date.today().isoformat()
        daily_spend_key = f"inews:ad:{ad_id}:daily_spend:{today}"
        current_daily_spend = float(await self.redis.get(daily_spend_key) or "0.0")
        
        if current_daily_spend >= daily_budget_cap:
            # Daily budget reached - skip for today but don't pause
            return False, None
        
        # Get advertiser balance
        advertiser = ad_data.get("advertiser", "").decode() if isinstance(ad_data.get("advertiser"), bytes) else ad_data.get("advertiser", "")
        balance_key = f"inews:balance:{advertiser}"
        balance_data = await self.redis.hget(balance_key, "balance")
        current_balance = float(balance_data) if balance_data else 0.0
        
        # Check if balance is sufficient for at least one impression
        from news.ad_billing import AdBillingManager
        billing_manager = AdBillingManager(self.redis)
        rates = await billing_manager.get_platform_rates()
        
        if current_balance < rates["ppi_rate"]:
            # Insufficient balance - auto-pause
            await self.redis.hset(ad_key, "status", "depleted")
            await self.redis.hset(ad_key, "pause_reason", "insufficient_balance")
            await self.redis.srem("inews:ads:active", ad_id)
            return False, None
        
        # Ad is eligible! Convert bytes to strings for return
        clean_data = {}
        for key, value in ad_data.items():
            k = key.decode() if isinstance(key, bytes) else key
            v = value.decode() if isinstance(value, bytes) else value
            clean_data[k] = v
        
        clean_data["id"] = ad_id
        
        return True, clean_data
    
    async def add_ad_to_rotation(self, ad_id: str) -> bool:
        """Add ad to active rotation"""
        active_ads_key = "inews:ads:active"
        await self.redis.sadd(active_ads_key, ad_id)
        return True
    
    async def remove_ad_from_rotation(self, ad_id: str) -> bool:
        """Remove ad from active rotation"""
        active_ads_key = "inews:ads:active"
        await self.redis.srem(active_ads_key, ad_id)
        return True
