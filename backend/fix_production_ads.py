#!/usr/bin/env python3
"""Quick production ad fix - run this on production server"""
import redis.asyncio as redis
import asyncio
from config import settings
from datetime import datetime

async def fix():
    url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    print(f"🔗 {url}")
    r = await redis.from_url(url, decode_responses=True)
    
    # Get user's ad IDs
    ad_ids_to_fix = await r.zrange("inews:user:interchained:ads", 0, -1)
    print(f"📋 Found {len(ad_ids_to_fix)} ads for interchained")
    
    fixed = 0
    for ad_id in ad_ids_to_fix:
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await r.hgetall(ad_key)
        
        if not ad_data:
            print(f"  ❌ {ad_id}: no data found")
            continue
        
        status = ad_data.get("status", "unknown")
        advertiser = ad_data.get("advertiser", "")
        title = ad_data.get("title", "no title")[:40]
        
        print(f"\n  📌 {ad_id[:8]}... | {title}")
        print(f"     Status: {status} | Advertiser: {advertiser or 'MISSING'}")
        
        # Fix missing advertiser
        if not advertiser:
            await r.hset(ad_key, "advertiser", "interchained")
            print(f"     ✅ Set advertiser to 'interchained'")
            fixed += 1
        
        # Add to rotation if active
        if status == "active":
            await r.sadd("inews:ads:active", ad_id)
            print(f"     ✅ Added to rotation")
    
    # Check final rotation
    final = await r.smembers("inews:ads:active")
    print(f"\n🎯 Final: {len(final)} ads in rotation")
    print(f"🔧 Fixed {fixed} advertiser fields")
    
    await r.aclose()

asyncio.run(fix())
