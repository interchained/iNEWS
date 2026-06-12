"""
iNEWS Admin API - Financial Analytics & Transaction Ledger
Provides complete atomic accounting insights for creator economy
🔒 PROTECTED: Admin-only endpoints with role-based authentication
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict, Optional
from pydantic import BaseModel
import redis.asyncio as redis
from datetime import datetime, timedelta
from news.database import NewsCreatorDatabase, NewsTransaction
from news.atomic_balance import USDxCreatorBalanceManager
from news.auth import require_inews_role, get_current_inews_user
from news.earnings import get_earnings_rates, set_earnings_rates
from config import settings
import asyncio
import os
import sys
import json

router = APIRouter(prefix="/inews/admin", tags=["iNEWS Admin"])

# Request Models
class EarningsRatesUpdate(BaseModel):
    view: float  # Author earnings per unique view
    premium_emoji: float  # Author earnings per premium emoji received
    premium_emoji_cost: float  # User cost to send premium emoji

class FinancialSettingsUpdate(BaseModel):
    earnings_rates: EarningsRatesUpdate
    withdrawal: dict  # minimum_amount, otc_exchange_rate, processing_fee
    platform: dict  # revenue_share, premium_subscription_monthly, premium_subscription_yearly


def get_redis_url() -> str:
    """Get Redis URL"""
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


@router.get("/financial")
async def get_financial_overview(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Get complete financial overview for creator economy
    Returns revenue metrics, user balances, transaction summaries, platform health
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Scan all balance keys to calculate totals
        total_balances = 0.0
        total_earned = 0.0  # GROSS earnings (only positive)
        total_penalized = 0.0  # Penalties (abs of negative amounts)
        total_paid_out = 0.0
        total_received = 0.0
        total_sent = 0.0
        user_count = 0
        
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:balance:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Check if key type is hash before attempting hgetall
                    key_type = await redis_client.type(key)
                    if key_type != "hash":
                        print(f"[iNEWS Admin] Skipping non-hash key: {key} (type: {key_type})")
                        continue
                    
                    balance_data = await redis_client.hgetall(key)
                    if balance_data:
                        total_balances += float(balance_data.get("balance", 0))
                        total_earned += float(balance_data.get("total_earned", 0))
                        total_penalized += float(balance_data.get("total_penalized", 0))
                        total_paid_out += float(balance_data.get("total_paid_out", 0))
                        total_received += float(balance_data.get("total_received", 0))
                        total_sent += float(balance_data.get("total_sent", 0))
                        user_count += 1
                except Exception as e:
                    print(f"[iNEWS Admin] Error reading balance key {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # Get recent transactions
        db = NewsCreatorDatabase(redis_client)
        
        # Scan transaction keys for recent activity
        recent_transactions = []
        tx_cursor = 0
        while True:
            tx_cursor, tx_keys = await redis_client.scan(
                tx_cursor,
                match="inews:transaction:*",
                count=50
            )
            
            for tx_key in tx_keys:
                try:
                    # Check if key type is hash before attempting hgetall
                    key_type = await redis_client.type(tx_key)
                    if key_type != "hash":
                        print(f"[iNEWS Admin] Skipping non-hash transaction key: {tx_key} (type: {key_type})")
                        continue
                    
                    tx_data = await redis_client.hgetall(tx_key)
                    if tx_data:
                        recent_transactions.append({
                            "id": tx_data.get("id"),
                            "user_id": tx_data.get("user_id"),
                            "type": tx_data.get("type"),
                            "amount": float(tx_data.get("amount", 0)),
                            "balance_after": float(tx_data.get("balance_after", 0)),
                            "description": tx_data.get("description"),
                            "created_at": tx_data.get("created_at"),
                            "engagement_type": tx_data.get("engagement_type", "")
                        })
                except Exception as e:
                    print(f"[iNEWS Admin] Error reading transaction key {tx_key}: {e}")
                    continue
            
            if tx_cursor == 0:
                break
        
        # Sort by created_at descending
        recent_transactions.sort(
            key=lambda x: x.get("created_at", ""),
            reverse=True
        )
        recent_transactions = recent_transactions[:50]  # Limit to 50
        
        # Calculate revenue by month (last 12 months)
        now = datetime.utcnow()
        revenue_by_month = []
        
        for i in range(12):
            month_date = now - timedelta(days=30 * i)
            month_str = month_date.strftime("%b %Y")
            revenue_by_month.append({
                "month": month_str,
                "revenue": 0.0  # Would need timestamp-based aggregation
            })
        
        revenue_by_month.reverse()
        
        # Platform health metrics with proper reconciliation
        # CRITICAL: balance = gross_earned - penalties - paid_out + tips_received - tips_sent
        gross_earnings = total_earned
        penalties = total_penalized
        net_earnings_distributed = gross_earnings - penalties
        total_in_circulation = total_balances
        pending_payouts = total_balances  # All balance is pending
        
        # Verify reconciliation (should match total_balances within rounding)
        reconciled_balance = gross_earnings - penalties - total_paid_out + total_received - total_sent
        
        return {
            "total_revenue": gross_earnings,  # Gross earnings
            "total_penalized": penalties,  # Penalties
            "net_earnings": net_earnings_distributed,  # Gross - penalties
            "total_user_balances": total_balances,
            "total_spent": total_sent + total_paid_out,
            "pending_revenue": total_balances,
            "recent_transactions": recent_transactions,
            "revenue_by_month": revenue_by_month,
            "reconciliation": {
                "gross_earned": gross_earnings,
                "penalties": penalties,
                "paid_out": total_paid_out,
                "tips_received": total_received,
                "tips_sent": total_sent,
                "calculated_balance": reconciled_balance,
                "actual_balance": total_balances,
                "reconciliation_matches": abs(reconciled_balance - total_balances) < 0.01
            },
            "platform_health": {
                "total_creators": user_count,
                "total_in_circulation": total_in_circulation,
                "net_earnings_distributed": net_earnings_distributed,
                "gross_earnings_distributed": gross_earnings,
                "total_penalties": penalties,
                "pending_payouts": pending_payouts,
                "total_tips_sent": total_sent,
                "total_tips_received": total_received
            }
        }
    
    except Exception as e:
        print(f"[iNEWS Admin] Error getting financial overview: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/itc-reserves-calculator")
async def get_itc_reserves_calculator(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    ITC Reserves Calculator - Calculate optimal ITC holdings for 1:1 USDx backing
    
    Returns:
    - Current USDx circulation
    - Live ITC/USDT VWAP
    - Required ITC reserves (USDx Supply ÷ ITC Price)
    - Current ITC holdings
    - Rebalancing recommendation
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get USDx circulation
        usdx_supply = float(await redis_client.get("otc:usdx_supply") or 0)
        
        # Get ITC/USDT VWAP from aggregation worker (Redis key: iNEWS:ticker:itc_usdt)
        itc_ticker_raw = await redis_client.get("iNEWS:ticker:itc_usdt")
        
        if not itc_ticker_raw:
            raise HTTPException(500, "ITC price data not available. Aggregation worker may be offline.")
        
        itc_ticker = json.loads(itc_ticker_raw)
        itc_price = float(itc_ticker.get("vwap", 0))
        itc_source_count = itc_ticker.get("source_count", 0)
        
        if itc_price <= 0:
            raise HTTPException(500, "Invalid ITC price data")
        
        # Calculate required ITC reserves (1 USDx = 1 USDT worth of ITC)
        required_itc = usdx_supply / itc_price if itc_price > 0 else 0
        
        # Get current ITC holdings (if stored in Redis)
        current_itc_holdings = float(await redis_client.get("otc:itc_reserve") or 0)
        
        # Calculate deficit/surplus
        itc_balance = current_itc_holdings - required_itc
        itc_balance_usd = itc_balance * itc_price
        
        # Determine health status
        if itc_balance >= 0:
            status = "healthy"
            status_color = "green"
            recommendation = f"✅ Reserves are adequate. Surplus: {abs(itc_balance):,.2f} ITC (${abs(itc_balance_usd):,.2f})"
        elif itc_balance >= -1000:
            status = "warning"
            status_color = "yellow"
            recommendation = f"⚠️ Low reserves. Acquire {abs(itc_balance):,.2f} ITC (${abs(itc_balance_usd):,.2f})"
        else:
            status = "critical"
            status_color = "red"
            recommendation = f"🚨 Critical shortage. Acquire {abs(itc_balance):,.2f} ITC (${abs(itc_balance_usd):,.2f})"
        
        # Calculate backing ratio
        backing_ratio = (current_itc_holdings * itc_price / usdx_supply * 100) if usdx_supply > 0 else 0
        
        return {
            "success": True,
            "timestamp": datetime.utcnow().isoformat(),
            "usdx_circulation": {
                "total": round(usdx_supply, 2),
                "formatted": f"${usdx_supply:,.2f}"
            },
            "itc_market": {
                "price_usd": round(itc_price, 6),
                "formatted_price": f"${itc_price:.6f}",
                "source_count": itc_source_count,
                "sources": "BitStorage, Dex-Trade, Vindax, GameXchange"
            },
            "reserves": {
                "required_itc": round(required_itc, 2),
                "required_itc_formatted": f"{required_itc:,.2f} ITC",
                "current_itc": round(current_itc_holdings, 2),
                "current_itc_formatted": f"{current_itc_holdings:,.2f} ITC",
                "balance": round(itc_balance, 2),
                "balance_usd": round(itc_balance_usd, 2),
                "backing_ratio": round(backing_ratio, 2),
                "backing_ratio_formatted": f"{backing_ratio:.2f}%"
            },
            "status": {
                "health": status,
                "color": status_color,
                "recommendation": recommendation
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Admin] Error calculating ITC reserves: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(500, f"Failed to calculate ITC reserves: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/financials/transactions")
async def get_all_transactions(
    limit: int = 100,
    offset: int = 0,
    tx_type: Optional[str] = None,
    user_filter: Optional[str] = None,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Get complete transaction ledger with filtering
    Returns all atomic transactions with full audit trail
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Scan all transaction keys
        all_transactions = []
        cursor = 0
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:transaction:*",
                count=100
            )
            
            for key in keys:
                tx_data = await redis_client.hgetall(key)
                if tx_data:
                    # Apply filters
                    if tx_type and tx_data.get("type") != tx_type:
                        continue
                    
                    if user_filter:
                        user_id = tx_data.get("user_id", "")
                        if user_filter.lower() not in user_id.lower():
                            continue
                    
                    all_transactions.append({
                        "id": tx_data.get("id"),
                        "user_id": tx_data.get("user_id"),
                        "username": tx_data.get("user_id"),  # Same for now
                        "email": "",  # Would need user lookup
                        "type": tx_data.get("type"),
                        "amount": float(tx_data.get("amount", 0)),
                        "balance_after": float(tx_data.get("balance_after", 0)),
                        "description": tx_data.get("description"),
                        "reference_id": tx_data.get("reference_id"),
                        "created_at": tx_data.get("created_at"),
                        "engagement_type": tx_data.get("engagement_type", ""),
                        "post_id": tx_data.get("post_id", ""),
                        "comment_id": tx_data.get("comment_id", "")
                    })
            
            if cursor == 0:
                break
        
        # Sort by created_at descending
        all_transactions.sort(
            key=lambda x: x.get("created_at", ""),
            reverse=True
        )
        
        # Calculate summary statistics
        total_credited = sum(tx["amount"] for tx in all_transactions if tx["type"] in ["earnings", "tip_received", "refund", "deposit", "crash_win", "airdrop"] and tx["amount"] > 0)
        total_debited = sum(abs(tx["amount"]) for tx in all_transactions if tx["type"] in ["tip_sent", "payout", "withdrawal", "crash_bet", "subscription_payment", "subscription_renewal"] or (tx["type"] == "earnings" and tx["amount"] < 0))
        total_refunded = sum(tx["amount"] for tx in all_transactions if tx["type"] == "refund")
        
        summary = {
            "total_credited": total_credited,
            "total_debited": total_debited,
            "total_refunded": total_refunded,
            "net_flow": total_credited - total_debited,
            "total_transactions": len(all_transactions)
        }
        
        # Paginate
        paginated_transactions = all_transactions[offset:offset + limit]
        
        return {
            "transactions": paginated_transactions,
            "summary": summary,
            "pagination": {
                "total": len(all_transactions),
                "limit": limit,
                "offset": offset,
                "has_more": offset + limit < len(all_transactions)
            }
        }
    
    except Exception as e:
        print(f"[iNEWS Admin] Error getting transactions: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/earnings/leaderboard")
async def get_earnings_leaderboard(
    limit: int = 100,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Get top earners leaderboard
    Shows creators ranked by total earnings
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Scan all balance keys
        creators = []
        cursor = 0
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:balance:*",
                count=100
            )
            
            for key in keys:
                balance_data = await redis_client.hgetall(key)
                if balance_data:
                    username = key.replace("inews:balance:", "")
                    creators.append({
                        "username": username,
                        "total_earned": float(balance_data.get("total_earned", 0)),
                        "balance": float(balance_data.get("balance", 0)),
                        "total_paid_out": float(balance_data.get("total_paid_out", 0)),
                        "total_received": float(balance_data.get("total_received", 0)),
                        "total_sent": float(balance_data.get("total_sent", 0))
                    })
            
            if cursor == 0:
                break
        
        # Sort by total_earned descending
        creators.sort(key=lambda x: x["total_earned"], reverse=True)
        
        return {
            "leaderboard": creators[:limit],
            "total_creators": len(creators)
        }
    
    except Exception as e:
        print(f"[iNEWS Admin] Error getting leaderboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/stats/engagement")
async def get_engagement_stats(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Get engagement statistics
    Shows breakdown of all engagement types and their earnings
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Scan all transactions and categorize by engagement type
        engagement_stats = {
            "view": {"count": 0, "total_earnings": 0.0},
            "like": {"count": 0, "total_earnings": 0.0},
            "dislike": {"count": 0, "total_earnings": 0.0},
            "comment_posted": {"count": 0, "total_earnings": 0.0},
            "reply_received": {"count": 0, "total_earnings": 0.0}
        }
        
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:transaction:*",
                count=100
            )
            
            for key in keys:
                tx_data = await redis_client.hgetall(key)
                if tx_data and tx_data.get("type") == "earnings":
                    eng_type = tx_data.get("engagement_type")
                    if eng_type in engagement_stats:
                        engagement_stats[eng_type]["count"] += 1
                        engagement_stats[eng_type]["total_earnings"] += float(tx_data.get("amount", 0))
            
            if cursor == 0:
                break
        
        return {
            "engagement_breakdown": engagement_stats,
            "total_engagements": sum(s["count"] for s in engagement_stats.values()),
            "total_distributed": sum(s["total_earnings"] for s in engagement_stats.values())
        }
    
    except Exception as e:
        print(f"[iNEWS Admin] Error getting engagement stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_withdrawal_settings():
    """Get withdrawal settings from Redis"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        settings_key = "inews:config:withdrawal_settings"
        settings_data = await redis_client.hgetall(settings_key)
        
        if settings_data:
            return {
                "minimum_amount": float(settings_data.get("minimum_amount", 10.0)),
                "otc_exchange_rate": float(settings_data.get("otc_exchange_rate", 0.00025)),
                "processing_fee": float(settings_data.get("processing_fee", 0.0))
            }
        else:
            # Return defaults if not configured
            return {
                "minimum_amount": 10.0,
                "otc_exchange_rate": 0.00025,
                "processing_fee": 0.0
            }
    finally:
        if redis_client:
            await redis_client.aclose()


