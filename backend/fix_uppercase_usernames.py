"""
Fix uppercase/mixed-case usernames in production
Migrates all usernames to lowercase to fix login issues
"""
import asyncio
import redis.asyncio as redis
from config import settings

async def fix_uppercase_usernames():
    """Find and fix all non-lowercase usernames"""
    redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    r = await redis.from_url(redis_url, decode_responses=True)
    
    print(f"\n{'='*60}")
    print(f"▒ Connected to Redis DB: {settings.REDIS_DB}")
    print(f"{'='*60}\n")
    
    print("▒ Scanning for non-lowercase usernames...\n")
    
    fixed_count = 0
    cursor = 0
    
    while True:
        cursor, keys = await r.scan(cursor, match="inews:user:*", count=100)
        
        for key in keys:
            # Skip transaction keys
            if key.count(':') != 2:
                continue
            
            username = key.split(":")[-1]
            lowercase_username = username.lower()
            
            # Check if username has uppercase letters
            if username != lowercase_username:
                print(f"   ⚠️  Found uppercase username: {username}")
                
                # Check if lowercase version already exists
                lowercase_key = f"inews:user:{lowercase_username}"
                exists = await r.exists(lowercase_key)
                
                if exists:
                    print(f"      ❌ Cannot migrate - lowercase version '{lowercase_username}' already exists!")
                    continue
                
                # Get user data
                user_data = await r.hgetall(key)
                
                if not user_data:
                    print(f"      ⚠️  No data found for {username}")
                    continue
                
                # Update username field in data
                user_data["username"] = lowercase_username
                
                # Create new lowercase key
                await r.hset(lowercase_key, mapping=user_data)
                
                # Migrate related keys
                # 1. Email mapping
                email = user_data.get("email")
                if email:
                    email_key = f"inews:email:{email.lower()}"
                    await r.set(email_key, lowercase_username)
                
                # 2. Balance
                old_balance_key = f"inews:balance:{username}"
                new_balance_key = f"inews:balance:{lowercase_username}"
                balance_exists = await r.exists(old_balance_key)
                if balance_exists:
                    balance_data = await r.hgetall(old_balance_key)
                    if balance_data:
                        await r.hset(new_balance_key, mapping=balance_data)
                        print(f"      ✓ Migrated balance")
                
                # 3. Subscription
                old_sub_key = f"inews:subscription:{username}"
                new_sub_key = f"inews:subscription:{lowercase_username}"
                sub_exists = await r.exists(old_sub_key)
                if sub_exists:
                    sub_data = await r.hgetall(old_sub_key)
                    if sub_data:
                        await r.hset(new_sub_key, mapping=sub_data)
                        print(f"      ✓ Migrated subscription")
                
                # 4. Update users set
                await r.srem("inews:users", username)
                await r.sadd("inews:users", lowercase_username)
                
                # 5. Delete old keys
                await r.delete(key)
                if balance_exists:
                    await r.delete(old_balance_key)
                if sub_exists:
                    await r.delete(old_sub_key)
                
                print(f"      ✅ Migrated '{username}' → '{lowercase_username}'")
                fixed_count += 1
        
        if cursor == 0:
            break
    
    await r.aclose()
    
    print(f"\n{'='*60}")
    print(f"▒ SUMMARY")
    print(f"{'='*60}")
    print(f"✅ Fixed: {fixed_count} users")
    print(f"{'='*60}\n")

if __name__ == "__main__":
    asyncio.run(fix_uppercase_usernames())
