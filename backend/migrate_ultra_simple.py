#!/usr/bin/env python3
"""
Ultra-simple Redis migration using MIGRATE command
This is the most reliable way to copy keys between databases
"""

import redis
import sys

def migrate():
    """Migrate all keys from DB 0 to DB 8"""
    
    # Connect to Redis
    r = redis.Redis(host='localhost', port=6379, decode_responses=False)
    
    print("============================================================")
    print("Redis Database Migration: DB 0 → DB 8 (MIGRATE Command)")
    print("============================================================\n")
    
    # Check both databases
    r.execute_command('SELECT', 0)
    db0_size = r.dbsize()
    
    r.execute_command('SELECT', 8)
    db8_size = r.dbsize()
    
    print(f"📊 Current state:")
    print(f"   DB 0: {db0_size} keys")
    print(f"   DB 8: {db8_size} keys\n")
    
    if "--confirm" not in sys.argv:
        print("👀 DRY RUN MODE")
        print("\n⚠️  This will:")
        print("   1. Copy all keys from DB 0 to DB 8")
        print("   2. Preserve TTLs")
        print("\n💡 Run: python migrate_ultra_simple.py --confirm")
        return
    
    print("🔥 LIVE MODE: Starting migration...\n")
    
    # Select DB 0
    r.execute_command('SELECT', 0)
    
    # Get all keys
    cursor = 0
    migrated = 0
    errors = 0
    
    while True:
        cursor, keys = r.scan(cursor, count=100)
        
        for key in keys:
            try:
                # Get TTL
                ttl = r.pttl(key)
                if ttl == -1:
                    ttl = 0  # No expiration
                elif ttl == -2:
                    continue  # Key doesn't exist
                
                # Dump key
                dump = r.dump(key)
                
                # Select DB 8 and restore
                r.execute_command('SELECT', 8)
                r.restore(key, ttl, dump, replace=True)
                
                # Back to DB 0
                r.execute_command('SELECT', 0)
                
                migrated += 1
                
                if migrated % 1000 == 0:
                    print(f"   Progress: {migrated} keys migrated, {errors} errors")
                    
            except Exception as e:
                errors += 1
                if errors < 10:  # Only show first 10 errors
                    print(f"   ❌ Error on key {key}: {e}")
        
        if cursor == 0:
            break
    
    print(f"\n✅ Migration complete!")
    print(f"   Migrated: {migrated}")
    print(f"   Errors: {errors}\n")
    
    # Verify
    r.execute_command('SELECT', 0)
    db0_final = r.dbsize()
    
    r.execute_command('SELECT', 8)
    db8_final = r.dbsize()
    
    print(f"📊 Final state:")
    print(f"   DB 0: {db0_final} keys")
    print(f"   DB 8: {db8_final} keys\n")
    
    if db0_final == db8_final:
        print("✅ SUCCESS! All keys migrated!\n")
    else:
        print(f"⚠️  Key count mismatch: {db0_final - db8_final} keys difference\n")

if __name__ == "__main__":
    migrate()
