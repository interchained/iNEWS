#!/usr/bin/env python3
"""
Blog Slug Backfill Script
Regenerates SEO-friendly slugs for all blog posts using GROQ AI

Usage:
    python3 backend/backfill_blog_slugs.py --dry-run           # Preview UUID slugs only
    python3 backend/backfill_blog_slugs.py --dry-run --all     # Preview ALL slugs
    python3 backend/backfill_blog_slugs.py                     # Fix UUID slugs only
    python3 backend/backfill_blog_slugs.py --all               # Regenerate ALL slugs
"""

import asyncio
import redis.asyncio as redis
import json
import re
import argparse
from typing import List, Dict, Optional
from news.slug_generator import generate_seo_slug
from config import settings

REDIS_URL = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

def is_uuid(text: str) -> bool:
    """Check if string is a UUID"""
    uuid_pattern = r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    return bool(re.match(uuid_pattern, text.lower()))

async def get_all_published_posts(redis_client) -> List[str]:
    """Get all published post IDs"""
    post_ids = await redis_client.zrange("inews:blog:posts:published", 0, -1)
    return post_ids

async def backfill_slugs(dry_run: bool = True, regenerate_all: bool = False):
    """
    Backfill SEO-friendly slugs for blog posts
    
    Args:
        dry_run: Preview changes without applying
        regenerate_all: Regenerate ALL slugs (not just UUIDs)
    """
    redis_client = await redis.from_url(REDIS_URL, decode_responses=True)
    
    try:
        print("=" * 80)
        print("📝 Blog Slug Backfill Script")
        print("=" * 80)
        print(f"Mode: {'DRY RUN (no changes)' if dry_run else 'LIVE (applying changes)'}")
        print(f"Scope: {'ALL POSTS' if regenerate_all else 'UUID SLUGS ONLY'}")
        print()
        
        # Get all published posts
        post_ids = await get_all_published_posts(redis_client)
        print(f"📊 Found {len(post_ids)} published posts")
        print()
        
        posts_with_uuid_slugs = []
        posts_with_seo_slugs = []
        posts_to_update = []
        
        # Analyze all posts
        for post_id in post_ids:
            post_data = await redis_client.hgetall(f"inews:blog:post:{post_id}")
            
            if not post_data:
                continue
            
            current_slug = post_data.get("slug", "")
            
            # Determine if post should be updated
            should_update = False
            
            if is_uuid(current_slug):
                should_update = True
                posts_with_uuid_slugs.append(current_slug)
            elif regenerate_all:
                should_update = True
                posts_with_seo_slugs.append(current_slug)
            else:
                posts_with_seo_slugs.append(current_slug)
            
            if should_update:
                posts_to_update.append({
                    "id": post_id,
                    "title": post_data.get("title", "Untitled"),
                    "current_slug": current_slug,
                    "author": post_data.get("author", "unknown"),
                    "category": post_data.get("category", "News"),
                    "content": post_data.get("content", "")
                })
        
        if regenerate_all:
            print(f"🔄 Posts to regenerate: {len(posts_to_update)}")
            print(f"   - UUID slugs: {len(posts_with_uuid_slugs)}")
            print(f"   - SEO slugs to refresh: {len(posts_with_seo_slugs)}")
        else:
            print(f"✅ Posts with SEO slugs: {len(posts_with_seo_slugs)}")
            print(f"⚠️  Posts with UUID slugs: {len(posts_with_uuid_slugs)}")
        print()
        
        if not posts_to_update:
            print("🎉 No posts to update!")
            return
        
        # Generate new slugs
        print("🔄 Generating SEO-optimized slugs...")
        print()
        
        for i, post in enumerate(posts_to_update, 1):
            try:
                # Generate AI slug
                new_slug = await generate_seo_slug(
                    title=post["title"],
                    content=post["content"][:500] if post["content"] else None,
                    category=post["category"]
                )
                
                # Ensure uniqueness (skip checking against this post's current slug)
                counter = 1
                final_slug = new_slug
                while await redis_client.exists(f"inews:blog:slug:{final_slug}"):
                    existing_post_id = await redis_client.get(f"inews:blog:slug:{final_slug}")
                    
                    # If it's this post's current slug, we can reuse it (will be deleted and recreated)
                    if existing_post_id == post["id"]:
                        break
                    
                    # Otherwise, it's another post's slug - add counter
                    final_slug = f"{new_slug}-{counter}"
                    counter += 1
                
                # Add new slug to post dict
                post["new_slug"] = final_slug
                
                print(f"[{i}/{len(posts_to_update)}] {post['title'][:50]}...")
                print(f"    OLD: {post['current_slug']}")
                print(f"    NEW: {final_slug}")
                print(f"    Author: {post['author']}")
                print()
                
            except Exception as e:
                print(f"❌ Failed to generate slug for {post['id']}: {e}")
                print()
        
        if dry_run:
            print("=" * 80)
            print("🔍 DRY RUN COMPLETE - No changes were made")
            print("=" * 80)
            print(f"Ready to update {len(posts_to_update)} posts")
            print()
            print("To apply changes, run:")
            print("    python3 backend/backfill_blog_slugs.py")
            return
        
        # Apply changes
        print("=" * 80)
        print("💾 Applying changes to Redis...")
        print("=" * 80)
        print()
        
        updated_count = 0
        for post in posts_to_update:
            try:
                # Update post slug
                await redis_client.hset(
                    f"inews:blog:post:{post['id']}",
                    "slug",
                    post["new_slug"]
                )
                
                # Delete old UUID slug mapping
                await redis_client.delete(f"inews:blog:slug:{post['current_slug']}")
                
                # Create new slug mapping
                await redis_client.set(
                    f"inews:blog:slug:{post['new_slug']}",
                    post["id"]
                )
                
                updated_count += 1
                print(f"✅ Updated: {post['title'][:50]}")
                
            except Exception as e:
                print(f"❌ Failed to update {post['id']}: {e}")
        
        print()
        print("=" * 80)
        print(f"✨ COMPLETE - Updated {updated_count}/{len(posts_to_update)} posts")
        print("=" * 80)
        
    finally:
        await redis_client.aclose()

async def main():
    parser = argparse.ArgumentParser(
        description="Regenerate SEO-friendly slugs for blog posts using GROQ AI"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview changes without applying them"
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Regenerate ALL slugs (not just UUIDs) with fresh SEO optimization"
    )
    
    args = parser.parse_args()
    
    await backfill_slugs(dry_run=args.dry_run, regenerate_all=args.all)

if __name__ == "__main__":
    asyncio.run(main())
