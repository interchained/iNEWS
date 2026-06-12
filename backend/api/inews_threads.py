"""
iNEWS Threads API
Reddit-style micro-communities
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from news.auth import get_current_inews_user, get_optional_inews_user
from news.threads import ThreadManager, Thread
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/inews/threads", tags=["iNEWS Threads"])


# Pydantic models for requests/responses
class CreateThreadRequest(BaseModel):
    slug: str = Field(..., min_length=3, max_length=50, description="URL-friendly slug")
    name: str = Field(..., min_length=3, max_length=100, description="Thread name")
    description: str = Field(..., min_length=10, max_length=500, description="Thread description")
    category: str = Field(default="general", description="Thread category")
    banner_url: Optional[str] = None
    is_private: bool = Field(default=False, description="Private threads require approval")


class UpdateThreadRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=3, max_length=100)
    description: Optional[str] = Field(None, min_length=10, max_length=500)
    banner_url: Optional[str] = None
    category: Optional[str] = None


class ThreadResponse(BaseModel):
    slug: str
    name: str
    description: str
    creator_username: str
    created_at: str
    member_count: int
    post_count: int
    category: str
    banner_url: Optional[str]
    is_featured: bool
    is_private: bool
    moderators: List[str]
    is_member: Optional[bool] = None  # Only included if user is authenticated


class ModeratorRequest(BaseModel):
    username: str = Field(..., description="Username to add/remove as moderator")


class BanUserRequest(BaseModel):
    username: str = Field(..., description="Username to ban/unban")


class SetFeaturedRequest(BaseModel):
    is_featured: bool = Field(..., description="Set thread as featured")


def get_thread_manager(request: Request) -> ThreadManager:
    """Dependency: Get ThreadManager instance"""
    return ThreadManager(request.app.state.redis)


@router.post("/create", status_code=status.HTTP_201_CREATED)
async def create_thread(
    data: CreateThreadRequest,
    request: Request,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> ThreadResponse:
    """
    Create a new thread (Premium users and admins only)
    """
    username = user["username"]
    redis = request.app.state.redis
    
    # Check if user is admin (including "admin" role)
    is_admin = user.get("role") in ["super_admin", "moderator", "admin"]
    
    # Check if user is premium (Redis stores as strings)
    is_premium = False
    sub_key = f"inews:subscription:{username}"
    sub_data = await redis.hgetall(sub_key)
    if sub_data and sub_data.get("is_active") == "true":
        is_premium = True
    
    if not is_premium and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only premium users and admins can create threads. Upgrade to premium to create threads!"
        )
    
    # Create thread
    thread, error = await manager.create_thread(
        slug=data.slug,
        name=data.name,
        description=data.description,
        creator_username=username,
        category=data.category,
        banner_url=data.banner_url,
        is_private=data.is_private
    )
    
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    # Convert to response
    return ThreadResponse(
        slug=thread.slug,
        name=thread.name,
        description=thread.description,
        creator_username=thread.creator_username,
        created_at=thread.created_at,
        member_count=thread.member_count,
        post_count=thread.post_count,
        category=thread.category,
        banner_url=thread.banner_url,
        is_featured=thread.is_featured,
        is_private=thread.is_private,
        moderators=thread.moderators,
        is_member=True  # Creator is auto-joined
    )


@router.get("/browse")
async def browse_threads(
    category: Optional[str] = None,
    sort_by: str = "newest",
    limit: int = 50,
    offset: int = 0,
    manager: ThreadManager = Depends(get_thread_manager),
    user: Optional[dict] = Depends(get_optional_inews_user)
) -> List[ThreadResponse]:
    """
    Browse/discover threads (Public endpoint)
    sort_by: newest, popular, trending
    """
    threads = await manager.browse_threads(
        category=category,
        sort_by=sort_by,
        limit=limit,
        offset=offset
    )
    
    # Get current user's username if authenticated
    username = user["username"] if user else None
    
    # Convert to responses and check membership
    responses = []
    for thread in threads:
        is_member = None
        if username:
            is_member = await manager.is_member(thread.slug, username)
        
        responses.append(ThreadResponse(
            slug=thread.slug,
            name=thread.name,
            description=thread.description,
            creator_username=thread.creator_username,
            created_at=thread.created_at,
            member_count=thread.member_count,
            post_count=thread.post_count,
            category=thread.category,
            banner_url=thread.banner_url,
            is_featured=thread.is_featured,
            is_private=thread.is_private,
            moderators=thread.moderators,
            is_member=is_member
        ))
    
    return responses


@router.get("/search")
async def search_threads(
    q: str,
    limit: int = 20,
    manager: ThreadManager = Depends(get_thread_manager),
    user: Optional[dict] = Depends(get_optional_inews_user)
) -> List[ThreadResponse]:
    """Search threads by name or description (Public endpoint)"""
    threads = await manager.search_threads(query=q, limit=limit)
    
    username = user["username"] if user else None
    
    responses = []
    for thread in threads:
        is_member = None
        if username:
            is_member = await manager.is_member(thread.slug, username)
        
        responses.append(ThreadResponse(
            slug=thread.slug,
            name=thread.name,
            description=thread.description,
            creator_username=thread.creator_username,
            created_at=thread.created_at,
            member_count=thread.member_count,
            post_count=thread.post_count,
            category=thread.category,
            banner_url=thread.banner_url,
            is_featured=thread.is_featured,
            is_private=thread.is_private,
            moderators=thread.moderators,
            is_member=is_member
        ))
    
    return responses


@router.get("/featured")
async def get_featured_threads(
    limit: int = 10,
    manager: ThreadManager = Depends(get_thread_manager),
    user: Optional[dict] = Depends(get_optional_inews_user)
) -> List[ThreadResponse]:
    """Get featured threads (Public endpoint)"""
    threads = await manager.get_featured_threads(limit=limit)
    
    username = user["username"] if user else None
    
    responses = []
    for thread in threads:
        is_member = None
        if username:
            is_member = await manager.is_member(thread.slug, username)
        
        responses.append(ThreadResponse(
            slug=thread.slug,
            name=thread.name,
            description=thread.description,
            creator_username=thread.creator_username,
            created_at=thread.created_at,
            member_count=thread.member_count,
            post_count=thread.post_count,
            category=thread.category,
            banner_url=thread.banner_url,
            is_featured=thread.is_featured,
            is_private=thread.is_private,
            moderators=thread.moderators,
            is_member=is_member
        ))
    
    return responses


@router.get("/categories")
async def get_categories() -> List[str]:
    """Get all valid thread categories"""
    return ThreadManager.VALID_CATEGORIES


@router.get("/user/{username}")
async def get_user_threads(
    username: str,
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, List[ThreadResponse]]:
    """Get all threads created/joined by a user"""
    threads_dict = await manager.get_user_threads(username)
    
    # Convert to responses
    return {
        "created": [ThreadResponse(
            slug=t.slug,
            name=t.name,
            description=t.description,
            creator_username=t.creator_username,
            created_at=t.created_at,
            member_count=t.member_count,
            post_count=t.post_count,
            category=t.category,
            banner_url=t.banner_url,
            is_featured=t.is_featured,
            is_private=t.is_private,
            moderators=t.moderators
        ) for t in threads_dict["created"]],
        "joined": [ThreadResponse(
            slug=t.slug,
            name=t.name,
            description=t.description,
            creator_username=t.creator_username,
            created_at=t.created_at,
            member_count=t.member_count,
            post_count=t.post_count,
            category=t.category,
            banner_url=t.banner_url,
            is_featured=t.is_featured,
            is_private=t.is_private,
            moderators=t.moderators
        ) for t in threads_dict["joined"]]
    }


@router.get("/{slug}")
async def get_thread(
    slug: str,
    manager: ThreadManager = Depends(get_thread_manager),
    user: Optional[dict] = Depends(get_optional_inews_user)
) -> ThreadResponse:
    """Get thread by slug (Public endpoint)"""
    thread = await manager.get_thread(slug)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found")
    
    # Check membership if authenticated
    is_member = None
    username = user["username"] if user else None
    if username:
        is_member = await manager.is_member(slug, username)
    
    return ThreadResponse(
        slug=thread.slug,
        name=thread.name,
        description=thread.description,
        creator_username=thread.creator_username,
        created_at=thread.created_at,
        member_count=thread.member_count,
        post_count=thread.post_count,
        category=thread.category,
        banner_url=thread.banner_url,
        is_featured=thread.is_featured,
        is_private=thread.is_private,
        moderators=thread.moderators,
        is_member=is_member
    )


@router.post("/{slug}/join")
async def join_thread(
    slug: str,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Join a thread"""
    username = user["username"]
    
    # Check if banned
    is_banned = await manager.is_banned(slug, username)
    if is_banned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are banned from this thread"
        )
    
    success, error = await manager.join_thread(slug, username)
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": "Successfully joined thread"}


