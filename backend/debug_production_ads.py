#!/usr/bin/env python3
"""Debug production ads in DB 8"""
import redis.asyncio as redis
import asyncio
from config import settings
from datetime import datetime
import json

async def debug():
    url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    print(f"🔗 Connecting to: {url}")
    r = await redis.from_url(url, decode_responses=True)
    
    # Check rotation set
    active_set = await r.smembers("inews:ads:active")
    print(f"\n📊 Rotation Set (inews:ads:active): {len(active_set)} ads")
    print(f"   IDs: {list(active_set)}")
    
    # Check all ads for user
    user_ads = await r.zrange("inews:user:interchained:ads", 0, -1)
    print(f"\n📋 User 'interchained' has {len(user_ads)} total ads")
    
    # Check each ad in detail
    for ad_id in user_ads:
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await r.hgetall(ad_key)
        
        if not ad_data:
            print(f"\n❌ Ad {ad_id} - NO DATA")
            continue
        
        status = ad_data.get("status", "unknown")
        title = ad_data.get("title", "no title")[:40]
        balance = float(ad_data.get("balance", 0))
        daily_cap = float(ad_data.get("daily_budget_cap", 0))
        end_date = ad_data.get("end_date", "no end date")
        
        print(f"\n📌 {ad_id}")
        print(f"   Title: {title}")
        print(f"   Status: {status}")
        print(f"   Balance: ${balance:.2f}")
        print(f"   Daily Cap: ${daily_cap:.2f}")
        print(f"   End Date: {end_date}")
        print(f"   In rotation set: {'✅' if ad_id in active_set else '❌'}")
        
        # Check if expired
        if end_date and end_date != "no end date":
            try:
                end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                now = datetime.utcnow().replace(tzinfo=end.tzinfo)
                if end < now:
                    print(f"   ⚠️  EXPIRED ({(now - end).days} days ago)")
            except:
                pass
        
        # Check daily spend
        today = datetime.utcnow().strftime('%Y-%m-%d')
        daily_spend_key = f"inews:ad:{ad_id}:daily_spend:{today}"
        daily_spend = await r.get(daily_spend_key)
        if daily_spend:
            print(f"   Today's spend: ${float(daily_spend):.2f}")
    
    # Test the selector logic
    print("\n\n🔍 TESTING SELECTOR LOGIC...")
    from news.ad_selector import AdSelector
    selector = AdSelector(r)
    next_ad = await selector.get_next_ad()
    
    if next_ad:
        print(f"✅ Selector returned ad: {next_ad.get('id')} - {next_ad.get('title')}")
    else:
        print(f"❌ Selector returned None (no eligible ads)")
    
    await r.aclose()

asyncio.run(debug())
