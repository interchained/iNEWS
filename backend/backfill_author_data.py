#!/usr/bin/env python3
"""
Author Data Backfill Script
Verifies all blog posts have valid authors and can be enriched with profile data

Usage:
    python3 backend/backfill_author_data.py --dry-run  # Preview issues
    python3 backend/backfill_author_data.py            # Fix issues
"""

import asyncio
import redis.asyncio as redis
import json
import argparse
from typing import List, Dict, Optional
from config import settings

REDIS_URL = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

async def get_all_posts(redis_client) -> List[str]:
    """Get all post IDs (published and pending)"""
    return await redis_client.zrange("inews:blog:posts", 0, -1)

async def get_user_data(redis_client, username: str) -> Optional[Dict]:
    """Get user account data"""
    user_data = await redis_client.hgetall(f"inews:user:{username}")
    return user_data if user_data else None

async def get_profile_data(redis_client, username: str) -> Optional[Dict]:
    """Get user profile data"""
    profile_data = await redis_client.hgetall(f"inews:profile:{username}")
    return profile_data if profile_data else None

async def create_default_profile(redis_client, username: str, email: str = "") -> bool:
    """Create default profile for users without one"""
    try:
        profile_data = {
            "bio": "",
            "avatar_url": "",
            "selected_avatar": "",
            "display_name": username,
            "social_twitter": "",
            "social_github": "",
            "social_website": "",
            "location": "",
            "created_at": "",
        }
        
        await redis_client.hset(f"inews:profile:{username}", mapping=profile_data)
        print(f"    ✅ Created default profile for {username}")
        return True
    except Exception as e:
        print(f"    ❌ Failed to create profile for {username}: {e}")
        return False

