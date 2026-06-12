"""
iNEWS Creator Profiles API
Public creator pages with bio, avatar, social links, content portfolio
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
import redis.asyncio as redis
from news.profiles import CreatorProfileManager
from news.auth import get_current_inews_user, get_optional_inews_user

router = APIRouter(prefix="/inews/profiles", tags=["iNEWS Profiles"])


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


class ProfileUpdateRequest(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    location: Optional[str] = None
    website: Optional[str] = None
    twitter: Optional[str] = None
    github: Optional[str] = None
    linkedin: Optional[str] = None
    show_earnings: Optional[bool] = None


class AvatarSelectionRequest(BaseModel):
    avatar_id: int  # 1-24


class FollowResponse(BaseModel):
    success: bool
    message: str


class FollowStatusResponse(BaseModel):
    is_following: bool


class UserSummary(BaseModel):
    username: str
    display_name: str
    avatar_url: str
    bio: str


class FollowersListResponse(BaseModel):
    followers: List[UserSummary]
    total: int
    limit: int
    offset: int


class FollowingListResponse(BaseModel):
    following: List[UserSummary]
    total: int
    limit: int
    offset: int


class ReactionRequest(BaseModel):
    reaction: str  # "like" or "dislike"


class PremiumReactionRequest(BaseModel):
    emoji: str  # Premium emoji


class PostAuthor(BaseModel):
    username: str
    display_name: str
    avatar_url: str
    selected_avatar: Optional[int] = None
    role: str


class FeedPost(BaseModel):
    id: str
    title: str
    slug: str
    content: str
    excerpt: str
    featured_image: str
    category: str
    created_at: str
    views: int
    likes: int
    dislikes: int
    comment_count: int
    author: PostAuthor


class PersonalizedFeedResponse(BaseModel):
    posts: List[FeedPost]
    total: int
    limit: int
    offset: int


# ====================================
# FEED ROUTES (Must come BEFORE /{username})
# ====================================

@router.get("/feed/personalized", response_model=PersonalizedFeedResponse)
async def get_personalized_feed(
    limit: int = 20,
    offset: int = 0,
    current_user: Optional[dict] = Depends(get_optional_inews_user)
) -> PersonalizedFeedResponse:
    """
    🌍 PUBLIC FEED - No auth required!
    Shows:
    - Posts from all PREMIUM users (Guardians!)
    - Posts from admin users
    - Posts from users they follow (if authenticated)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        # Use "public" as username for unauthenticated users
        username = current_user["username"] if current_user else "public"
        
        posts, total = await manager.get_personalized_feed(
            username=username,
            limit=limit,
            offset=offset
        )
        
        return PersonalizedFeedResponse(
            posts=[
                FeedPost(
                    **{**p, "author": PostAuthor(**p["author"])}
                ) for p in posts
            ],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting personalized feed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/feed/drops", response_model=PersonalizedFeedResponse)
async def get_drops_feed(
    limit: int = 20,
    offset: int = 0
) -> PersonalizedFeedResponse:
    """
    🔥 DROPS FEED - Trending algorithm
    Shows all published posts ranked by engagement and recency
    Trending score = (views + likes*2 + comments*3 - dislikes) * recency_boost
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        posts, total = await manager.get_drops_feed(
            limit=limit,
            offset=offset
        )
        
        return PersonalizedFeedResponse(
            posts=[
                FeedPost(
                    **{**p, "author": PostAuthor(**p["author"])}
                ) for p in posts
            ],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting drops feed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/feed/latest", response_model=PersonalizedFeedResponse)
async def get_latest_feed(
    limit: int = 20,
    offset: int = 0,
    current_user: Optional[dict] = None
) -> PersonalizedFeedResponse:
    """
    📰 LATEST FEED - Chronological feed of all posts
    Shows all posts sorted by creation date (newest first)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        posts, total = await manager.get_latest_feed(
            limit=limit,
            offset=offset
        )
        
        return PersonalizedFeedResponse(
            posts=[
                FeedPost(
                    **{**p, "author": PostAuthor(**p["author"])}
                ) for p in posts
            ],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting latest feed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/feed/featured", response_model=PersonalizedFeedResponse)
async def get_featured_feed(
    limit: int = 20,
    offset: int = 0,
    current_user: Optional[dict] = None
) -> PersonalizedFeedResponse:
    """
    ⭐ FEATURED FEED - Admin/moderator curated content
    Shows only posts marked as featured (public endpoint)
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        posts, total = await manager.get_featured_feed(
            limit=limit,
            offset=offset
        )
        
        return PersonalizedFeedResponse(
            posts=[
                FeedPost(
                    **{**p, "author": PostAuthor(**p["author"])}
                ) for p in posts
            ],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting featured feed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/feed/trending", response_model=PersonalizedFeedResponse)
async def get_trending_feed(
    limit: int = 20,
    offset: int = 0,
    current_user: Optional[dict] = None
) -> PersonalizedFeedResponse:
    """
    🔥 TRENDING FEED - Weighted algorithm: traffic(0.5) + likes(0.25) + comments(0.25)
    Shows hot/trending content based on engagement activity
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        posts, total = await manager.get_trending_feed(
            limit=limit,
            offset=offset
        )
        
        return PersonalizedFeedResponse(
            posts=[
                FeedPost(
                    **{**p, "author": PostAuthor(**p["author"])}
                ) for p in posts
            ],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting trending feed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


# ====================================
# PROFILE ROUTES
# ====================================

@router.get("/search/users")
async def search_usernames(q: str, limit: int = 10):
    """
    Search for usernames by prefix/contains match
    Used for @ mention autocomplete
    """
    if not q or len(q) < 1:
        return {"users": []}
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        # Get all usernames and filter by search query
        all_users_key = "inews:users:all"
        all_usernames = await redis_client.smembers(all_users_key)
        
        # Filter usernames that start with or contain the query (case-insensitive)
        query_lower = q.lower()
        matching_users = []
        
        for username in all_usernames:
            if query_lower in username.lower():
                # Get user profile
                profile = await manager.get_profile(username)
                if profile:
                    matching_users.append({
                        "username": profile.username,
                        "display_name": profile.display_name,
                        "avatar_url": profile.avatar_url,
                        "selected_avatar": profile.selected_avatar
                    })
                    
                    if len(matching_users) >= limit:
                        break
        
        # Sort: exact match first, then starts-with, then contains
        def sort_key(user):
            username_lower = user["username"].lower()
            if username_lower == query_lower:
                return (0, username_lower)
            elif username_lower.startswith(query_lower):
                return (1, username_lower)
            else:
                return (2, username_lower)
        
        matching_users.sort(key=sort_key)
        
        return {"users": matching_users[:limit]}
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error searching usernames: {e}")
        return {"users": []}
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/{username}")
async def get_creator_profile(username: str):
    """
    Get public creator profile
    Shows earnings only if show_earnings=true
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        profile = await manager.get_profile(username)
        
        if not profile:
            raise HTTPException(status_code=404, detail="Creator not found")
        
        return {
            "username": profile.username,
            "display_name": profile.display_name,
            "bio": profile.bio,
            "avatar_url": profile.avatar_url,
            "selected_avatar": profile.selected_avatar,
            "location": profile.location,
            "website": profile.website,
            "twitter": profile.twitter,
            "github": profile.github,
            "telegram": profile.telegram,
            "linkedin": profile.linkedin,
            "show_earnings": profile.show_earnings,
            "role": profile.role,
            "created_at": profile.created_at,
            "post_count": profile.post_count,
            "follower_count": profile.follower_count,
            "following_count": profile.following_count,
            "total_earnings": profile.total_earnings if profile.show_earnings else None,
            "balance": profile.balance if profile.show_earnings else None
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/{username}/own")
async def get_own_profile(
    username: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get own profile with private data
    Always shows earnings regardless of show_earnings toggle
    """
    if current_user["username"] != username:
        raise HTTPException(status_code=403, detail="Can only view own private profile")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        profile = await manager.get_profile(username, viewer_username=username)
        
        if not profile:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        return {
            "username": profile.username,
            "display_name": profile.display_name,
            "bio": profile.bio,
            "avatar_url": profile.avatar_url,
            "selected_avatar": profile.selected_avatar,
            "location": profile.location,
            "website": profile.website,
            "twitter": profile.twitter,
            "github": profile.github,
            "telegram": profile.telegram,
            "linkedin": profile.linkedin,
            "show_earnings": profile.show_earnings,
            "role": profile.role,
            "created_at": profile.created_at,
            "post_count": profile.post_count,
            "follower_count": profile.follower_count,
            "following_count": profile.following_count,
            "total_earnings": profile.total_earnings,  # Always show for own profile
            "balance": profile.balance  # Always show for own profile
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting own profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.put("/me")
async def update_my_profile(
    updates: ProfileUpdateRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Update own profile"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        success = await manager.update_profile(
            username=current_user["username"],
            display_name=updates.display_name,
            bio=updates.bio,
            avatar_url=updates.avatar_url,
            location=updates.location,
            website=updates.website,
            twitter=updates.twitter,
            github=updates.github,
            telegram=updates.telegram,
            linkedin=updates.linkedin,
            show_earnings=updates.show_earnings
        )
        
        if not success:
            raise HTTPException(status_code=404, detail="Profile not found")
        
        return {"success": True, "message": "Profile updated successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Profiles] Error updating profile: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/avatar")
async def select_avatar(
    request: AvatarSelectionRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Select a premium crypto avatar (1-24)"""
    if request.avatar_id < 1 or request.avatar_id > 24:
        raise HTTPException(status_code=400, detail="Avatar ID must be between 1 and 24")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Save avatar selection to user profile
        user_key = f"inews:user:{current_user['username']}"
        await redis_client.hset(user_key, "selected_avatar", str(request.avatar_id))
        
        return {
            "success": True,
            "message": "Avatar updated successfully",
            "avatar_id": request.avatar_id,
            "avatar_url": f"/avatars/avatar-{request.avatar_id}.svg"
        }
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error selecting avatar: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/{username}/posts")
async def get_creator_posts(
    username: str,
    limit: int = 20,
    offset: int = 0
):
    """Get creator's posts for their profile page"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        posts = await manager.get_user_posts(username, limit=limit, offset=offset)
        
        return {
            "posts": posts,
            "total": len(posts),
            "limit": limit,
            "offset": offset
        }
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting posts: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/leaderboard/top")
async def get_leaderboard(
    timeframe: str = "all",
    limit: int = 50
):
    """
    Get top earners leaderboard
    Only includes creators with show_earnings=true
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        leaderboard = await manager.get_leaderboard(timeframe=timeframe, limit=limit)
        
        return {
            "leaderboard": leaderboard,
            "timeframe": timeframe,
            "total": len(leaderboard)
        }
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting leaderboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/{username}/follow", response_model=FollowResponse)
async def follow_user(
    username: str,
    current_user: dict = Depends(get_current_inews_user)
) -> FollowResponse:
    """Follow a user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        success = await manager.follow_user(
            follower_username=current_user["username"],
            following_username=username
        )
        
        if not success:
            raise HTTPException(status_code=400, detail="Cannot follow this user")
        
        return FollowResponse(success=True, message=f"Now following @{username}")
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Profiles] Error following user: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/{username}/unfollow", response_model=FollowResponse)
async def unfollow_user(
    username: str,
    current_user: dict = Depends(get_current_inews_user)
) -> FollowResponse:
    """Unfollow a user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        success = await manager.unfollow_user(
            follower_username=current_user["username"],
            following_username=username
        )
        
        if not success:
            raise HTTPException(status_code=400, detail="Not following this user")
        
        return FollowResponse(success=True, message=f"Unfollowed @{username}")
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS Profiles] Error unfollowing user: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/{username}/is-following", response_model=FollowStatusResponse)
async def check_is_following(
    username: str,
    current_user: dict = Depends(get_current_inews_user)
) -> FollowStatusResponse:
    """Check if current user is following another user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        is_following = await manager.is_following(
            follower_username=current_user["username"],
            following_username=username
        )
        
        return FollowStatusResponse(is_following=is_following)
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error checking follow status: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/{username}/followers", response_model=FollowersListResponse)
async def get_user_followers(
    username: str,
    limit: int = 50,
    offset: int = 0
) -> FollowersListResponse:
    """Get list of users following this user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        followers, total = await manager.get_followers(username, limit=limit, offset=offset)
        
        return FollowersListResponse(
            followers=[UserSummary(**f) for f in followers],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting followers: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/{username}/following", response_model=FollowingListResponse)
async def get_user_following(
    username: str,
    limit: int = 50,
    offset: int = 0
) -> FollowingListResponse:
    """Get list of users this user is following"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        manager = CreatorProfileManager(redis_client)
        
        following, total = await manager.get_following(username, limit=limit, offset=offset)
        
        return FollowingListResponse(
            following=[UserSummary(**f) for f in following],
            total=total,
            limit=limit,
            offset=offset
        )
    
    except Exception as e:
        print(f"[iNEWS Profiles] Error getting following: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/posts/{post_id}/react")
async def react_to_post_endpoint(
    post_id: str,
    reaction_data: ReactionRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """React to a post (like/dislike) - Optimized for inline feed reactions"""
    from news.blog import react_to_post, get_blog_post
    from news.profiles import CreatorProfileManager
    from news.notifications import create_notification, NotificationType
    import redis.asyncio as redis
    
    reaction_type = reaction_data.reaction
    if not reaction_type or reaction_type not in ["like", "dislike"]:
        raise HTTPException(status_code=400, detail="Invalid reaction type")
    
    result = await react_to_post(post_id, current_user["username"], reaction_type)
    
    if not result.get("success", True):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to react"))
    
    # Create notification for NEW like only (not dislike or removed reactions)
    if result["change"] == "added" and reaction_type == "like":
        try:
            post = await get_blog_post(post_id)
            if post:
                author_username = post.get("author")
                # Only notify if reactor is not the author
                if author_username and author_username != current_user["username"]:
                    from config import settings
                    redis_client = await redis.from_url(
                        f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
                        decode_responses=True
                    )
                    try:
                        profile_manager = CreatorProfileManager(redis_client)
                        reactor_profile_obj = await profile_manager.get_profile(current_user["username"])
                        reactor_profile = {
                            "display_name": reactor_profile_obj.display_name if reactor_profile_obj else current_user["username"],
                            "avatar_url": reactor_profile_obj.avatar_url if reactor_profile_obj else None
                        }
                    finally:
                        await redis_client.aclose()
                    
                    create_notification(
                        user=author_username,
                        notification_type=NotificationType.LIKE,
                        title=f"{current_user['username']} liked your post",
                        message=post.get("title", "")[:100],
                        actor_username=current_user["username"],
                        actor_display_name=reactor_profile.get("display_name") if reactor_profile else None,
                        actor_avatar=reactor_profile.get("avatar_url") if reactor_profile else None,
                        post_id=post_id,
                        post_slug=post.get("slug"),
                        metadata={"reaction": "like"}
                    )
        except Exception as e:
            # Don't fail the reaction if notification fails
            print(f"[Notifications] Failed to create like notification: {e}")
    
    # Return updated counts for optimistic UI
    return {
        "success": True,
        "likes": result["likes"],
        "dislikes": result["dislikes"],
        "user_reaction": reaction_type if result["change"] == "added" else (
            result.get("new_reaction") if result["change"] == "changed" else None
        ),
        "earning": result.get("earning", 0)
    }


@router.post("/posts/{post_id}/premium-react")
async def premium_react_to_post(
    post_id: str,
    reaction_data: PremiumReactionRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Add premium emoji reaction (premium subscribers only) - Costs USDx"""
    import redis.asyncio as redis
    from news.blog import get_redis_url
    from news.earnings import get_earnings_rates
    from news.atomic_balance import USDxCreatorBalanceManager
    
    emoji = reaction_data.emoji
    print(f"[Premium Emoji DEBUG] User: {current_user['username']}, Emoji: {repr(emoji)}, Post: {post_id[:8]}")
    
    if not emoji or emoji not in ['🔥', '💎', '⚡', '🚀', '👑']:
        print(f"[Premium Emoji ERROR] Invalid emoji: {repr(emoji)}")
        raise HTTPException(status_code=400, detail="Invalid premium emoji")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check premium subscription
        sub_key = f"inews:subscription:{current_user['username']}"
        sub_data = await redis_client.hgetall(sub_key)
        print(f"[Premium Emoji DEBUG] Subscription data: {sub_data}")
        
        if not sub_data or sub_data.get("is_active") != "true":
            print(f"[Premium Emoji ERROR] No active subscription for {current_user['username']}")
            raise HTTPException(status_code=403, detail="Premium reactions require an active subscription")
        
        # Get post author
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        if not post_data:
            print(f"[Premium Emoji ERROR] Post not found: {post_id}")
            raise HTTPException(status_code=404, detail="Post not found")
        
        author_username = post_data.get("author")
        post_title = post_data.get("title", "Untitled")
        print(f"[Premium Emoji DEBUG] Post author: {author_username}, Current user: {current_user['username']}")
        
        # Prevent self-reactions
        if author_username == current_user["username"]:
            print(f"[Premium Emoji ERROR] Self-reaction attempt by {current_user['username']}")
            raise HTTPException(status_code=400, detail="You cannot react to your own posts")
        
        # Check for existing premium reaction BEFORE charging
        premium_reactions_key = f"inews:post:{post_id}:premium_reactions"
        existing_emoji = await redis_client.hget(premium_reactions_key, current_user["username"])
        
        # If user already reacted with the SAME emoji, do nothing (prevent double charging)
        if existing_emoji == emoji:
            all_reactions = await redis_client.hgetall(premium_reactions_key)
            emoji_count = sum(1 for v in all_reactions.values() if v == emoji)
            return {
                "success": True,
                "emoji": emoji,
                "count": emoji_count,
                "cost": 0.0,  # No charge for duplicate reaction
                "message": "You already reacted with this emoji"
            }
        
        # Get admin-configured rates
        rates = await get_earnings_rates()
        emoji_cost = rates["premium_emoji_cost"]
        emoji_earning = rates["premium_emoji"]
        
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        # If switching from different emoji, refund old transaction first
        if existing_emoji:
            # Refund old emoji cost to reactor
            await balance_manager.add_tip(
                user_id=current_user["username"],
                amount=emoji_cost,
                description=f"Premium reaction refund (switched from {existing_emoji} to {emoji})",
                reference_id=post_id
            )
            
            # Deduct old emoji earning from author
            await balance_manager.add_earnings(
                user_id=author_username,
                amount=-emoji_earning,
                description=f"Premium reaction removed ({existing_emoji} → {emoji})",
                engagement_type="premium_emoji",
                post_id=post_id,
                reference_id=post_id
            )
            
            print(f"[Premium Emoji] 🔄 Refunded old reaction: {existing_emoji} on {post_id[:8]}")
        
        # Check user balance for NEW emoji
        reactor_balance = await balance_manager.get_balance(current_user["username"])
        
        if reactor_balance < emoji_cost:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient balance. Premium reaction costs ${emoji_cost:.4f} USDx (current: ${reactor_balance:.4f})"
            )
        
        # Deduct cost from reactor for NEW emoji
        success, _, _ = await balance_manager.deduct_tip(
            user_id=current_user["username"],
            amount=emoji_cost,
            description=f"Premium reaction {emoji} on '{post_title[:50]}'",
            reference_id=post_id
        )
        if not success:
            raise HTTPException(status_code=500, detail="Failed to process payment")
        
        # Credit author for NEW emoji
        await balance_manager.add_earnings(
            user_id=author_username,
            amount=emoji_earning,
            description=f"Premium reaction {emoji} from @{current_user['username']}",
            engagement_type="premium_emoji",
            post_id=post_id,
            reference_id=post_id
        )
        
        # Store premium reaction (one per user per post)
        await redis_client.hset(premium_reactions_key, current_user["username"], emoji)
        
        # Get total count for this emoji
        all_reactions = await redis_client.hgetall(premium_reactions_key)
        emoji_count = sum(1 for v in all_reactions.values() if v == emoji)
        
        print(f"[Premium Emoji] 💎 {current_user['username']} → {emoji} on {post_id[:8]} | Cost: ${emoji_cost:.4f}, Author earned: ${emoji_earning:.4f}")
        
        return {
            "success": True,
            "emoji": emoji,
            "count": emoji_count,
            "cost": emoji_cost
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/posts/{post_id}/flag")
async def flag_post_endpoint(
    post_id: str,
    flag_data: dict,
    current_user: dict = Depends(get_current_inews_user)
):
    """Flag a post for moderation (spam, hate, misinformation, other)"""
    from news.blog import flag_post
    
    reason = flag_data.get("reason")
    if not reason:
        raise HTTPException(status_code=400, detail="Reason is required")
    
    result = await flag_post(post_id, current_user["username"], reason)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to flag post"))
    
    return result


@router.get("/posts/{post_id}/flag-status")
async def get_flag_status_endpoint(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get flag status for a post"""
    from news.blog import get_flag_status
    
    result = await get_flag_status(post_id, current_user["username"])
    return result


@router.get("/posts/{post_id}/comments")
async def get_post_comments(
    post_id: str,
    limit: int = 3,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get comments for a post with pagination"""
    import redis.asyncio as redis
    from news.blog import get_redis_url
    import json
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Check if post exists
        post_key = f"inews:blog:post:{post_id}"
        post_exists = await redis_client.exists(post_key)
        if not post_exists:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Get comment IDs (sorted by timestamp, newest first)
        comments_key = f"inews:post:{post_id}:comments"
        comment_ids = await redis_client.zrevrange(comments_key, offset, offset + limit - 1)
        
        comments = []
        for comment_id in comment_ids:
            comment_key = f"inews:comment:{comment_id}"
            comment_data = await redis_client.hgetall(comment_key)
            
            if comment_data:
                # Get author info
                author_key = f"inews:user:{comment_data.get('author')}"
                author_data = await redis_client.hgetall(author_key)
                
                comments.append({
                    "id": comment_id,
                    "content": comment_data.get("content", ""),
                    "created_at": comment_data.get("created_at", ""),
                    "likes": int(comment_data.get("likes", 0)),
                    "author": {
                        "username": author_data.get("username", ""),
                        "display_name": author_data.get("display_name", ""),
                        "avatar_url": author_data.get("avatar_url", ""),
                        "role": author_data.get("role", "user")
                    }
                })
        
        # Get total comment count
        total = await redis_client.zcard(comments_key)
        
        return {
            "comments": comments,
            "total": total,
            "has_more": total > (offset + limit)
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.get("/discover/creators")
async def discover_creators():
    """
    Get all creators sorted by popularity (followers + posts + tips)
    Premium creators flagged separately
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        creators = []
        cursor = 0
        
        # Scan all users
        while True:
            cursor, keys = await redis_client.scan(
                cursor,
                match="inews:user:*",
                count=100
            )
            
            for key in keys:
                try:
                    # Skip transaction keys and other non-user keys
                    # Only process keys with exactly 3 parts: inews:user:username
                    if key.count(':') != 2:
                        continue
                    
                    username = key.split(":")[-1]
                    user_data = await redis_client.hgetall(key)
                    
                    if not user_data:
                        continue
                    
                    # Get followers count
                    followers_key = f"inews:followers:{username}"
                    followers_count = await redis_client.scard(followers_key)
                    
                    # Get following count
                    following_key = f"inews:following:{username}"
                    following_count = await redis_client.scard(following_key)
                    
                    # Get posts count
                    posts_count = int(user_data.get("posts_count", 0))
                    
                    # Get total tips received
                    tips_received = float(user_data.get("tips_received", 0))
                    
                    # Check premium status
                    sub_key = f"inews:subscription:{username}"
                    sub_data = await redis_client.hgetall(sub_key)
                    is_premium = sub_data.get("status") == "active" if sub_data else False
                    
                    # Calculate popularity score
                    popularity_score = (followers_count * 10) + (posts_count * 5) + (tips_received * 2)
                    
                    creators.append({
                        "username": username,
                        "display_name": user_data.get("display_name", username),
                        "avatar_url": user_data.get("avatar_url", ""),
                        "bio": user_data.get("bio", ""),
                        "role": user_data.get("role", "user"),
                        "followers_count": followers_count,
                        "following_count": following_count,
                        "posts_count": posts_count,
                        "total_tips_received": round(tips_received, 2),
                        "is_premium": is_premium,
                        "popularity_score": popularity_score
                    })
                    
                except Exception as e:
                    print(f"[Discover] Error processing user {key}: {e}")
                    continue
            
            if cursor == 0:
                break
        
        # Sort by popularity score (premium users get 10x boost)
        creators.sort(
            key=lambda x: (x["popularity_score"] * 10 if x["is_premium"] else x["popularity_score"]),
            reverse=True
        )
        
        # Remove popularity_score from response
        for creator in creators:
            del creator["popularity_score"]
        
        return {
            "creators": creators,
            "total": len(creators)
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()


@router.post("/posts/{post_id}/feature")
async def toggle_post_featured(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Toggle featured status for a creator post (admin/moderator only)"""
    import redis.asyncio as redis
    from news.blog import get_redis_url
    
    # Check if user is admin or moderator
    user_role = current_user.get("role", "user")
    if user_role not in ["super_admin", "moderator", "admin"]:
        raise HTTPException(status_code=403, detail="Only admins and moderators can feature posts")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get the post
        post_key = f"inews:blog:post:{post_id}"
        post_data = await redis_client.hgetall(post_key)
        
        if not post_data:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Toggle featured status
        current_featured = post_data.get("featured", "false") == "true"
        new_featured = not current_featured
        
        # Update the post
        await redis_client.hset(post_key, "featured", str(new_featured).lower())
        
        return {
            "success": True,
            "featured": new_featured,
            "message": f"Post {'featured on' if new_featured else 'removed from'} blog"
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()
