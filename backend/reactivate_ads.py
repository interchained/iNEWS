#!/usr/bin/env python3
"""Reactivate paused ads and add to rotation"""
import redis.asyncio as redis
import asyncio
from config import settings
from datetime import datetime

async def reactivate():
    url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    print(f"🔗 {url}")
    r = await redis.from_url(url, decode_responses=True)
    
    # Get user's ads
    ad_ids = await r.zrange("inews:user:interchained:ads", 0, -1)
    print(f"📋 Found {len(ad_ids)} ads")
    
    reactivated = 0
    for ad_id in ad_ids:
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await r.hgetall(ad_key)
        
        if not ad_data:
            continue
        
        status = ad_data.get("status")
        title = ad_data.get("title", "no title")[:40]
        end_date_str = ad_data.get("end_date", "")
        
        print(f"\n  📌 {title}")
        print(f"     Status: {status}")
        
        # Check if campaign hasn't expired
        if end_date_str:
            try:
                end_date = datetime.fromisoformat(end_date_str.replace('Z', '+00:00'))
                now = datetime.utcnow()
                
                if end_date < now:
                    print(f"     ⏰ EXPIRED (ended {end_date_str})")
                    continue
            except:
                pass
        
        # Reactivate if paused
        if status == "paused":
            await r.hset(ad_key, "status", "active")
            await r.sadd("inews:ads:active", ad_id)
            print(f"     ✅ REACTIVATED and added to rotation")
            reactivated += 1
        elif status == "active":
            await r.sadd("inews:ads:active", ad_id)
            print(f"     ✅ Added to rotation")
    
    # Check final rotation
    final = await r.smembers("inews:ads:active")
    print(f"\n🎯 {len(final)} ads now in rotation")
    print(f"🔄 Reactivated {reactivated} paused ads")
    
    await r.aclose()

asyncio.run(reactivate())
