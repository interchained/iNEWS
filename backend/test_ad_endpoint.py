#!/usr/bin/env python3
"""Test the ad endpoint directly on production"""
import asyncio
import redis.asyncio as redis
from config import settings

async def test():
    print("🧪 Testing Ad Endpoint Logic\n")
    
    # Connect to Redis
    redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    print(f"📍 Redis: {redis_url}")
    print(f"📍 DB: {settings.REDIS_DB}\n")
    
    r = await redis.from_url(redis_url, decode_responses=True)
    
    # Import the selector
    from news.ad_selector import AdSelector
    
    # Create instance
    selector = AdSelector(r)
    
    # Try to get next ad
    print("🔍 Calling selector.get_next_ad()...")
    ad = await selector.get_next_ad()
    
    if ad:
        print(f"✅ SUCCESS! Got ad:")
        print(f"   ID: {ad.get('id')}")
        print(f"   Title: {ad.get('title')}")
        print(f"   Advertiser: {ad.get('advertiser')}")
        print(f"   Image: {ad.get('image_url')}")
    else:
        print(f"❌ FAILED! Selector returned None")
        print(f"\n🔎 Debugging...")
        
        # Check rotation set
        active = await r.smembers("inews:ads:active")
        print(f"   Active ads in rotation: {len(active)}")
        
        # Check balance
        balance_key = "inews:balance:interchained"
        balance = await r.hget(balance_key, "balance")
        print(f"   User balance: ${balance or '0'}")
        
        # Check rates
        ppi = await r.hget("inews:ad:config", "ppi_rate")
        print(f"   PPI rate: ${ppi or '0.01'}")
    
    await r.aclose()

asyncio.run(test())
