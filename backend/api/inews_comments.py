"""
iNEWS Comments API
Threaded discussions with X meets Medium UX
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional

from news.auth import get_current_inews_user, require_inews_role
from news.comments import (
    create_comment,
    get_comment,
    get_post_comments,
    get_comment_replies,
    update_comment,
    delete_comment,
    get_comment_count,
    get_user_comment_count,
    flag_comment,
    unflag_comment,
    restore_comment,
    get_all_comments,
    get_moderation_stats
)

router = APIRouter(prefix="/api/inews/comments", tags=["iNEWS Comments"])

# Request Models
class CreateCommentRequest(BaseModel):
    post_id: str
    content: str
    parent_id: Optional[str] = None

class UpdateCommentRequest(BaseModel):
    content: str

# Public Endpoints

@router.get("/post/{post_id}")
async def get_comments_for_post(
    post_id: str,
    limit: int = 50,
    offset: int = 0
):
    """Get all top-level comments for a post (public) - includes promoted ads when comments exist"""
    import redis.asyncio as redis
    import os
    
    try:
        comments = await get_post_comments(post_id, limit, offset)
        total = await get_comment_count(post_id)
        
        # 💰 ADVERTISING LOGIC: Inject promoted ad as first comment if comments exist
        if comments and len(comments) > 0 and offset == 0:
            try:
                # Get next ad from round-robin selector
                from config import settings
                redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
                redis_client = await redis.from_url(redis_url, decode_responses=False)
                
                from news.ad_selector import AdSelector
                ad_selector = AdSelector(redis_client)
                ad_data = await ad_selector.get_next_ad()
                
                if ad_data:
                    # Format ad as special comment object
                    promoted_comment = {
                        "id": ad_data["id"],
                        "is_ad": True,  # Flag to identify as ad
                        "ad_type": "promoted",
                        "title": ad_data.get("title", ""),
                        "content": ad_data.get("content", ""),
                        "content_type": ad_data.get("content_type", "markdown"),
                        "image_url": ad_data.get("image_url", ""),
                        "cta_text": ad_data.get("cta_text", ""),
                        "cta_url": ad_data.get("cta_url", ""),
                        "advertiser": ad_data.get("advertiser", ""),
                        "created_at": ad_data.get("created_at", ""),
                    }
                    
                    # Insert at beginning
                    comments.insert(0, promoted_comment)
                
                await redis_client.close()
                
            except Exception as ad_error:
                # Silently fail ad injection - don't break comments
                print(f"[Comments] Ad injection failed: {ad_error}")
        
        return {
            "success": True,
            "comments": comments,
            "total": total,
            "count": len(comments)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch comments: {str(e)}")


@router.get("/comment/{comment_id}/replies")
async def get_replies_for_comment(
    comment_id: str,
    limit: int = 20,
    offset: int = 0
):
    """Get all replies to a comment (public)"""
    try:
        replies = await get_comment_replies(comment_id, limit, offset)
        
        return {
            "success": True,
            "replies": replies,
            "count": len(replies)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch replies: {str(e)}")


@router.get("/comment/{comment_id}")
async def get_single_comment(comment_id: str):
    """Get single comment by ID (public)"""
    try:
        comment = await get_comment(comment_id)
        
        if not comment:
            raise HTTPException(404, "Comment not found")
        
        if comment.get("deleted") == "true":
            raise HTTPException(404, "Comment not found")
        
        return {
            "success": True,
            "comment": comment
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch comment: {str(e)}")


# Authenticated Endpoints

@router.post("/create")
async def post_comment(
    request: CreateCommentRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Create a new comment or reply (requires authentication)
    
    💬 COMMENTS ARE COMPLETELY FREE
    - No cost to post comments/replies
    - No earnings for authors when receiving comments
    - Pure engagement like Twitter/X
    """
    from news.blog import get_blog_post
    from news.distributed_lock import comment_lock
    import redis.asyncio as redis
    from config import settings
    
    try:
        # Validate content
        if not request.content.strip():
            raise HTTPException(400, "Comment content cannot be empty")
        
        if len(request.content) > 5000:
            raise HTTPException(400, "Comment too long (max 5000 characters)")
        
        # Get post details to find author
        post = await get_blog_post(request.post_id)
        if not post:
            raise HTTPException(404, "Post not found")
        
        post_author = post.get("author", "admin")
        
        # Connect to Redis
        redis_client = await redis.from_url(
            f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
            decode_responses=True
        )
        
        try:
            # 🔒 DISTRIBUTED LOCK: Prevent duplicate comments from race conditions
            async with comment_lock(redis_client, request.post_id, current_user["username"], request.parent_id):
                
                # Create comment (100% FREE)
                comment = await create_comment(
                    post_id=request.post_id,
                    author=current_user["username"],
                    content=request.content.strip(),
                    parent_id=request.parent_id
                )
                
                # Get commenter profile for notifications
                from news.notifications import create_notification, NotificationType
                from news.profiles import CreatorProfileManager
                
                profile_manager = CreatorProfileManager(redis_client)
                commenter_profile_obj = await profile_manager.get_profile(current_user["username"])
                commenter_profile = {
                    "display_name": commenter_profile_obj.display_name if commenter_profile_obj else current_user["username"],
                    "avatar_url": commenter_profile_obj.avatar_url if commenter_profile_obj else None
                }
                
                # Create notification for post author (not for self-comments)
                if post_author != current_user["username"]:
                    create_notification(
                        user=post_author,
                        notification_type=NotificationType.COMMENT,
                        title=f"{current_user['username']} commented on your post",
                        message=request.content[:100] + ('...' if len(request.content) > 100 else ''),
                        actor_username=current_user["username"],
                        actor_display_name=commenter_profile.get("display_name") if commenter_profile else None,
                        actor_avatar=commenter_profile.get("avatar_url") if commenter_profile else None,
                        post_id=request.post_id,
                        post_slug=post.get("slug"),
                        metadata={"comment_id": comment.get("id")}
                    )
                
                # Create mention notifications for any @mentioned users
                from news.notifications import create_mention_notifications
                
                create_mention_notifications(
                    content=request.content,
                    actor_username=current_user["username"],
                    actor_display_name=commenter_profile.get("display_name"),
                    actor_avatar=commenter_profile.get("avatar_url"),
                    post_id=request.post_id,
                    post_slug=post.get("slug"),
                    comment_id=comment.get("id"),
                    post_type="comment"
                )
                
                return {
                    "success": True,
                    "comment": comment,
                    "message": "Reply posted!" if request.parent_id else "Comment posted!"
                }
        
        finally:
            await redis_client.aclose()
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to create comment: {str(e)}")


