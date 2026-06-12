#!/usr/bin/env python3
"""
Create Gemini Guardian accounts for automated intelligent engagement.
Guardians are AI-powered users that keep iNEWS active with smart content and fair engagement.
"""

import redis.asyncio as redis
import asyncio
import os
from datetime import datetime
from news.auth import get_password_hash

# Guardian configuration
NUM_NUMBERED_GUARDIANS = 10
NUM_CRYPTO_GUARDIANS = 10
INITIAL_BALANCE = 10.00  # $10 USDx per Guardian for tips and engagement

# Crypto-themed Guardian names
CRYPTO_GUARDIAN_NAMES = [
    "satoshi",
    "vitalik", 
    "nakamoto",
    "hodler",
    "degen",
    "whale",
    "moonboy",
    "cryptopunk",
    "bitcoiner",
    "etherean"
]

# Redis connection with database number
REDIS_DB = int(os.getenv("REDIS_DB", "8"))
REDIS_URL = os.getenv("REDIS_URL", f"redis://localhost:6379/{REDIS_DB}")


async def create_guardians():
    """Create 20 Guardian accounts (10 numbered + 10 crypto-themed) with initial funding"""
    print("="*80)
    print("CREATING GEMINI GUARDIANS ♊️")
    print("="*80)
    
    total_guardians = NUM_NUMBERED_GUARDIANS + NUM_CRYPTO_GUARDIANS
    print(f"\n📊 Creating {total_guardians} Guardian accounts with ${INITIAL_BALANCE} USDx each")
    print(f"   - {NUM_NUMBERED_GUARDIANS} numbered guardians (guardian1-{NUM_NUMBERED_GUARDIANS})")
    print(f"   - {NUM_CRYPTO_GUARDIANS} crypto-themed guardians")
    print(f"💰 Total funding: ${total_guardians * INITIAL_BALANCE} USDx\n")
    
    r = await redis.from_url(REDIS_URL, decode_responses=True)
    
    # Static password for all guardians
    GUARDIAN_PASSWORD = "guardian_pass_2025"
    hashed_password = get_password_hash(GUARDIAN_PASSWORD)
    
    created = []
    failed = []
    
    # Build list of all guardian usernames
    guardian_usernames = []
    
    # Add numbered guardians
    for i in range(1, NUM_NUMBERED_GUARDIANS + 1):
        guardian_usernames.append(f"guardian{i}")
    
    # Add crypto-themed guardians
    guardian_usernames.extend(CRYPTO_GUARDIAN_NAMES[:NUM_CRYPTO_GUARDIANS])
    
    # Create each guardian
    for username in guardian_usernames:
        
        try:
            # Check if user already exists
            exists = await r.exists(f"inews:user:{username}")
            
            if exists:
                print(f"   ℹ️  {username} already exists - skipping creation")
                # Check and top up balance if needed
                balance_data = await r.hgetall(f"inews:balance:{username}")
                current_balance = float(balance_data.get('balance', '0'))
                if current_balance < INITIAL_BALANCE:
                    credit_amount = INITIAL_BALANCE - current_balance
                    new_balance = current_balance + credit_amount
                    await r.hset(f"inews:balance:{username}", mapping={
                        "balance": f"{new_balance:.2f}",
                        "last_updated": datetime.utcnow().isoformat()
                    })
                    print(f"   💰 Topped up {username}: +${credit_amount:.2f} → ${new_balance:.2f}")
                else:
                    print(f"   ✓ {username} balance: ${current_balance:.2f}")
                created.append(username)
                continue
            
            # Create new Guardian user
            # Generate display name
            if username.startswith("guardian"):
                display_name = f"Guardian {username.replace('guardian', '')}"
            else:
                display_name = username.capitalize()
            
            user_data = {
                "username": username,
                "email": f"{username}@guardian.inews",
                "password": hashed_password,
                "display_name": display_name,
                "bio": "AI-powered Guardian ♊️ | Keeping iNEWS intelligent and active",
                "role": "guardian",  # Special role
                "two_factor_enabled": "false",  # Disable 2FA for automation
                "two_factor_secret": "",
                "recovery_codes": "",
                "created_at": datetime.utcnow().isoformat(),
                "balance": "0.00",
                "total_earnings": "0.00",
                "premium_tier": "guardian",
                "premium_expires_at": "",
                "is_verified": "true",
                "is_active": "true",
                "ai_powered": "true",  # Flag for AI accounts
                "encrypted_nowpayments_key": "",
                "nowpayments_key_salt": ""
            }
            
            # Store user data
            user_key = f"inews:user:{username}"
            await r.hset(user_key, mapping=user_data)
            
            # Add to users set
            await r.sadd("inews:users", username)
            
            # Add email mapping
            await r.set(f"inews:email:{username}@guardian.inews", username)
            
            # Initialize balance
            await r.hset(f"inews:balance:{username}", mapping={
                "balance": f"{INITIAL_BALANCE:.2f}",
                "total_earned": "0.00",
                "last_updated": datetime.utcnow().isoformat()
            })
            
            # Add to guardians set
            await r.sadd("inews:guardians", username)
            
            # Initialize tip tracking
            await r.hset(f"inews:guardian:{username}:stats", mapping={
                "total_tips_given": "0",
                "total_comments": "0",
                "total_posts": "0",
                "total_likes": "0",
                "total_dislikes": "0",
                "total_follows": "0",
                "last_active": ""
            })
            
            print(f"   ✓ Created {username} with ${INITIAL_BALANCE:.2f}")
            created.append(username)
            
        except Exception as e:
            print(f"   ✗ Failed to create {username}: {e}")
            failed.append(username)
    
    await r.aclose()
    
    # Summary
    print("\n" + "="*80)
    print("GUARDIAN CREATION SUMMARY")
    print("="*80)
    print(f"✅ Successfully created/verified: {len(created)}/{total_guardians}")
    
    if created:
        print(f"\n📋 Guardian List:")
        for guardian in created:
            print(f"   - {guardian}")
    
    if failed:
        print(f"\n❌ Failed: {len(failed)}")
        for guardian in failed:
            print(f"   - {guardian}")
    
    print(f"\n💡 Guardians are ready to activate!")
    print(f"   Run: python3 run_guardians.py")
    print("="*80)


