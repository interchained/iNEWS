#!/usr/bin/env python3
"""Check USDx balance key for advertiser"""
import redis.asyncio as redis
import asyncio
from config import settings

async def check():
    url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    print(f"🔗 {url}\n")
    r = await redis.from_url(url, decode_responses=True)
    
    advertiser = "interchained"
    
    # Check all possible balance key patterns
    patterns = [
        f"inews:user:{advertiser}:balance",
        f"user:{advertiser}:usdx_balance",
        f"usdx:balance:{advertiser}",
        f"inews:balance:{advertiser}",
    ]
    
    print(f"🔍 Checking balance keys for user '{advertiser}':\n")
    
    for pattern in patterns:
        # Try as hash
        hash_data = await r.hgetall(pattern)
        if hash_data:
            print(f"✅ HASH: {pattern}")
            print(f"   Data: {hash_data}\n")
        
        # Try as string
        string_data = await r.get(pattern)
        if string_data:
            print(f"✅ STRING: {pattern}")
            print(f"   Value: {string_data}\n")
    
    # Search for ANY key with "interchained" and "balance"
    print("🔎 Searching for all keys with 'balance' and 'interchained':")
    cursor = 0
    while True:
        cursor, keys = await r.scan(cursor, match="*balance*", count=100)
        for key in keys:
            if "interchained" in key.lower() or "balance" in key.lower():
                # Check type
                key_type = await r.type(key)
                if key_type == "hash":
                    data = await r.hgetall(key)
                    print(f"   HASH: {key} = {data}")
                elif key_type == "string":
                    data = await r.get(key)
                    print(f"   STRING: {key} = {data}")
        if cursor == 0:
            break
    
    await r.aclose()

asyncio.run(check())
