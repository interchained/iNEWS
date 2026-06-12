#!/usr/bin/env python3
"""
Find Duplicate Users - Identify users with same username or email

Usage:
    # Find all duplicates
    python find_duplicate_users.py
    
    # Find by username
    python find_duplicate_users.py --username someuser
    
    # Find by email
    python find_duplicate_users.py --email user@example.com
    
    # Production
    REDIS_DB=8 python find_duplicate_users.py --username someuser
"""

import sys
import asyncio
import redis.asyncio as redis
from config import settings
from collections import defaultdict

async def find_all_users(redis_client):
    """Scan all user keys and return user data"""
    users = []
    pattern = "inews:user:*"
    cursor = 0
    
    while True:
        cursor, keys = await redis_client.scan(cursor, match=pattern, count=100)
        for key in keys:
            try:
                user_data = await redis_client.hgetall(key)
                if user_data:
                    username = key.replace("inews:user:", "")
                    users.append({
                        "username": username,
                        "email": user_data.get("email", ""),
                        "display_name": user_data.get("display_name", ""),
                        "role": user_data.get("role", ""),
                        "created_at": user_data.get("created_at", ""),
                    })
            except Exception as e:
                print(f"Error reading {key}: {e}")
        if cursor == 0:
            break
    
    return users

async def find_duplicates():
    """Find duplicate usernames and emails"""
    redis_client = None
    try:
        redis_url = settings.REDIS_URL
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"\n{'='*60}")
        print(f"Scanning for duplicate users")
        print(f"Redis: {redis_url}")
        print(f"{'='*60}\n")
        
        users = await find_all_users(redis_client)
        print(f"📊 Total users found: {len(users)}\n")
        
        # Group by username (lowercase)
        by_username = defaultdict(list)
        for user in users:
            by_username[user["username"].lower()].append(user)
        
        # Group by email
        by_email = defaultdict(list)
        for user in users:
            if user["email"]:
                by_email[user["email"].lower()].append(user)
        
        # Find duplicates
        duplicate_usernames = {k: v for k, v in by_username.items() if len(v) > 1}
        duplicate_emails = {k: v for k, v in by_email.items() if len(v) > 1}
        
        if duplicate_usernames:
            print(f"🚨 DUPLICATE USERNAMES FOUND: {len(duplicate_usernames)}\n")
            for username, accounts in duplicate_usernames.items():
                print(f"  Username: {username}")
                for i, acc in enumerate(accounts, 1):
                    print(f"    Account {i}:")
                    print(f"      Email: {acc['email']}")
                    print(f"      Display Name: {acc['display_name']}")
                    print(f"      Created: {acc['created_at']}")
                print()
        else:
            print("✅ No duplicate usernames found\n")
        
        if duplicate_emails:
            print(f"🚨 DUPLICATE EMAILS FOUND: {len(duplicate_emails)}\n")
            for email, accounts in duplicate_emails.items():
                print(f"  Email: {email}")
                for i, acc in enumerate(accounts, 1):
                    print(f"    Account {i}:")
                    print(f"      Username: {acc['username']}")
                    print(f"      Display Name: {acc['display_name']}")
                    print(f"      Created: {acc['created_at']}")
                print()
        else:
            print("✅ No duplicate emails found\n")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        if redis_client:
            await redis_client.aclose()

async def find_by_username(username):
    """Find all accounts with given username"""
    redis_client = None
    try:
        redis_url = settings.REDIS_URL
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"\n{'='*60}")
        print(f"Searching for username: {username}")
        print(f"Redis: {redis_url}")
        print(f"{'='*60}\n")
        
        users = await find_all_users(redis_client)
        matches = [u for u in users if u["username"].lower() == username.lower()]
        
        if not matches:
            print(f"❌ No users found with username: {username}\n")
            return
        
        print(f"📋 Found {len(matches)} account(s):\n")
        for i, acc in enumerate(matches, 1):
            print(f"Account {i}:")
            print(f"  Username: {acc['username']}")
            print(f"  Email: {acc['email']}")
            print(f"  Display Name: {acc['display_name']}")
            print(f"  Role: {acc['role']}")
            print(f"  Created: {acc['created_at']}")
            print()
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        if redis_client:
            await redis_client.aclose()

async def find_by_email(email):
    """Find all accounts with given email"""
    redis_client = None
    try:
        redis_url = settings.REDIS_URL
        redis_client = await redis.from_url(redis_url, decode_responses=True)
        
        print(f"\n{'='*60}")
        print(f"Searching for email: {email}")
        print(f"Redis: {redis_url}")
        print(f"{'='*60}\n")
        
        users = await find_all_users(redis_client)
        matches = [u for u in users if u["email"].lower() == email.lower()]
        
        if not matches:
            print(f"❌ No users found with email: {email}\n")
            return
        
        print(f"📋 Found {len(matches)} account(s):\n")
        for i, acc in enumerate(matches, 1):
            print(f"Account {i}:")
            print(f"  Username: {acc['username']}")
            print(f"  Email: {acc['email']}")
            print(f"  Display Name: {acc['display_name']}")
            print(f"  Role: {acc['role']}")
            print(f"  Created: {acc['created_at']}")
            print()
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        if redis_client:
            await redis_client.aclose()

def main():
    import argparse
    
    parser = argparse.ArgumentParser(description='Find duplicate users')
    parser.add_argument('--username', help='Search for specific username')
    parser.add_argument('--email', help='Search for specific email')
    
    args = parser.parse_args()
    
    if args.username:
        asyncio.run(find_by_username(args.username))
    elif args.email:
        asyncio.run(find_by_email(args.email))
    else:
        asyncio.run(find_duplicates())

if __name__ == "__main__":
    main()
