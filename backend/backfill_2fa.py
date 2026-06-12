"""
Backfill script to ensure all users have 2FA fields initialized
"""
import asyncio
import redis.asyncio as redis
from database import RedisDB
from config import settings

async def backfill_users():
    r = await redis.Redis(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        decode_responses=True
    )
    
    db = RedisDB(r)
    
    # Get all user usernames
    usernames = await r.smembers('users')
    
    print(f"Found {len(usernames)} users to check")
    
    updated_count = 0
    for username in usernames:
        user = await db.get_user(username)
        
        if user:
            # Check if 2FA fields exist, if not initialize them
            updated = False
            
            if not hasattr(user, 'two_factor_enabled') or user.two_factor_enabled is None:
                user.two_factor_enabled = False
                updated = True
            
            if not hasattr(user, 'two_factor_secret') or user.two_factor_secret is None:
                user.two_factor_secret = None
                updated = True
            
            if not hasattr(user, 'recovery_codes') or user.recovery_codes is None:
                user.recovery_codes = None
                updated = True
            
            # Initialize OAuth fields if missing
            if not hasattr(user, 'oauth_provider') or user.oauth_provider is None:
                user.oauth_provider = None
                updated = True
            
            if not hasattr(user, 'oauth_provider_id') or user.oauth_provider_id is None:
                user.oauth_provider_id = None
                updated = True
            
            if not hasattr(user, 'profile_picture') or user.profile_picture is None:
                user.profile_picture = None
                updated = True
            
            if updated:
                await db.create_user(user)
                updated_count += 1
                print(f"✓ Updated user: {username}")
    
    print(f"\n✓ Backfill complete! Updated {updated_count} users")
    
    await r.aclose()

if __name__ == "__main__":
    asyncio.run(backfill_users())
