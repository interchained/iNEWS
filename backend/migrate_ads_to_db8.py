#!/usr/bin/env python3
"""Migrate ads from DB 0 to DB 8"""
import redis.asyncio as redis
import asyncio

async def migrate():
    # Connect to both databases
    r0 = await redis.from_url("redis://localhost:6379/0", decode_responses=True)
    r8 = await redis.from_url("redis://localhost:6379/8", decode_responses=True)
    
    print("🔄 Migrating ads from DB 0 → DB 8")
    
    # Get all ad-related keys from DB 0
    keys_to_migrate = []
    async for key in r0.scan_iter(match="inews:ad:*"):
        keys_to_migrate.append(key)
    
    async for key in r0.scan_iter(match="inews:user:*:ads"):
        keys_to_migrate.append(key)
    
    print(f"📦 Found {len(keys_to_migrate)} keys to migrate")
    
    migrated = 0
    for key in keys_to_migrate:
        key_type = await r0.type(key)
        
        if key_type == "hash":
            data = await r0.hgetall(key)
            await r8.hset(key, mapping=data)
            print(f"  ✅ Migrated hash: {key}")
        elif key_type == "zset":
            members = await r0.zrange(key, 0, -1, withscores=True)
            if members:
                await r8.zadd(key, {m[0]: m[1] for m in members})
            print(f"  ✅ Migrated zset: {key}")
        elif key_type == "set":
            members = await r0.smembers(key)
            if members:
                await r8.sadd(key, *members)
            print(f"  ✅ Migrated set: {key}")
        elif key_type == "string":
            value = await r0.get(key)
            await r8.set(key, value)
            print(f"  ✅ Migrated string: {key}")
        
        migrated += 1
    
    print(f"\n✅ Migrated {migrated} keys to DB 8")
    
    # Verify in DB 8
    count = 0
    async for key in r8.scan_iter(match="inews:ad:*"):
        count += 1
    
    print(f"🎯 DB 8 now has {count} ad keys")
    
    await r0.aclose()
    await r8.aclose()

asyncio.run(migrate())
