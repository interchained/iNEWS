"""
iNEWS Threads System
Reddit-style micro-communities with custom slugs and topics
Premium users and admins can create threads, all authenticated users can join/follow
"""
import redis.asyncio as redis
from typing import Optional, Dict, List
from datetime import datetime
from dataclasses import dataclass, asdict
import json
import re


def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"


@dataclass
class Thread:
    """Thread data model"""
    slug: str
    name: str
    description: str
    creator_username: str
    created_at: str
    member_count: int
    post_count: int
    category: str  # crypto, trading, defi, memes, general, etc.
    banner_url: Optional[str] = None
    is_featured: bool = False
    is_private: bool = False  # Private threads require approval to join
    moderators: List[str] = None  # List of moderator usernames
    
    def __post_init__(self):
        if self.moderators is None:
            self.moderators = []


@dataclass
class ThreadMembership:
    """Thread membership data"""
    username: str
    thread_slug: str
    joined_at: str
    role: str  # owner, moderator, member


class ThreadManager:
    """Manage threads (CRUD, membership, moderation)"""
    
    VALID_CATEGORIES = ["crypto", "trading", "defi", "memes", "general", "news", "analysis", "community"]
    
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
    
    def _validate_slug(self, slug: str) -> tuple[bool, Optional[str]]:
        """
        Validate thread slug
        Returns: (is_valid, error_message)
        """
        if not slug:
            return False, "Slug is required"
        
        if len(slug) < 3:
            return False, "Slug must be at least 3 characters"
        
        if len(slug) > 50:
            return False, "Slug must be 50 characters or less"
        
        # Only lowercase alphanumeric, hyphens, underscores
        if not re.match(r'^[a-z0-9-_]+$', slug):
            return False, "Slug can only contain lowercase letters, numbers, hyphens, and underscores"
        
        # Cannot start/end with hyphen or underscore
        if slug[0] in ['-', '_'] or slug[-1] in ['-', '_']:
            return False, "Slug cannot start or end with hyphen or underscore"
        
        # Reserved slugs
        reserved = ["create", "browse", "search", "admin", "settings", "api", "new", "popular", "trending"]
        if slug in reserved:
            return False, f"Slug '{slug}' is reserved"
        
        return True, None
    
    async def create_thread(
        self,
        slug: str,
        name: str,
        description: str,
        creator_username: str,
        category: str = "general",
        banner_url: Optional[str] = None,
        is_private: bool = False
    ) -> tuple[Optional[Thread], Optional[str]]:
        """
        Create a new thread
        Returns: (Thread, error_message)
        """
        # Validate slug
        is_valid, error = self._validate_slug(slug)
        if not is_valid:
            return None, error
        
        # Check if slug already exists
        thread_key = f"inews:thread:{slug}"
        exists = await self.redis.exists(thread_key)
        if exists:
            return None, f"Thread with slug '{slug}' already exists"
        
        # Validate inputs
        if not name or len(name.strip()) < 3:
            return None, "Thread name must be at least 3 characters"
        
        if len(name) > 100:
            return None, "Thread name must be 100 characters or less"
        
        if not description or len(description.strip()) < 10:
            return None, "Thread description must be at least 10 characters"
        
        if len(description) > 500:
            return None, "Thread description must be 500 characters or less"
        
        if category not in self.VALID_CATEGORIES:
            return None, f"Invalid category. Must be one of: {', '.join(self.VALID_CATEGORIES)}"
        
        # Create thread
        now = datetime.utcnow().isoformat()
        thread_data = {
            "slug": slug,
            "name": name.strip(),
            "description": description.strip(),
            "creator_username": creator_username,
            "created_at": now,
            "category": category,
            "banner_url": banner_url or "",
            "is_featured": "false",
            "is_private": "true" if is_private else "false",
            "moderators": json.dumps([creator_username])  # Creator is default moderator
        }
        
        # Store thread
        await self.redis.hset(thread_key, mapping=thread_data)
        
        # Add to global threads index (sorted by created_at timestamp)
        await self.redis.zadd("inews:threads:all", {slug: datetime.fromisoformat(now).timestamp()})
        
        # Add to category index
        await self.redis.sadd(f"inews:threads:category:{category}", slug)
        
        # Add to creator's threads
        await self.redis.sadd(f"inews:threads:created_by:{creator_username}", slug)
        
        # Initialize counters
        await self.redis.set(f"inews:thread:{slug}:member_count", 0)
        await self.redis.set(f"inews:thread:{slug}:post_count", 0)
        
        # Auto-join creator as owner
        await self._add_member(slug, creator_username, role="owner")
        
        return Thread(
            slug=slug,
            name=name.strip(),
            description=description.strip(),
            creator_username=creator_username,
            created_at=now,
            member_count=1,
            post_count=0,
            category=category,
            banner_url=banner_url,
            is_featured=False,
            is_private=is_private,
            moderators=[creator_username]
        ), None
    
    async def get_thread(self, slug: str) -> Optional[Thread]:
        """Get thread by slug"""
        thread_key = f"inews:thread:{slug}"
        thread_data = await self.redis.hgetall(thread_key)
        
        if not thread_data:
            return None
        
        # Get counts
        member_count = int(await self.redis.get(f"inews:thread:{slug}:member_count") or 0)
        post_count = int(await self.redis.get(f"inews:thread:{slug}:post_count") or 0)
        
        # Parse moderators
        moderators = json.loads(thread_data.get("moderators", "[]"))
        
        return Thread(
            slug=slug,
            name=thread_data.get("name", ""),
            description=thread_data.get("description", ""),
            creator_username=thread_data.get("creator_username", ""),
            created_at=thread_data.get("created_at", ""),
            member_count=member_count,
            post_count=post_count,
            category=thread_data.get("category", "general"),
            banner_url=thread_data.get("banner_url", ""),
            is_featured=thread_data.get("is_featured", "false") == "true",
            is_private=thread_data.get("is_private", "false") == "true",
            moderators=moderators
        )
    
    async def browse_threads(
        self,
        category: Optional[str] = None,
        sort_by: str = "newest",  # newest, popular, trending
        limit: int = 50,
        offset: int = 0
    ) -> List[Thread]:
        """
        Browse/discover threads
        sort_by: newest (by created_at), popular (by member_count), trending (by post_count)
        """
        # Get thread slugs
        if category and category in self.VALID_CATEGORIES:
            # Get from category index
            slugs = await self.redis.smembers(f"inews:threads:category:{category}")
            slugs = list(slugs)
        else:
            # Get all threads (sorted by created_at desc)
            slugs = await self.redis.zrevrange("inews:threads:all", 0, -1)
        
        if not slugs:
            return []
        
        # Get full thread data
        threads = []
        for slug in slugs:
            thread = await self.get_thread(slug)
            if thread:
                threads.append(thread)
        
        # Sort threads
        if sort_by == "popular":
            threads.sort(key=lambda t: t.member_count, reverse=True)
        elif sort_by == "trending":
            threads.sort(key=lambda t: t.post_count, reverse=True)
        else:  # newest
            threads.sort(key=lambda t: t.created_at, reverse=True)
        
        # Pagination
        return threads[offset:offset + limit]
    
    async def search_threads(self, query: str, limit: int = 20) -> List[Thread]:
        """Search threads by name or description"""
        if not query or len(query.strip()) < 2:
            return []
        
        query_lower = query.strip().lower()
        
        # Get all threads
        slugs = await self.redis.zrevrange("inews:threads:all", 0, -1)
        
        # Search
        matching_threads = []
        for slug in slugs:
            thread = await self.get_thread(slug)
            if thread:
                # Match against name, description, or slug
                if (query_lower in thread.name.lower() or 
                    query_lower in thread.description.lower() or 
                    query_lower in thread.slug.lower()):
                    matching_threads.append(thread)
                    
                    if len(matching_threads) >= limit:
                        break
        
        return matching_threads
    
    async def _add_member(self, slug: str, username: str, role: str = "member") -> bool:
        """Internal: Add member to thread"""
        member_key = f"inews:thread:{slug}:members"
        membership_key = f"inews:thread:{slug}:membership:{username}"
        
        # Check if already member
        is_member = await self.redis.sismember(member_key, username)
        if is_member:
            return False
        
        # Add to members set
        await self.redis.sadd(member_key, username)
        
        # Store membership details
        now = datetime.utcnow().isoformat()
        await self.redis.hset(membership_key, mapping={
            "username": username,
            "thread_slug": slug,
            "joined_at": now,
            "role": role
        })
        
        # Increment member count
        await self.redis.incr(f"inews:thread:{slug}:member_count")
        
        # Add to user's joined threads
        await self.redis.sadd(f"inews:threads:joined_by:{username}", slug)
        
        return True
    
    async def join_thread(self, slug: str, username: str) -> tuple[bool, Optional[str]]:
        """User joins a thread"""
        # Check if thread exists
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check if private (TODO: implement approval system)
        if thread.is_private:
            return False, "This is a private thread. Approval required to join."
        
        # Add member
        success = await self._add_member(slug, username, role="member")
        if not success:
            return False, "Already a member of this thread"
        
        return True, None
    
    async def leave_thread(self, slug: str, username: str) -> tuple[bool, Optional[str]]:
        """User leaves a thread"""
        # Check if thread exists
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Cannot leave if you're the owner
        if thread.creator_username == username:
            return False, "Thread owner cannot leave. Transfer ownership or delete the thread."
        
        # Remove from members
        member_key = f"inews:thread:{slug}:members"
        membership_key = f"inews:thread:{slug}:membership:{username}"
        
        is_member = await self.redis.sismember(member_key, username)
        if not is_member:
            return False, "Not a member of this thread"
        
        # Remove member
        await self.redis.srem(member_key, username)
        await self.redis.delete(membership_key)
        
        # Decrement count
        await self.redis.decr(f"inews:thread:{slug}:member_count")
        
        # Remove from user's joined threads
        await self.redis.srem(f"inews:threads:joined_by:{username}", slug)
        
        # If moderator, remove from moderators list
        if username in thread.moderators:
            thread.moderators.remove(username)
            await self.redis.hset(f"inews:thread:{slug}", "moderators", json.dumps(thread.moderators))
        
        return True, None
    
    async def is_member(self, slug: str, username: str) -> bool:
        """Check if user is a member of thread"""
        return await self.redis.sismember(f"inews:thread:{slug}:members", username)
    
    async def get_user_threads(self, username: str) -> Dict[str, List[Thread]]:
        """Get all threads for a user (created, joined)"""
        # Created threads
        created_slugs = await self.redis.smembers(f"inews:threads:created_by:{username}")
        created_threads = []
        for slug in created_slugs:
            thread = await self.get_thread(slug)
            if thread:
                created_threads.append(thread)
        
        # Joined threads
        joined_slugs = await self.redis.smembers(f"inews:threads:joined_by:{username}")
        joined_threads = []
        for slug in joined_slugs:
            # Skip created threads (already in created list)
            if slug not in created_slugs:
                thread = await self.get_thread(slug)
                if thread:
                    joined_threads.append(thread)
        
        return {
            "created": created_threads,
            "joined": joined_threads
        }
    
    async def update_thread(
        self,
        slug: str,
        username: str,
        name: Optional[str] = None,
        description: Optional[str] = None,
        banner_url: Optional[str] = None,
        category: Optional[str] = None
    ) -> tuple[bool, Optional[str]]:
        """Update thread (owner/moderator only)"""
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check permissions (owner or moderator)
        if username != thread.creator_username and username not in thread.moderators:
            return False, "Only thread owner or moderators can update thread"
        
        # Build updates
        updates = {}
        
        if name is not None:
            if len(name.strip()) < 3 or len(name) > 100:
                return False, "Thread name must be 3-100 characters"
            updates["name"] = name.strip()
        
        if description is not None:
            if len(description.strip()) < 10 or len(description) > 500:
                return False, "Thread description must be 10-500 characters"
            updates["description"] = description.strip()
        
        if banner_url is not None:
            updates["banner_url"] = banner_url
        
        if category is not None:
            if category not in self.VALID_CATEGORIES:
                return False, f"Invalid category. Must be one of: {', '.join(self.VALID_CATEGORIES)}"
            # Update category indexes
            old_category = thread.category
            if old_category != category:
                await self.redis.srem(f"inews:threads:category:{old_category}", slug)
                await self.redis.sadd(f"inews:threads:category:{category}", slug)
            updates["category"] = category
        
        # Apply updates
        if updates:
            await self.redis.hset(f"inews:thread:{slug}", mapping=updates)
        
        return True, None
    
    async def delete_thread(self, slug: str, username: str, is_admin: bool = False) -> tuple[bool, Optional[str]]:
        """Delete thread (owner or admin only)"""
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check permissions
        if not is_admin and username != thread.creator_username:
            return False, "Only thread owner or admins can delete thread"
        
        # Delete all thread data
        await self.redis.delete(f"inews:thread:{slug}")
        await self.redis.delete(f"inews:thread:{slug}:members")
        await self.redis.delete(f"inews:thread:{slug}:member_count")
        await self.redis.delete(f"inews:thread:{slug}:post_count")
        await self.redis.delete(f"inews:thread:{slug}:banned_users")
        
        # Delete membership records
        member_keys = await self.redis.keys(f"inews:thread:{slug}:membership:*")
        if member_keys:
            await self.redis.delete(*member_keys)
        
        # Remove from indexes
        await self.redis.zrem("inews:threads:all", slug)
        await self.redis.srem(f"inews:threads:category:{thread.category}", slug)
        await self.redis.srem(f"inews:threads:created_by:{thread.creator_username}", slug)
        
        # Remove from all users' joined threads
        members = await self.redis.smembers(f"inews:thread:{slug}:members")
        for member in members:
            await self.redis.srem(f"inews:threads:joined_by:{member}", slug)
        
        return True, None
    
    async def add_moderator(self, slug: str, username: str, moderator_username: str, is_admin: bool = False) -> tuple[bool, Optional[str]]:
        """Add moderator to thread (owner or admin only)"""
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check permissions (owner or admin)
        if not is_admin and username != thread.creator_username:
            return False, "Only thread owner or admins can add moderators"
        
        # Check if target user is a member
        is_member = await self.is_member(slug, moderator_username)
        if not is_member:
            return False, "User must be a member before becoming a moderator"
        
        # Add to moderators list
        if moderator_username not in thread.moderators:
            thread.moderators.append(moderator_username)
            await self.redis.hset(f"inews:thread:{slug}", "moderators", json.dumps(thread.moderators))
            
            # Update membership role
            await self.redis.hset(f"inews:thread:{slug}:membership:{moderator_username}", "role", "moderator")
        
        return True, None
    
    async def remove_moderator(self, slug: str, username: str, moderator_username: str, is_admin: bool = False) -> tuple[bool, Optional[str]]:
        """Remove moderator from thread (owner or admin only)"""
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check permissions
        if not is_admin and username != thread.creator_username:
            return False, "Only thread owner or admins can remove moderators"
        
        # Cannot remove owner
        if moderator_username == thread.creator_username:
            return False, "Cannot remove thread owner as moderator"
        
        # Remove from moderators
        if moderator_username in thread.moderators:
            thread.moderators.remove(moderator_username)
            await self.redis.hset(f"inews:thread:{slug}", "moderators", json.dumps(thread.moderators))
            
            # Update membership role back to member
            await self.redis.hset(f"inews:thread:{slug}:membership:{moderator_username}", "role", "member")
        
        return True, None
    
    async def ban_user(self, slug: str, username: str, target_username: str) -> tuple[bool, Optional[str]]:
        """Ban user from thread (moderator/owner only)"""
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check permissions
        if username != thread.creator_username and username not in thread.moderators:
            return False, "Only moderators can ban users"
        
        # Cannot ban owner or moderators
        if target_username == thread.creator_username or target_username in thread.moderators:
            return False, "Cannot ban thread owner or moderators"
        
        # Add to banned list
        await self.redis.sadd(f"inews:thread:{slug}:banned_users", target_username)
        
        # Remove from thread if member
        if await self.is_member(slug, target_username):
            await self.leave_thread(slug, target_username)
        
        return True, None
    
    async def unban_user(self, slug: str, username: str, target_username: str) -> tuple[bool, Optional[str]]:
        """Unban user from thread (moderator/owner only)"""
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        # Check permissions
        if username != thread.creator_username and username not in thread.moderators:
            return False, "Only moderators can unban users"
        
        # Remove from banned list
        await self.redis.srem(f"inews:thread:{slug}:banned_users", target_username)
        
        return True, None
    
    async def is_banned(self, slug: str, username: str) -> bool:
        """Check if user is banned from thread"""
        return await self.redis.sismember(f"inews:thread:{slug}:banned_users", username)
    
    async def increment_post_count(self, slug: str) -> None:
        """Increment thread post count"""
        await self.redis.incr(f"inews:thread:{slug}:post_count")
    
    async def decrement_post_count(self, slug: str) -> None:
        """Decrement thread post count"""
        count = int(await self.redis.get(f"inews:thread:{slug}:post_count") or 0)
        if count > 0:
            await self.redis.decr(f"inews:thread:{slug}:post_count")
    
    async def get_members(self, slug: str, limit: int = 100, offset: int = 0) -> List[Dict]:
        """Get thread members with their roles"""
        thread = await self.get_thread(slug)
        if not thread:
            return []
        
        # Get all members
        members = await self.redis.smembers(f"inews:thread:{slug}:members")
        members = list(members)
        
        # Get membership details
        member_list = []
        for username in members[offset:offset + limit]:
            membership_key = f"inews:thread:{slug}:membership:{username}"
            membership_data = await self.redis.hgetall(membership_key)
            if membership_data:
                member_list.append({
                    "username": username,
                    "joined_at": membership_data.get("joined_at", ""),
                    "role": membership_data.get("role", "member")
                })
        
        # Sort by role (owner first, then moderators, then members)
        role_order = {"owner": 0, "moderator": 1, "member": 2}
        member_list.sort(key=lambda m: role_order.get(m["role"], 999))
        
        return member_list
    
    async def set_featured(self, slug: str, is_featured: bool, is_admin: bool = False) -> tuple[bool, Optional[str]]:
        """Set thread as featured (admin only)"""
        if not is_admin:
            return False, "Only admins can feature threads"
        
        thread = await self.get_thread(slug)
        if not thread:
            return False, "Thread not found"
        
        await self.redis.hset(f"inews:thread:{slug}", "is_featured", "true" if is_featured else "false")
        
        return True, None
    
    async def get_featured_threads(self, limit: int = 10) -> List[Thread]:
        """Get all featured threads"""
        # Get all threads
        slugs = await self.redis.zrevrange("inews:threads:all", 0, -1)
        
        featured_threads = []
        for slug in slugs:
            thread = await self.get_thread(slug)
            if thread and thread.is_featured:
                featured_threads.append(thread)
                
                if len(featured_threads) >= limit:
                    break
        
        return featured_threads
