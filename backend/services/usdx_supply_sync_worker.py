"""
USDx Supply Sync Worker
Calculates total USDx in circulation by summing all user wallet balances.
Runs every 10 seconds to keep otc:usdx_supply perfectly synced.
"""

import asyncio
import redis.asyncio as redis
from datetime import datetime


async def calculate_total_usdx_supply(r: redis.Redis) -> float:
    """
    Calculate total USDx in circulation by summing all user wallet balances.
    Wallet balances are stored as Redis hashes: inews:balance:{username}
    with a "usdx" field containing the balance.
    Returns the total USDx supply.
    """
    try:
        total_supply = 0.0
        cursor = 0
        wallet_count = 0
        
        # Scan all wallet keys (pattern: inews:balance:{username})
        while True:
            cursor, keys = await r.scan(cursor, match="inews:balance:*", count=100)
            
            for key in keys:
                try:
                    # Skip non-balance keys (like inews:balance:*:tips:received, etc.)
                    if key.count(":") > 2:
                        continue
                    
                    wallet_count += 1
                    
                    # Get the "balance" field from the hash (USDx balance)
                    balance = await r.hget(key, "balance")
                    if balance:
                        total_supply += float(balance)
                        if wallet_count <= 5:  # Debug: show first 5 balances
                            print(f"💱 [DEBUG] {key}: {balance} USDx")
                    else:
                        if wallet_count <= 3:  # Debug: show first 3 missing balances
                            all_fields = await r.hgetall(key)
                            print(f"💱 [DEBUG] {key}: NO 'balance' field (fields: {list(all_fields.keys() if all_fields else [])})")
                except Exception as e:
                    print(f"⚠️  Error reading {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        print(f"💱 [DEBUG] Scanned {wallet_count} wallets, total: {total_supply} USDx")
        return round(total_supply, 2)
        
    except Exception as e:
        print(f"❌ Error calculating USDx supply: {e}")
        return 0.0


async def sync_usdx_supply(r: redis.Redis):
    """
    Sync USDx supply with actual user wallet balances.
    Updates otc:usdx_supply with the real total.
    """
    try:
        # Calculate actual circulating supply
        actual_supply = await calculate_total_usdx_supply(r)
        print(f"💱 [DEBUG] Calculated USDx supply: {actual_supply} USDx")
        
        # Get current tracked supply
        current_supply = float(await r.get("otc:usdx_supply") or "0")
        print(f"💱 [DEBUG] Current tracked supply: {current_supply} USDx")
        
        # Update if different
        if actual_supply != current_supply:
            await r.set("otc:usdx_supply", str(actual_supply))
            
            # Recalculate OTC rate
            from api.otc_manager import calculate_otc_rate, record_rate_history
            new_rate = await calculate_otc_rate(r)
            await record_rate_history(r, new_rate)
            
            print(f"💱 USDx supply synced: {current_supply} → {actual_supply} USDx (Δ {actual_supply - current_supply:+.2f})")
            print(f"💱 New OTC rate: {new_rate} USDx per ITC")
        else:
            print(f"💱 [DEBUG] No change in supply, skipping update")
        
    except Exception as e:
        print(f"❌ Error syncing USDx supply: {e}")
        import traceback
        traceback.print_exc()


async def start_usdx_supply_sync_worker(redis_client: redis.Redis, sync_interval: int = 10):
    """
    Start USDx supply sync worker.
    Runs every {sync_interval} seconds (default 10s).
    """
    print(f"💱 Starting USDx supply sync worker (syncing every {sync_interval}s)...")
    print(f"💱 [DEBUG] Worker loop started, waiting for first cycle...")
    
    while True:
        try:
            print(f"💱 [DEBUG] Starting sync cycle...")
            await sync_usdx_supply(redis_client)
            print(f"💱 [DEBUG] Sync cycle completed, sleeping {sync_interval}s...")
            await asyncio.sleep(sync_interval)
        except Exception as e:
            print(f"❌ USDx supply sync worker error: {e}")
            import traceback
            traceback.print_exc()
            await asyncio.sleep(sync_interval)
