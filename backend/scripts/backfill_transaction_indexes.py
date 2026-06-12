"""
Backfill Transaction Indexes
Re-index all existing transactions into user sorted sets
"""
import asyncio
import redis.asyncio as redis
import os
from datetime import datetime

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")


async def backfill_transaction_indexes():
    """Re-index all transactions into user sorted sets"""
    redis_client = None
    try:
        redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
        
        print("🔍 Scanning for all transactions...")
        
        # Get all transaction keys
        tx_keys = []
        async for key in redis_client.scan_iter(match="inews:transaction:*"):
            tx_keys.append(key)
        
        total = len(tx_keys)
        print(f"📊 Found {total} transactions to index")
        
        if total == 0:
            print("✅ No transactions to backfill")
            return
        
        indexed = 0
        already_indexed = 0
        errors = 0
        
        # Process each transaction
        for i, tx_key in enumerate(tx_keys, 1):
            try:
                # Get transaction data
                tx_data = await redis_client.hgetall(tx_key)
                
                if not tx_data:
                    print(f"⚠️  Empty transaction: {tx_key}")
                    errors += 1
                    continue
                
                tx_id = tx_data.get("id")
                user_id = tx_data.get("user_id")
                created_at_str = tx_data.get("created_at")
                
                if not tx_id or not user_id or not created_at_str:
                    print(f"⚠️  Missing required fields: {tx_key}")
                    errors += 1
                    continue
                
                # Parse timestamp
                try:
                    created_at = datetime.fromisoformat(created_at_str)
                    timestamp = created_at.timestamp()
                except (ValueError, AttributeError) as e:
                    print(f"⚠️  Invalid timestamp for {tx_id}: {created_at_str} - {e}")
                    errors += 1
                    continue
                
                # Add to user's sorted set index
                user_tx_key = f"inews:user:{user_id}:transactions"
                items_added = await redis_client.zadd(
                    user_tx_key,
                    {tx_id: timestamp}
                )
                
                if items_added > 0:
                    indexed += 1
                else:
                    already_indexed += 1
                
                # Progress update every 100 transactions
                if i % 100 == 0:
                    print(f"Progress: {i}/{total} ({(i/total)*100:.1f}%) - Indexed: {indexed}, Already indexed: {already_indexed}, Errors: {errors}")
            
            except Exception as e:
                print(f"❌ Error processing {tx_key}: {e}")
                errors += 1
        
        print("\n" + "="*80)
        print("📊 BACKFILL COMPLETE")
        print("="*80)
        print(f"Total transactions: {total}")
        print(f"✅ Newly indexed: {indexed}")
        print(f"⚪ Already indexed: {already_indexed}")
        print(f"❌ Errors: {errors}")
        print("="*80)
        
        # Verify indexing by checking a few users
        print("\n🔍 Verification - Checking user transaction counts:")
        user_keys = []
        async for key in redis_client.scan_iter(match="inews:user:*:transactions", count=10):
            user_keys.append(key)
        
        for user_key in user_keys[:5]:
            count = await redis_client.zcard(user_key)
            username = user_key.replace("inews:user:", "").replace(":transactions", "")
            print(f"  {username}: {count} transactions indexed")
        
    except Exception as e:
        print(f"❌ CRITICAL ERROR: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()


if __name__ == "__main__":
    print("="*80)
    print("🔧 Transaction Index Backfill Script")
    print("="*80)
    asyncio.run(backfill_transaction_indexes())
