"""
Cleanup script for incorrect Redis keys in iNEWS
Removes old/corrupt keys without flushing the entire database
"""
import asyncio
import redis.asyncio as redis
from config import settings


async def cleanup_keys():
    """Clean up incorrect Redis keys"""
    redis_client = None
    try:
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print("🧹 Starting Redis key cleanup...")
        print("=" * 60)
        
        # Patterns to check
        patterns = [
            "inews:balance:*",
            "inews:transaction:*",
        ]
        
        total_deleted = 0
        
        for pattern in patterns:
            print(f"\n📋 Scanning pattern: {pattern}")
            cursor = 0
            pattern_deleted = 0
            
            while True:
                cursor, keys = await redis_client.scan(
                    cursor,
                    match=pattern,
                    count=100
                )
                
                for key in keys:
                    try:
                        key_type = await redis_client.type(key)
                        
                        # For balance and transaction keys, expected type is 'hash'
                        if "balance" in pattern or "transaction" in pattern:
                            if key_type != "hash":
                                print(f"  ❌ Deleting incorrect key: {key} (type: {key_type})")
                                await redis_client.delete(key)
                                pattern_deleted += 1
                                total_deleted += 1
                            else:
                                print(f"  ✓ Keeping valid key: {key} (type: {key_type})")
                    
                    except Exception as e:
                        print(f"  ⚠️  Error processing key {key}: {e}")
                        continue
                
                if cursor == 0:
                    break
            
            print(f"  🗑️  Deleted {pattern_deleted} keys from pattern {pattern}")
        
        print("=" * 60)
        print(f"✅ Cleanup complete! Total keys deleted: {total_deleted}")
        
    except Exception as e:
        print(f"❌ Error during cleanup: {e}")
    
    finally:
        if redis_client:
            await redis_client.close()


if __name__ == "__main__":
    asyncio.run(cleanup_keys())
