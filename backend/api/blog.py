from fastapi import APIRouter, Depends, Request, HTTPException
from auth import require_role, get_current_user
from database import RedisDB
from models import BlogPost, BlogPostCreate, BlogPostUpdate
from datetime import datetime
from pydantic import BaseModel
import secrets
import re

try:
    import google.generativeai as genai
    from config import settings
    genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY)
    GEMINI_AVAILABLE = True
except Exception:
    GEMINI_AVAILABLE = False

router = APIRouter()

class BlogGenerationRequest(BaseModel):
    context: str  # User's input text describing what blog post they want
    category: str = "Platform Updates"
    author_name: str = "Interchained Team"
    author_role: str = "Platform Developers"

@router.post("/admin/generate")
async def generate_blog_post_with_ai(
    generation_request: BlogGenerationRequest,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Generate an SEO-optimized blog post using Google Gemini AI (admin only)"""
    
    if not GEMINI_AVAILABLE:
        raise HTTPException(status_code=503, detail="AI generation service unavailable")
    
    try:
        # Create AI prompt for blog post generation
        prompt = f"""You are an expert content writer for the Interchained Node Operators Protocol (INOP) platform.

PLATFORM CONTEXT:
- INOP is a decentralized finance platform for blockchain infrastructure rewards
- Community node operators earn passive income by running ITC blockchain nodes
- Real-time crypto analytics dashboard with interactive features
- Global node network with distributed ecosystem
- Open-source blockchain built on Interchained (ITC)
- Proof-of-work meets gamification with IGP points system
- Digital asset ecosystem with custom tokens and CPU mining

USER REQUEST:
{generation_request.context}

Generate a comprehensive, SEO-optimized blog post following these requirements:

1. **Title**: Catchy, includes target keywords (50-60 characters)
2. **Subtitle**: Engaging description (100-140 characters)
3. **Slug**: URL-friendly version of title (lowercase, hyphens)
4. **Content**: 
   - Professional markdown format with ## headings, ### subheadings
   - 1500-2500 words minimum
   - Naturally incorporate these keywords throughout:
     * decentralized finance platform
     * blockchain infrastructure rewards
     * global node network
     * real-time crypto analytics
     * distributed ecosystem
     * open-source blockchain
     * community node operators
     * digital asset ecosystem
     * interactive crypto dashboard
     * proof-of-work meets gamification
   - Use emojis sparingly for visual appeal
   - Include code blocks, lists, and examples where appropriate
   - Technical accuracy with accessible language
   - Call-to-action at the end
5. **Meta Description**: 150-160 characters, includes primary keywords
6. **Meta Keywords**: 5-7 comma-separated keywords
7. **Tags**: 4-6 comma-separated tags for categorization

CRITICAL JSON FORMATTING RULES:
- Properly escape ALL double quotes in content using backslash: \\"
- Properly escape ALL backslashes: \\\\
- Use \\n for newlines in the content field
- Ensure all string values are properly terminated
- No line breaks inside string values
- The content field must be a single properly escaped string

Return ONLY valid, properly escaped JSON in this exact format:
{{
  "title": "Your Title Here",
  "subtitle": "Your subtitle here",
  "slug": "your-slug-here",
  "content": "# Your Title\\n\\nYour full markdown content here with \\"escaped quotes\\"...",
  "meta_description": "Your meta description",
  "meta_keywords": "keyword1, keyword2, keyword3",
  "tags": "tag1, tag2, tag3"
}}

Do NOT use markdown code blocks. Return ONLY the raw JSON object."""

        # Call Gemini API with JSON schema
        model = genai.GenerativeModel(
            model_name='gemini-2.0-flash-exp',
            generation_config={
                'temperature': 0.7,
                'top_p': 0.95,
                'top_k': 40,
                'max_output_tokens': 8192,
                'response_mime_type': 'application/json',
                'response_schema': {
                    'type': 'object',
                    'properties': {
                        'title': {'type': 'string'},
                        'subtitle': {'type': 'string'},
                        'slug': {'type': 'string'},
                        'content': {'type': 'string'},
                        'meta_description': {'type': 'string'},
                        'meta_keywords': {'type': 'string'},
                        'tags': {'type': 'string'}
                    },
                    'required': ['title', 'slug', 'content', 'meta_description']
                }
            }  # type: ignore
        )
        
        response = model.generate_content(prompt)
        ai_response = response.text.strip()
        
        print(f"[AI BLOG] Raw AI response length: {len(ai_response)} chars")
        print(f"[AI BLOG] Response preview: {ai_response[:200]}...")
        
        # Parse AI response
        import json
        try:
            generated_data = json.loads(ai_response)
            print("[AI BLOG] Successfully parsed JSON")
        except json.JSONDecodeError as e:
            print(f"[AI BLOG ERROR] JSON parse failed: {str(e)}")
            print(f"[AI BLOG ERROR] Response preview: {ai_response[:500]}")
            raise HTTPException(
                status_code=500, 
                detail=f"AI generated invalid JSON. Please try again or simplify your request."
            )
        
        # Validate required fields
        required_fields = ["title", "slug", "content", "meta_description"]
        missing_fields = [f for f in required_fields if not generated_data.get(f)]
        if missing_fields:
            print(f"[AI BLOG ERROR] Missing fields: {missing_fields}")
            raise HTTPException(
                status_code=500,
                detail=f"AI didn't generate required fields: {', '.join(missing_fields)}. Please try again."
            )
        
        print(f"[AI BLOG] Successfully generated blog post: {generated_data.get('title')}")
        
        # Return generated blog post data (not saved to DB yet - admin can review first)
        return {
            "success": True,
            "generated": {
                "title": str(generated_data.get("title", "")),
                "subtitle": str(generated_data.get("subtitle", "")),
                "slug": str(generated_data.get("slug", "")),
                "content": str(generated_data.get("content", "")),
                "category": generation_request.category,
                "tags": str(generated_data.get("tags", "")),
                "author_name": generation_request.author_name,
                "author_role": generation_request.author_role,
                "meta_description": str(generated_data.get("meta_description", "")),
                "meta_keywords": str(generated_data.get("meta_keywords", "")),
                "featured": False,
                "is_published": False
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[AI BLOG ERROR] Unexpected error: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500, 
            detail=f"AI generation failed: {str(e)}. Please try again or contact support."
        )

@router.post("/admin/posts")
async def create_blog_post(
    post_data: BlogPostCreate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Create a new blog post (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    # Check if slug already exists
    existing = await db.get_blog_post_by_slug(post_data.slug)
    if existing:
        raise HTTPException(status_code=400, detail="A post with this slug already exists")
    
    blog_post = BlogPost(
        id=secrets.token_urlsafe(8),
        slug=post_data.slug,
        title=post_data.title,
        subtitle=post_data.subtitle,
        author_name=post_data.author_name,
        author_role=post_data.author_role,
        author_avatar_color=post_data.author_avatar_color,
        content=post_data.content,
        category=post_data.category,
        tags=post_data.tags,
        likes_count=0,
        views_count=0,
        created_at=datetime.utcnow().isoformat(),
        updated_at=datetime.utcnow().isoformat(),
        is_published=post_data.is_published,
        featured=post_data.featured,
        meta_description=post_data.meta_description,
        meta_keywords=post_data.meta_keywords
    )
    
    await db.create_blog_post(blog_post)
    
    return blog_post

@router.get("/admin/posts")
async def get_all_blog_posts_admin(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all blog posts including unpublished (admin only)"""
    db = RedisDB(request.app.state.redis)
    posts = await db.get_all_blog_posts(published_only=False)
    return posts

@router.put("/admin/posts/{post_id}")
async def update_blog_post(
    post_id: str,
    post_data: BlogPostUpdate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Update a blog post (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    existing_post = await db.get_blog_post(post_id)
    if not existing_post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    # Check if new slug conflicts with another post
    if post_data.slug and post_data.slug != existing_post.slug:
        slug_conflict = await db.get_blog_post_by_slug(post_data.slug)
        if slug_conflict and slug_conflict.id != post_id:
            raise HTTPException(status_code=400, detail="Another post already uses this slug")
    
    # Update only provided fields
    update_dict = post_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(existing_post, key, value)
    
    existing_post.updated_at = datetime.utcnow().isoformat()
    
    await db.update_blog_post(existing_post)
    
    return existing_post

@router.delete("/admin/posts/{post_id}")
async def delete_blog_post(
    post_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Delete a blog post (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    existing_post = await db.get_blog_post(post_id)
    if not existing_post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    await db.delete_blog_post(post_id)
    
    return {"success": True, "message": "Blog post deleted"}

@router.get("/public/posts")
async def get_published_blog_posts(request: Request):
    """Get all featured blog posts (public endpoint) - Only shows admin-approved content"""
    from news.blog import get_blog_posts
    # Only show featured posts on public blog (curated content)
    posts = await get_blog_posts(status="featured", limit=50)
    return posts

@router.get("/public/posts/{slug}")
async def get_blog_post_by_slug(slug: str, request: Request):
    """Get a single blog post by slug (public endpoint)"""
    db = RedisDB(request.app.state.redis)
    post = await db.get_blog_post_by_slug(slug)
    
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    if not post.is_published:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    return post

@router.post("/public/posts/{slug}/view")
async def increment_post_views(slug: str, request: Request):
    """Increment view count for a blog post (public endpoint, auto-called on page load)"""
    db = RedisDB(request.app.state.redis)
    post = await db.get_blog_post_by_slug(slug)
    
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    new_count = await db.increment_blog_views(post.id)
    
    return {"success": True, "views": new_count}

@router.post("/public/posts/{slug}/like")
async def increment_post_likes(slug: str, request: Request):
    """Increment like count for a blog post (public endpoint, anonymous)"""
    db = RedisDB(request.app.state.redis)
    post = await db.get_blog_post_by_slug(slug)
    
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    new_count = await db.increment_blog_likes(post.id)
    
    return {"success": True, "likes": new_count}


@router.post("/admin/posts/{post_id}/feature")
async def toggle_post_featured(
    post_id: str,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Toggle featured status for a post (admin only) - Featured posts appear on public blog"""
    try:
        from news.blog import toggle_featured_status
        result = await toggle_featured_status(post_id, current_user["username"])
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        print(f"[Blog API] Error toggling featured status: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to toggle featured status: {str(e)}")
