"""
iNEWS Advertising Platform - Real-Time Billing System
FIXED: Uses ONLY audited USDxCreatorBalanceManager for all USDx operations
"""
import redis.asyncio as redis
from typing import Dict, Tuple, Optional
from datetime import datetime, date
import os

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


class AdBillingManager:
    """
    Manages real-time billing for ad impressions and clicks
    Uses AUDITED USDxCreatorBalanceManager for all USDx operations
    """
    
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    async def get_platform_rates(self) -> Dict[str, float]:
        """
        Get platform-wide advertising rates (admin configurable)
        Returns: {daily_minimum, ppc_rate, ppi_rate}
        """
        config_key = "inews:ad:config"
        config = await self.redis.hgetall(config_key)
        
        return {
            "daily_minimum_usdx": float(config.get("daily_minimum_usdx", "1.00")),
            "ppc_rate": float(config.get("ppc_rate", "0.10")),  # $0.10 per click
            "ppi_rate": float(config.get("ppi_rate", "0.01")),  # $0.01 per impression
        }
    
    async def set_platform_rates(
        self,
        daily_minimum: Optional[float] = None,
        ppc_rate: Optional[float] = None,
        ppi_rate: Optional[float] = None
    ) -> bool:
        """
        Set platform advertising rates (admin only)
        """
        config_key = "inews:ad:config"
        updates = {}
        
        if daily_minimum is not None:
            updates["daily_minimum_usdx"] = str(daily_minimum)
        if ppc_rate is not None:
            updates["ppc_rate"] = str(ppc_rate)
        if ppi_rate is not None:
            updates["ppi_rate"] = str(ppi_rate)
        
        if updates:
            await self.redis.hset(config_key, mapping=updates)
        
        return True
    
    async def bill_upfront_package(
        self,
        ad_id: str,
        advertiser_username: str,
        package_days: int
    ) -> Tuple[bool, str, float]:
        """
        Bill upfront package cost: package_days × daily_minimum
        Uses audited USDxCreatorBalanceManager
        Returns: (success, message, amount_charged)
        """
        rates = await self.get_platform_rates()
        total_cost = package_days * rates["daily_minimum_usdx"]
        
        # Use audited USDx balance manager
        from news.atomic_balance import USDxCreatorBalanceManager
        balance_manager = USDxCreatorBalanceManager(self.redis)
        
        success, new_balance, tx_id, actual_amount = await balance_manager.deduct_balance(
            user_id=advertiser_username,
            amount=total_cost,
            description=f"Ad campaign upfront payment ({package_days} days)",
            transaction_type="ad_campaign_upfront"
        )
        
        if not success:
            return False, "Insufficient USDx balance for campaign package", 0.0
        
        # Record payment metadata only (balance already deducted via audited system)
        ad_key = f"inews:ad:{ad_id}"
        await self.redis.hset(ad_key, mapping={
            "upfront_payment": str(total_cost),
            "upfront_tx_id": tx_id,
            "package_days": str(package_days),
            "daily_minimum": str(rates["daily_minimum_usdx"])
        })
        
        return True, f"Charged ${total_cost:.2f} USDx for {package_days}-day campaign", total_cost
    
    async def bill_impression(
        self,
        ad_id: str,
        advertiser_username: str
    ) -> Tuple[bool, str, float]:
        """
        Bill for single impression (PPI)
        Uses ONLY audited USDxCreatorBalanceManager
        Checks daily budget cap before charging
        Auto-pauses if insufficient funds
        Returns: (success, message, amount_charged)
        """
        rates = await self.get_platform_rates()
        ppi_cost = rates["ppi_rate"]
        
        # Check daily budget cap BEFORE attempting deduction
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await self.redis.hgetall(ad_key)
        
        if not ad_data:
            return False, "Ad campaign not found", 0.0
        
        daily_budget_cap = float(ad_data.get("daily_budget_cap", "999999.00"))
        today = date.today().isoformat()
        daily_spend_key = f"inews:ad:{ad_id}:daily_spend:{today}"
        
        current_daily_spend = float(await self.redis.get(daily_spend_key) or "0.0")
        
        # Check if budget cap reached
        if current_daily_spend + ppi_cost > daily_budget_cap:
            return False, "Daily budget cap reached", 0.0
        
        # Use AUDITED USDx accounting system for deduction
        from news.atomic_balance import USDxCreatorBalanceManager
        balance_manager = USDxCreatorBalanceManager(self.redis)
        
        success, new_balance, tx_id, actual_amount = await balance_manager.deduct_balance(
            user_id=advertiser_username,
            amount=ppi_cost,
            description=f"Ad impression billing - {ad_id[:8]}",
            transaction_type="ad_impression"
        )
        
        if not success:
            # Log detailed failure reason for production debugging
            print(f"❌ [AdBilling] IMPRESSION billing failed for ad {ad_id}")
            print(f"   Advertiser: {advertiser_username}")
            print(f"   Amount: ${ppi_cost:.4f} USDx")
            print(f"   New balance after failed attempt: ${new_balance:.2f} USDx")
            print(f"   Reason: Insufficient balance (need ${ppi_cost:.4f}, have ${new_balance:.2f})")
            
            # Auto-pause ad due to insufficient funds
            await self.redis.hset(ad_key, "status", "depleted")
            return False, "Ad auto-paused - insufficient balance", 0.0
        
        # Update daily spend tracking (non-financial, just tracking)
        await self.redis.incrbyfloat(daily_spend_key, ppi_cost)
        await self.redis.expire(daily_spend_key, 86400)  # 24 hours
        
        # Update ad statistics (non-financial, just counters)
        await self.redis.hincrbyfloat(ad_key, 'total_spend', ppi_cost)
        await self.redis.hincrby(ad_key, 'total_impressions', 1)
        
        return True, f"Billed ${ppi_cost:.4f} for impression", ppi_cost
    
    async def bill_click(
        self,
        ad_id: str,
        advertiser_username: str
    ) -> Tuple[bool, str, float]:
        """
        Bill for single click (PPC)
        Uses ONLY audited USDxCreatorBalanceManager
        Checks daily budget cap before charging
        Auto-pauses if insufficient funds
        Returns: (success, message, amount_charged)
        """
        rates = await self.get_platform_rates()
        ppc_cost = rates["ppc_rate"]
        
        # Check daily budget cap BEFORE attempting deduction
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await self.redis.hgetall(ad_key)
        
        if not ad_data:
            return False, "Ad campaign not found", 0.0
        
        daily_budget_cap = float(ad_data.get("daily_budget_cap", "999999.00"))
        today = date.today().isoformat()
        daily_spend_key = f"inews:ad:{ad_id}:daily_spend:{today}"
        
        current_daily_spend = float(await self.redis.get(daily_spend_key) or "0.0")
        
        # Check if budget cap reached
        if current_daily_spend + ppc_cost > daily_budget_cap:
            return False, "Daily budget cap reached", 0.0
        
        # Use AUDITED USDx accounting system for deduction
        from news.atomic_balance import USDxCreatorBalanceManager
        balance_manager = USDxCreatorBalanceManager(self.redis)
        
        success, new_balance, tx_id, actual_amount = await balance_manager.deduct_balance(
            user_id=advertiser_username,
            amount=ppc_cost,
            description=f"Ad click billing - {ad_id[:8]}",
            transaction_type="ad_click"
        )
        
        if not success:
            # Log detailed failure reason for production debugging
            print(f"❌ [AdBilling] CLICK billing failed for ad {ad_id}")
            print(f"   Advertiser: {advertiser_username}")
            print(f"   Amount: ${ppc_cost:.4f} USDx")
            print(f"   New balance after failed attempt: ${new_balance:.2f} USDx")
            print(f"   Reason: Insufficient balance (need ${ppc_cost:.4f}, have ${new_balance:.2f})")
            
            # Auto-pause ad due to insufficient funds
            await self.redis.hset(ad_key, "status", "depleted")
            return False, "Ad auto-paused - insufficient balance", 0.0
        
        # Update daily spend tracking (non-financial, just tracking)
        await self.redis.incrbyfloat(daily_spend_key, ppc_cost)
        await self.redis.expire(daily_spend_key, 86400)  # 24 hours
        
        # Update ad statistics (non-financial, just counters)
        await self.redis.hincrbyfloat(ad_key, 'total_spend', ppc_cost)
        await self.redis.hincrby(ad_key, 'total_clicks', 1)
        
        return True, f"Billed ${ppc_cost:.4f} for click", ppc_cost
    
    async def get_daily_spend(self, ad_id: str) -> float:
        """Get current daily spend for an ad"""
        today = date.today().isoformat()
        daily_spend_key = f"inews:ad:{ad_id}:daily_spend:{today}"
        return float(await self.redis.get(daily_spend_key) or "0.0")
