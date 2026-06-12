"""
Add test balance to hosting user for testing
This simulates a completed payment with full audit trail
"""
import asyncio
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import redis.asyncio as redis
from hosting.atomic_balance import USDxAtomicBalanceManager
from hosting.database import HostingDatabase, HostingPayment
from datetime import datetime
import uuid


async def add_test_balance():
    """Add test balance with full payment record"""
    
    redis_client = redis.Redis.from_url("redis://localhost:6379", decode_responses=False)
    
    try:
        balance_mgr = USDxAtomicBalanceManager(redis_client)
        db = HostingDatabase(redis_client)
        
        # User to credit
        user_id = "19636ee4-719e-4f99-95e8-e88ffe8f60d5"
        username = "testnet"
        amount = 100.00  # $100 USDx
        
        print(f"\n💰 Adding ${amount} USDx to {username}'s account...")
        print(f"User ID: {user_id}\n")
        
        # Step 1: Create payment record (simulating completed NowPayments transaction)
        payment_id = str(uuid.uuid4())
        payment = HostingPayment(
            id=payment_id,
            user_id=user_id,
            amount=amount,
            currency="USD",
            provider="nowpayments",
            provider_payment_id=f"test_{uuid.uuid4().hex[:16]}",
            status="completed",
            created_at=datetime.utcnow(),
            completed_at=datetime.utcnow(),
            metadata={
                "test": True,
                "method": "manual_credit",
                "invoice_url": "https://nowpayments.io/invoice/test",
                "description": "Test balance credit for server provisioning testing"
            }
        )
        
        await db.create_payment(payment)
        print(f"✅ Payment record created")
        print(f"   Payment ID: {payment_id}")
        print(f"   Status: {payment.status}")
        print(f"   Provider: {payment.provider}")
        
        # Step 2: Credit balance atomically
        success, new_balance, tx_id = await balance_mgr.add_usdx(
            user_id,
            amount,
            f"Test deposit via NowPayments - ${amount} USD",
            reference_id=payment_id
        )
        
        if success:
            print(f"\n✅ Balance credited successfully")
            print(f"   Transaction ID: {tx_id}")
            print(f"   New Balance: ${new_balance:.2f} USDx")
            
            # Verify transaction was recorded
            transactions = await db.get_transactions(user_id, limit=1)
            if transactions:
                tx = transactions[0]
                print(f"\n📊 Transaction Record:")
                print(f"   Type: {tx.type}")
                print(f"   Amount: ${tx.amount:.2f}")
                print(f"   Balance After: ${tx.balance_after:.2f}")
                print(f"   Description: {tx.description}")
                print(f"   Reference: {tx.reference_id}")
                print(f"   Created: {tx.created_at}")
            
            print(f"\n✨ Complete audit trail created:")
            print(f"   1. HostingPayment record (id: {payment_id})")
            print(f"   2. HostingTransaction record (id: {tx_id})")
            print(f"   3. Balance updated atomically")
            print(f"\n🎉 Ready to test server provisioning!")
        else:
            print("❌ Failed to credit balance")
        
    finally:
        await redis_client.aclose()


if __name__ == "__main__":
    asyncio.run(add_test_balance())
