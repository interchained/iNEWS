#!/usr/bin/env python3
"""
Quick script to create a super admin account for the Interchained Node Operators Panel.
Usage: python create_admin.py
"""
import asyncio
import os
import redis.asyncio as redis
from database import RedisDB
from models import User
from auth import get_password_hash
import pyotp
from datetime import datetime

async def create_admin():
    REDIS_DB = int(os.getenv("REDIS_DB", "8"))
    redis_client = await redis.from_url(f'redis://localhost:6379/{REDIS_DB}')
    db = RedisDB(redis_client)
    
    # Check if admin already exists
    existing_admin = await db.get_user('admin')
    if existing_admin:
        print('⚠️  Admin account already exists!')
        print('')
        print('Login credentials:')
        print('   Username: admin')
        print('   Password: admin123')
        print('')
        await redis_client.aclose()
        return
    
    # Create admin user object (let Pydantic handle defaults for optional fields)
    admin = User(
        username='admin',
        display_name='Admin',
        email='admin@interchained.org',
        hashed_password=get_password_hash('admin123'),
        role='super_admin',
        created_at=datetime.now().isoformat(),
        is_active=True,
        invite_code='ADMIN001',
        referred_by=None,
        two_factor_secret=pyotp.random_base32(),
        two_factor_enabled=False
    )
    
    # Save to database
    success = await db.create_user(admin)
    
    if success:
        print('✅ Admin account created successfully!')
        print('')
        print('Login credentials:')
        print('   Username: admin')
        print('   Password: admin123')
        print('   Email: admin@interchained.org')
        print('   Role: Super Admin')
        print('')
        print('⚠️  Please enable 2FA after your first login for security.')
        print('')
        print('🌐 Access the panel at: http://localhost:5000')
    else:
        print('❌ Failed to create admin account')
    
    await redis_client.aclose()

if __name__ == '__main__':
    asyncio.run(create_admin())
