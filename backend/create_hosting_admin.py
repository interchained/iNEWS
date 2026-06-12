#!/usr/bin/env python3
"""
Quick script to create a super admin account for the iHOST platform.
Usage: python create_hosting_admin.py
"""
import asyncio
import os
import redis.asyncio as redis
from hosting.database import HostingDatabase, HostingUser
from hosting.auth import hash_password
import pyotp
from datetime import datetime
import uuid


async def create_hosting_admin():
    REDIS_DB = int(os.getenv("REDIS_DB", "8"))
    redis_client = await redis.from_url(f'redis://localhost:6379/{REDIS_DB}')
    db = HostingDatabase(redis_client)

    # IMPORTANT: Username must be lowercase for login to work!
    admin_username = 'ihostmarisa'  # Always lowercase
    admin_password = 'iHOSTmm420$'
    admin_email = 'dev@interchained.org'

    # Check if admin already exists
    existing_admin = await db.get_user_by_username(admin_username)
    if existing_admin:
        print('⚠️  iHOST Admin account already exists!')
        print('')
        print('Login credentials:')
        print(f'   Username: {admin_username}')
        print(f'   Password: {admin_password}')
        print('')
        await redis_client.aclose()
        return

    # Create admin user object - username MUST be lowercase!
    admin = HostingUser(id=str(uuid.uuid4()),
                        username=admin_username,
                        email=admin_email,
                        password_hash=hash_password(admin_password),
                        role='super_admin',
                        created_at=datetime.utcnow(),
                        is_active=True,
                        two_factor_enabled=False,
                        two_factor_secret=pyotp.random_base32(),
                        recovery_codes=None,
                        inop_user_id=None,
                        last_login=None)

    # Save to database
    created_user = await db.create_user(admin)

    if created_user:
        print('✅ iHOST Admin account created successfully!')
        print('')
        print('Login credentials:')
        print(f'   Username: {admin_username}')
        print(f'   Password: {admin_password}')
        print(f'   Email: {admin_email}')
        print('   Role: Super Admin')
        print('   User ID:', created_user.id)
        print('')
        print(
            '⚠️  Please change the password and enable 2FA after your first login for security.'
        )
        print('')
        print('🌐 Access the iHOST platform at: http://localhost:5000/hosting')
    else:
        print('❌ Failed to create iHOST admin account')

    await redis_client.aclose()


if __name__ == '__main__':
    asyncio.run(create_hosting_admin())
