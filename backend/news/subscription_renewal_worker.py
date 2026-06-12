"""
iNEWS Subscription Auto-Renewal Worker
Checks expiring subscriptions daily and auto-renews from USDx balance
"""
import redis.asyncio as redis
import asyncio
from datetime import datetime, timedelta
import os

from news.atomic_balance import USDxCreatorBalanceManager

async def process_subscription_renewals(redis_client: redis.Redis):
    """Check for expiring subscriptions and auto-renew if balance sufficient"""
    try:
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        # Get all subscription keys
        pattern = "inews:subscription:*"
        cursor = 0
        renewed_count = 0
        failed_count = 0
        
        while True:
            cursor, keys = await redis_client.scan(cursor, match=pattern, count=100)
            
            for key in keys:
                try:
                    sub_data = await redis_client.hgetall(key)  # type: ignore
                    
                    # Skip if subscription doesn't exist or is already inactive without auto-renew
                    if not sub_data or (sub_data.get("is_active") != "true" and sub_data.get("auto_renew") != "true"):
                        continue
                    
                    # Check expiration status
                    try:
                        end_date = datetime.fromisoformat(sub_data["end_date"])
                        now = datetime.utcnow()
                        time_until_expiry = (end_date - now).total_seconds()
                        
                        # Attempt renewal if expired/expiring AND auto_renew is enabled
                        if time_until_expiry <= 86400 and sub_data.get("auto_renew") == "true":
                            username = sub_data.get("user_id", "")
                            billing_period = sub_data.get("billing_period", "monthly")
                            
                            # Get renewal price
                            if billing_period == "monthly":
                                price = 9.99
                                days = 30
                            else:  # annual
                                price = 99.99
                                days = 365
                            
                            # Try to deduct from balance
                            success, new_balance, tx_id, actual_deducted = await balance_manager.deduct_balance(
                                user_id=username,
                                amount=price,
                                description=f"Premium subscription renewal ({billing_period})",
                                transaction_type="subscription_renewal"
                            )
                            
                            if success:
                                # Extend subscription from current end_date
                                new_end_date = end_date + timedelta(days=days)
                                
                                await redis_client.hset(key, mapping={  # type: ignore
                                    "end_date": new_end_date.isoformat(),
                                    "is_active": "true",
                                    "last_renewed": now.isoformat(),
                                    "renewals_count": str(int(sub_data.get("renewals_count", "0")) + 1)
                                })
                                
                                # Add to history
                                history_key = f"inews:subscription_history:{username}"
                                await redis_client.lpush(  # type: ignore
                                    history_key,
                                    f"{now.isoformat()}|{new_end_date.isoformat()}|{billing_period}|${price:.2f} (auto-renewal)"
                                )
                                
                                renewed_count += 1
                                print(f"✅ [iNEWS] Auto-renewed {username}'s {billing_period} subscription (${price:.2f} USDx, new end: {new_end_date.isoformat()})")
                            else:
                                # Insufficient balance - disable auto-renewal and expire subscription
                                await redis_client.hset(key, mapping={  # type: ignore
                                    "is_active": "false",
                                    "auto_renew": "false",
                                    "auto_renew_failed": "true",
                                    "auto_renew_failed_reason": "insufficient_balance",
                                    "auto_renew_failed_at": now.isoformat()
                                })
                                
                                failed_count += 1
                                print(f"⚠️ [iNEWS] Failed to renew {username}'s subscription - insufficient balance (needs ${price:.2f} USDx)")
                        
                        # Expire subscriptions that are past end date WITHOUT auto-renewal
                        elif time_until_expiry <= 0 and sub_data.get("auto_renew") != "true" and sub_data.get("is_active") == "true":
                            username = sub_data.get("user_id", "")
                            await redis_client.hset(key, "is_active", "false")  # type: ignore
                            print(f"🔴 [iNEWS] Expired {username}'s subscription (auto-renew disabled)")
                    
                    except (ValueError, KeyError) as e:
                        print(f"⚠️ [iNEWS] Invalid date format in subscription {key}: {e}")
                        continue
                
                except Exception as e:
                    print(f"⚠️ [iNEWS] Error processing subscription {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        if renewed_count > 0 or failed_count > 0:
            print(f"✅ [iNEWS] Subscription renewal check complete: {renewed_count} renewed, {failed_count} failed")
    
    except Exception as e:
        print(f"❌ [iNEWS] Subscription renewal worker error: {e}")

async def start_subscription_renewal_worker(redis_client: redis.Redis, check_interval: int = 3600):
    """
    Start subscription renewal worker
    
    Args:
        redis_client: Redis connection
        check_interval: Seconds between checks (default: 3600 = 1 hour)
    """
    print(f"🔄 [iNEWS] Starting subscription renewal worker (checking every {check_interval}s)")
    
    while True:
        try:
            await process_subscription_renewals(redis_client)
        except Exception as e:
            print(f"❌ [iNEWS] Renewal worker error: {e}")
        
        # Wait before next check
        await asyncio.sleep(check_interval)
