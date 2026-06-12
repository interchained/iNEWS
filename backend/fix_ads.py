#!/usr/bin/env python3
"""
Ad System Repair Script
Fixes missing advertiser fields, restores paused ads, and rebuilds rotation
"""
import redis.asyncio as redis
import asyncio
from datetime import datetime

async def fix_ads():
    r = await redis.from_url('redis://localhost:6379/8', decode_responses=True)
    
    print("🔧 AD SYSTEM REPAIR SCRIPT")
    print("=" * 60)
    
    # Step 1: Find ALL ads (scan all keys)
    print("\n📊 Step 1: Scanning for all ad keys...")
    all_ad_keys = []
    async for key in r.scan_iter(match="inews:ad:*"):
        all_ad_keys.append(key)
    
    print(f"   Found {len(all_ad_keys)} total ads in database")
    
    # Step 2: Check current rotation
    active_rotation = await r.smembers('inews:ads:active')
    print(f"   Current active rotation: {len(active_rotation)} ads")
    
    # Step 3: Process each ad
    print("\n🔨 Step 2: Processing and fixing ads...")
    fixed_count = 0
    reactivated_count = 0
    added_to_rotation = 0
    
    for ad_key in all_ad_keys:
        ad_id = ad_key.replace("inews:ad:", "")
        
        # Check key type first
        key_type = await r.type(ad_key)
        if key_type != "hash":
            print(f"   ⚠️  Skipping {ad_id} (type: {key_type}, not hash)")
            continue
        
        ad_data = await r.hgetall(ad_key)
        
        if not ad_data:
            print(f"   ⚠️  Empty ad data for {ad_id}, skipping")
            continue
        
        needs_update = False
        updates = {}
        
        # Fix 1: Missing advertiser field
        if not ad_data.get("advertiser"):
            # Try to find advertiser from user ads list
            found_advertiser = None
            async for user_ads_key in r.scan_iter(match="inews:user:*:ads"):
                user_ad_ids = await r.zrange(user_ads_key, 0, -1)
                if ad_id in user_ad_ids:
                    # Extract username from key: inews:user:USERNAME:ads
                    username = user_ads_key.replace("inews:user:", "").replace(":ads", "")
                    found_advertiser = username
                    break
            
            if found_advertiser:
                updates["advertiser"] = found_advertiser
                needs_update = True
                print(f"   ✅ Fixed advertiser for {ad_id}: {found_advertiser}")
                fixed_count += 1
            else:
                updates["advertiser"] = "unknown"
                needs_update = True
                print(f"   ⚠️  Set advertiser to 'unknown' for {ad_id}")
                fixed_count += 1
        
        # Fix 2: Check if paused but should be active
        status = ad_data.get("status", "")
        end_date_str = ad_data.get("end_date", "")
        
        if status == "paused" and end_date_str:
            try:
                end_date = datetime.fromisoformat(end_date_str.replace('Z', '+00:00'))
                now = datetime.utcnow()
                
                if end_date > now:
                    # Campaign hasn't ended, reactivate it
                    updates["status"] = "active"
                    needs_update = True
                    print(f"   🔄 Reactivated ad {ad_id} (ends {end_date_str})")
                    reactivated_count += 1
            except Exception as e:
                print(f"   ⚠️  Error parsing date for {ad_id}: {e}")
        
        # Apply updates
        if needs_update:
            await r.hset(ad_key, mapping=updates)
        
        # Fix 3: Re-add active ads to rotation
        current_status = updates.get("status") or ad_data.get("status")
        if current_status == "active":
            # Check if already in rotation
            is_in_rotation = await r.sismember('inews:ads:active', ad_id)
            if not is_in_rotation:
                await r.sadd('inews:ads:active', ad_id)
                print(f"   ➕ Added {ad_id} to active rotation")
                added_to_rotation += 1
    
    # Step 4: Summary
    print("\n" + "=" * 60)
    print("✅ REPAIR COMPLETE")
    print("=" * 60)
    print(f"📊 Total ads processed: {len(all_ad_keys)}")
    print(f"🔧 Advertiser fields fixed: {fixed_count}")
    print(f"🔄 Ads reactivated: {reactivated_count}")
    print(f"➕ Ads added to rotation: {added_to_rotation}")
    
    # Step 5: Show final state
    final_rotation = await r.smembers('inews:ads:active')
    print(f"\n🎯 Final active rotation: {len(final_rotation)} ads")
    
    if final_rotation:
        print("\n📋 Active Ads:")
        for ad_id_bytes in list(final_rotation)[:10]:
            ad_id = ad_id_bytes if isinstance(ad_id_bytes, str) else ad_id_bytes.decode()
            ad_data = await r.hgetall(f'inews:ad:{ad_id}')
            advertiser = ad_data.get('advertiser', 'unknown')
            title = ad_data.get('title', 'No title')
            impressions = ad_data.get('impression_count', '0')
            clicks = ad_data.get('click_count', '0')
            print(f"   • {ad_id[:8]}... | {advertiser} | {title[:30]} | {impressions} imp, {clicks} clicks")
        
        if len(final_rotation) > 10:
            print(f"   ... and {len(final_rotation) - 10} more")
    
    await r.aclose()
    print("\n✨ All done!")

if __name__ == "__main__":
    asyncio.run(fix_ads())
