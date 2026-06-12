#!/usr/bin/env python3
"""
Delete Creator Script - Removes all Redis data for a given username

Usage:
    # Dry run (preview what would be deleted):
    python delete_creator.py username --dry-run
    
    # Actually delete:
    python delete_creator.py username --confirm
    
    # For production (Redis DB 8):
    REDIS_DB=8 python delete_creator.py username --confirm
"""

import sys
import asyncio
import redis.asyncio as redis
from config import settings

async def find_user_keys(redis_client, username):
    """Find all Redis keys related to a user"""
    keys_to_delete = []
    
    # Direct user keys
    user_keys = [
        f"inews:user:{username}",
        f"inews:balance:{username}",
        f"inews:profile:{username}",
        f"inews:profile:{username}:bio",
        f"inews:profile:{username}:posts",
        f"inews:profile:{username}:followers",
        f"inews:profile:{username}:following",
        f"inews:profile:{username}:bookmarks",
        f"inews:profile:{username}:notifications",
        f"inews:wallet:{username}",
        f"inews:wallet:{username}:deposit_address",
        f"inews:freeze:{username}",
        f"inews:2fa:{username}",
        f"inews:quest:{username}:progress",
        f"inews:quest:{username}:completions",
        f"inews:referral:{username}",
    ]
    
    for key in user_keys:
        if await redis_client.exists(key):
            keys_to_delete.append(key)
    
    # Find user's posts
    post_ids_key = f"inews:profile:{username}:posts"
    if await redis_client.exists(post_ids_key):
        post_ids = await redis_client.smembers(post_ids_key)
        for post_id in post_ids:
            # Post data
            post_key = f"inews:post:{post_id}"
            if await redis_client.exists(post_key):
                keys_to_delete.append(post_key)
            
            # Post comments
            comments_key = f"inews:post:{post_id}:comments"
            if await redis_client.exists(comments_key):
                keys_to_delete.append(comments_key)
    
    # Find user's comments
    comment_pattern = f"inews:comment:*"
    cursor = 0
    while True:
        cursor, keys = await redis_client.scan(cursor, match=comment_pattern, count=100)
        for key in keys:
            try:
                key_type = await redis_client.type(key)
                if key_type == "hash":
                    comment_data = await redis_client.hgetall(key)
                    if comment_data.get("author") == username:
                        keys_to_delete.append(key)
            except Exception:
                # Skip malformed keys
                pass
        if cursor == 0:
            break
    
    # Find user's ad campaigns
    ad_pattern = f"inews:ad:*"
    cursor = 0
    while True:
        cursor, keys = await redis_client.scan(cursor, match=ad_pattern, count=100)
        for key in keys:
            try:
                key_type = await redis_client.type(key)
                if key_type == "hash":
                    ad_data = await redis_client.hgetall(key)
                    if ad_data.get("advertiser") == username:
                        keys_to_delete.append(key)
            except Exception:
                # Skip malformed keys
                pass
        if cursor == 0:
            break
    
    # Set memberships to remove
    set_removals = [
        ("inews:users", username),
        ("inews:premium:users", username),
    ]
    
    # Sorted set removals (leaderboards)
    zset_removals = [
        ("inews:leaderboard:creators", username),
        ("inews:leaderboard:earnings", username),
    ]
    
    return keys_to_delete, set_removals, zset_removals

async def delete_user(username, dry_run=True):
    """Delete all data for a user"""
    redis_client = None
    try:
        redis_url = settings.REDIS_URL
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"\n{'='*60}")
        print(f"{'DRY RUN - ' if dry_run else ''}Deleting user: {username}")
        print(f"Redis: {redis_url}")
        print(f"{'='*60}\n")
        
        # Find all keys
        keys, set_removals, zset_removals = await find_user_keys(redis_client, username)
        
        if not keys and not set_removals and not zset_removals:
            print(f"❌ No data found for user: {username}")
            return
        
        print(f"📋 Found {len(keys)} keys to delete:")
        for key in sorted(keys):
            print(f"  - {key}")
        
        if set_removals:
            print(f"\n📋 Set memberships to remove:")
            for set_key, member in set_removals:
                exists = await redis_client.sismember(set_key, member)
                if exists:
                    print(f"  - {set_key} → {member}")
        
        if zset_removals:
            print(f"\n📋 Sorted set memberships to remove:")
            for zset_key, member in zset_removals:
                score = await redis_client.zscore(zset_key, member)
                if score is not None:
                    print(f"  - {zset_key} → {member} (score: {score})")
        
        if dry_run:
            print(f"\n⚠️  DRY RUN MODE - No changes made")
            print(f"Run with --confirm to actually delete")
            return
        
        # Actually delete
        print(f"\n🗑️  Deleting {len(keys)} keys...")
        if keys:
            deleted = await redis_client.delete(*keys)
            print(f"✅ Deleted {deleted} keys")
        
        # Remove from sets
        for set_key, member in set_removals:
            removed = await redis_client.srem(set_key, member)
            if removed:
                print(f"✅ Removed from {set_key}")
        
        # Remove from sorted sets
        for zset_key, member in zset_removals:
            removed = await redis_client.zrem(zset_key, member)
            if removed:
                print(f"✅ Removed from {zset_key}")
        
        print(f"\n✅ User '{username}' has been completely removed!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        if redis_client:
            await redis_client.aclose()

def main():
    if len(sys.argv) < 2:
        print("Usage: python delete_creator.py <username> [--dry-run|--confirm]")
        print("\nExamples:")
        print("  python delete_creator.py testuser2 --dry-run")
        print("  python delete_creator.py testuser2 --confirm")
        print("  REDIS_DB=8 python delete_creator.py baduser --confirm")
        sys.exit(1)
    
    username = sys.argv[1]
    dry_run = True
    
    if len(sys.argv) > 2:
        if sys.argv[2] == "--confirm":
            dry_run = False
        elif sys.argv[2] != "--dry-run":
            print(f"Unknown flag: {sys.argv[2]}")
            print("Use --dry-run or --confirm")
            sys.exit(1)
    
    asyncio.run(delete_user(username, dry_run))

if __name__ == "__main__":
    main()
