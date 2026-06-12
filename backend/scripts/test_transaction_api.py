"""
Test Transaction API Endpoint
Check what get_user_transactions returns for interchained user
"""
import asyncio
import redis.asyncio as redis
import os
from news.database import NewsCreatorDatabase

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")


async def test_transactions():
    """Test fetching transactions for interchained user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
        db = NewsCreatorDatabase(redis_client)
        
        print("="*80)
        print("Testing Transaction Retrieval for user: interchained")
        print("="*80)
        
        # Get transactions (same logic as API endpoint)
        transactions = await db.get_user_transactions("interchained", limit=10)
        
        print(f"\n✅ Retrieved {len(transactions)} transactions")
        print("\n📊 Transaction Details:")
        print("-"*80)
        
        for i, tx in enumerate(transactions, 1):
            print(f"\n{i}. Transaction ID: {tx.id}")
            print(f"   Type: {tx.type}")
            print(f"   Amount: ${tx.amount:.4f}")
            print(f"   Balance After: ${tx.balance_after:.4f}")
            print(f"   Description: {tx.description}")
            print(f"   Created: {tx.created_at}")
            print(f"   Reference ID: {tx.reference_id or 'None'}")
        
        # Check for withdrawal transactions specifically
        withdrawals = [tx for tx in transactions if tx.type == "withdrawal"]
        print(f"\n💰 Found {len(withdrawals)} withdrawal(s) in last 10 transactions")
        
        if withdrawals:
            for w in withdrawals:
                print(f"   - ID: {w.id}, Amount: ${w.amount:.4f}, Date: {w.created_at}")
        else:
            print("   ⚠️  No withdrawals found in recent transactions!")
            print("\n   Checking if withdrawal exists in index...")
            user_tx_key = f"inews:user:interchained:transactions"
            total_count = await redis_client.zcard(user_tx_key)
            print(f"   Total indexed transactions: {total_count}")
            
            # Search for the known withdrawal transaction
            withdrawal_tx_id = "66a6b267-9911-4250-937f-1f00a3911f9b"
            score = await redis_client.zscore(user_tx_key, withdrawal_tx_id)
            if score:
                print(f"   ✅ Withdrawal {withdrawal_tx_id} IS in index (score: {score})")
                
                # Get all transaction IDs to see where withdrawal ranks
                all_tx_ids = await redis_client.zrevrange(user_tx_key, 0, -1)
                if withdrawal_tx_id in all_tx_ids:
                    position = all_tx_ids.index(withdrawal_tx_id) + 1
                    print(f"   Position in history: {position} / {len(all_tx_ids)}")
            else:
                print(f"   ❌ Withdrawal {withdrawal_tx_id} NOT in index!")
        
    except Exception as e:
        print(f"❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()


if __name__ == "__main__":
    asyncio.run(test_transactions())
