#!/usr/bin/env python3
"""
Detect and list duplicate users in production
Shows users with duplicate emails or usernames
"""
import asyncio
import redis.asyncio as redis
from collections import defaultdict

async def check_duplicates():
    """Check for duplicate users"""
    redis_client = None
    try:
        from config import settings
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"📊 Connected to Redis DB: {settings.REDIS_DB}")
        print("")
        print("🔍 Scanning for duplicate users...")
        print("")
        
        # Track usernames and emails
        email_to_users = defaultdict(list)
        usernames = []
        
        # Scan all user keys
        cursor = 0
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user keys (transactions, balance, etc.)
                    if ":" in key:
                        parts = key.split(":")
                        # Must be exactly "inews:user:username" (3 parts)
                        if len(parts) != 3:
                            continue
                    
                    username = key.split(":")[-1]
                    user_data = await redis_client.hgetall(key)
                    
                    if not user_data:
                        continue
                    
                    email = user_data.get("email", "").lower()
                    created_at = user_data.get("created_at", "Unknown")
                    
                    usernames.append(username)
                    
                    if email:
                        email_to_users[email].append({
                            "username": username,
                            "created_at": created_at,
                            "key": key
                        })
                
                except Exception as e:
                    print(f"   ❌ Error processing {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # Find duplicates
        print("="*80)
        print("📧 DUPLICATE EMAIL ADDRESSES")
        print("="*80)
        
        duplicate_emails = {email: users for email, users in email_to_users.items() if len(users) > 1}
        
        if duplicate_emails:
            for email, users in duplicate_emails.items():
                print(f"\n📧 Email: {email}")
                print(f"   Accounts: {len(users)}")
                for i, user in enumerate(sorted(users, key=lambda x: x["created_at"]), 1):
                    print(f"   {i}. Username: {user['username']}")
                    print(f"      Created: {user['created_at']}")
                    print(f"      Key: {user['key']}")
        else:
            print("\n✅ No duplicate emails found!")
        
        # Check for case-sensitivity issues (username vs Username)
        print("\n")
        print("="*80)
        print("🔤 CASE-SENSITIVITY CHECK")
        print("="*80)
        
        username_lower = defaultdict(list)
        for username in usernames:
            username_lower[username.lower()].append(username)
        
        case_duplicates = {lower: names for lower, names in username_lower.items() if len(names) > 1}
        
        if case_duplicates:
            print("\n⚠️  Found usernames that differ only by case:")
            for lower, names in case_duplicates.items():
                print(f"\n   Base: {lower}")
                for name in names:
                    print(f"   - {name}")
        else:
            print("\n✅ No case-sensitivity duplicates found!")
        
        print("\n")
        print("="*80)
        print("📊 SUMMARY")
        print("="*80)
        print(f"Total users: {len(usernames)}")
        print(f"Duplicate emails: {len(duplicate_emails)}")
        print(f"Case duplicates: {len(case_duplicates)}")
        print("")
        
        if duplicate_emails:
            print("⚠️  TO FIX DUPLICATES:")
            print("   1. Identify which account to keep (usually the oldest)")
            print("   2. Delete the duplicate account using:")
            print("      redis-cli -n {DB} DEL inews:user:{username}")
            print("      redis-cli -n {DB} DEL inews:email:{email}")
            print("      redis-cli -n {DB} SREM inews:users {username}")
            print("      redis-cli -n {DB} DEL inews:balance:{username}")
            print("   3. Or contact support to merge accounts")
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()

if __name__ == '__main__':
    asyncio.run(check_duplicates())
