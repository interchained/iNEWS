"""
Test Withdrawals API Endpoint
Check what get_withdrawal_history returns for interchained user
"""
import asyncio
import redis.asyncio as redis
import os

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")


async def test_withdrawals():
    """Test fetching withdrawals for interchained user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
        
        print("="*80)
        print("Testing Withdrawal Retrieval for user: interchained")
        print("="*80)
        
        # Get withdrawal IDs (same logic as API endpoint)
        user_withdrawals_key = f"inews:user_withdrawals:interchained"
        withdrawal_ids = await redis_client.lrange(user_withdrawals_key, 0, 19)  # limit=20
        
        print(f"\n✅ Found {len(withdrawal_ids)} withdrawal(s)")
        
        if not withdrawal_ids:
            print("⚠️  No withdrawals in user_withdrawals list!")
            return
        
        print("\n📊 Withdrawal Details:")
        print("-"*80)
        
        for i, wid in enumerate(withdrawal_ids, 1):
            withdrawal_key = f"inews:withdrawal:{wid}"
            withdrawal_data = await redis_client.hgetall(withdrawal_key)
            
            if withdrawal_data:
                final_itc = withdrawal_data.get("final_itc_amount") or withdrawal_data.get("itc_amount", "0.0")
                
                print(f"\n{i}. Withdrawal ID: {wid}")
                print(f"   USDx Amount: ${float(withdrawal_data.get('usdx_amount', '0.0')):.4f}")
                print(f"   ITC Received: {float(final_itc):.8f} ITC")
                print(f"   ITC Address: {withdrawal_data.get('itc_address', '')}")
                print(f"   Status: {withdrawal_data.get('status', '')}")
                print(f"   TXID: {withdrawal_data.get('txid', '')[:20]}...")
                print(f"   Created: {withdrawal_data.get('created_at', '')}")
                print(f"   Completed: {withdrawal_data.get('completed_at', '')}")
                print(f"   Transaction ID: {withdrawal_data.get('tx_id', '')}")
            else:
                print(f"\n{i}. ⚠️  Withdrawal {wid} data not found!")
        
    except Exception as e:
        print(f"❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()


if __name__ == "__main__":
    asyncio.run(test_withdrawals())
