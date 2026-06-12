from fastapi import APIRouter, Depends, Request, HTTPException
from hosting.database import HostingBlogPost, HostingBlogPostCreate, HostingBlogPostUpdate
from datetime import datetime
from pydantic import BaseModel
import secrets
import json

try:
    import google.generativeai as genai
    from config import settings
    genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY)
    GEMINI_AVAILABLE = True
except Exception:
    GEMINI_AVAILABLE = False

router = APIRouter(prefix="/api/hosting/blog", tags=["hosting-blog"])


async def require_super_admin(request: Request):
    """Dependency to require super_admin role"""
    from api.hosting import get_hosting_user
    from fastapi import Header
    from typing import Optional
    
    # Get authorization header
    authorization: Optional[str] = request.headers.get("authorization")
    
    user = await get_hosting_user(authorization=authorization, request=request)
    if user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    return user

class BlogGenerationRequest(BaseModel):
    context: str  # User's input text describing what blog post they want
    category: str = "Documentation"
    author_name: str = "iHOST Team"
    author_role: str = "Platform Engineers"

@router.post("/admin/generate")
async def generate_blog_post_with_ai(
    generation_request: BlogGenerationRequest,
    request: Request,
    admin: dict = Depends(require_super_admin)
):
    """Generate an SEO-optimized blog post using Google Gemini AI (super admin only)"""
    
    if not GEMINI_AVAILABLE:
        raise HTTPException(status_code=503, detail="AI generation service unavailable")
    
    try:
        # Create AI prompt for blog post generation
        prompt = f"""You are an expert technical writer for iHOST, a crypto-powered VPS hosting platform.

PLATFORM CONTEXT:
- iHOST is a cryptocurrency-powered VPS hosting platform built on DigitalOcean infrastructure
- Accept crypto payments via NowPayments (Bitcoin, Ethereum, USDT, etc.)
- USDx balance system with atomic transaction safety
- Auto-billing with hourly server charging
- Mandatory 2FA authentication for security
- 39 DigitalOcean products (General Purpose, CPU-Optimized, Memory-Optimized, GPU, Specialized)
- Support for multiple operating systems (Ubuntu, Debian, Fedora, Rocky Linux, etc.)
- Cloud-init automated password generation
- Real-time balance management and server provisioning
- Admin panel for platform management

USER REQUEST:
{generation_request.context}

Generate a comprehensive, SEO-optimized blog post following these requirements:

1. **Title**: Catchy, includes target keywords (50-60 characters)
2. **Subtitle**: Engaging description (100-140 characters)
3. **Slug**: URL-friendly version of title (lowercase, hyphens)
4. **Content**: 
   - Professional markdown format with ## headings, ### subheadings
   - 1200-2000 words minimum
   - Naturally incorporate these keywords throughout:
     * VPS hosting
     * crypto payments
     * cloud servers
     * DigitalOcean
     * virtual private server
     * cryptocurrency hosting
     * server deployment
     * cloud infrastructure
     * managed hosting
     * server security
   - Use emojis sparingly for visual appeal
   - Include code blocks, command examples, and screenshots where appropriate
   - Technical accuracy with accessible language
   - Step-by-step tutorials when applicable
   - Clear call-to-action at the end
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

        # Call Gemini API (using text mode instead of strict JSON schema for better compatibility)
        model = genai.GenerativeModel(
            model_name='gemini-2.0-flash-exp',
            generation_config={
                'temperature': 0.7,
                'top_p': 0.95,
                'top_k': 40,
                'max_output_tokens': 8192,
            }
        )
        
        response = model.generate_content(prompt)
        ai_response = response.text.strip()
        
        print(f"[iHOST BLOG AI] Raw AI response length: {len(ai_response)} chars")
        print(f"[iHOST BLOG AI] Response preview: {ai_response[:200]}...")
        
        # Clean the response (remove markdown code blocks if present)
        if ai_response.startswith('```json'):
            ai_response = ai_response[7:]  # Remove ```json
        if ai_response.startswith('```'):
            ai_response = ai_response[3:]  # Remove ```
        if ai_response.endswith('```'):
            ai_response = ai_response[:-3]  # Remove trailing ```
        ai_response = ai_response.strip()
        
        # Parse AI response
        try:
            generated_data = json.loads(ai_response)
            print("[iHOST BLOG AI] Successfully parsed JSON")
        except json.JSONDecodeError as e:
            print(f"[iHOST BLOG AI ERROR] JSON parse failed: {str(e)}")
            print(f"[iHOST BLOG AI ERROR] Response preview: {ai_response[:500]}")
            raise HTTPException(
                status_code=500, 
                detail=f"AI generated invalid JSON. Please try again or simplify your request."
            )
        
        # Validate required fields
        required_fields = ["title", "slug", "content", "meta_description"]
        missing_fields = [f for f in required_fields if not generated_data.get(f)]
        if missing_fields:
            print(f"[iHOST BLOG AI ERROR] Missing fields: {missing_fields}")
            raise HTTPException(
                status_code=500,
                detail=f"AI didn't generate required fields: {', '.join(missing_fields)}. Please try again."
            )
        
        print(f"[iHOST BLOG AI] Successfully generated blog post: {generated_data.get('title')}")
        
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
        print(f"[iHOST BLOG AI ERROR] Unexpected error: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500, 
            detail=f"AI generation failed: {str(e)}. Please try again or contact support."
        )

@router.post("/admin/posts")
async def create_blog_post(
    post_data: HostingBlogPostCreate,
    request: Request,
    admin: dict = Depends(require_super_admin)
):
    """Create a new blog post (super admin only)"""
    redis_client = request.app.state.redis
    
    # Check if slug already exists
    existing_slug = await redis_client.get(f"hosting:blog:slug:{post_data.slug}")
    if existing_slug:
        raise HTTPException(status_code=400, detail="A post with this slug already exists")
    
    post_id = secrets.token_urlsafe(8)
    blog_post = HostingBlogPost(
        id=post_id,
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
    
    # Save to Redis
    post_dict = blog_post.model_dump()
    await redis_client.hset(f"hosting:blog:post:{post_id}", mapping={k: str(v) for k, v in post_dict.items()})
    await redis_client.set(f"hosting:blog:slug:{post_data.slug}", post_id)
    await redis_client.sadd("hosting:blog:all_posts", post_id)
    
    if post_data.is_published:
        await redis_client.sadd("hosting:blog:published_posts", post_id)
    
    return blog_post

@router.get("/admin/posts")
async def get_all_blog_posts_admin(
    request: Request,
    admin: dict = Depends(require_super_admin)
):
    """Get all blog posts including unpublished (super admin only)"""
    redis_client = request.app.state.redis
    
    post_ids = await redis_client.smembers("hosting:blog:all_posts")
    if not post_ids:
        return []
    
    posts = []
    for post_id_bytes in post_ids:
        post_id = post_id_bytes.decode() if isinstance(post_id_bytes, bytes) else post_id_bytes
        post_data = await redis_client.hgetall(f"hosting:blog:post:{post_id}")
        if post_data:
            # Convert bytes to strings
            post_dict = {}
            for k, v in post_data.items():
                key = k.decode() if isinstance(k, bytes) else k
                val = v.decode() if isinstance(v, bytes) else v
                post_dict[key] = val
            
            # Convert string types to proper types
            post_dict['likes_count'] = int(post_dict.get('likes_count', 0))
            post_dict['views_count'] = int(post_dict.get('views_count', 0))
            post_dict['is_published'] = post_dict.get('is_published', 'false').lower() == 'true'
            post_dict['featured'] = post_dict.get('featured', 'false').lower() == 'true'
            
            posts.append(post_dict)
    
    # Sort by created_at descending
    posts.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    return posts

@router.put("/admin/posts/{post_id}")
async def update_blog_post(
    post_id: str,
    post_data: HostingBlogPostUpdate,
    request: Request,
    admin: dict = Depends(require_super_admin)
):
    """Update a blog post (super admin only)"""
    redis_client = request.app.state.redis
    
    # Check if post exists
    existing_data = await redis_client.hgetall(f"hosting:blog:post:{post_id}")
    if not existing_data:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    # Convert existing data
    existing_post = {}
    for k, v in existing_data.items():
        key = k.decode() if isinstance(k, bytes) else k
        val = v.decode() if isinstance(v, bytes) else v
        existing_post[key] = val
    
    old_slug = existing_post.get('slug')
    
    # Check if new slug conflicts with another post
    update_dict = post_data.model_dump(exclude_unset=True)
    if 'slug' in update_dict and update_dict['slug'] != old_slug:
        existing_slug = await redis_client.get(f"hosting:blog:slug:{update_dict['slug']}")
        if existing_slug:
            conflict_id = existing_slug.decode() if isinstance(existing_slug, bytes) else existing_slug
            if conflict_id != post_id:
                raise HTTPException(status_code=400, detail="Another post already uses this slug")
        
        # Update slug mapping
        await redis_client.delete(f"hosting:blog:slug:{old_slug}")
        await redis_client.set(f"hosting:blog:slug:{update_dict['slug']}", post_id)
    
    # Update fields
    for key, value in update_dict.items():
        existing_post[key] = value
    
    existing_post['updated_at'] = datetime.utcnow().isoformat()
    
    # Handle publication status change
    if 'is_published' in update_dict:
        if update_dict['is_published']:
            await redis_client.sadd("hosting:blog:published_posts", post_id)
        else:
            await redis_client.srem("hosting:blog:published_posts", post_id)
    
    # Save to Redis
    await redis_client.hset(f"hosting:blog:post:{post_id}", mapping={k: str(v) for k, v in existing_post.items()})
    
    # Convert back to proper types for response
    existing_post['likes_count'] = int(existing_post.get('likes_count', 0))
    existing_post['views_count'] = int(existing_post.get('views_count', 0))
    existing_post['is_published'] = str(existing_post.get('is_published', 'false')).lower() == 'true'
    existing_post['featured'] = str(existing_post.get('featured', 'false')).lower() == 'true'
    
    return existing_post

@router.delete("/admin/posts/{post_id}")
async def delete_blog_post(
    post_id: str,
    request: Request,
    admin: dict = Depends(require_super_admin)
):
    """Delete a blog post (super admin only)"""
    redis_client = request.app.state.redis
    
    # Check if post exists
    existing_data = await redis_client.hgetall(f"hosting:blog:post:{post_id}")
    if not existing_data:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    # Get slug for cleanup
    slug_bytes = existing_data.get(b'slug') or existing_data.get('slug')
    slug = slug_bytes.decode() if isinstance(slug_bytes, bytes) else slug_bytes
    
    # Delete all related keys
    await redis_client.delete(f"hosting:blog:post:{post_id}")
    await redis_client.delete(f"hosting:blog:slug:{slug}")
    await redis_client.srem("hosting:blog:all_posts", post_id)
    await redis_client.srem("hosting:blog:published_posts", post_id)
    
    return {"success": True, "message": "Blog post deleted"}

@router.get("/public/posts")
async def get_published_blog_posts(request: Request):
    """Get all published blog posts (public endpoint)"""
    redis_client = request.app.state.redis
    
    post_ids = await redis_client.smembers("hosting:blog:published_posts")
    if not post_ids:
        return []
    
    posts = []
    for post_id_bytes in post_ids:
        post_id = post_id_bytes.decode() if isinstance(post_id_bytes, bytes) else post_id_bytes
        post_data = await redis_client.hgetall(f"hosting:blog:post:{post_id}")
        if post_data:
            # Convert bytes to strings
            post_dict = {}
            for k, v in post_data.items():
                key = k.decode() if isinstance(k, bytes) else k
                val = v.decode() if isinstance(v, bytes) else v
                post_dict[key] = val
            
            # Convert string types to proper types
            post_dict['likes_count'] = int(post_dict.get('likes_count', 0))
            post_dict['views_count'] = int(post_dict.get('views_count', 0))
            post_dict['is_published'] = post_dict.get('is_published', 'false').lower() == 'true'
            post_dict['featured'] = post_dict.get('featured', 'false').lower() == 'true'
            
            posts.append(post_dict)
    
    # Sort by created_at descending
    posts.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    return posts

@router.get("/public/posts/{slug}")
async def get_blog_post_by_slug(slug: str, request: Request):
    """Get a single blog post by slug (public endpoint)"""
    redis_client = request.app.state.redis
    
    post_id_bytes = await redis_client.get(f"hosting:blog:slug:{slug}")
    if not post_id_bytes:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    post_id = post_id_bytes.decode() if isinstance(post_id_bytes, bytes) else post_id_bytes
    post_data = await redis_client.hgetall(f"hosting:blog:post:{post_id}")
    
    if not post_data:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    # Convert bytes to strings
    post_dict = {}
    for k, v in post_data.items():
        key = k.decode() if isinstance(k, bytes) else k
        val = v.decode() if isinstance(v, bytes) else v
        post_dict[key] = val
    
    # Convert string types to proper types
    post_dict['likes_count'] = int(post_dict.get('likes_count', 0))
    post_dict['views_count'] = int(post_dict.get('views_count', 0))
    post_dict['is_published'] = post_dict.get('is_published', 'false').lower() == 'true'
    post_dict['featured'] = post_dict.get('featured', 'false').lower() == 'true'
    
    # Check if published
    if not post_dict['is_published']:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    return post_dict

@router.post("/public/posts/{slug}/view")
async def increment_post_views(slug: str, request: Request):
    """Increment view count for a blog post (public endpoint, auto-called on page load)"""
    redis_client = request.app.state.redis
    
    post_id_bytes = await redis_client.get(f"hosting:blog:slug:{slug}")
    if not post_id_bytes:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    post_id = post_id_bytes.decode() if isinstance(post_id_bytes, bytes) else post_id_bytes
    
    # Increment views
    new_count = await redis_client.hincrby(f"hosting:blog:post:{post_id}", "views_count", 1)
    
    return {"success": True, "views": new_count}

@router.post("/public/posts/{slug}/like")
async def increment_post_likes(slug: str, request: Request):
    """Increment like count for a blog post (public endpoint, anonymous)"""
    redis_client = request.app.state.redis
    
    post_id_bytes = await redis_client.get(f"hosting:blog:slug:{slug}")
    if not post_id_bytes:
        raise HTTPException(status_code=404, detail="Blog post not found")
    
    post_id = post_id_bytes.decode() if isinstance(post_id_bytes, bytes) else post_id_bytes
    
    # Increment likes
    new_count = await redis_client.hincrby(f"hosting:blog:post:{post_id}", "likes_count", 1)
    
    return {"success": True, "likes": new_count}