async def backfill_author_data(dry_run: bool = True):
    """
    Verify and fix author data for all blog posts
    """
    redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
    
    try:
        print("=" * 80)
        print("👥 Blog Author Data Backfill Script")
        print("=" * 80)
        print(f"Mode: {'DRY RUN (no changes)' if dry_run else 'LIVE (applying fixes)'}")
        print()
        
        # Get all posts
        post_ids = await get_all_posts(redis_client)
        print(f"📊 Found {len(post_ids)} total posts")
        print()
        
        issues = {
            "missing_author": [],
            "author_no_account": [],
            "author_no_profile": [],
            "author_no_display_name": [],
            "valid": []
        }
        
        # Analyze all posts
        print("🔍 Analyzing posts...")
        print()
        
        for post_id in post_ids:
            post_data = await redis_client.hgetall(f"inews:blog:post:{post_id}")
            
            if not post_data:
                continue
            
            author = post_data.get("author", "").strip()
            title = post_data.get("title", "Untitled")[:50]
            
            # Check 1: Post has author field
            if not author:
                issues["missing_author"].append({
                    "id": post_id,
                    "title": title,
                    "slug": post_data.get("slug", ""),
                })
                continue
            
            # Check 2: Author account exists
            user_data = await get_user_data(redis_client, author)
            if not user_data:
                issues["author_no_account"].append({
                    "id": post_id,
                    "title": title,
                    "author": author,
                    "slug": post_data.get("slug", ""),
                })
                continue
            
            # Check 3: Author has profile
            profile_data = await get_profile_data(redis_client, author)
            if not profile_data:
                issues["author_no_profile"].append({
                    "id": post_id,
                    "title": title,
                    "author": author,
                    "email": user_data.get("email", ""),
                    "slug": post_data.get("slug", ""),
                })
                continue
            
            # Check 4: Profile has display_name
            display_name = profile_data.get("display_name", "").strip()
            if not display_name:
                issues["author_no_display_name"].append({
                    "id": post_id,
                    "title": title,
                    "author": author,
                    "slug": post_data.get("slug", ""),
                })
                continue
            
            # All checks passed
            issues["valid"].append(post_id)
        
        # Report findings
        print("=" * 80)
        print("📋 ANALYSIS RESULTS")
        print("=" * 80)
        print()
        
        print(f"✅ Valid posts (author data complete): {len(issues['valid'])}")
        print(f"⚠️  Posts missing author field: {len(issues['missing_author'])}")
        print(f"❌ Posts with non-existent author: {len(issues['author_no_account'])}")
        print(f"🔧 Posts with author missing profile: {len(issues['author_no_profile'])}")
        print(f"📝 Posts with author missing display_name: {len(issues['author_no_display_name'])}")
        print()
        
        # Show details for issues
        if issues["missing_author"]:
            print("⚠️  POSTS MISSING AUTHOR FIELD:")
            for post in issues["missing_author"][:10]:
                print(f"   - {post['title']}")
                print(f"     ID: {post['id']}")
                print(f"     Slug: {post['slug']}")
            if len(issues["missing_author"]) > 10:
                print(f"   ... and {len(issues['missing_author']) - 10} more")
            print()
        
        if issues["author_no_account"]:
            print("❌ POSTS WITH NON-EXISTENT AUTHORS:")
            print("   (These authors need to be created or posts reassigned)")
            for post in issues["author_no_account"][:10]:
                print(f"   - {post['title']}")
                print(f"     Author: {post['author']} (doesn't exist)")
                print(f"     ID: {post['id']}")
            if len(issues["author_no_account"]) > 10:
                print(f"   ... and {len(issues['author_no_account']) - 10} more")
            print()
        
        if issues["author_no_profile"]:
            print("🔧 POSTS WITH AUTHORS MISSING PROFILES:")
            print("   (Will create default profiles)")
            for post in issues["author_no_profile"][:10]:
                print(f"   - {post['title']}")
                print(f"     Author: {post['author']}")
            if len(issues["author_no_profile"]) > 10:
                print(f"   ... and {len(issues['author_no_profile']) - 10} more")
            print()
        
        if issues["author_no_display_name"]:
            print("📝 POSTS WITH AUTHORS MISSING DISPLAY_NAME:")
            print("   (Will set display_name = username)")
            for post in issues["author_no_display_name"][:10]:
                print(f"   - {post['title']}")
                print(f"     Author: {post['author']}")
            if len(issues["author_no_display_name"]) > 10:
                print(f"   ... and {len(issues['author_no_display_name']) - 10} more")
            print()
        
        # Calculate fixable issues
        fixable_count = len(issues["author_no_profile"]) + len(issues["author_no_display_name"])
        
        if fixable_count == 0:
            print("🎉 All posts have complete author data!")
            if issues["missing_author"] or issues["author_no_account"]:
                print("⚠️  However, some posts have critical issues that need manual intervention")
            return
        
        if dry_run:
            print("=" * 80)
            print("🔍 DRY RUN COMPLETE - No changes were made")
            print("=" * 80)
            print(f"Ready to fix {fixable_count} posts")
            print()
            print("To apply fixes, run:")
            print("    python3 backend/backfill_author_data.py")
            return
        
        # Apply fixes
        print("=" * 80)
        print("💾 Applying fixes...")
        print("=" * 80)
        print()
        
        fixed_count = 0
        
        # Fix 1: Create missing profiles
        if issues["author_no_profile"]:
            print("🔧 Creating missing profiles...")
            authors_processed = set()
            
            for post in issues["author_no_profile"]:
                if post["author"] in authors_processed:
                    continue
                
                success = await create_default_profile(
                    redis_client,
                    post["author"],
                    post["email"]
                )
                
                if success:
                    fixed_count += 1
                    authors_processed.add(post["author"])
            
            print()
        
        # Fix 2: Set missing display_names
        if issues["author_no_display_name"]:
            print("📝 Setting missing display_names...")
            authors_processed = set()
            
            for post in issues["author_no_display_name"]:
                if post["author"] in authors_processed:
                    continue
                
                try:
                    await redis_client.hset(
                        f"inews:profile:{post['author']}",
                        "display_name",
                        post["author"]
                    )
                    print(f"    ✅ Set display_name for {post['author']}")
                    fixed_count += 1
                    authors_processed.add(post["author"])
                except Exception as e:
                    print(f"    ❌ Failed to set display_name for {post['author']}: {e}")
            
            print()
        
        print("=" * 80)
        print(f"✨ COMPLETE - Fixed {fixed_count} author data issues")
        print("=" * 80)
        
        if issues["missing_author"] or issues["author_no_account"]:
            print()
            print("⚠️  WARNING: Some posts have critical issues requiring manual intervention:")
            print(f"   - {len(issues['missing_author'])} posts missing author field")
            print(f"   - {len(issues['author_no_account'])} posts with non-existent authors")
            print()
            print("These need to be manually fixed by updating the posts or creating the authors.")
        
    finally:
        await redis_client.aclose()

async def main():
    parser = argparse.ArgumentParser(description="Backfill and verify blog post author data")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview issues without applying fixes"
    )
    
    args = parser.parse_args()
    
    await backfill_author_data(dry_run=args.dry_run)

if __name__ == "__main__":
    asyncio.run(main())