@router.post("/{slug}/leave")
async def leave_thread(
    slug: str,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Leave a thread"""
    username = user["username"]
    
    success, error = await manager.leave_thread(slug, username)
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": "Successfully left thread"}


@router.put("/{slug}")
async def update_thread(
    slug: str,
    data: UpdateThreadRequest,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> ThreadResponse:
    """Update thread (owner/moderator only)"""
    username = user["username"]
    
    success, error = await manager.update_thread(
        slug=slug,
        username=username,
        name=data.name,
        description=data.description,
        banner_url=data.banner_url,
        category=data.category
    )
    
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    # Return updated thread
    thread = await manager.get_thread(slug)
    is_member = await manager.is_member(slug, username)
    
    return ThreadResponse(
        slug=thread.slug,
        name=thread.name,
        description=thread.description,
        creator_username=thread.creator_username,
        created_at=thread.created_at,
        member_count=thread.member_count,
        post_count=thread.post_count,
        category=thread.category,
        banner_url=thread.banner_url,
        is_featured=thread.is_featured,
        is_private=thread.is_private,
        moderators=thread.moderators,
        is_member=is_member
    )


@router.delete("/{slug}")
async def delete_thread(
    slug: str,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Delete thread (owner or admin only)"""
    username = user["username"]
    is_admin = user.get("role") in ["super_admin", "moderator"]
    
    success, error = await manager.delete_thread(slug, username, is_admin=is_admin)
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": "Thread deleted successfully"}


@router.get("/{slug}/members")
async def get_thread_members(
    slug: str,
    limit: int = 100,
    offset: int = 0,
    manager: ThreadManager = Depends(get_thread_manager)
) -> List[Dict]:
    """Get thread members"""
    members = await manager.get_members(slug, limit=limit, offset=offset)
    return members


@router.post("/{slug}/moderators")
async def add_moderator(
    slug: str,
    data: ModeratorRequest,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Add moderator to thread (owner or admin only)"""
    username = user["username"]
    is_admin = user.get("role") in ["super_admin", "moderator"]
    
    success, error = await manager.add_moderator(
        slug=slug,
        username=username,
        moderator_username=data.username,
        is_admin=is_admin
    )
    
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": f"User {data.username} is now a moderator"}


@router.delete("/{slug}/moderators/{moderator_username}")
async def remove_moderator(
    slug: str,
    moderator_username: str,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Remove moderator from thread (owner or admin only)"""
    username = user["username"]
    is_admin = user.get("role") in ["super_admin", "moderator"]
    
    success, error = await manager.remove_moderator(
        slug=slug,
        username=username,
        moderator_username=moderator_username,
        is_admin=is_admin
    )
    
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": f"User {moderator_username} is no longer a moderator"}


@router.post("/{slug}/ban")
async def ban_user(
    slug: str,
    data: BanUserRequest,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Ban user from thread (moderator only)"""
    username = user["username"]
    
    success, error = await manager.ban_user(
        slug=slug,
        username=username,
        target_username=data.username
    )
    
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": f"User {data.username} has been banned from this thread"}


@router.post("/{slug}/unban")
async def unban_user(
    slug: str,
    data: BanUserRequest,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Unban user from thread (moderator only)"""
    username = user["username"]
    
    success, error = await manager.unban_user(
        slug=slug,
        username=username,
        target_username=data.username
    )
    
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    return {"message": f"User {data.username} has been unbanned"}


@router.post("/{slug}/featured")
async def set_thread_featured(
    slug: str,
    data: SetFeaturedRequest,
    user: dict = Depends(get_current_inews_user),
    manager: ThreadManager = Depends(get_thread_manager)
) -> Dict[str, str]:
    """Set thread as featured (admin only)"""
    is_admin = user.get("role") in ["super_admin", "moderator"]
    
    success, error = await manager.set_featured(slug, data.is_featured, is_admin=is_admin)
    if error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error)
    
    status_text = "featured" if data.is_featured else "unfeatured"
    return {"message": f"Thread {status_text} successfully"}
