"""Check USDx balances in Redis"""
import asyncio
import redis.asyncio as redis
from config import settings


async def check_balances():
    redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    r = await redis.from_url(redis_url, decode_responses=True)
    
    print("🔍 Checking balance keys...\n")
    
    # Scan for balance keys
    cursor = 0
    balance_keys = []
    while True:
        cursor, keys = await r.scan(cursor, match="inews:balance:*", count=100)
        balance_keys.extend(keys)
        if cursor == 0:
            break
    
    print(f"Found {len(balance_keys)} balance keys:")
    for key in sorted(balance_keys):
        key_type = await r.type(key)
        print(f"  - {key} (type: {key_type})")
        if key_type == "hash":
            balance_data = await r.hgetall(key)
            print(f"    Balance: ${balance_data.get('balance', '0')} USDx")
    
    print("\n🔍 Checking specific users...")
    for username in ["interchained", "alice", "bob", "carol", "dave"]:
        balance_key = f"inews:balance:{username}"
        exists = await r.exists(balance_key)
        if exists:
            balance = await r.hget(balance_key, "balance")
            print(f"  ✓ {username}: ${balance or '0'} USDx")
        else:
            print(f"  ❌ {username}: No balance record")
    
    await r.close()


if __name__ == "__main__":
    asyncio.run(check_balances())
