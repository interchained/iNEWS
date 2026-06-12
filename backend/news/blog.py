"""
iNEWS Blog System with Approval Workflow
Users can create posts → Admins approve → Published
"""
import redis.asyncio as redis
from datetime import datetime
from typing import List, Optional, Dict
import uuid
import json

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

async def create_blog_post(
    title: str,
    content: str,
    author: str,
    category: str = "News",
    tags: List[str] = None,
    is_admin: bool = False,
    slug: Optional[str] = None,
    thread_slug: Optional[str] = None
) -> Dict:
    """
    Create new blog post
    - Admin posts: Auto-approved (status: published)
    - User posts: Pending approval (status: pending)
    - Slug: SEO-friendly URL (auto-generated with AI if not provided)
    - thread_slug: Optional thread/community to post in
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat()
        
        # Auto-approve admin posts, pending for users
        status = "published" if is_admin else "pending"
        
        # Generate AI slug if not provided
        if not slug:
            from news.slug_generator import generate_seo_slug
            
            try:
                # Generate AI-powered SEO slug
                ai_slug = await generate_seo_slug(
                    title=title,
                    content=content[:500] if content else None,
                    category=category
                )
                
                # Ensure uniqueness
                final_slug = ai_slug
                counter = 1
                while await redis_client.exists(f"inews:blog:slug:{final_slug}"):
                    final_slug = f"{ai_slug}-{counter}"
                    counter += 1
                    
                print(f"✅ Generated AI slug for post: {final_slug}")
            except Exception as e:
                print(f"⚠️ AI slug generation failed: {e}, using post_id fallback")
                final_slug = post_id
        else:
            final_slug = slug
        
        post_data = {
            "id": post_id,
            "slug": final_slug,
            "title": title,
            "content": content,
            "author": author,
            "category": category,
            "tags": json.dumps(tags or []),
            "status": status,
            "featured": "false",
            "created_at": timestamp,
            "updated_at": timestamp,
            "published_at": timestamp if is_admin else "",
            "approved_by": author if is_admin else "",
            "views": "0",
            "unique_views": "0",
            "likes": "0",
            "dislikes": "0",
            "comments_count": "0",
            "thread_slug": thread_slug or ""
        }
        
        # Store post
        post_key = f"inews:blog:post:{post_id}"
        await redis_client.hset(post_key, mapping=post_data)
        
        # Add to all posts list
        await redis_client.zadd("inews:blog:posts", {post_id: datetime.utcnow().timestamp()})
        
        # Add to status-specific list
        await redis_client.zadd(f"inews:blog:posts:{status}", {post_id: datetime.utcnow().timestamp()})
        
        # Add to author's posts
        await redis_client.zadd(f"inews:blog:author:{author}", {post_id: datetime.utcnow().timestamp()})
        
        # Add to category
        await redis_client.zadd(f"inews:blog:category:{category}", {post_id: datetime.utcnow().timestamp()})
        
        # Add to thread if specified
        if thread_slug:
            await redis_client.zadd(f"inews:blog:thread:{thread_slug}", {post_id: datetime.utcnow().timestamp()})
            # Increment thread post count
            await redis_client.incr(f"inews:thread:{thread_slug}:post_count")
        
        # Map slug to post_id for lookups
        await redis_client.set(f"inews:blog:slug:{final_slug}", post_id)
        
        # Extract and index hashtags from title and content
        from news.search import index_post_hashtags
        hashtags = await index_post_hashtags(post_id, title, content)
        post_data["hashtags"] = hashtags
        
        return post_data
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_blog_post(post_id: str) -> Optional[Dict]:
    """Get blog post by ID"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            return None
        
        # Parse JSON fields
        post_data["tags"] = json.loads(post_data.get("tags", "[]"))
        
        return post_data
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_blog_post_by_slug(slug: str) -> Optional[Dict]:
    """Get blog post by SEO slug"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Lookup post_id from slug
        post_id = await redis_client.get(f"inews:blog:slug:{slug}")
        
        if not post_id:
            return None
        
        # Get the post data
        return await get_blog_post(post_id)
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def is_slug_available(slug: str, exclude_post_id: Optional[str] = None) -> bool:
    """Check if a slug is available for use"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        existing_post_id = await redis_client.get(f"inews:blog:slug:{slug}")
        
        if not existing_post_id:
            return True  # Slug is available
        
        # If we're updating an existing post, allow using the same slug
        if exclude_post_id and existing_post_id == exclude_post_id:
            return True
        
        return False  # Slug is taken
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_blog_posts(
    status: Optional[str] = None,
    category: Optional[str] = None,
    author: Optional[str] = None,
    thread_slug: Optional[str] = None,
    limit: int = 20,
    offset: int = 0
) -> List[Dict]:
    """Get blog posts with filters"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Determine which sorted set to query
        # Priority: thread > author > category > status > all
        if thread_slug:
            key = f"inews:blog:thread:{thread_slug}"
        elif author:
            key = f"inews:blog:author:{author}"
        elif category:
            key = f"inews:blog:category:{category}"
        elif status:
            key = f"inews:blog:posts:{status}"
        else:
            key = "inews:blog:posts"
        
        # Get post IDs (newest first)
        # If filtering by author AND status, we need more posts to filter from
        fetch_limit = limit * 3 if (author and status) or (category and status) else limit
        post_ids = await redis_client.zrevrange(key, offset, offset + fetch_limit - 1)
        
        # Fetch post data with additional filters
        posts = []
        for post_id in post_ids:
            post = await get_blog_post(post_id)
            if not post:
                continue
            
            # Apply additional filters if needed
            if status and post.get("status") != status:
                continue
            if category and author and post.get("category") != category:
                continue
            
            posts.append(post)
            
            # Stop when we have enough posts
            if len(posts) >= limit:
                break
        
        return posts
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def update_blog_post(
    post_id: str,
    title: Optional[str] = None,
    content: Optional[str] = None,
    category: Optional[str] = None,
    tags: Optional[List[str]] = None
) -> bool:
    """Update blog post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        exists = await redis_client.exists(post_key)
        
        if not exists:
            return False
        
        # Build update dict
        updates = {"updated_at": datetime.utcnow().isoformat()}
        
        if title:
            updates["title"] = title
        if content:
            updates["content"] = content
        if category:
            updates["category"] = category
        if tags is not None:
            updates["tags"] = json.dumps(tags)
        
        await redis_client.hset(post_key, mapping=updates)
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def approve_blog_post(post_id: str, admin_username: str) -> bool:
    """Approve pending blog post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            return False
        
        if post_data.get("status") != "pending":
            return False  # Already approved or rejected
        
        # Update post status
        timestamp = datetime.utcnow().isoformat()
        await redis_client.hset(
            post_key,
            mapping={
                "status": "published",
                "published_at": timestamp,
                "approved_by": admin_username,
                "updated_at": timestamp
            }
        )
        
        # Move from pending to published list
        await redis_client.zrem("inews:blog:posts:pending", post_id)
        await redis_client.zadd("inews:blog:posts:published", {post_id: datetime.utcnow().timestamp()})
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def reject_blog_post(post_id: str, admin_username: str, reason: str = "") -> bool:
    """Reject pending blog post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            return False
        
        if post_data.get("status") != "pending":
            return False
        
        # Update post status
        timestamp = datetime.utcnow().isoformat()
        await redis_client.hset(
            post_key,
            mapping={
                "status": "rejected",
                "rejected_by": admin_username,
                "rejection_reason": reason,
                "updated_at": timestamp
            }
        )
        
        # Move from pending to rejected list
        await redis_client.zrem("inews:blog:posts:pending", post_id)
        await redis_client.zadd("inews:blog:posts:rejected", {post_id: datetime.utcnow().timestamp()})
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def delete_blog_post(post_id: str) -> bool:
    """Delete blog post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            return False
        
        # Remove from all lists
        status = post_data.get("status", "published")
        author = post_data.get("author", "")
        category = post_data.get("category", "News")
        thread_slug = post_data.get("thread_slug", "")
        
        await redis_client.delete(post_key)
        await redis_client.zrem("inews:blog:posts", post_id)
        await redis_client.zrem(f"inews:blog:posts:{status}", post_id)
        await redis_client.zrem(f"inews:blog:author:{author}", post_id)
        await redis_client.zrem(f"inews:blog:category:{category}", post_id)
        
        # Remove from thread and decrement count if posted to thread
        if thread_slug:
            await redis_client.zrem(f"inews:blog:thread:{thread_slug}", post_id)
            # Decrement thread post count
            count = await redis_client.get(f"inews:thread:{thread_slug}:post_count")
            if count and int(count) > 0:
                await redis_client.decr(f"inews:thread:{thread_slug}:post_count")
        
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def increment_post_views(post_id: str) -> bool:
    """Increment post view count"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        exists = await redis_client.exists(post_key)
        
        if not exists:
            return False
        
        await redis_client.hincrby(post_key, "views", 1)
        return True
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def get_blog_stats() -> Dict:
    """Get blog statistics"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        total = await redis_client.zcard("inews:blog:posts")
        published = await redis_client.zcard("inews:blog:posts:published")
        pending = await redis_client.zcard("inews:blog:posts:pending")
        rejected = await redis_client.zcard("inews:blog:posts:rejected")
        
        return {
            "total": total,
            "published": published,
            "pending": pending,
            "rejected": rejected
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def track_unique_view(post_id: str, ip_address: str, username: Optional[str] = None) -> bool:
    """
    Track unique view from IP address (and optionally username for quest validation)
    Returns True if this is a NEW unique view (counted towards earnings)
    Returns False if IP already viewed in last 24h (not counted)
    
    **Creator Economy:** Awards $0.01337 USDx to author per unique view
    **Quest Tracking:** Tracks username views for quest validation (separate from IP tracking)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if post exists
        post_key = f"inews:blog:post:{post_id}"
        exists = await redis_client.exists(post_key)
        if not exists:
            return False
        
        # Get post data (need author username for earnings)
        post_data = await redis_client.hgetall(post_key)
        author_username = post_data.get("author")
        post_title = post_data.get("title", "Untitled")
        
        # Track IP in set with 24h expiry
        ip_key = f"inews:blog:post:{post_id}:views:ips"
        
        # Check if IP already viewed
        already_viewed = await redis_client.sismember(ip_key, ip_address)
        
        if not already_viewed:
            # Add IP to set
            await redis_client.sadd(ip_key, ip_address)
            
            # Set 24h expiry on the IP set if it's new
            await redis_client.expire(ip_key, 86400)  # 24 hours
            
            # Increment unique views counter
            await redis_client.hincrby(post_key, "unique_views", 1)
            
            # Also increment total views
            await redis_client.hincrby(post_key, "views", 1)
            
            # 💰 CREATOR ECONOMY: Award earnings for unique view
            if author_username:
                from news.earnings import credit_view_earning
                try:
                    await credit_view_earning(author_username, post_id, post_title)
                    print(f"[Blog] 💰 Awarded view earning to {author_username} for post {post_id}")
                except Exception as e:
                    print(f"[Blog] ❌ Failed to record view earning for {author_username}: {e}")
            
            is_unique = True  # NEW unique view
        else:
            # Just increment total views (not unique)
            await redis_client.hincrby(post_key, "views", 1)
            is_unique = False  # Already viewed
        
        # 🎯 QUEST TRACKING: Track username view separately (for quest validation)
        if username:
            user_views_key = f"inews:views:user:{username}"
            # Add post_id to user's viewed articles set with score = timestamp
            await redis_client.zadd(user_views_key, {post_id: datetime.utcnow().timestamp()})
        
        return is_unique
    
    finally:
        if redis_client:
            await redis_client.aclose()