async def set_withdrawal_settings(settings: dict):
    """Set withdrawal settings in Redis"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        settings_key = "inews:config:withdrawal_settings"
        settings_data = {
            "minimum_amount": str(settings.get("minimum_amount", 10.0)),
            "otc_exchange_rate": str(settings.get("otc_exchange_rate", 0.00025)),
            "processing_fee": str(settings.get("processing_fee", 0.0))
        }
        await redis_client.hset(settings_key, mapping=settings_data)
        return True
    except Exception as e:
        print(f"[iNEWS Admin] Error setting withdrawal settings: {e}")
        return False
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_platform_settings():
    """Get platform settings from Redis"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        settings_key = "inews:config:platform_settings"
        settings_data = await redis_client.hgetall(settings_key)
        
        # Get ITC reserves from OTC system
        itc_reserves = float(await redis_client.get("otc:itc_reserve") or "0")
        
        if settings_data:
            return {
                "revenue_share": float(settings_data.get("revenue_share", 0.0)),
                "premium_subscription_monthly": float(settings_data.get("premium_subscription_monthly", 9.99)),
                "premium_subscription_yearly": float(settings_data.get("premium_subscription_yearly", 99.99)),
                "itc_reserves": itc_reserves
            }
        else:
            # Return defaults
            return {
                "revenue_share": 0.0,
                "premium_subscription_monthly": 9.99,
                "premium_subscription_yearly": 99.99,
                "itc_reserves": itc_reserves
            }
    finally:
        if redis_client:
            await redis_client.aclose()


