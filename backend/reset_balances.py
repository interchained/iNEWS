#!/usr/bin/env python3
"""
Reset all iNEWS user balances to $20 USDx for clean testing
"""
import redis.asyncio as redis
import asyncio
import os
from datetime import datetime

RESET_BALANCE = 20.00  # $20 USDx per user

async def reset_all_balances():
    """Reset all iNEWS user balances to $20 USDx"""
    REDIS_DB = int(os.getenv("REDIS_DB", "8"))
    r = await redis.from_url(f'redis://localhost:6379/{REDIS_DB}', decode_responses=True)
    
    try:
        print(f"\n🔄 Resetting all iNEWS user balances to ${RESET_BALANCE} USDx\n")
        
        # Get all balance keys (only 3-part keys, filter out metadata)
        cursor = 0
        all_keys = []
        pattern = "inews:balance:*"
        
        while True:
            cursor, keys = await r.scan(cursor, match=pattern, count=100)
            all_keys.extend(keys)
            if cursor == 0:
                break
        
        # Filter to only actual balance hashes (3 parts: inews:balance:username)
        balance_keys = [k for k in all_keys if k.count(':') == 2]
        
        print(f"📊 Found {len(balance_keys)} user balances\n")
        
        reset_count = 0
        total_old_balance = 0.0
        
        for key in sorted(balance_keys):
            username = key.split(':')[2]
            
            # Get current balance
            old_balance = await r.hget(key, 'balance')
            old_balance = float(old_balance) if old_balance else 0.0
            total_old_balance += old_balance
            
            # Reset balance atomically
            timestamp = datetime.utcnow().isoformat()
            
            await r.hset(key, mapping={
                'balance': str(RESET_BALANCE),
                'total_earned': '0.0',
                'total_penalized': '0.0',
                'total_paid_out': '0.0',
                'total_received': '0.0',
                'total_sent': '0.0',
                'pending_earnings': '0.0',
                'total_bet': '0.0',
                'total_won': '0.0',
                'last_updated': timestamp
            })
            
            reset_count += 1
            print(f"   ✓ {username:20s} ${old_balance:>10,.2f} → ${RESET_BALANCE:>6,.2f}")
        
        print(f"\n{'='*60}")
        print(f"✅ Reset {reset_count} user balances")
        print(f"   Old total supply: ${total_old_balance:,.2f} USDx")
        print(f"   New total supply: ${reset_count * RESET_BALANCE:,.2f} USDx")
        print(f"{'='*60}\n")
        
    finally:
        await r.aclose()

if __name__ == "__main__":
    asyncio.run(reset_all_balances())
