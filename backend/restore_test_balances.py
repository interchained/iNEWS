"""Restore test account USDx balances with correct Redis format"""
import asyncio
import redis.asyncio as redis
from config import settings
from datetime import datetime


async def restore_balances():
    redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    r = await redis.from_url(redis_url, decode_responses=True)
    
    print("💰 Restoring test account USDx balances...\n")
    
    # Test accounts with balances
    accounts = {
        "interchained": 10000.0,  # Super admin
        "alice": 500.0,
        "bob": 750.0,
        "carol": 1000.0,
        "dave": 250.0
    }
    
    timestamp = datetime.utcnow().isoformat()
    
    for username, balance in accounts.items():
        balance_key = f"inews:balance:{username}"
        
        # Create balance hash with correct format
        balance_data = {
            "balance": str(balance),
            "total_earned": "0.0",
            "total_penalized": "0.0",
            "total_paid_out": "0.0",
            "total_received": "0.0",
            "total_sent": "0.0",
            "pending_earnings": "0.0",
            "last_updated": timestamp,
            "created_at": timestamp
        }
        
        await r.hset(balance_key, mapping=balance_data)
        print(f"  ✅ Restored {username}: ${balance:.2f} USDx")
    
    print("\n🎉 All test balances restored!")
    await r.close()


if __name__ == "__main__":
    asyncio.run(restore_balances())
