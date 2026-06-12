"""
iNEWS Profile Posts API
Public posts that users can leave on other creators' profiles (like a guestbook/wall)
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, List
import redis.asyncio as redis
from datetime import datetime
import uuid

from news.auth import get_current_inews_user, get_optional_inews_user


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


async def check_premium_status(redis_client, username: str) -> tuple[bool, Optional[str]]:
    """Check if user has active premium subscription"""
    sub_key = f"inews:subscription:{username}"
    sub_data = await redis_client.hgetall(sub_key)
    
    if not sub_data:
        return False, None
    
    is_active = sub_data.get("is_active", "false") == "true"
    tier = sub_data.get("tier", "")
    end_date_str = sub_data.get("end_date", "")
    
    if is_active and tier and end_date_str:
        try:
            end_date = datetime.fromisoformat(end_date_str)
            if end_date > datetime.utcnow():
                return True, tier
        except Exception:
            pass
    
    return False, None


async def track_unique_feed_post_view(post_id: str, ip_address: str, username: Optional[str] = None) -> bool:
    """
    Track unique view from IP address for feed posts (Drops)
    Returns True if this is a NEW unique view (counted towards earnings)
    Returns False if IP already viewed in last 24h (not counted)
    
    Awards $0.01337 USDx to author per unique view (same as blog posts)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if post exists
        post_key = f"inews:profile_post:{post_id}"
        exists = await redis_client.exists(post_key)
        if not exists:
            return False
        
        # Get post data (need author username for earnings)
        post_data = await redis_client.hgetall(post_key)
        author_username = post_data.get("author_username")
        content = post_data.get("content", "")
        
        # Track IP in set with 24h expiry
        ip_key = f"inews:profile_post:{post_id}:views:ips"
        
        # Check if IP already viewed
        already_viewed = await redis_client.sismember(ip_key, ip_address)
        
        if not already_viewed:
            # Add IP to set
            await redis_client.sadd(ip_key, ip_address)
            
            # Set 24h expiry on the IP set
            await redis_client.expire(ip_key, 86400)  # 24 hours
            
            # Increment unique views counter
            await redis_client.hincrby(post_key, "unique_views", 1)
            
            # Also increment total views
            await redis_client.hincrby(post_key, "views", 1)
            
            # 💰 CREATOR ECONOMY: Award earnings for unique view
            if author_username:
                from news.earnings import credit_view_earning
                try:
                    # Use truncated content as "title" for earnings description
                    post_title = content[:50] if content else "Feed Post"
                    await credit_view_earning(author_username, post_id, post_title)
                    print(f"[Feed] 💰 Awarded view earning to {author_username} for post {post_id}")
                except Exception as e:
                    print(f"[Feed] ❌ Failed to record view earning for {author_username}: {e}")
            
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


router = APIRouter(prefix="/api/inews/profile-posts", tags=["iNEWS Profile Posts"])


class CreateProfilePostRequest(BaseModel):
    profile_username: str
    content: str


class ProfilePost(BaseModel):
    id: str
    author_username: str
    author_display_name: Optional[str] = None
    author_avatar: Optional[str] = None
    profile_username: str
    content: str
    created_at: str
    likes: int = 0
    is_liked: bool = False