async def set_platform_settings(settings: dict):
    """Set platform settings in Redis"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        settings_key = "inews:config:platform_settings"
        settings_data = {
            "revenue_share": str(settings.get("revenue_share", 0.0)),
            "premium_subscription_monthly": str(settings.get("premium_subscription_monthly", 9.99)),
            "premium_subscription_yearly": str(settings.get("premium_subscription_yearly", 99.99)),
            "itc_reserves": str(settings.get("itc_reserves", 0.0))
        }
        await redis_client.hset(settings_key, mapping=settings_data)
        
        # Also update OTC ITC reserve if itc_reserves is provided
        if "itc_reserves" in settings:
            await redis_client.set("otc:itc_reserve", str(settings["itc_reserves"]))
        
        return True
    except Exception as e:
        print(f"[iNEWS Admin] Error setting platform settings: {e}")
        return False
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/financial-settings")
async def get_financial_settings(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Get current creator economy financial settings
    Includes earnings rates, withdrawal limits, platform fees
    """
    try:
        # Get current earnings rates
        rates = await get_earnings_rates()
        
        # Get withdrawal settings
        withdrawal = await get_withdrawal_settings()
        
        # Get platform settings
        platform = await get_platform_settings()
        
        # Get OTC rate (read-only, calculated from reserves)
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        try:
            itc_reserve = float(await redis_client.get("otc:itc_reserve") or "0")
            usdx_supply = float(await redis_client.get("otc:usdx_supply") or "1")
            adjustment_factor = float(await redis_client.get("otc:adjustment_factor") or "1.0")
            otc_rate = (itc_reserve / max(usdx_supply, 1)) * adjustment_factor
        finally:
            await redis_client.aclose()
        
        return {
            "success": True,
            "settings": {
                "earnings_rates": {
                    "view": rates["view"],
                    "premium_emoji": rates["premium_emoji"],
                    "premium_emoji_cost": rates["premium_emoji_cost"]
                },
                "withdrawal": withdrawal,
                "platform": platform,
                "otc_rate": round(otc_rate, 8)  # Read-only, for display
            }
        }
    
    except Exception as e:
        print(f"[iNEWS Admin] Error getting financial settings: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/financial-settings")