async def list_guardians():
    """List all existing Guardians and their stats"""
    r = await redis.from_url(REDIS_URL, decode_responses=True)
    
    guardians = await r.smembers("inews:guardians")
    
    if not guardians:
        print("No Guardians found. Run with --create to create them.")
        await r.aclose()
        return
    
    print("="*80)
    print(f"GUARDIAN STATUS ({len(guardians)} active)")
    print("="*80)
    
    for guardian in sorted(guardians):
        balance_data = await r.hgetall(f"inews:balance:{guardian}")
        balance = float(balance_data.get('balance', '0'))
        stats = await r.hgetall(f"inews:guardian:{guardian}:stats")
        
        print(f"\n{guardian}:")
        print(f"  Balance: ${balance:.2f}")
        print(f"  Tips Given: {stats.get('total_tips_given', 0)}")
        print(f"  Comments: {stats.get('total_comments', 0)}")
        print(f"  Posts: {stats.get('total_posts', 0)}")
        print(f"  Likes: {stats.get('total_likes', 0)}")
        print(f"  Follows: {stats.get('total_follows', 0)}")
        print(f"  Last Active: {stats.get('last_active', 'Never')}")
    
    await r.aclose()


async def reset_guardians():
    """Reset all Guardian tip histories (for testing)"""
    r = await redis.from_url(REDIS_URL, decode_responses=True)
    
    guardians = await r.smembers("inews:guardians")
    
    print(f"Resetting tip history for {len(guardians)} Guardians...")
    
    for guardian in guardians:
        # Clear tip history
        await r.delete(f"inews:guardian:{guardian}:tip_history")
        print(f"  ✓ Reset {guardian}")
    
    await r.aclose()
    print("✅ All Guardian tip histories reset")


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1:
        if sys.argv[1] == "--list":
            asyncio.run(list_guardians())
        elif sys.argv[1] == "--reset":
            asyncio.run(reset_guardians())
        else:
            print("Usage:")
            print("  python3 create_guardians.py          # Create Guardians")
            print("  python3 create_guardians.py --list   # List Guardians")
            print("  python3 create_guardians.py --reset  # Reset tip histories")
    else:
        asyncio.run(create_guardians())