@router.post("/create")
async def create_profile_post(
    request: CreateProfilePostRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Create a public post on another user's profile
    Like a guestbook/wall feature
    """
    author_username = current_user["username"]
    redis_client = None
    
    try:
        if not request.content or len(request.content.strip()) == 0:
            raise HTTPException(400, "Post content cannot be empty")
        
        if len(request.content) > 1000:
            raise HTTPException(400, "Post content cannot exceed 1000 characters")
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Verify target profile exists
        profile_key = f"inews:user:{request.profile_username}"
        profile_exists = await redis_client.exists(profile_key)
        
        if not profile_exists:
            raise HTTPException(404, "Profile not found")
        
        # Get author profile info
        author_profile_key = f"inews:profile:{author_username}"
        author_profile = await redis_client.hgetall(author_profile_key)
        
        # Create profile post
        post_id = str(uuid.uuid4())
        post_key = f"inews:profile_post:{post_id}"
        
        post_data = {
            "id": post_id,
            "author_username": author_username,
            "author_display_name": author_profile.get("display_name", author_username),
            "author_avatar": author_profile.get("avatar_url", ""),
            "profile_username": request.profile_username,
            "content": request.content.strip(),
            "created_at": datetime.utcnow().isoformat(),
            "likes": "0"
        }
        
        await redis_client.hset(post_key, mapping=post_data)
        
        # Add to profile's posts timeline
        profile_posts_key = f"inews:profile:{request.profile_username}:posts"
        await redis_client.zadd(
            profile_posts_key,
            {post_id: datetime.utcnow().timestamp()}
        )
        
        # Add to author's written posts list
        author_posts_key = f"inews:user:{author_username}:profile_posts_written"
        await redis_client.zadd(
            author_posts_key,
            {post_id: datetime.utcnow().timestamp()}
        )
        
        # Create notification for profile owner (if not posting on own profile)
        if author_username != request.profile_username:
            from news.notifications import create_notification, NotificationType
            
            create_notification(
                user=request.profile_username,
                notification_type=NotificationType.COMMENT,
                title=f"{author_username} posted on your profile",
                message=request.content[:100] + ("..." if len(request.content) > 100 else ""),
                actor_username=author_username,
                actor_display_name=author_profile.get("display_name"),
                actor_avatar=author_profile.get("avatar_url"),
                metadata={"post_id": post_id, "type": "profile_post"}
            )
        
        # Create mention notifications for any @mentioned users
        from news.notifications import create_mention_notifications
        
        create_mention_notifications(
            content=request.content,
            actor_username=author_username,
            actor_display_name=author_profile.get("display_name"),
            actor_avatar=author_profile.get("avatar_url"),
            post_id=post_id,
            post_type="wall_post",
            profile_username=request.profile_username
        )
        
        return {
            "success": True,
            "message": "Profile post created successfully",
            "post": post_data
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ProfilePosts] Error creating profile post: {e}")
        raise HTTPException(500, f"Failed to create profile post: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/{post_id}/view")
async def track_feed_post_view(
    post_id: str, 
    request: Request,
    current_user: Optional[dict] = Depends(get_optional_inews_user)
):
    """
    Track unique view from IP address for feed posts
    Returns if this was a unique view (for earnings calculation)
    Also tracks username for quest validation when user is authenticated
    """
    try:
        # Get client IP address
        client_host = request.client.host if request.client else "unknown"
        
        # Check for forwarded IP (if behind proxy)
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            client_host = forwarded.split(",")[0].strip()
        
        # Get username if logged in (for quest tracking)
        username = current_user.get("username") if current_user else None
        
        # Track unique view (IP + optional username)
        is_unique = await track_unique_feed_post_view(post_id, client_host, username=username)
        
        return {
            "success": True,
            "unique_view": is_unique
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to track view: {str(e)}")


@router.get("/{profile_username}")
async def get_profile_posts(
    profile_username: str,
    limit: int = 20,
    offset: int = 0,
    current_user: Optional[dict] = Depends(get_current_inews_user)
):
    """Get posts on a user's profile"""
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get profile posts
        profile_posts_key = f"inews:profile:{profile_username}:posts"
        post_ids = await redis_client.zrevrange(profile_posts_key, offset, offset + limit - 1)
        
        posts = []
        current_username = current_user["username"] if current_user else None
        
        for post_id in post_ids:
            post_key = f"inews:profile_post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            
            if post_data:
                # Check if current user liked this post
                is_liked = False
                if current_username:
                    likes_key = f"inews:profile_post:{post_id}:likes"
                    is_liked = await redis_client.sismember(likes_key, current_username)
                
                # Get author's selected_avatar
                author_username = post_data.get("author_username", "")
                author_user_key = f"inews:user:{author_username}"
                selected_avatar = await redis_client.hget(author_user_key, "selected_avatar")
                
                posts.append({
                    "id": post_data.get("id", ""),
                    "author_username": author_username,
                    "author_display_name": post_data.get("author_display_name", ""),
                    "author_avatar": post_data.get("author_avatar", ""),
                    "author_selected_avatar": int(selected_avatar) if selected_avatar else None,
                    "profile_username": post_data.get("profile_username", ""),
                    "content": post_data.get("content", ""),
                    "created_at": post_data.get("created_at", ""),
                    "likes": int(post_data.get("likes", 0)),
                    "is_liked": is_liked
                })
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch profile posts: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/{post_id}/like")
async def like_profile_post(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Like a profile post"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if post exists
        post_key = f"inews:profile_post:{post_id}"
        post_exists = await redis_client.exists(post_key)
        
        if not post_exists:
            raise HTTPException(404, "Profile post not found")
        
        # Check if already liked
        likes_key = f"inews:profile_post:{post_id}:likes"
        already_liked = await redis_client.sismember(likes_key, username)
        
        if already_liked:
            raise HTTPException(400, "Already liked this post")
        
        # Add like
        await redis_client.sadd(likes_key, username)
        
        # Increment like count
        await redis_client.hincrby(post_key, "likes", 1)
        
        # Get new like count
        new_count = await redis_client.hget(post_key, "likes")
        
        return {
            "success": True,
            "message": "Post liked",
            "likes": int(new_count)
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to like post: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.delete("/{post_id}/like")
async def unlike_profile_post(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Unlike a profile post"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if post exists
        post_key = f"inews:profile_post:{post_id}"
        post_exists = await redis_client.exists(post_key)
        
        if not post_exists:
            raise HTTPException(404, "Profile post not found")
        
        # Check if liked
        likes_key = f"inews:profile_post:{post_id}:likes"
        is_liked = await redis_client.sismember(likes_key, username)
        
        if not is_liked:
            raise HTTPException(400, "Post not liked")
        
        # Remove like
        await redis_client.srem(likes_key, username)
        
        # Decrement like count
        await redis_client.hincrby(post_key, "likes", -1)
        
        # Get new like count
        new_count = await redis_client.hget(post_key, "likes")
        
        return {
            "success": True,
            "message": "Post unliked",
            "likes": int(new_count)
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to unlike post: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.delete("/{post_id}")
async def delete_profile_post(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Delete a profile post (only author or profile owner can delete)"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get post data
        post_key = f"inews:profile_post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            raise HTTPException(404, "Profile post not found")
        
        author = post_data.get("author_username")
        profile_owner = post_data.get("profile_username")
        
        # Only author or profile owner can delete
        if username != author and username != profile_owner:
            raise HTTPException(403, "Not authorized to delete this post")
        
        # Delete post
        await redis_client.delete(post_key)
        
        # Remove from profile timeline
        profile_posts_key = f"inews:profile:{profile_owner}:posts"
        await redis_client.zrem(profile_posts_key, post_id)
        
        # Remove from author's written posts
        author_posts_key = f"inews:user:{author}:profile_posts_written"
        await redis_client.zrem(author_posts_key, post_id)
        
        # Delete likes
        likes_key = f"inews:profile_post:{post_id}:likes"
        await redis_client.delete(likes_key)
        
        return {
            "success": True,
            "message": "Profile post deleted"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to delete post: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/feed/{username}")
async def get_user_feed_posts(
    username: str,
    limit: int = 20,
    offset: int = 0
):
    """Get a user's own feed posts to display on their profile"""
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get user's blog posts
        user_posts_key = f"inews:blog:user:{username}:posts"
        post_ids = await redis_client.zrevrange(user_posts_key, offset, offset + limit - 1)
        
        posts = []
        for post_id in post_ids:
            post_key = f"inews:blog:post:{post_id}"
            post_data = await redis_client.hgetall(post_key)
            
            if post_data and post_data.get("published", "false") == "true":
                # Get author info from correct user key
                author_username = post_data.get("author", username)
                author_user_key = f"inews:user:{author_username}"
                author_data = await redis_client.hgetall(author_user_key)
                selected_avatar = author_data.get("selected_avatar")
                
                posts.append({
                    "id": post_id,
                    "title": post_data.get("title", ""),
                    "slug": post_data.get("slug", ""),
                    "content": post_data.get("content", ""),
                    "excerpt": post_data.get("excerpt", ""),
                    "featured_image": post_data.get("featured_image", ""),
                    "category": post_data.get("category", ""),
                    "created_at": post_data.get("created_at", ""),
                    "views": int(post_data.get("views", 0)),
                    "likes": int(post_data.get("likes", 0)),
                    "dislikes": int(post_data.get("dislikes", 0)),
                    "comment_count": int(post_data.get("comment_count", 0)),
                    "author": {
                        "username": author_username,
                        "display_name": author_data.get("display_name", author_username),
                        "avatar_url": author_data.get("avatar_url", ""),
                        "selected_avatar": int(selected_avatar) if selected_avatar else None,
                        "role": author_data.get("role", "creator")
                    }
                })
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch user posts: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


class PinPostRequest(BaseModel):
    post_id: str
    post_type: str  # "feed" or "profile_post"


@router.post("/pin")
async def pin_post(
    request: PinPostRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Pin a post to your profile
    Premium creators: 2 pins max
    Regular creators: 1 pin max
    Can pin own feed posts or posts from other creators
    """
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check premium status
        is_premium, tier = await check_premium_status(redis_client, username)
        max_pins = 2 if is_premium else 1
        
        # Check current pin count
        pinned_posts_key = f"inews:profile:{username}:pinned_posts"
        current_pins = await redis_client.zcard(pinned_posts_key)
        
        if current_pins >= max_pins:
            raise HTTPException(
                400, 
                f"Maximum pins reached. {'Premium' if is_premium else 'Regular'} creators can pin {max_pins} post{'s' if max_pins > 1 else ''}."
            )
        
        # Verify post exists
        if request.post_type == "feed":
            post_key = f"inews:blog:post:{request.post_id}"
        else:
            post_key = f"inews:profile_post:{request.post_id}"
        
        post_exists = await redis_client.exists(post_key)
        if not post_exists:
            raise HTTPException(404, "Post not found")
        
        # Add to pinned posts
        await redis_client.zadd(
            pinned_posts_key,
            {f"{request.post_type}:{request.post_id}": datetime.utcnow().timestamp()}
        )
        
        return {
            "success": True,
            "message": "Post pinned successfully",
            "pinned_count": current_pins + 1,
            "max_pins": max_pins
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to pin post: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.delete("/pin/{post_type}/{post_id}")
async def unpin_post(
    post_type: str,
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Unpin a post from your profile"""
    username = current_user["username"]
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        pinned_posts_key = f"inews:profile:{username}:pinned_posts"
        pin_key = f"{post_type}:{post_id}"
        
        # Remove pin
        removed = await redis_client.zrem(pinned_posts_key, pin_key)
        
        if not removed:
            raise HTTPException(404, "Pin not found")
        
        return {
            "success": True,
            "message": "Post unpinned successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to unpin post: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/pinned/{username}")
async def get_pinned_posts(username: str):
    """Get user's pinned posts"""
    redis_client = None
    
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        pinned_posts_key = f"inews:profile:{username}:pinned_posts"
        pinned_items = await redis_client.zrevrange(pinned_posts_key, 0, -1)
        
        posts = []
        for item in pinned_items:
            post_type, post_id = item.split(":", 1)
            
            if post_type == "feed":
                post_key = f"inews:blog:post:{post_id}"
                post_data = await redis_client.hgetall(post_key)
                
                if post_data:
                    # Get author info
                    author_username = post_data.get("author", "")
                    author_profile_key = f"inews:profile:{author_username}"
                    author_profile = await redis_client.hgetall(author_profile_key)
                    
                    posts.append({
                        "post_type": "feed",
                        "post_id": post_id,
                        "feed_post": {
                            "id": post_id,
                            "title": post_data.get("title", ""),
                            "slug": post_data.get("slug", ""),
                            "content": post_data.get("content", ""),
                            "excerpt": post_data.get("excerpt", ""),
                            "featured_image": post_data.get("featured_image", ""),
                            "category": post_data.get("category", ""),
                            "created_at": post_data.get("created_at", ""),
                            "views": int(post_data.get("views", 0)),
                            "likes": int(post_data.get("likes", 0)),
                            "dislikes": int(post_data.get("dislikes", 0)),
                            "comment_count": int(post_data.get("comment_count", 0)),
                            "author": {
                                "username": author_username,
                                "display_name": author_profile.get("display_name", author_username),
                                "avatar_url": author_profile.get("avatar_url", ""),
                                "role": author_profile.get("role", "creator")
                            }
                        }
                    })
            else:  # profile_post
                post_key = f"inews:profile_post:{post_id}"
                post_data = await redis_client.hgetall(post_key)
                
                if post_data:
                    # Get author's selected_avatar
                    author_username = post_data.get("author_username", "")
                    author_user_key = f"inews:user:{author_username}"
                    selected_avatar = await redis_client.hget(author_user_key, "selected_avatar")
                    
                    posts.append({
                        "post_type": "profile",
                        "post_id": post_id,
                        "profile_post": {
                            "id": post_id,
                            "from_username": author_username,
                            "from_display_name": post_data.get("author_display_name", ""),
                            "from_avatar_url": post_data.get("author_avatar", ""),
                            "from_selected_avatar": int(selected_avatar) if selected_avatar else None,
                            "to_username": post_data.get("profile_username", ""),
                            "content": post_data.get("content", ""),
                            "created_at": post_data.get("created_at", ""),
                            "likes": int(post_data.get("likes", 0))
                        }
                    })
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch pinned posts: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()
