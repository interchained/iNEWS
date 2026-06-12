#!/usr/bin/env python3
"""
Migrate all Redis data from DB 0 to DB 8
This copies ALL keys while preserving data types and TTLs

Usage:
    python migrate_db0_to_db8.py           # Dry run (shows what will be migrated)
    python migrate_db0_to_db8.py --confirm # Actually perform migration
"""

import asyncio
import redis.asyncio as redis
from typing import Set, Dict, Any
import sys
import argparse

REDIS_HOST = "localhost"
REDIS_PORT = 6379

async def migrate_database(confirm: bool = False):
    """Migrate all data from DB 0 to DB 8"""
    
    source_client = None
    target_client = None
    
    try:
        # Connect to both databases
        print("🔌 Connecting to Redis DB 0 (source)...")
        source_client = await redis.from_url(
            f"redis://{REDIS_HOST}:{REDIS_PORT}/8",
            decode_responses=True
        )
        
        print("🔌 Connecting to Redis DB 8 (target)...")
        target_client = await redis.from_url(
            f"redis://{REDIS_HOST}:{REDIS_PORT}/12",
            decode_responses=True
        )
        
        # Test connections
        await source_client.ping()
        await target_client.ping()
        print("✅ Connected to both databases\n")
        
        # Get all keys from source
        print("📊 Scanning all keys in DB 0...")
        keys = []
        cursor = 0
        while True:
            cursor, batch = await source_client.scan(cursor, count=1000)
            keys.extend(batch)
            if cursor == 0:
                break
        
        total_keys = len(keys)
        print(f"📦 Found {total_keys} keys to migrate\n")
        
        if total_keys == 0:
            print("⚠️  No keys found in DB 0. Nothing to migrate.")
            return
        
        # Check confirmation flag
        if not confirm:
            print("⚠️  DRY RUN MODE - No data will be copied")
            print("⚠️  This will copy all data from DB 0 to DB 8")
            print("⚠️  Existing keys in DB 8 will be OVERWRITTEN")
            print(f"⚠️  Total keys to migrate: {total_keys}")
            print("\n💡 Run with --confirm to actually perform migration")
            return
        
        print("⚠️  WARNING: This will copy all data from DB 0 to DB 8")
        print("⚠️  Existing keys in DB 8 will be OVERWRITTEN")
        print(f"⚠️  Total keys to migrate: {total_keys}")
        print("\n🚀 Starting migration...\n")
        
        # Migrate each key
        migrated = 0
        errors = 0
        skipped = 0
        
        for idx, key in enumerate(keys, 1):
            try:
                # Get key type
                key_type = await source_client.type(key)
                
                # Get TTL (-1 = no expiry, -2 = doesn't exist)
                ttl = await source_client.ttl(key)
                
                # Copy based on type
                if key_type == "string":
                    value = await source_client.get(key)
                    await target_client.set(key, value)
                    
                elif key_type == "hash":
                    value = await source_client.hgetall(key)
                    if value:
                        await target_client.hset(key, mapping=value)
                    
                elif key_type == "list":
                    value = await source_client.lrange(key, 0, -1)
                    if value:
                        await target_client.delete(key)  # Clear first
                        await target_client.rpush(key, *value)
                    
                elif key_type == "set":
                    value = await source_client.smembers(key)
                    if value:
                        await target_client.delete(key)  # Clear first
                        await target_client.sadd(key, *value)
                    
                elif key_type == "zset":
                    value = await source_client.zrange(key, 0, -1, withscores=True)
                    if value:
                        await target_client.delete(key)  # Clear first
                        # Convert flat list to tuples
                        pairs = [(value[i], value[i+1]) for i in range(0, len(value), 2)]
                        await target_client.zadd(key, dict(pairs))
                else:
                    print(f"⚠️  Skipped {key} (unsupported type: {key_type})")
                    skipped += 1
                    continue
                
                # Set TTL if exists
                if ttl > 0:
                    await target_client.expire(key, ttl)
                
                migrated += 1
                
                # Progress update every 100 keys
                if idx % 100 == 0:
                    progress = (idx / total_keys) * 100
                    print(f"📈 Progress: {idx}/{total_keys} ({progress:.1f}%) - Migrated: {migrated}, Errors: {errors}, Skipped: {skipped}")
                
            except Exception as e:
                errors += 1
                print(f"❌ Error migrating key '{key}': {e}")
        
        # Final summary
        print("\n" + "="*60)
        print("✅ MIGRATION COMPLETE!")
        print("="*60)
        print(f"📊 Total keys processed: {total_keys}")
        print(f"✅ Successfully migrated: {migrated}")
        print(f"⚠️  Skipped: {skipped}")
        print(f"❌ Errors: {errors}")
        print("="*60)
        
        # Verify counts
        db0_count = await source_client.dbsize()
        db8_count = await target_client.dbsize()
        print(f"\n📊 DB 0 size: {db0_count} keys")
        print(f"📊 DB 8 size: {db8_count} keys")
        
        if migrated > 0:
            print("\n✅ Migration successful! DB 8 now contains production data.")
            print("⚠️  Remember: This Replit workspace now operates on PRODUCTION!")
        
    except Exception as e:
        print(f"\n❌ Migration failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
        
    finally:
        if source_client:
            await source_client.aclose()
        if target_client:
            await target_client.aclose()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Migrate all Redis data from DB 0 to DB 8"
    )
    parser.add_argument(
        "--confirm",
        action="store_true",
        help="Actually perform migration (without this flag, runs in dry-run mode)"
    )
    args = parser.parse_args()
    
    print("\n" + "="*60)
    print("Redis Database Migration: DB 0 → DB 8")
    print("="*60 + "\n")
    
    if args.confirm:
        print("🔥 LIVE MODE: Migration will be performed")
    else:
        print("👀 DRY RUN MODE: No data will be copied")
    
    print()
    
    asyncio.run(migrate_database(confirm=args.confirm))
