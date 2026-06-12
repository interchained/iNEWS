#!/usr/bin/env python3
"""Check production ad status in detail"""
import redis.asyncio as redis
import asyncio
from config import settings

async def check():
    url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    print(f"🔗 Connecting to: {url}")
    print(f"   (Expected: redis://localhost:6379/8 for production)\n")
    
    r = await redis.from_url(url, decode_responses=True)
    
    # 1. Check user's ads
    ad_ids = await r.zrange("inews:user:interchained:ads", 0, -1)
    print(f"📋 User 'interchained' has {len(ad_ids)} ads registered\n")
    
    # 2. Check each ad's status
    for ad_id in ad_ids:
        ad_data = await r.hgetall(f"inews:ad:{ad_id}")
        if ad_data:
            print(f"  Ad: {ad_id[:8]}...")
            print(f"    Title: {ad_data.get('title', 'N/A')[:50]}")
            print(f"    Status: {ad_data.get('status', 'N/A')}")
            print(f"    Advertiser: {ad_data.get('advertiser', 'N/A')}")
            print()
    
    # 3. Check rotation
    rotation = await r.smembers("inews:ads:active")
    print(f"🎯 Active rotation has {len(rotation)} ads")
    if rotation:
        for ad_id in rotation:
            print(f"  - {ad_id[:8] if isinstance(ad_id, str) else ad_id.decode()[:8]}...")
    else:
        print("   ⚠️  ROTATION IS EMPTY!")
    
    await r.aclose()

asyncio.run(check())