async def update_financial_settings(
    settings_update: FinancialSettingsUpdate,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Update ALL creator economy financial settings
    Includes earnings rates, withdrawal settings, and platform settings
    """
    try:
        # Validate earnings rates
        rates = settings_update.earnings_rates
        if rates.view < 0 or rates.premium_emoji < 0:
            raise HTTPException(400, "Earnings rates cannot be negative")
        
        if rates.premium_emoji_cost < 0:
            raise HTTPException(400, "Premium emoji cost cannot be negative")
        
        # Validate withdrawal settings
        withdrawal = settings_update.withdrawal
        if withdrawal.get("minimum_amount", 0) < 0:
            raise HTTPException(400, "Minimum withdrawal amount cannot be negative")
        
        if withdrawal.get("processing_fee", 0) < 0:
            raise HTTPException(400, "Processing fee cannot be negative")
        
        # SECURITY: Remove otc_exchange_rate from withdrawal settings if provided
        # OTC rate is calculated automatically, not manually set
        if "otc_exchange_rate" in withdrawal:
            del withdrawal["otc_exchange_rate"]
        
        # Validate platform settings
        platform = settings_update.platform
        if not (0 <= platform.get("revenue_share", 0) <= 1):
            raise HTTPException(400, "Revenue share must be between 0 and 1 (0% to 100%)")
        
        # SECURITY: Only super_admin can edit ITC reserves through dedicated endpoint
        # Silently remove itc_reserves from platform update if provided (it's read-only in UI)
        if "itc_reserves" in platform:
            del platform["itc_reserves"]
        
        # Update earnings rates (only active rates: views + premium emojis)
        rates_success = await set_earnings_rates({
            "view": rates.view,
            "premium_emoji": rates.premium_emoji,
            "premium_emoji_cost": rates.premium_emoji_cost
        })
        
        # Update withdrawal settings
        withdrawal_success = await set_withdrawal_settings(withdrawal)
        
        # Update platform settings
        platform_success = await set_platform_settings(platform)
        
        if not (rates_success and withdrawal_success and platform_success):
            raise HTTPException(500, "Failed to update some settings")
        
        return {
            "success": True,
            "message": "⚡ All financial settings updated successfully!",
            "updated_settings": {
                "earnings_rates": {
                    "view": rates.view,
                    "premium_emoji": rates.premium_emoji,
                    "premium_emoji_cost": rates.premium_emoji_cost
                },
                "withdrawal": withdrawal,
                "platform": platform
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Admin] Error updating financial settings: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 🤖 GUARDIAN AI MANAGEMENT ENDPOINTS
# ==========================================

class GuardianFundRequest(BaseModel):
    amount: float  # Amount to add to each Guardian


@router.get("/guardians/status")
async def get_guardian_status(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Get comprehensive Guardian AI status and statistics
    Returns: count, balances, posts created, activity metrics
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if Guardians exist
        guardian_set = await redis_client.smembers("inews:guardians")
        guardian_count = len(guardian_set) if guardian_set else 0
        
        # Calculate total Guardian balances
        total_balance = 0.0
        guardian_balances = []
        
        for guardian in guardian_set:
            balance_key = f"inews:balance:{guardian}"
            balance_data = await redis_client.hgetall(balance_key)
            
            if balance_data:
                balance = float(balance_data.get("balance", 0))
                total_balance += balance
                guardian_balances.append({
                    "username": guardian,
                    "balance": balance,
                    "total_earned": float(balance_data.get("total_earned", 0)),
                    "total_sent": float(balance_data.get("total_sent", 0))
                })
        
        # Count Guardian posts
        total_posts = 0
        for guardian in guardian_set:
            posts = await redis_client.smembers(f"inews:user:{guardian}:posts")
            total_posts += len(posts) if posts else 0
        
        # Get premium status (Guardians should all be premium until 2026-10-30)
        premium_count = 0
        for guardian in guardian_set:
            user_data = await redis_client.hgetall(f"inews:user:{guardian}")
            if user_data and user_data.get("premium_until"):
                try:
                    premium_until = datetime.fromisoformat(user_data["premium_until"])
                    if premium_until > datetime.utcnow():
                        premium_count += 1
                except:
                    pass
        
        return {
            "success": True,
            "guardians": {
                "total_count": guardian_count,
                "expected_count": 20,
                "all_created": guardian_count == 20,
                "premium_count": premium_count
            },
            "financials": {
                "total_balance": round(total_balance, 2),
                "average_balance": round(total_balance / guardian_count, 2) if guardian_count > 0 else 0,
                "guardian_balances": sorted(guardian_balances, key=lambda x: x["balance"], reverse=True)
            },
            "activity": {
                "total_posts": total_posts,
                "average_posts": round(total_posts / guardian_count, 2) if guardian_count > 0 else 0
            }
        }
    
    except Exception as e:
        print(f"[Guardian Admin] Error getting Guardian status: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/guardians/create")
async def create_guardians(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Create all 20 Guardian AI accounts with initial funding
    Runs the create_guardians.py script
    """
    try:
        # Get the backend directory (where scripts are located)
        backend_dir = os.path.dirname(os.path.dirname(__file__))
        script_path = os.path.join(backend_dir, "create_guardians.py")
        
        # Run the create_guardians script
        process = await asyncio.create_subprocess_exec(
            sys.executable, script_path,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            cwd=backend_dir
        )
        
        stdout, stderr = await process.communicate()
        
        output = stdout.decode() if stdout else ""
        errors = stderr.decode() if stderr else ""
        
        success = process.returncode == 0
        
        return {
            "success": success,
            "message": "✅ Guardians created successfully!" if success else "❌ Guardian creation failed",
            "output": output,
            "errors": errors if not success else None,
            "return_code": process.returncode
        }
    
    except Exception as e:
        print(f"[Guardian Admin] Error creating Guardians: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/guardians/run")
async def run_guardian_simulation(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Run Guardian AI content generation simulation
    Guardians will create posts, comments, likes, tips, and follows
    """
    try:
        # Get the backend directory
        backend_dir = os.path.dirname(os.path.dirname(__file__))
        script_path = os.path.join(backend_dir, "run_guardians.py")
        
        # Run the guardian simulation script
        process = await asyncio.create_subprocess_exec(
            sys.executable, script_path,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            cwd=backend_dir
        )
        
        stdout, stderr = await process.communicate()
        
        output = stdout.decode() if stdout else ""
        errors = stderr.decode() if stderr else ""
        
        success = process.returncode == 0
        
        return {
            "success": success,
            "message": "🚀 Guardian simulation completed!" if success else "❌ Guardian simulation failed",
            "output": output,
            "errors": errors if not success else None,
            "return_code": process.returncode
        }
    
    except Exception as e:
        print(f"[Guardian Admin] Error running Guardian simulation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/guardians/fund")
async def fund_guardians(
    fund_request: GuardianFundRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Add USDx balance to all Guardian accounts
    Useful for topping up Guardian funds for continued activity
    """
    redis_client = None
    try:
        if fund_request.amount <= 0:
            raise HTTPException(400, "Funding amount must be positive")
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all Guardians
        guardian_set = await redis_client.smembers("inews:guardians")
        
        if not guardian_set:
            raise HTTPException(404, "No Guardians found. Create Guardians first.")
        
        # Fund each Guardian
        balance_manager = USDxCreatorBalanceManager(redis_client)
        funded_guardians = []
        
        for guardian in guardian_set:
            # Add balance using atomic tip operation (no engagement tracking needed for admin funding)
            success, new_balance, tx_id = await balance_manager.add_tip(
                user_id=guardian,
                amount=fund_request.amount,
                description=f"Admin funding: +${fund_request.amount} USDx",
                reference_id="admin_funding"
            )
            
            if success:
                funded_guardians.append({
                    "username": guardian,
                    "amount_added": fund_request.amount,
                    "new_balance": new_balance,
                    "transaction_id": tx_id
                })
            else:
                print(f"[Guardian Admin] Failed to fund {guardian}")
        
        
        total_funded = len(funded_guardians) * fund_request.amount
        
        return {
            "success": True,
            "message": f"💰 Funded {len(funded_guardians)} Guardians with ${fund_request.amount} each",
            "total_amount_distributed": round(total_funded, 2),
            "guardians_funded": len(funded_guardians),
            "funded_guardians": funded_guardians
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Guardian Admin] Error funding Guardians: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.delete("/guardians/reset")
async def reset_guardians(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    ⚠️ DANGER ZONE: Delete all Guardian accounts and their data
    This will remove all 20 Guardians, their posts, balances, and activity
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all Guardians
        guardian_set = await redis_client.smembers("inews:guardians")
        
        if not guardian_set:
            return {
                "success": True,
                "message": "No Guardians to delete",
                "deleted_count": 0
            }
        
        deleted_count = 0
        deleted_guardians = []
        
        for guardian in guardian_set:
            # Delete Guardian user data
            await redis_client.delete(f"inews:user:{guardian}")
            
            # Delete Guardian balance
            await redis_client.delete(f"inews:balance:{guardian}")
            
            # Get and delete all Guardian posts
            posts = await redis_client.smembers(f"inews:user:{guardian}:posts")
            for post_id in posts:
                await redis_client.delete(f"inews:post:{post_id}")
            
            # Delete Guardian posts set
            await redis_client.delete(f"inews:user:{guardian}:posts")
            
            # Delete Guardian comments, likes, etc.
            await redis_client.delete(f"inews:user:{guardian}:comments")
            await redis_client.delete(f"inews:user:{guardian}:likes")
            await redis_client.delete(f"inews:user:{guardian}:followers")
            await redis_client.delete(f"inews:user:{guardian}:following")
            
            deleted_guardians.append(guardian)
            deleted_count += 1
        
        # Clear the Guardians set
        await redis_client.delete("inews:guardians")
        
        return {
            "success": True,
            "message": f"🗑️ Deleted {deleted_count} Guardian accounts",
            "deleted_count": deleted_count,
            "deleted_guardians": deleted_guardians
        }
    
    except Exception as e:
        print(f"[Guardian Admin] Error resetting Guardians: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


# ==================== SUBSCRIPTION ADMIN ENDPOINTS ====================

@router.get("/subscriptions/stats")
async def get_subscription_stats(
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get subscription statistics and revenue metrics"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Scan all subscription keys
        total_subscribers = 0
        monthly_subscribers = 0
        annual_subscribers = 0
        monthly_revenue = 0.0
        annual_revenue = 0.0
        
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:subscription:*",
                count=100
            )
            
            for key in keys:
                sub_data = await redis_client.hgetall(key)
                if not sub_data:
                    continue
                
                is_active = sub_data.get("is_active", "false") == "true"
                tier = sub_data.get("tier", "")
                billing_period = sub_data.get("billing_period", "")
                
                if is_active:
                    # Check if not expired
                    end_date_str = sub_data.get("end_date", "")
                    if end_date_str:
                        try:
                            end_date = datetime.fromisoformat(end_date_str)
                            if end_date > datetime.utcnow():
                                total_subscribers += 1
                                if billing_period == "monthly":
                                    monthly_subscribers += 1
                                    monthly_revenue += 9.99
                                elif billing_period == "annual":
                                    annual_subscribers += 1
                                    annual_revenue += 99.99
                        except Exception:
                            pass
            
            if cursor == 0:
                break
        
        # Calculate total revenue (annualized)
        total_revenue = (monthly_revenue * 12) + annual_revenue
        
        return {
            "success": True,
            "stats": {
                "total_subscribers": total_subscribers,
                "monthly_subscribers": monthly_subscribers,
                "annual_subscribers": annual_subscribers,
                "monthly_revenue": round(monthly_revenue, 2),
                "annual_revenue": round(annual_revenue, 2),
                "total_revenue": round(total_revenue, 2)
            }
        }
    
    except Exception as e:
        print(f"[Admin] Error fetching subscription stats: {e}")
        raise HTTPException(500, f"Failed to fetch subscription stats: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/subscriptions/recent")
async def get_recent_subscriptions(
    limit: int = 10,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get recent subscriptions"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all subscriptions
        subscriptions = []
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:subscription:*",
                count=100
            )
            
            for key in keys:
                sub_data = await redis_client.hgetall(key)
                if not sub_data:
                    continue
                
                username = key.split(":")[-1]
                subscriptions.append({
                    "username": username,
                    "tier": sub_data.get("tier", ""),
                    "billing_period": sub_data.get("billing_period", ""),
                    "start_date": sub_data.get("start_date", ""),
                    "end_date": sub_data.get("end_date", ""),
                    "is_active": sub_data.get("is_active", "false") == "true",
                    "auto_renew": sub_data.get("auto_renew", "false") == "true",
                    "created_at": sub_data.get("start_date", "")  # Sort by start_date
                })
            
            if cursor == 0:
                break
        
        # Sort by created_at (start_date) descending
        subscriptions.sort(key=lambda x: x["created_at"], reverse=True)
        
        return {
            "success": True,
            "subscriptions": subscriptions[:limit]
        }
    
    except Exception as e:
        print(f"[Admin] Error fetching recent subscriptions: {e}")
        raise HTTPException(500, f"Failed to fetch recent subscriptions: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/subscriptions/user/{username}")
async def get_user_subscription(
    username: str,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get detailed subscription info for a specific user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if user exists
        user_key = f"inews:user:{username}"
        user_exists = await redis_client.exists(user_key)
        if not user_exists:
            raise HTTPException(404, "User not found")
        
        # Get subscription data
        sub_key = f"inews:subscription:{username}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if not sub_data:
            return {
                "success": True,
                "subscription": {
                    "username": username,
                    "tier": "",
                    "billing_period": "",
                    "start_date": "",
                    "end_date": "",
                    "is_active": False,
                    "auto_renew": False,
                    "subscription_history": []
                }
            }
        
        return {
            "success": True,
            "subscription": {
                "username": username,
                "tier": sub_data.get("tier", ""),
                "billing_period": sub_data.get("billing_period", ""),
                "start_date": sub_data.get("start_date", ""),
                "end_date": sub_data.get("end_date", ""),
                "is_active": sub_data.get("is_active", "false") == "true",
                "auto_renew": sub_data.get("auto_renew", "false") == "true",
                "cancelled_at": sub_data.get("cancelled_at", ""),
                "subscription_history": []  # TODO: Implement subscription history tracking
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Admin] Error fetching user subscription: {e}")
        raise HTTPException(500, f"Failed to fetch user subscription: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


class GrantSubscriptionRequest(BaseModel):
    username: str
    tier: str  # "monthly" or "annual"


@router.post("/subscriptions/grant")
async def grant_premium_subscription(
    request: GrantSubscriptionRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Manually grant premium subscription to a user (admin-only)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Validate user exists
        user_key = f"inews:user:{request.username}"
        user_exists = await redis_client.exists(user_key)
        if not user_exists:
            raise HTTPException(404, f"User {request.username} not found")
        
        # Validate tier
        if request.tier not in ["monthly", "annual"]:
            raise HTTPException(400, "Tier must be 'monthly' or 'annual'")
        
        # Calculate dates
        start_date = datetime.utcnow()
        if request.tier == "monthly":
            end_date = start_date + timedelta(days=30)
            billing_period = "monthly"
        else:
            end_date = start_date + timedelta(days=365)
            billing_period = "annual"
        
        # Create subscription
        sub_key = f"inews:subscription:{request.username}"
        sub_data = {
            "tier": "premium",
            "billing_period": billing_period,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "is_active": "true",
            "auto_renew": "false",  # Admin grants don't auto-renew
            "granted_by_admin": current_user["username"],
            "granted_at": datetime.utcnow().isoformat()
        }
        
        await redis_client.hset(sub_key, mapping=sub_data)
        
        return {
            "success": True,
            "message": f"Successfully granted {request.tier} premium to @{request.username}",
            "subscription": sub_data
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Admin] Error granting premium: {e}")
        raise HTTPException(500, f"Failed to grant premium: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


class RevokeSubscriptionRequest(BaseModel):
    username: str


@router.post("/subscriptions/revoke")
async def revoke_premium_subscription(
    request: RevokeSubscriptionRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Manually revoke premium subscription from a user (admin-only)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if subscription exists
        sub_key = f"inews:subscription:{request.username}"
        sub_data = await redis_client.hgetall(sub_key)
        
        if not sub_data:
            raise HTTPException(404, f"No subscription found for {request.username}")
        
        # Mark as cancelled immediately
        await redis_client.hset(sub_key, mapping={
            "is_active": "false",
            "auto_renew": "false",
            "cancelled_at": datetime.utcnow().isoformat(),
            "revoked_by_admin": current_user["username"],
            "revoked_at": datetime.utcnow().isoformat()
        })
        
        return {
            "success": True,
            "message": f"Successfully revoked premium from @{request.username}"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Admin] Error revoking premium: {e}")
        raise HTTPException(500, f"Failed to revoke premium: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


class FreezeAccountRequest(BaseModel):
    username: str
    reason: str


@router.post("/accounts/freeze")
async def freeze_user_account(
    request: FreezeAccountRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    ADMIN ONLY: Freeze a user's USDx account for security reasons
    Frozen accounts cannot send tips, withdraw, or bet
    They can still receive earnings and deposits
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_mgr = USDxCreatorBalanceManager(redis_client)
        
        # Check if user exists
        user_key = f"inews:user:{request.username}"
        user_exists = await redis_client.exists(user_key)
        if not user_exists:
            raise HTTPException(404, f"User {request.username} not found")
        
        # Freeze the account
        success = await balance_mgr.freeze_account(
            user_id=request.username,
            reason=request.reason,
            admin_user=current_user["username"]
        )
        
        if not success:
            raise HTTPException(500, "Failed to freeze account")
        
        return {
            "success": True,
            "message": f"Successfully froze account @{request.username}",
            "reason": request.reason,
            "frozen_by": current_user["username"]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Admin] Error freezing account: {e}")
        raise HTTPException(500, f"Failed to freeze account: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


class UnfreezeAccountRequest(BaseModel):
    username: str


@router.post("/accounts/unfreeze")
async def unfreeze_user_account(
    request: UnfreezeAccountRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    ADMIN ONLY: Unfreeze a user's USDx account
    Restores full transfer capabilities
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_mgr = USDxCreatorBalanceManager(redis_client)
        
        # Check if user exists
        user_key = f"inews:user:{request.username}"
        user_exists = await redis_client.exists(user_key)
        if not user_exists:
            raise HTTPException(404, f"User {request.username} not found")
        
        # Unfreeze the account
        success = await balance_mgr.unfreeze_account(
            user_id=request.username,
            admin_user=current_user["username"]
        )
        
        if not success:
            raise HTTPException(500, "Failed to unfreeze account")
        
        return {
            "success": True,
            "message": f"Successfully unfroze account @{request.username}",
            "unfrozen_by": current_user["username"]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Admin] Error unfreezing account: {e}")
        raise HTTPException(500, f"Failed to unfreeze account: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/accounts/{username}/freeze-status")
async def get_account_freeze_status(
    username: str,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    ADMIN ONLY: Check if an account is frozen and get freeze details
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_mgr = USDxCreatorBalanceManager(redis_client)
        
        # Check if user exists
        user_key = f"inews:user:{username}"
        user_exists = await redis_client.exists(user_key)
        if not user_exists:
            raise HTTPException(404, f"User {username} not found")
        
        # Get freeze status
        freeze_info = await balance_mgr.is_account_frozen(username)
        
        return {
            "success": True,
            "username": username,
            "freeze_status": freeze_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Admin] Error checking freeze status: {e}")
        raise HTTPException(500, f"Failed to check freeze status: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/financials/reconcile-balances")
async def reconcile_all_balances(
    current_user: dict = Depends(require_inews_role("super_admin"))
):
    """
    SUPER_ADMIN ONLY: Reconcile all balance sheets from transaction ledger
    Rebuilds total_earned, total_penalized, total_sent, total_received, total_paid_out from scratch
    This fixes discrepancies between balance sheets and transaction ledger
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Step 1: Scan all transactions and aggregate by user
        user_aggregates = {}
        cursor = 0
        transaction_count = 0
        
        while True:
            cursor, keys = await redis_client.scan(cursor, match="inews:transaction:*", count=100)
            
            for key in keys:
                tx_data = await redis_client.hgetall(key)
                if not tx_data:
                    continue
                
                transaction_count += 1
                user_id = tx_data.get("user_id")
                tx_type = tx_data.get("type")
                amount = float(tx_data.get("amount", 0))
                
                if user_id not in user_aggregates:
                    user_aggregates[user_id] = {
                        "total_earned": 0.0,
                        "total_penalized": 0.0,
                        "total_received": 0.0,
                        "total_sent": 0.0,
                        "total_paid_out": 0.0
                    }
                
                # Aggregate based on transaction type
                if tx_type == "earnings":
                    if amount > 0:
                        user_aggregates[user_id]["total_earned"] += amount
                    else:
                        user_aggregates[user_id]["total_penalized"] += abs(amount)
                elif tx_type == "tip_received":
                    user_aggregates[user_id]["total_received"] += amount
                elif tx_type == "tip_sent":
                    user_aggregates[user_id]["total_sent"] += amount
                elif tx_type == "payout":
                    user_aggregates[user_id]["total_paid_out"] += amount
            
            if cursor == 0:
                break
        
        # Step 2: Update all balance sheets with recalculated totals
        updated_users = 0
        for user_id, aggregates in user_aggregates.items():
            balance_key = f"inews:balance:{user_id}"
            
            # Get current balance to preserve it
            current_balance = float(await redis_client.hget(balance_key, "balance") or 0)
            current_pending = float(await redis_client.hget(balance_key, "pending_earnings") or 0)
            
            # Update aggregated fields
            await redis_client.hset(balance_key, "total_earned", str(aggregates["total_earned"]))
            await redis_client.hset(balance_key, "total_penalized", str(aggregates["total_penalized"]))
            await redis_client.hset(balance_key, "total_received", str(aggregates["total_received"]))
            await redis_client.hset(balance_key, "total_sent", str(aggregates["total_sent"]))
            await redis_client.hset(balance_key, "total_paid_out", str(aggregates["total_paid_out"]))
            await redis_client.hset(balance_key, "last_updated", datetime.utcnow().isoformat())
            
            updated_users += 1
        
        # Calculate new totals
        total_earned_new = sum(agg["total_earned"] for agg in user_aggregates.values())
        total_penalized_new = sum(agg["total_penalized"] for agg in user_aggregates.values())
        total_received_new = sum(agg["total_received"] for agg in user_aggregates.values())
        total_sent_new = sum(agg["total_sent"] for agg in user_aggregates.values())
        total_paid_out_new = sum(agg["total_paid_out"] for agg in user_aggregates.values())
        
        return {
            "success": True,
            "message": "Balance reconciliation completed successfully",
            "reconciliation_summary": {
                "transactions_processed": transaction_count,
                "users_updated": updated_users,
                "total_earned": round(total_earned_new, 2),
                "total_penalized": round(total_penalized_new, 2),
                "total_received": round(total_received_new, 2),
                "total_sent": round(total_sent_new, 2),
                "total_paid_out": round(total_paid_out_new, 2),
                "net_earnings": round(total_earned_new - total_penalized_new, 2)
            },
            "reconciled_by": current_user["username"],
            "reconciled_at": datetime.utcnow().isoformat()
        }
    
    except Exception as e:
        print(f"[iNEWS Admin] Error reconciling balances: {e}")
        raise HTTPException(500, f"Balance reconciliation failed: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()