@router.put("/comment/{comment_id}")
async def edit_comment(
    comment_id: str,
    request: UpdateCommentRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Edit a comment (author only)"""
    try:
        # Validate content
        if not request.content.strip():
            raise HTTPException(400, "Comment content cannot be empty")
        
        if len(request.content) > 5000:
            raise HTTPException(400, "Comment too long (max 5000 characters)")
        
        # Update comment
        success = await update_comment(
            comment_id=comment_id,
            content=request.content.strip(),
            author=current_user["username"]
        )
        
        if not success:
            raise HTTPException(403, "Not authorized to edit this comment")
        
        return {
            "success": True,
            "message": "Comment updated!"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to update comment: {str(e)}")


@router.delete("/comment/{comment_id}")
async def remove_comment(
    comment_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Delete a comment (author or admin)"""
    try:
        is_admin = current_user.get("role") == "admin"
        
        success = await delete_comment(
            comment_id=comment_id,
            author=current_user["username"],
            is_admin=is_admin
        )
        
        if not success:
            raise HTTPException(403, "Not authorized to delete this comment")
        
        return {
            "success": True,
            "message": "Comment deleted!"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to delete comment: {str(e)}")


@router.get("/user/{username}/count")
async def get_user_comments_count(username: str):
    """Get total comment count for a user (public)"""
    try:
        count = await get_user_comment_count(username)
        
        return {
            "success": True,
            "username": username,
            "comment_count": count
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch user comment count: {str(e)}")


# ==============================================================================
# Admin Moderation Endpoints
# ==============================================================================

class FlagCommentRequest(BaseModel):
    reason: str


@router.get("/admin/all")
async def get_all_comments_admin(
    filter: str = "all",
    limit: int = 50,
    offset: int = 0,
    current_user: dict = Depends(require_inews_role(["admin"]))
):
    """Get all comments across all posts (admin only)"""
    try:
        comments = await get_all_comments(limit, offset, filter)
        
        return {
            "success": True,
            "comments": comments,
            "count": len(comments),
            "filter": filter
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch comments: {str(e)}")


@router.get("/admin/stats")
async def get_moderation_statistics(
    current_user: dict = Depends(require_inews_role(["admin"]))
):
    """Get moderation statistics (admin only)"""
    try:
        stats = await get_moderation_stats()
        
        return {
            "success": True,
            "stats": stats
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch stats: {str(e)}")


@router.post("/admin/flag/{comment_id}")
async def flag_comment_admin(
    comment_id: str,
    request: FlagCommentRequest,
    current_user: dict = Depends(require_inews_role(["admin"]))
):
    """Flag comment for moderation (admin only)"""
    try:
        success = await flag_comment(
            comment_id=comment_id,
            moderator=current_user["username"],
            reason=request.reason
        )
        
        if not success:
            raise HTTPException(404, "Comment not found")
        
        return {
            "success": True,
            "message": "Comment flagged for review"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to flag comment: {str(e)}")


@router.post("/admin/unflag/{comment_id}")
async def unflag_comment_admin(
    comment_id: str,
    current_user: dict = Depends(require_inews_role(["admin"]))
):
    """Remove flag from comment (admin only)"""
    try:
        success = await unflag_comment(comment_id)
        
        if not success:
            raise HTTPException(404, "Comment not found")
        
        return {
            "success": True,
            "message": "Flag removed"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to unflag comment: {str(e)}")


@router.post("/admin/restore/{comment_id}")
async def restore_comment_admin(
    comment_id: str,
    current_user: dict = Depends(require_inews_role(["admin"]))
):
    """Restore deleted comment (admin only)"""
    try:
        success = await restore_comment(
            comment_id=comment_id,
            moderator=current_user["username"]
        )
        
        if not success:
            raise HTTPException(404, "Comment not found")
        
        return {
            "success": True,
            "message": "Comment restored"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to restore comment: {str(e)}")
