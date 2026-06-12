#!/usr/bin/env python3
"""
Create 50 test users directly in Redis for load testing
Bypasses 2FA requirement for testing purposes
"""
import redis
import sys
import os
from datetime import datetime
from news.auth import get_password_hash

def create_test_users(num_users=50):
    """Create test users directly in Redis"""
    redis_db = int(os.getenv("REDIS_DB", "0"))
    r = redis.Redis(host='localhost', port=6379, db=redis_db, decode_responses=True)
    
    # Static password for all test users
    STATIC_PASSWORD = "testpass123"
    hashed_password = get_password_hash(STATIC_PASSWORD)
    
    # Keep existing users
    existing_users = ["interchained", "alice"]
    
    print(f"Creating {num_users} test users...")
    print(f"Password for all users: {STATIC_PASSWORD}")
    print()
    
    created = []
    
    for i in range(1, num_users + 1):
        username = f"testuser{i}"
        
        # Check if exists
        if r.exists(f"inews:user:{username}"):
            print(f"  ⚠ {username} already exists, skipping")
            continue
        
        # Create user
        user_key = f"inews:user:{username}"
        r.hset(user_key, mapping={
            "username": username,
            "email": f"{username}@test.com",
            "password": hashed_password,
            "role": "user",
            "two_factor_enabled": "false",  # Disable 2FA for testing
            "two_factor_secret": "",
            "recovery_codes": "",
            "created_at": datetime.utcnow().isoformat(),
            "balance": "0.00",
            "total_earnings": "0.00",
            "premium_tier": "free",
            "premium_expires_at": "",
            "encrypted_nowpayments_key": "",
            "nowpayments_key_salt": ""
        })
        
        # Add to users set
        r.sadd("inews:users", username)
        
        # Add email mapping
        r.set(f"inews:email:{username}@test.com", username)
        
        # Credit $1000 initial balance
        r.hset(f"inews:balance:{username}", mapping={
            "balance": "1000.00",
            "total_earned": "0.00",
            "last_updated": datetime.utcnow().isoformat()
        })
        
        created.append(username)
        if len(created) % 10 == 0:
            print(f"  ✓ Created {len(created)} users...")
    
    print(f"\n✅ Successfully created {len(created)} test users")
    print(f"📝 Usernames: testuser1 through testuser{num_users}")
    print(f"🔑 Password: {STATIC_PASSWORD}")
    print(f"💰 Each user has $1000 USDx balance")
    
    return created

if __name__ == "__main__":
    num = int(sys.argv[1]) if len(sys.argv) > 1 else 50
    create_test_users(num)