async def react_to_post(post_id: str, username: str, reaction_type: str) -> Dict:
    """
    User reacts to post (like or dislike)
    One reaction per user per post - can change reaction
    
    🆓 FREE REACTIONS (UPDATED ECONOMY):
      - Basic reactions (👍👎) are now COMPLETELY FREE
      - NO cost to reactor, NO earnings to author
      - Dislike penalty preserved for reputation system
      - Premium emoji reactions (🔥💎⚡🚀👑) use USDx economy
    
    Returns: {"success": bool, "change": "added|removed|changed", "likes": int, "dislikes": int, "cost": float}
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # 🔒 DISTRIBUTED LOCK: Prevent duplicate reactions from race conditions
        from news.distributed_lock import reaction_lock
        
        async with reaction_lock(redis_client, post_id, username):
            # Check if post exists and get author
            post_key = f"inews:blog:post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            if not post_data:
                return {"success": False, "error": "Post not found"}
            
            author_username = post_data.get("author")
            post_title = post_data.get("title", "Untitled")
            
            if not author_username:
                return {"success": False, "error": "Post author not found"}
            
            # Validate reaction type
            if reaction_type not in ["like", "dislike"]:
                return {"success": False, "error": "Invalid reaction type"}
            
            # Track user reactions
            reactions_key = f"inews:blog:post:{post_id}:reactions"
            
            # Get current user reaction (if any)
            current_reaction = await redis_client.hget(reactions_key, username)
            
            change = None
            cost_paid = 0.0  # Basic reactions are FREE (no cost, no earnings)
            
            if current_reaction == reaction_type:
                # User clicked same reaction again - REMOVE it
                await redis_client.hdel(reactions_key, username)
                
                # Decrement counter
                field = "likes" if reaction_type == "like" else "dislikes"
                await redis_client.hincrby(post_key, field, -1)
                
                # 🆓 FREE REACTIONS: No costs, no earnings, no refunds
                change = "removed"
            
            elif current_reaction and current_reaction != reaction_type:
                # User CHANGING reaction (like -> dislike or vice versa)
                old_field = "likes" if current_reaction == "like" else "dislikes"
                new_field = "likes" if reaction_type == "like" else "dislikes"
                
                # Decrement old, increment new
                await redis_client.hincrby(post_key, old_field, -1)
                await redis_client.hincrby(post_key, new_field, 1)
                
                # Update reaction
                await redis_client.hset(reactions_key, username, reaction_type)
                
                # 🆓 FREE REACTIONS: Just toggle counters, no costs
                change = "changed"
            
            else:
                # NEW reaction (first time)
                # Increment counter and store reaction
                field = "likes" if reaction_type == "like" else "dislikes"
                await redis_client.hincrby(post_key, field, 1)
                await redis_client.hset(reactions_key, username, reaction_type)
                
                # 🆓 FREE REACTIONS: Just increment counters, no costs
                change = "added"
            
            # Get updated counts
            post_data_updated = await redis_client.hgetall(post_key)
            likes = int(post_data_updated.get("likes", "0"))
            dislikes = int(post_data_updated.get("dislikes", "0"))
            
            print(f"[Blog] 🆓 FREE REACTION {change.upper()}: {username} → {reaction_type} on post {post_id[:8]} | Likes: {likes}, Dislikes: {dislikes}")
            
            return {
                "success": True,
                "change": change,
                "likes": likes,
                "dislikes": dislikes,
                "cost": 0.0  # Free reactions have zero cost
            }
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def _get_rates(redis_client) -> dict:
    """Helper to get earnings rates"""
    rates_key = "inews:config:earnings_rates"
    rates_data = await redis_client.hgetall(rates_key)
    
    if rates_data:
        return {
            "like": float(rates_data.get("like", 0.03333)),
            "like_cost": float(rates_data.get("like_cost", 0.01666)),
            "dislike": float(rates_data.get("dislike", -0.01337)),
            "dislike_cost": float(rates_data.get("dislike_cost", 0.01337))
        }
    return {
        "like": 0.03333,
        "like_cost": 0.01666,
        "dislike": -0.01337,
        "dislike_cost": 0.01337
    }

async def get_user_reaction(post_id: str, username: str) -> Optional[str]:
    """Get user's reaction to a post (like/dislike/None)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        reactions_key = f"inews:blog:post:{post_id}:reactions"
        reaction = await redis_client.hget(reactions_key, username)
        
        return reaction  # Returns "like", "dislike", or None
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def flag_post(post_id: str, username: str, reason: str) -> Dict:
    """
    Flag a post for moderation (spam, hate, misinformation, other)
    
    🚩 FLAG SYSTEM:
      - Completely FREE (encourages legitimate reports)
      - Rate limited: 5 flags per user per day (app-wide)
      - Per-post cooldown: Can't flag same post twice
      - Auto-penalty: ≥3 flags from trusted accounts (>24h old) applies penalty
    
    Returns: {"success": bool, "flags_remaining": int, "total_flags": int}
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Validate reason
        valid_reasons = ["spam", "hate", "misinformation", "other"]
        if reason not in valid_reasons:
            return {"success": False, "error": f"Invalid reason. Must be one of: {', '.join(valid_reasons)}"}
        
        # Check if post exists
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        if not post_data:
            return {"success": False, "error": "Post not found"}
        
        author_username = post_data.get("author")
        post_title = post_data.get("title", "Untitled")
        
        # Prevent self-flagging
        if author_username == username:
            return {"success": False, "error": "You cannot flag your own content"}
        
        # Check per-post cooldown
        flags_key = f"inews:flags:post:{post_id}"
        already_flagged = await redis_client.hexists(flags_key, f"flagger:{username}")
        if already_flagged:
            return {"success": False, "error": "You have already flagged this post"}
        
        # Check daily rate limit
        from datetime import datetime, timezone
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        rate_limit_key = f"inews:flags:ratelimit:{username}:{today}"
        flags_today = await redis_client.get(rate_limit_key) or "0"
        flags_today = int(flags_today)
        
        if flags_today >= 5:
            return {"success": False, "error": "Daily flag limit reached (5 flags per day)"}
        
        # Increment rate limit
        await redis_client.incr(rate_limit_key)
        await redis_client.expireat(rate_limit_key, int(datetime.now(timezone.utc).replace(hour=23, minute=59, second=59).timestamp()))
        
        # Record the flag
        timestamp = datetime.now(timezone.utc).isoformat()
        await redis_client.hset(flags_key, f"flagger:{username}", timestamp)
        await redis_client.hset(flags_key, f"reason:{username}", reason)
        await redis_client.hincrby(flags_key, "total_flags", 1)
        await redis_client.hincrby(flags_key, f"reason_count:{reason}", 1)
        
        # Check account age
        user_key = f"inews:user:profile:{username}"
        user_data = await redis_client.hgetall(user_key)
        created_at = user_data.get("created_at")
        
        is_trusted = False
        if created_at:
            from datetime import timedelta
            account_age = datetime.now(timezone.utc) - datetime.fromisoformat(created_at)
            is_trusted = account_age > timedelta(hours=24)
        
        if is_trusted:
            await redis_client.hincrby(flags_key, "trusted_flags", 1)
        
        # Get totals
        flags_data = await redis_client.hgetall(flags_key)
        total_flags = int(flags_data.get("total_flags", "0"))
        trusted_flags = int(flags_data.get("trusted_flags", "0"))
        
        # Auto-moderation threshold
        penalty_applied = False
        if trusted_flags >= 3 and not await redis_client.hexists(flags_key, "penalty_applied"):
            from news.earnings import get_earnings_rates
            from news.atomic_balance import USDxCreatorBalanceManager
            
            balance_manager = USDxCreatorBalanceManager(redis_client)
            rates = await get_earnings_rates()
            penalty = abs(rates.get("dislike", -0.01337))
            
            await balance_manager.add_earnings(
                user_id=author_username,
                amount=-penalty,
                description=f"Content flagged: '{post_title[:50]}'",
                engagement_type="flag_penalty",
                post_id=post_id,
                reference_id=post_id
            )
            
            await redis_client.hset(flags_key, "penalty_applied", timestamp)
            penalty_applied = True
            print(f"[Flag] 🚩 AUTO-PENALTY: Post {post_id[:8]} by {author_username} | ${penalty:.5f}")
        
        flags_remaining = max(0, 5 - flags_today)
        print(f"[Flag] 🚩 FLAGGED: {username} → {reason} on {post_id[:8]} | Total: {total_flags}")
        
        return {
            "success": True,
            "flags_remaining": flags_remaining,
            "total_flags": total_flags,
            "penalty_applied": penalty_applied
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def get_flag_status(post_id: str, username: Optional[str] = None) -> Dict:
    """Get flag status for a post"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        flags_key = f"inews:flags:post:{post_id}"
        flags_data = await redis_client.hgetall(flags_key)
        
        if not flags_data:
            return {"flagged": False, "total_flags": 0, "flags_remaining": 5}
        
        total_flags = int(flags_data.get("total_flags", "0"))
        penalty_applied = await redis_client.hexists(flags_key, "penalty_applied")
        
        user_flagged = False
        flags_remaining = 5
        if username:
            user_flagged = await redis_client.hexists(flags_key, f"flagger:{username}")
            
            from datetime import datetime, timezone
            today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            rate_limit_key = f"inews:flags:ratelimit:{username}:{today}"
            flags_today = await redis_client.get(rate_limit_key) or "0"
            flags_remaining = max(0, 5 - int(flags_today))
        
        return {
            "flagged": total_flags > 0,
            "total_flags": total_flags,
            "penalty_applied": penalty_applied,
            "user_flagged": user_flagged,
            "flags_remaining": flags_remaining
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()


async def toggle_featured_status(post_id: str, admin_username: str) -> Dict:
    """
    Toggle featured status for a blog post (admin only)
    Featured posts appear on the public blog page
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            raise ValueError("Post not found")
        
        # Toggle featured status
        current_featured = post_data.get("featured", "false")
        new_featured = "false" if current_featured == "true" else "true"
        
        # Update post
        await redis_client.hset(post_key, "featured", new_featured)
        await redis_client.hset(post_key, "updated_at", datetime.utcnow().isoformat())
        
        # Add/remove from featured sorted set
        if new_featured == "true":
            await redis_client.zadd("inews:blog:posts:featured", {post_id: datetime.utcnow().timestamp()})
            await redis_client.hset(post_key, "featured_by", admin_username)
            await redis_client.hset(post_key, "featured_at", datetime.utcnow().isoformat())
        else:
            await redis_client.zrem("inews:blog:posts:featured", post_id)
            await redis_client.hdel(post_key, "featured_by", "featured_at")
        
        return {
            "post_id": post_id,
            "featured": new_featured == "true",
            "message": f"Post {'featured on blog' if new_featured == 'true' else 'removed from blog'}"
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()
