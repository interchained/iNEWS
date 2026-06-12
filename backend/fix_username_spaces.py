#!/usr/bin/env python3
"""
Fix usernames with leading/trailing spaces
This prevents "Creator Not Found" and duplicate user issues
"""
import asyncio
import redis.asyncio as redis

async def fix_username_spaces():
    """Clean up usernames with trailing/leading spaces"""
    redis_client = None
    try:
        from config import settings
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"📊 Connected to Redis DB: {settings.REDIS_DB}")
        print("")
        print("🔍 Scanning for usernames with spaces...")
        print("")
        
        fixed_count = 0
        error_count = 0
        
        # Scan all user keys
        cursor = 0
        users_to_fix = []
        
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user keys
                    if ":" in key:
                        parts = key.split(":")
                        if len(parts) != 3:
                            continue
                    
                    username = key.split(":")[-1]
                    username_clean = username.strip()
                    
                    if username != username_clean:
                        users_to_fix.append({
                            "original": username,
                            "clean": username_clean,
                            "key": key
                        })
                
                except Exception as e:
                    print(f"   ❌ Error processing {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        if not users_to_fix:
            print("✅ No usernames with spaces found!")
            return
        
        print(f"⚠️  Found {len(users_to_fix)} usernames with spaces:")
        print("")
        
        for user in users_to_fix:
            print(f"   '{user['original']}' -> '{user['clean']}'")
        
        print("")
        print("🔧 Fixing usernames...")
        print("")
        
        for user in users_to_fix:
            try:
                original_username = user["original"]
                clean_username = user["clean"]
                
                # Check if clean username already exists
                clean_key = f"inews:user:{clean_username}"
                clean_exists = await redis_client.exists(clean_key)
                
                if clean_exists:
                    print(f"   ⚠️  Cannot fix '{original_username}':")
                    print(f"      Clean version '{clean_username}' already exists!")
                    print(f"      This is a duplicate - needs manual resolution")
                    error_count += 1
                    continue
                
                # Get all data from original key
                user_data = await redis_client.hgetall(f"inews:user:{original_username}")
                
                if not user_data:
                    print(f"   ⚠️  No data found for '{original_username}'")
                    error_count += 1
                    continue
                
                # Update username field in data
                user_data["username"] = clean_username
                
                # Create new key with clean username
                await redis_client.hset(clean_key, mapping=user_data)
                
                # Copy balance if exists
                old_balance_key = f"inews:balance:{original_username}"
                new_balance_key = f"inews:balance:{clean_username}"
                balance_exists = await redis_client.exists(old_balance_key)
                
                if balance_exists:
                    balance_data = await redis_client.hgetall(old_balance_key)
                    await redis_client.hset(new_balance_key, mapping=balance_data)
                
                # Copy subscription if exists
                old_sub_key = f"inews:subscription:{original_username}"
                new_sub_key = f"inews:subscription:{clean_username}"
                sub_exists = await redis_client.exists(old_sub_key)
                
                if sub_exists:
                    sub_data = await redis_client.hgetall(old_sub_key)
                    await redis_client.hset(new_sub_key, mapping=sub_data)
                
                # Update email mapping
                email = user_data.get("email", "").lower()
                if email:
                    await redis_client.set(f"inews:email:{email}", clean_username)
                
                # Update users set
                await redis_client.srem("inews:users", original_username)
                await redis_client.sadd("inews:users", clean_username)
                
                # Delete old keys
                await redis_client.delete(f"inews:user:{original_username}")
                if balance_exists:
                    await redis_client.delete(old_balance_key)
                if sub_exists:
                    await redis_client.delete(old_sub_key)
                
                print(f"   ✅ Fixed: '{original_username}' -> '{clean_username}'")
                fixed_count += 1
                
            except Exception as e:
                print(f"   ❌ Error fixing '{user['original']}': {e}")
                error_count += 1
                import traceback
                traceback.print_exc()
        
        print("")
        print("="*60)
        print("📊 SUMMARY")
        print("="*60)
        print(f"✅ Fixed: {fixed_count} users")
        print(f"❌ Errors: {error_count} users")
        print("")
        
        if fixed_count > 0:
            print("🎉 Username cleanup complete!")
            print("   Run fix_user_balances.py again to initialize balances")
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()

if __name__ == '__main__':
    asyncio.run(fix_username_spaces())
