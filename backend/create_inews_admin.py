#!/usr/bin/env python3
"""
Create a fully bootstrapped iNEWS super admin account
- Complete user profile with bio, avatar, social links
- 100 USDx starting balance
- Ready to use immediately

Usage: python create_inews_admin.py
"""
import asyncio
import redis.asyncio as redis
from news.auth import get_password_hash
from news.atomic_balance import USDxCreatorBalanceManager
import secrets
import string
from datetime import datetime

def generate_invite_code():
    """Generate random invite code (8 chars)"""
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(8))

def generate_referral_code(username: str):
    """Generate referral code from username"""
    random_suffix = ''.join(secrets.choice(string.ascii_uppercase) for _ in range(8))
    return f"{username.upper()[:5]}-{random_suffix}"

async def create_inews_admin():
    """Create fully bootstrapped iNEWS super admin"""
    redis_client = None
    try:
        from config import settings
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        # Check if admin already exists
        username = "admin"
        user_key = f"inews:user:{username}"
        
        existing = await redis_client.exists(user_key)
        if existing:
            print('⚠️  Admin account already exists!')
            print('')
            print('🔑 Login credentials:')
            print(f'   Username: {username}')
            print('   Password: admin123')
            print('')
            balance_key = f"inews:balance:{username}"
            balance_data = await redis_client.hgetall(balance_key)
            balance = balance_data.get('balance', '0.00')
            print(f'💰 Current balance: ${balance} USDx')
            return
        
        print('🚀 Creating iNEWS super admin account...')
        print('')
        
        # Generate codes
        invite_code = generate_invite_code()
        referral_code = generate_referral_code(username)
        
        # Create user with full profile (clone interchained style)
        user_data = {
            "username": username,
            "display_name": "Admin",
            "email": "admin@interchained.org",
            "password": get_password_hash("admin123"),
            "role": "super_admin",
            "created_at": datetime.now().isoformat(),
            "invite_code": invite_code,
            "referral_code": referral_code,
            "referred_by": "",
            "two_factor_enabled": "false",
            "two_factor_secret": "",
            
            # Profile fields (cloned from interchained)
            "bio": "Platform administrator and super admin. Managing iNEWS creator economy, blockchain operations, and community growth.",
            "location": "Global",
            "website": "https://interchained.org",
            "twitter": "interchained",
            "github": "interchained",
            "selected_avatar": "1",  # Avatar #1
            "show_earnings": "true",
            
            # Additional metadata
            "last_login": "",
            "frozen": "false"
        }
        
        # Save user to Redis
        await redis_client.hset(user_key, mapping=user_data)
        
        print(f'✅ User account created: {username}')
        print(f'   Role: super_admin')
        print(f'   Display Name: Admin')
        print(f'   Email: admin@interchained.org')
        print(f'   Invite Code: {invite_code}')
        print(f'   Referral Code: {referral_code}')
        print('')
        
        # Initialize 100 USDx balance using atomic system
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        success, new_balance, tx_id = await balance_manager.add_balance(
            user_id=username,
            amount=100.00,
            description="Initial admin account bootstrap funding",
            transaction_type="bootstrap"
        )
        
        if success:
            print('✅ Balance initialized: $100.00 USDx')
            print('')
        else:
            print('⚠️  Warning: Failed to initialize balance')
            print('')
        
        # Add to usernames set
        await redis_client.sadd("inews:usernames", username)
        
        print('=' * 60)
        print('🎉 ADMIN ACCOUNT READY!')
        print('=' * 60)
        print('')
        print('🔑 Login Credentials:')
        print(f'   Username: {username}')
        print('   Password: admin123')
        print('')
        print('💰 Starting Balance: $100.00 USDx')
        print('')
        print('🌐 Access iNEWS at: http://localhost:5000/news/auth/login')
        print('')
        print('⚠️  Remember to:')
        print('   1. Change the default password after first login')
        print('   2. Enable 2FA for enhanced security')
        print('   3. Update profile details as needed')
        print('')
        
    except Exception as e:
        print(f'❌ Error creating admin: {e}')
        import traceback
        traceback.print_exc()
    
    finally:
        if redis_client:
            await redis_client.aclose()

if __name__ == '__main__':
    asyncio.run(create_inews_admin())
