"""
Quick script to create test accounts for iNEWS platform
Run with: python backend/create_test_accounts.py
"""
import asyncio
import redis.asyncio as redis
from news.auth import get_password_hash, get_redis_url
import json
from datetime import datetime

async def create_test_accounts():
    """Create test accounts with profiles and USDx balances"""
    
    redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
    
    # Test accounts to create
    test_accounts = [
        {
            "username": "alice",
            "email": "alice@test.com",
            "password": "test123",
            "display_name": "Alice Chen",
            "bio": "Crypto analyst and blockchain researcher. Writing about DeFi, NFTs, and market trends.",
            "location": "San Francisco, CA",
            "role": "user",
            "initial_balance": 500.00
        },
        {
            "username": "bob",
            "email": "bob@test.com",
            "password": "test123",
            "display_name": "Bob Martinez",
            "bio": "Tech journalist covering cryptocurrency markets and emerging blockchain projects.",
            "location": "Austin, TX",
            "role": "user",
            "initial_balance": 750.00
        },
        {
            "username": "carol",
            "email": "carol@test.com",
            "password": "test123",
            "display_name": "Carol Lee",
            "bio": "Trading expert specializing in technical analysis and market psychology.",
            "location": "New York, NY",
            "role": "user",
            "initial_balance": 1000.00
        },
        {
            "username": "dave",
            "email": "dave@test.com",
            "password": "test123",
            "display_name": "Dave Thompson",
            "bio": "Bitcoin maximalist and early adopter. Sharing insights on self-custody and decentralization.",
            "location": "Miami, FL",
            "role": "user",
            "initial_balance": 250.00
        }
    ]
    
    try:
        for account in test_accounts:
            username = account["username"]
            
            # Check if user already exists
            exists = await redis_client.exists(f"inews:user:{username}")
            if exists:
                print(f"⚠️  User '{username}' already exists, skipping...")
                continue
            
            # Create user data
            user_data = {
                "username": username,
                "email": account["email"],
                "password": get_password_hash(account["password"]),
                "role": account["role"],
                "two_factor_enabled": "false",
                "created_at": datetime.utcnow().isoformat()
            }
            
            # Store user
            await redis_client.hset(
                f"inews:user:{username}",
                mapping=user_data
            )
            
            # Add to users set
            await redis_client.sadd("inews:users", username)
            
            # Create profile
            profile_data = {
                "username": username,
                "display_name": account["display_name"],
                "bio": account["bio"],
                "avatar_url": "",
                "location": account["location"],
                "website": "",
                "twitter": "",
                "github": "",
                "linkedin": "",
                "show_earnings": "true",
                "created_at": datetime.utcnow().isoformat()
            }
            
            await redis_client.hset(
                f"inews:profile:{username}",
                mapping=profile_data
            )
            
            # Set initial USDx balance
            await redis_client.set(
                f"inews:balance:usdx:{username}",
                str(account["initial_balance"])
            )
            
            print(f"✅ Created test account: {username} (${account['initial_balance']} USDx)")
        
        # Give the super admin (interchained) some USDx for testing
        admin_balance = 10000.00
        await redis_client.set(
            f"inews:balance:usdx:interchained",
            str(admin_balance)
        )
        print(f"\n💰 Loaded 'interchained' with ${admin_balance} USDx for testing!")
        
        print("\n🎉 Test accounts ready!")
        print("\nLogin credentials:")
        print("Username: alice | Password: test123")
        print("Username: bob | Password: test123")
        print("Username: carol | Password: test123")
        print("Username: dave | Password: test123")
        
    finally:
        await redis_client.aclose()

if __name__ == "__main__":
    asyncio.run(create_test_accounts())
