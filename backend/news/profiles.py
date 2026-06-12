"""
iNEWS Creator Profiles System
Public creator pages with bio, avatar, social links, content portfolio
"""
import redis.asyncio as redis
from typing import Optional, Dict, List
from datetime import datetime
from dataclasses import dataclass
import json


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


@dataclass
class CreatorProfile:
    """Creator profile data"""
    username: str
    display_name: Optional[str]
    bio: Optional[str]
    avatar_url: Optional[str]
    selected_avatar: Optional[int]  # Selected premium avatar (1-24)
    location: Optional[str]
    website: Optional[str]
    twitter: Optional[str]
    github: Optional[str]
    telegram: Optional[str]
    linkedin: Optional[str]
    show_earnings: bool  # Privacy toggle for earnings stats
    role: str  # user, admin
    created_at: str
    post_count: int
    follower_count: int
    following_count: int
    total_earnings: float  # Only shown if show_earnings=True
    balance: float  # Only shown if show_earnings=True


class CreatorProfileManager:
    """Manage creator profiles"""
    
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    async def get_profile(self, username: str, viewer_username: Optional[str] = None) -> Optional[CreatorProfile]:
        """
        Get creator profile (public or own)
        viewer_username: If provided, can see own private earnings
        """
        user_key = f"inews:user:{username}"
        user_data = await self.redis.hgetall(user_key)
        
        if not user_data:
            return None
        
        # Get post count (from blog posts)
        # FIXED: Use correct Redis key for blog author posts
        post_count = await self.redis.zcard(f"inews:blog:author:{username}") or 0
        
        # Get follower/following counts
        follower_count = await self.redis.scard(f"inews:followers:{username}") or 0
        following_count = await self.redis.scard(f"inews:following:{username}") or 0
        
        # Get balance data
        balance_key = f"inews:balance:{username}"
        balance_data = await self.redis.hgetall(balance_key)
        
        # CRITICAL: Total earnings = content earnings + tips received
        content_earnings = float(balance_data.get("total_earned", 0)) if balance_data else 0.0
        tips_received = float(balance_data.get("total_received", 0)) if balance_data else 0.0
        total_earnings = content_earnings + tips_received
        balance = float(balance_data.get("balance", 0)) if balance_data else 0.0
        
        # Privacy: Only show earnings if public OR viewing own profile
        show_earnings = user_data.get("show_earnings", "true") == "true"
        is_own_profile = viewer_username == username
        
        # Get selected avatar (1-24) if available
        selected_avatar_str = user_data.get("selected_avatar")
        selected_avatar = int(selected_avatar_str) if selected_avatar_str else None
        
        return CreatorProfile(
            username=username,
            display_name=user_data.get("display_name", username),
            bio=user_data.get("bio", ""),
            avatar_url=user_data.get("avatar_url", ""),
            selected_avatar=selected_avatar,
            location=user_data.get("location", ""),
            website=user_data.get("website", ""),
            twitter=user_data.get("twitter", ""),
            github=user_data.get("github", ""),
            telegram=user_data.get("telegram", ""),
            linkedin=user_data.get("linkedin", ""),
            show_earnings=show_earnings,
            role=user_data.get("role", "user"),
            created_at=user_data.get("created_at", ""),
            post_count=post_count,
            follower_count=follower_count,
            following_count=following_count,
            total_earnings=total_earnings if (show_earnings or is_own_profile) else 0.0,
            balance=balance if (show_earnings or is_own_profile) else 0.0
        )
    
    async def update_profile(
        self,
        username: str,
        display_name: Optional[str] = None,
        bio: Optional[str] = None,
        avatar_url: Optional[str] = None,
        location: Optional[str] = None,
        website: Optional[str] = None,
        twitter: Optional[str] = None,
        github: Optional[str] = None,
        telegram: Optional[str] = None,
        linkedin: Optional[str] = None,
        show_earnings: Optional[bool] = None
    ) -> bool:
        """Update creator profile"""
        user_key = f"inews:user:{username}"
        
        # Check if user exists
        exists = await self.redis.exists(user_key)
        if not exists:
            return False
        
        # Build update dict (only non-None values)
        updates = {}
        if display_name is not None:
            updates["display_name"] = display_name
        if bio is not None:
            updates["bio"] = bio
        if avatar_url is not None:
            updates["avatar_url"] = avatar_url
        if location is not None:
            updates["location"] = location
        if website is not None:
            updates["website"] = website
        if twitter is not None:
            updates["twitter"] = twitter
        if github is not None:
            updates["github"] = github
        if telegram is not None:
            updates["telegram"] = telegram
        if linkedin is not None:
            updates["linkedin"] = linkedin
        if show_earnings is not None:
            updates["show_earnings"] = "true" if show_earnings else "false"
        
        if updates:
            updates["updated_at"] = datetime.utcnow().isoformat()
            await self.redis.hset(user_key, mapping=updates)
        
        return True
    
    async def get_user_posts(
        self,
        username: str,
        limit: int = 20,
        offset: int = 0
    ) -> List[Dict]:
        """Get user's posts for their profile page"""
        # Get user's post IDs
        post_ids = await self.redis.smembers(f"inews:user_posts:{username}")
        
        if not post_ids:
            return []
        
        # Get full post data from Redis
        posts = []
        
        for post_id in post_ids:
            post_key = f"inews:post:{post_id}"
            post_data = await self.redis.hgetall(post_key)
            
            if post_data:
                # Get engagement counts
                views = int(post_data.get("views", 0))
                likes = await self.redis.scard(f"inews:post_likes:{post_id}") or 0
                dislikes = await self.redis.scard(f"inews:post_dislikes:{post_id}") or 0
                comments = await self.redis.llen(f"inews:comments:{post_id}") or 0
                
                posts.append({
                    "id": post_id,
                    "title": post_data.get("title", ""),
                    "slug": post_data.get("slug", ""),
                    "excerpt": post_data.get("excerpt", ""),
                    "featured_image": post_data.get("featured_image", ""),
                    "category": post_data.get("category", ""),
                    "created_at": post_data.get("created_at", ""),
                    "views": views,
                    "likes": likes,
                    "dislikes": dislikes,
                    "comment_count": comments
                })
        
        # Sort by created_at desc
        posts.sort(key=lambda x: x["created_at"], reverse=True)
        
        # Apply pagination
        return posts[offset:offset + limit]
    
    async def get_leaderboard(self, timeframe: str = "all", limit: int = 50) -> List[Dict]:
        """
        Get top earners leaderboard
        timeframe: 'week', 'month', 'all'
        """
        # Scan all users and get their earnings
        leaderboard = []
        
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                # Skip transaction keys and other non-user keys
                # Only process keys with exactly 3 parts: inews:user:username
                if key.count(':') != 2:
                    continue
                
                username = key.split(":")[-1]
                user_data = await self.redis.hgetall(key)
                
                # Only include users who show earnings publicly
                if user_data.get("show_earnings", "true") == "true":
                    balance_key = f"inews:balance:{username}"
                    balance_data = await self.redis.hgetall(balance_key)
                    
                    total_earned = float(balance_data.get("total_earned", 0)) if balance_data else 0.0
                    
                    if total_earned > 0:
                        # FIXED: Use correct Redis key for blog author posts
                        post_count = await self.redis.zcard(f"inews:blog:author:{username}") or 0
                        
                        leaderboard.append({
                            "username": username,
                            "display_name": user_data.get("display_name", username),
                            "avatar_url": user_data.get("avatar_url", ""),
                            "total_earnings": total_earned,
                            "post_count": post_count
                        })
            
            if cursor == 0:
                break
        
        # Sort by earnings desc
        leaderboard.sort(key=lambda x: x["total_earnings"], reverse=True)
        
        return leaderboard[:limit]
    
    async def follow_user(self, follower_username: str, following_username: str) -> bool:
        """
        Follow a user (atomic operation using Redis pipeline)
        Returns True if successful, False if already following or user doesn't exist
        """
        # Check if following user exists
        following_key = f"inews:user:{following_username}"
        exists = await self.redis.exists(following_key)
        if not exists:
            return False
        
        # Can't follow yourself
        if follower_username == following_username:
            return False
        
        # Add to follower's following set
        following_set_key = f"inews:following:{follower_username}"
        # Add to following user's followers set
        followers_set_key = f"inews:followers:{following_username}"
        
        # Use Redis pipeline to ensure atomic execution
        async with self.redis.pipeline(transaction=True) as pipe:
            await pipe.sadd(following_set_key, following_username)
            await pipe.sadd(followers_set_key, follower_username)
            results = await pipe.execute()
        
        # Return True if actually added (not already following)
        # results[0] is the result from first SADD
        return results[0] == 1
    
    async def unfollow_user(self, follower_username: str, following_username: str) -> bool:
        """
        Unfollow a user (atomic operation using Redis pipeline)
        Returns True if successful, False if not following
        """
        # Remove from follower's following set
        following_set_key = f"inews:following:{follower_username}"
        # Remove from following user's followers set
        followers_set_key = f"inews:followers:{following_username}"
        
        # Use Redis pipeline to ensure atomic execution
        async with self.redis.pipeline(transaction=True) as pipe:
            await pipe.srem(following_set_key, following_username)
            await pipe.srem(followers_set_key, follower_username)
            results = await pipe.execute()
        
        # Return True if actually removed (was following)
        # results[0] is the result from first SREM
        return results[0] == 1
    
    async def is_following(self, follower_username: str, following_username: str) -> bool:
        """Check if user is following another user"""
        following_set_key = f"inews:following:{follower_username}"
        return await self.redis.sismember(following_set_key, following_username)
    
    async def get_followers(self, username: str, limit: int = 50, offset: int = 0) -> tuple[List[Dict], int]:
        """
        Get list of users following this user
        Returns (followers_list, total_count)
        """
        followers_set_key = f"inews:followers:{username}"
        
        # Get total count first using SCARD
        total_count = await self.redis.scard(followers_set_key)
        
        if total_count == 0:
            return [], 0
        
        # Get all follower usernames
        follower_usernames = await self.redis.smembers(followers_set_key)
        
        # Get profile data for paginated followers
        followers = []
        for follower_username in list(follower_usernames)[offset:offset + limit]:
            user_key = f"inews:user:{follower_username}"
            user_data = await self.redis.hgetall(user_key)
            
            if user_data:
                followers.append({
                    "username": follower_username,
                    "display_name": user_data.get("display_name", follower_username),
                    "avatar_url": user_data.get("avatar_url", ""),
                    "bio": user_data.get("bio", "")
                })
        
        return followers, total_count
    
    async def get_following(self, username: str, limit: int = 50, offset: int = 0) -> tuple[List[Dict], int]:
        """
        Get list of users this user is following
        Returns (following_list, total_count)
        """
        following_set_key = f"inews:following:{username}"
        
        # Get total count first using SCARD
        total_count = await self.redis.scard(following_set_key)
        
        if total_count == 0:
            return [], 0
        
        # Get all following usernames
        following_usernames = await self.redis.smembers(following_set_key)
        
        # Get profile data for paginated users
        following = []
        for following_username in list(following_usernames)[offset:offset + limit]:
            user_key = f"inews:user:{following_username}"
            user_data = await self.redis.hgetall(user_key)
            
            if user_data:
                following.append({
                    "username": following_username,
                    "display_name": user_data.get("display_name", following_username),
                    "avatar_url": user_data.get("avatar_url", ""),
                    "bio": user_data.get("bio", "")
                })
        
        return following, total_count
    
    async def get_personalized_feed(
        self,
        username: str,
        limit: int = 20,
        offset: int = 0
    ) -> tuple[List[Dict], int]:
        """
        Get personalized feed for user (X-style with PREMIUM PRIORITY):
        - Posts from premium subscribers (BOOSTED TO TOP)
        - Posts from admin users
        - Posts from users the current user follows
        - User's own posts if they're an admin
        Returns (posts_list, total_count)
        """
        # Get list of users to include in feed
        feed_usernames = set()
        premium_usernames = set()  # Track premium users for priority
        
        # 1. Get all admin users AND premium subscribers for feed inclusion
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user keys (transactions, balance, etc.)
                    if ":" in key:
                        parts = key.split(":")
                        # Must be exactly "inews:user:username" (3 parts)
                        if len(parts) != 3:
                            continue
                    
                    user_username = key.split(":")[-1]
                    user_data = await self.redis.hgetall(key)
                    
                    # Skip if no data (wrong key type)
                    if not user_data:
                        continue
                    
                    # Include admins in feed
                    if user_data.get("role") == "admin":
                        feed_usernames.add(user_username)
                    
                    # Check if user has active premium subscription
                    sub_key = f"inews:subscription:{user_username}"
                    sub_data = await self.redis.hgetall(sub_key)
                    if sub_data and sub_data.get("status") == "active":
                        premium_usernames.add(user_username)
                        # ⚡ PREMIUM USERS' POSTS APPEAR IN EVERYONE'S FEED
                        feed_usernames.add(user_username)
                except Exception as e:
                    print(f"[Feed] Error processing user {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # 2. Get users that current user follows
        following_set_key = f"inews:following:{username}"
        following_usernames = await self.redis.smembers(following_set_key)
        
        if following_usernames:
            feed_usernames.update(following_usernames)
        
        # 3. ALWAYS include current user's own posts (for admins)
        current_user_key = f"inews:user:{username}"
        current_user_data = await self.redis.hgetall(current_user_key)
        if current_user_data.get("role") == "admin":
            feed_usernames.add(username)
        
        # 4. Get all posts from these users (published blog posts only)
        all_posts = []
        
        print(f"[Feed] Building feed for {username} from {len(feed_usernames)} users")
        print(f"[Feed] Premium users: {premium_usernames}")
        
        for feed_username in feed_usernames:
            try:
                # FIXED: Use correct Redis key for blog posts
                # Posts are stored in sorted set inews:blog:author:{username}
                post_ids = await self.redis.zrevrange(f"inews:blog:author:{feed_username}", 0, -1)
                
                if not post_ids:
                    print(f"[Feed] No posts found for {feed_username}")
                    continue
                
                print(f"[Feed] Found {len(post_ids)} posts for {feed_username}")
            except Exception as e:
                # Handle corrupted or non-existent keys gracefully
                print(f"[Feed] Skipping {feed_username}: {e}")
                continue
            
            for post_id in post_ids:
                # FIXED: Use correct key for blog post data
                post_key = f"inews:blog:post:{post_id}"
                post_data = await self.redis.hgetall(post_key)
                
                # Only show published posts in feed
                if post_data and post_data.get("status") == "published":
                    # Get engagement counts
                    views = int(post_data.get("unique_views", 0))
                    likes = int(post_data.get("likes", 0))
                    dislikes = int(post_data.get("dislikes", 0))
                    comments = int(post_data.get("comments_count", 0))
                    
                    # Get author info
                    author_key = f"inews:user:{feed_username}"
                    author_data = await self.redis.hgetall(author_key)
                    
                    # Determine if author is premium
                    is_premium = feed_username in premium_usernames
                    
                    # Ensure created_at has proper UTC timezone
                    created_at_raw = post_data.get("created_at", "")
                    if created_at_raw and not created_at_raw.endswith('Z'):
                        # Add Z suffix for UTC if missing
                        created_at_raw = created_at_raw + 'Z'
                    
                    # Get selected avatar
                    selected_avatar_str = author_data.get("selected_avatar", "") if author_data else ""
                    selected_avatar = int(selected_avatar_str) if selected_avatar_str else None
                    
                    all_posts.append({
                        "id": post_id,
                        "title": post_data.get("title", ""),
                        "slug": post_data.get("slug", ""),
                        "content": post_data.get("content", ""),
                        "excerpt": post_data.get("content", "")[:200] + "...",  # Generate excerpt
                        "featured_image": post_data.get("featured_image", ""),
                        "category": post_data.get("category", ""),
                        "created_at": created_at_raw,
                        "views": views,
                        "likes": likes,
                        "dislikes": dislikes,
                        "comment_count": comments,
                        "is_premium": is_premium,  # Flag for sorting
                        "author": {
                            "username": feed_username,
                            "display_name": author_data.get("display_name", feed_username) if author_data else feed_username,
                            "avatar_url": author_data.get("avatar_url", "") if author_data else "",
                            "selected_avatar": selected_avatar,
                            "role": author_data.get("role", "user") if author_data else "user"
                        }
                    })
        
        print(f"[Feed] Total posts collected: {len(all_posts)}")
        
        # 🔒 DEDUPLICATION: Ensure each post appears only once
        seen_post_ids = set()
        unique_posts = []
        for post in all_posts:
            if post["id"] not in seen_post_ids:
                seen_post_ids.add(post["id"])
                unique_posts.append(post)
        
        all_posts = unique_posts
        print(f"[Feed] After deduplication: {len(all_posts)} unique posts")
        
        # ⚡ PREMIUM PRIORITY SORTING ⚡
        # Two-pass stable sort: First by date (newest first), then by premium status (premium first)
        all_posts.sort(key=lambda x: x["created_at"], reverse=True)
        all_posts.sort(key=lambda x: not x.get("is_premium", False))
        
        # Debug: Show premium sorting boost in action
        if all_posts:
            print(f"[Feed] First 5 posts after PREMIUM SORTING BOOST:")
            for i, p in enumerate(all_posts[:5]):
                premium_badge = "⭐ PREMIUM" if p.get('is_premium', False) else "📰 Regular"
                print(f"  {i+1}. {premium_badge} - {p['author']['username']} - {p['title'][:50]}")
        
        total_count = len(all_posts)
        
        # Apply pagination
        paginated_posts = all_posts[offset:offset + limit]
        
        return paginated_posts, total_count
    
    async def get_drops_feed(
        self,
        limit: int = 20,
        offset: int = 0
    ) -> tuple[List[Dict], int]:
        """
        🔥 DROPS FEED - Trending algorithm
        Shows all published posts ranked by engagement and recency
        Trending score = (views + likes*2 + comments*3 - dislikes) * recency_boost
        """
        from datetime import datetime, timezone
        
        all_posts = []
        
        # Get all users
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user keys (transactions, balance, etc.)
                    key_parts = key.split(":")
                    if len(key_parts) != 3:
                        continue
                    
                    user_username = key_parts[-1]
                    user_data = await self.redis.hgetall(key)
                    
                    # Skip if no data
                    if not user_data:
                        continue
                    
                    # Check if user has active premium subscription
                    is_premium = False
                    sub_key = f"inews:subscription:{user_username}"
                    sub_data = await self.redis.hgetall(sub_key)
                    if sub_data and sub_data.get("status") == "active":
                        is_premium = True
                    
                    # Get all posts from this user
                    post_ids = await self.redis.zrevrange(f"inews:blog:author:{user_username}", 0, -1)
                    
                    for post_id in post_ids:
                        post_key = f"inews:blog:post:{post_id}"
                        post_data = await self.redis.hgetall(post_key)
                        
                        # Only show published posts
                        if post_data and post_data.get("status") == "published":
                            # Get engagement counts
                            views = int(post_data.get("unique_views", 0))
                            likes = int(post_data.get("likes", 0))
                            dislikes = int(post_data.get("dislikes", 0))
                            comments = int(post_data.get("comments_count", 0))
                            
                            # Ensure created_at has proper UTC timezone
                            created_at_raw = post_data.get("created_at", "")
                            if created_at_raw and not created_at_raw.endswith('Z'):
                                created_at_raw = created_at_raw + 'Z'
                            
                            # Calculate trending score
                            # Parse timestamp
                            try:
                                post_time = datetime.fromisoformat(created_at_raw.replace('Z', '+00:00'))
                                hours_old = (datetime.now(timezone.utc) - post_time).total_seconds() / 3600
                                # Recency boost: newer posts get higher multiplier
                                # Posts < 24h old: 2x boost
                                # Posts 24-72h: 1.5x boost
                                # Posts > 72h: 1x boost
                                if hours_old < 24:
                                    recency_boost = 2.0
                                elif hours_old < 72:
                                    recency_boost = 1.5
                                else:
                                    recency_boost = 1.0
                            except:
                                recency_boost = 1.0
                            
                            # Trending score: engagement * recency
                            engagement_score = views + (likes * 2) + (comments * 3) - dislikes
                            trending_score = max(0, engagement_score) * recency_boost
                            
                            post_obj = {
                                "id": post_id,
                                "title": post_data.get("title", ""),
                                "slug": post_data.get("slug", ""),
                                "content": post_data.get("content", ""),
                                "excerpt": post_data.get("content", "")[:200] + "...",
                                "featured_image": post_data.get("featured_image", ""),
                                "category": post_data.get("category", ""),
                                "created_at": created_at_raw,
                                "views": views,
                                "likes": likes,
                                "dislikes": dislikes,
                                "comment_count": comments,
                                "is_premium": is_premium,
                                "is_admin": user_data.get("role") == "admin",
                                "trending_score": trending_score,
                                "author": {
                                    "username": user_username,
                                    "display_name": user_data.get("display_name", user_username),
                                    "avatar_url": user_data.get("avatar_url", ""),
                                    "selected_avatar": int(user_data.get("selected_avatar", "")) if user_data.get("selected_avatar") else None,
                                    "role": user_data.get("role", "user")
                                }
                            }
                            
                            all_posts.append(post_obj)
                
                except Exception as e:
                    print(f"[Drops Feed] Error processing user {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # Sort by trending score (highest first)
        all_posts.sort(key=lambda x: x["trending_score"], reverse=True)
        
        print(f"[Drops Feed] Found {len(all_posts)} posts, sorted by trending score")
        
        total_count = len(all_posts)
        
        # Apply pagination
        paginated_posts = all_posts[offset:offset + limit]
        
        return paginated_posts, total_count

    async def get_latest_feed(
        self,
        limit: int = 20,
        offset: int = 0
    ) -> tuple[List[Dict], int]:
        """
        📰 LATEST FEED - Chronological feed of all posts
        Shows all published posts sorted by creation date (newest first)
        """
        all_posts = []
        
        # Get all users
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user profile keys (only process inews:user:{username} hashes)
                    key_parts = key.split(":")
                    if len(key_parts) != 3:  # Should be exactly ['inews', 'user', '{username}']
                        continue
                    
                    user_username = key_parts[-1]
                    user_data = await self.redis.hgetall(key)
                    
                    # Get all posts from this user
                    post_ids = await self.redis.zrevrange(f"inews:blog:author:{user_username}", 0, -1)
                    
                    for post_id in post_ids:
                        post_key = f"inews:blog:post:{post_id}"
                        post_data = await self.redis.hgetall(post_key)
                        
                        # Only show published posts
                        if post_data and post_data.get("status") == "published":
                            # Get engagement counts
                            views = int(post_data.get("unique_views", 0))
                            likes = int(post_data.get("likes", 0))
                            dislikes = int(post_data.get("dislikes", 0))
                            comments = int(post_data.get("comments_count", 0))
                            
                            # Ensure created_at has proper UTC timezone
                            created_at_raw = post_data.get("created_at", "")
                            if created_at_raw and not created_at_raw.endswith('Z'):
                                created_at_raw = created_at_raw + 'Z'
                            
                            post_obj = {
                                "id": post_id,
                                "title": post_data.get("title", ""),
                                "slug": post_data.get("slug", ""),
                                "content": post_data.get("content", ""),
                                "excerpt": post_data.get("content", "")[:200] + "...",
                                "featured_image": post_data.get("featured_image", ""),
                                "category": post_data.get("category", ""),
                                "created_at": created_at_raw,
                                "views": views,
                                "likes": likes,
                                "dislikes": dislikes,
                                "comment_count": comments,
                                "author": {
                                    "username": user_username,
                                    "display_name": user_data.get("display_name", user_username),
                                    "avatar_url": user_data.get("avatar_url", ""),
                                    "selected_avatar": int(user_data.get("selected_avatar", "")) if user_data.get("selected_avatar") else None,
                                    "role": user_data.get("role", "user")
                                }
                            }
                            
                            all_posts.append(post_obj)
                
                except Exception as e:
                    print(f"[Latest Feed] Error processing user {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # 🔒 DEDUPLICATION: Ensure each post appears only once
        seen_post_ids = set()
        unique_posts = []
        for post in all_posts:
            if post["id"] not in seen_post_ids:
                seen_post_ids.add(post["id"])
                unique_posts.append(post)
        all_posts = unique_posts
        
        # Sort by created_at (newest first)
        all_posts.sort(key=lambda x: x["created_at"], reverse=True)
        
        total_count = len(all_posts)
        
        # Apply pagination
        paginated_posts = all_posts[offset:offset + limit]
        
        print(f"[Latest Feed] Total posts: {total_count}, returning {len(paginated_posts)} (offset={offset}, limit={limit})")
        
        return paginated_posts, total_count

    async def get_trending_feed(
        self,
        limit: int = 20,
        offset: int = 0
    ) -> tuple[List[Dict], int]:
        """
        🔥 TRENDING FEED - Posts sorted by engagement score
        Weighted algorithm: traffic(0.5) + likes(0.25) + comments(0.25)
        """
        all_posts = []
        
        # Get all users
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user profile keys (only process inews:user:{username} hashes)
                    key_parts = key.split(":")
                    if len(key_parts) != 3:  # Should be exactly ['inews', 'user', '{username}']
                        continue
                    
                    user_username = key_parts[-1]
                    user_data = await self.redis.hgetall(key)
                    
                    # Get all posts from this user
                    post_ids = await self.redis.zrevrange(f"inews:blog:author:{user_username}", 0, -1)
                    
                    for post_id in post_ids:
                        post_key = f"inews:blog:post:{post_id}"
                        post_data = await self.redis.hgetall(post_key)
                        
                        # Only show published posts
                        if post_data and post_data.get("status") == "published":
                            # Get engagement counts
                            views = int(post_data.get("unique_views", 0))
                            likes = int(post_data.get("likes", 0))
                            dislikes = int(post_data.get("dislikes", 0))
                            comments = int(post_data.get("comments_count", 0))
                            
                            # Calculate weighted engagement score: traffic(0.5) + likes(0.25) + comments(0.25)
                            engagement_score = (views * 0.5) + (likes * 0.25) + (comments * 0.25)
                            
                            # Skip posts with zero engagement
                            if engagement_score == 0:
                                continue
                            
                            # Ensure created_at has proper UTC timezone
                            created_at_raw = post_data.get("created_at", "")
                            if created_at_raw and not created_at_raw.endswith('Z'):
                                created_at_raw = created_at_raw + 'Z'
                            
                            post_obj = {
                                "id": post_id,
                                "title": post_data.get("title", ""),
                                "slug": post_data.get("slug", ""),
                                "content": post_data.get("content", ""),
                                "excerpt": post_data.get("content", "")[:200] + "...",
                                "featured_image": post_data.get("featured_image", ""),
                                "category": post_data.get("category", ""),
                                "created_at": created_at_raw,
                                "views": views,
                                "likes": likes,
                                "dislikes": dislikes,
                                "comment_count": comments,
                                "engagement_score": engagement_score,
                                "author": {
                                    "username": user_username,
                                    "display_name": user_data.get("display_name", user_username),
                                    "avatar_url": user_data.get("avatar_url", ""),
                                    "selected_avatar": int(user_data.get("selected_avatar", "")) if user_data.get("selected_avatar") else None,
                                    "role": user_data.get("role", "user")
                                }
                            }
                            
                            all_posts.append(post_obj)
                
                except Exception as e:
                    print(f"[Trending Feed] Error processing user {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # 🔒 DEDUPLICATION: Ensure each post appears only once
        seen_post_ids = set()
        unique_posts = []
        for post in all_posts:
            if post["id"] not in seen_post_ids:
                seen_post_ids.add(post["id"])
                unique_posts.append(post)
        all_posts = unique_posts
        
        # Sort by engagement score (highest first)
        all_posts.sort(key=lambda x: x["engagement_score"], reverse=True)
        
        total_count = len(all_posts)
        
        # Apply pagination
        paginated_posts = all_posts[offset:offset + limit]
        
        print(f"[Trending Feed] Total posts: {total_count}, returning {len(paginated_posts)} (offset={offset}, limit={limit})")
        
        return paginated_posts, total_count

    async def get_featured_feed(
        self,
        limit: int = 20,
        offset: int = 0
    ) -> tuple[List[Dict], int]:
        """
        ⭐ FEATURED FEED - Admin/moderator curated content only
        Shows only posts marked as featured
        """
        all_posts = []
        
        # Get all users
        cursor = 0
        while True:
            cursor, keys = await self.redis.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip non-user profile keys (only process inews:user:{username} hashes)
                    key_parts = key.split(":")
                    if len(key_parts) != 3:  # Should be exactly ['inews', 'user', '{username}']
                        continue
                    
                    user_username = key_parts[-1]
                    user_data = await self.redis.hgetall(key)
                    
                    # Get all posts from this user
                    post_ids = await self.redis.zrevrange(f"inews:blog:author:{user_username}", 0, -1)
                    
                    for post_id in post_ids:
                        post_key = f"inews:blog:post:{post_id}"
                        post_data = await self.redis.hgetall(post_key)
                        
                        # Only show published AND featured posts
                        is_featured = post_data.get("featured", "false") == "true"
                        if post_data and post_data.get("status") == "published" and is_featured:
                            # Ensure created_at has proper UTC timezone
                            created_at_raw = post_data.get("created_at", "")
                            if created_at_raw and not created_at_raw.endswith('Z'):
                                created_at_raw = created_at_raw + 'Z'
                            
                            post_obj = {
                                "id": post_id,
                                "title": post_data.get("title", ""),
                                "slug": post_data.get("slug", ""),
                                "content": post_data.get("content", ""),
                                "excerpt": post_data.get("content", "")[:200] + "...",
                                "featured_image": post_data.get("featured_image", ""),
                                "category": post_data.get("category", ""),
                                "created_at": created_at_raw,
                                "views": int(post_data.get("unique_views", 0)),
                                "likes": int(post_data.get("likes", 0)),
                                "dislikes": int(post_data.get("dislikes", 0)),
                                "comment_count": int(post_data.get("comments_count", 0)),
                                "featured": True,
                                "author": {
                                    "username": user_username,
                                    "display_name": user_data.get("display_name", user_username),
                                    "avatar_url": user_data.get("avatar_url", ""),
                                    "selected_avatar": int(user_data.get("selected_avatar", "")) if user_data.get("selected_avatar") else None,
                                    "role": user_data.get("role", "user")
                                }
                            }
                            
                            all_posts.append(post_obj)
                
                except Exception as e:
                    print(f"[Featured Feed] Error processing user {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # 🔒 DEDUPLICATION: Ensure each post appears only once
        seen_post_ids = set()
        unique_posts = []
        for post in all_posts:
            if post["id"] not in seen_post_ids:
                seen_post_ids.add(post["id"])
                unique_posts.append(post)
        all_posts = unique_posts
        
        # Sort by created_at (newest first)
        all_posts.sort(key=lambda x: x["created_at"], reverse=True)
        
        total_count = len(all_posts)
        
        # Apply pagination
        paginated_posts = all_posts[offset:offset + limit]
        
        print(f"[Featured Feed] Total posts: {total_count}, returning {len(paginated_posts)} (offset={offset}, limit={limit})")
        
        return paginated_posts, total_count
