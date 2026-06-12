#!/usr/bin/env python3
"""
Upgrade all Guardian accounts to Premium tier for feed algorithm testing.
Makes Guardians' content prioritized in the feed.
"""

import redis.asyncio as redis
import asyncio
import os
from datetime import datetime, timedelta

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

GUARDIAN_USERNAMES = [
    "guardian1", "guardian2", "guardian3", "guardian4", "guardian5",
    "guardian6", "guardian7", "guardian8", "guardian9", "guardian10",
    "satoshi", "vitalik", "nakamoto", "hodler", "degen",
    "whale", "moonboy", "cryptopunk", "bitcoiner", "etherean"
]

async def upgrade_guardians_to_premium():
    """Upgrade all Guardians to Premium tier"""
    redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
    
    print("=" * 80)
    print("UPGRADING GUARDIANS TO PREMIUM TIER")
    print("=" * 80)
    print()
    
    premium_tier = "premium"  # Top tier
    expiry = datetime.now() + timedelta(days=365)  # 1 year premium
    expiry_str = expiry.isoformat()
    
    upgraded = 0
    
    for username in GUARDIAN_USERNAMES:
        user_key = f"inews:user:{username}"
        
        # Check if user exists
        exists = await redis_client.exists(user_key)
        if not exists:
            print(f"   ⚠️  {username} - User not found, skipping")
            continue
        
        # Set subscription tier and expiry on user record
        await redis_client.hset(user_key, "subscription_tier", premium_tier)
        await redis_client.hset(user_key, "subscription_expires_at", expiry_str)
        await redis_client.hset(user_key, "is_premium", "true")
        
        # Create active subscription record (for feed algorithm detection)
        sub_key = f"inews:subscription:{username}"
        await redis_client.hset(sub_key, "tier", premium_tier)
        await redis_client.hset(sub_key, "status", "active")
        await redis_client.hset(sub_key, "expires_at", expiry_str)
        await redis_client.hset(sub_key, "created_at", datetime.now().isoformat())
        
        print(f"   ✅ {username} → Premium (expires: {expiry.strftime('%Y-%m-%d')})")
        upgraded += 1
    
    await redis_client.aclose()
    
    print()
    print("=" * 80)
    print(f"✅ UPGRADED {upgraded}/20 GUARDIANS TO PREMIUM")
    print("=" * 80)
    print()
    print("🎯 Feed algorithm will now prioritize Guardian content!")
    print("📊 Test the feed to see premium posts ranked higher")
    print()

if __name__ == "__main__":
    asyncio.run(upgrade_guardians_to_premium())
