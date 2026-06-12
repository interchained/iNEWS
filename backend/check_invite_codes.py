#!/usr/bin/env python3
"""
Check and create invite codes in production Redis DB
Usage: python check_invite_codes.py [username]
"""
import asyncio
import redis.asyncio as redis
import sys
import secrets
import string
from datetime import datetime

def generate_invite_code():
    """Generate random invite code (8 chars)"""
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(8))

async def check_invite_codes(username=None):
    """Check existing invite codes or create one for a user"""
    redis_client = None
    try:
        from config import settings
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"📊 Connected to Redis DB: {settings.REDIS_DB}")
        print("")
        
        if username:
            # Check specific user's invite code
            user_key = f"inews:user:{username}"
            user_data = await redis_client.hgetall(user_key)
            
            if not user_data:
                print(f"❌ User '{username}' not found!")
                return
            
            invite_code = user_data.get("invite_code", "")
            
            if invite_code:
                print(f"✅ User '{username}' has invite code: {invite_code}")
                print("")
                
                # Check invite code details
                invite_key = f"inews:invite:{invite_code}"
                invite_data = await redis_client.hgetall(invite_key)
                
                if invite_data:
                    print(f"📋 Invite Code Details:")
                    print(f"   Code: {invite_code}")
                    print(f"   Owner: {invite_data.get('created_by', 'Unknown')}")
                    print(f"   Active: {invite_data.get('is_active', 'Unknown')}")
                    print(f"   Uses: {invite_data.get('uses', '0')}")
                    print(f"   Max Uses: {invite_data.get('max_uses', 'Unlimited')}")
                    print(f"   Created: {invite_data.get('created_at', 'Unknown')}")
                else:
                    print(f"⚠️  WARNING: Invite code {invite_code} not found in Redis!")
                    print(f"   Creating it now...")
                    
                    # Create the invite code
                    new_invite_data = {
                        "code": invite_code,
                        "created_by": username,
                        "created_at": datetime.now().isoformat(),
                        "is_active": "true",
                        "uses": "0",
                        "max_uses": ""
                    }
                    await redis_client.hset(invite_key, mapping=new_invite_data)
                    print(f"   ✅ Created invite code: {invite_code}")
                
                print("")
                print(f"🔗 Share this link with referrals:")
                print(f"   https://inews.interchained.org/news/auth?invite={invite_code}")
                
            else:
                print(f"⚠️  User '{username}' has no invite code!")
                print("   Creating one now...")
                
                # Generate and assign invite code
                new_code = generate_invite_code()
                
                # Ensure uniqueness
                while await redis_client.exists(f"inews:invite:{new_code}"):
                    new_code = generate_invite_code()
                
                # Create invite code in Redis
                invite_key = f"inews:invite:{new_code}"
                invite_data = {
                    "code": new_code,
                    "created_by": username,
                    "created_at": datetime.now().isoformat(),
                    "is_active": "true",
                    "uses": "0",
                    "max_uses": ""
                }
                await redis_client.hset(invite_key, mapping=invite_data)
                
                # Update user with invite code
                await redis_client.hset(user_key, "invite_code", new_code)
                
                print(f"   ✅ Created and assigned invite code: {new_code}")
                print("")
                print(f"🔗 Share this link with referrals:")
                print(f"   https://inews.interchained.org/news/auth?invite={new_code}")
        
        else:
            # List all invite codes
            print("📋 Scanning for all invite codes...")
            print("")
            
            cursor = 0
            invite_count = 0
            
            while True:
                cursor, keys = await redis_client.scan(cursor, match="inews:invite:*", count=100)
                
                for key in keys:
                    invite_data = await redis_client.hgetall(key)
                    if invite_data:
                        code = invite_data.get("code", key.split(":")[-1])
                        owner = invite_data.get("created_by", "Unknown")
                        active = invite_data.get("is_active", "Unknown")
                        uses = invite_data.get("uses", "0")
                        
                        print(f"  {code} - Owner: {owner}, Active: {active}, Uses: {uses}")
                        invite_count += 1
                
                if cursor == 0:
                    break
            
            print("")
            print(f"✅ Found {invite_count} invite codes in Redis DB {settings.REDIS_DB}")
            print("")
            print("💡 To check a specific user's invite code:")
            print("   python check_invite_codes.py <username>")
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()

if __name__ == '__main__':
    username = sys.argv[1] if len(sys.argv) > 1 else None
    asyncio.run(check_invite_codes(username))
