"""
iNEWS Blog API
User-created posts with admin approval workflow + AI content generation
"""
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import List, Optional
import json
import redis.asyncio as redis

from news.auth import get_current_inews_user, get_optional_inews_user, require_inews_role
from news.blog import (
    create_blog_post,
    get_blog_post,
    get_blog_post_by_slug,
    get_blog_posts,
    update_blog_post,
    approve_blog_post,
    reject_blog_post,
    delete_blog_post,
    increment_post_views,
    get_blog_stats,
    track_unique_view,
    react_to_post,
    get_user_reaction,
    is_slug_available
)
from news.slug_generator import generate_seo_slug, generate_slug_suggestions

def get_redis_url() -> str:
    """Get Redis URL"""
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

# AI for content generation (Gemini + GROQ fallback)
try:
    import google.generativeai as genai
    from config import settings
    genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY_INEWS)
    GEMINI_AVAILABLE = True
except Exception:
    GEMINI_AVAILABLE = False

# GROQ fallback
try:
    from groq import Groq
    from config import settings
    groq_client = Groq(api_key=settings.GROQ_API_KEY)
    GROQ_AVAILABLE = True
except Exception:
    GROQ_AVAILABLE = False

router = APIRouter(prefix="/api/inews/blog", tags=["iNEWS Blog"])

# Request Models
class CreatePostRequest(BaseModel):
    title: str
    content: str
    category: Optional[str] = "News"
    tags: Optional[List[str]] = []
    thread_slug: Optional[str] = None

class UpdatePostRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None

class RejectPostRequest(BaseModel):
    reason: Optional[str] = ""

class AIGenerationRequest(BaseModel):
    context: str  # What the user wants to write about
    category: Optional[str] = "News"

class SlugSuggestionsRequest(BaseModel):
    title: str
    content: Optional[str] = None

# Public Endpoints (Read-only, published posts)

@router.get("/posts")
async def get_public_posts(
    category: Optional[str] = None,
    thread_slug: Optional[str] = None,
    limit: int = 20,
    offset: int = 0
):
    """Get published blog posts (public)"""
    try:
        posts = await get_blog_posts(
            status="published",
            category=category,
            thread_slug=thread_slug,
            limit=limit,
            offset=offset
        )
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch posts: {str(e)}")

@router.get("/post/{slug_or_id}")
async def get_public_post(slug_or_id: str):
    """
    Get single published post (public)
    Accepts both SEO slug (e.g. 'bitcoin-price-surge-2025') or UUID
    Returns enriched author data
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Try slug first (SEO URLs)
        post = await get_blog_post_by_slug(slug_or_id)
        
        # Fallback to UUID (backward compatibility)
        if not post:
            post = await get_blog_post(slug_or_id)
        
        if not post:
            raise HTTPException(404, "Post not found")
        
        if post.get("status") != "published":
            raise HTTPException(404, "Post not found")
        
        # Increment views (use post ID for tracking)
        await increment_post_views(post["id"])
        
        # Enrich with author profile data
        author_username = post.get("author")
        if author_username:
            # Get author profile
            user_key = f"inews:user:{author_username}"
            profile_key = f"inews:profile:{author_username}"
            
            user_data = await redis_client.hgetall(user_key)
            profile_data = await redis_client.hgetall(profile_key)
            
            # Get author post count
            author_posts_count = await redis_client.zcount(f"inews:blog:author:{author_username}", "-inf", "+inf")
            
            post["author_data"] = {
                "username": author_username,
                "display_name": profile_data.get("display_name", user_data.get("display_name", author_username)),
                "bio": profile_data.get("bio", ""),
                "avatar_url": profile_data.get("avatar_url", ""),
                "selected_avatar": profile_data.get("selected_avatar"),
                "total_posts": author_posts_count,
                "role": user_data.get("role", "user"),
                "is_premium": user_data.get("subscription_status") == "active"
            }
        
        return {
            "success": True,
            "post": post
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch post: {str(e)}")
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/stats")
async def get_public_stats():
    """Get blog statistics (public)"""
    try:
        stats = await get_blog_stats()
        
        return {
            "success": True,
            "stats": {
                "total_published": stats["published"]
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch stats: {str(e)}")

async def enrich_posts_with_author_profiles(posts: list) -> list:
    """Enrich blog posts with author profile data (selected_avatar, etc.)"""
    import redis.asyncio as redis
    from config import settings
    
    redis_client = None
    try:
        redis_client = await redis.from_url(settings.REDIS_URL, decode_responses=True)
        
        enriched_posts = []
        for post in posts:
            author_username = post.get("author")
            if author_username:
                try:
                    # Fetch author's selected_avatar from Redis (stored in user key)
                    user_key = f"inews:user:{author_username}"
                    selected_avatar = await redis_client.hget(user_key, "selected_avatar")
                    if selected_avatar:
                        post["author_selected_avatar"] = int(selected_avatar)
                except:
                    pass  # Silently fail if user not found
            enriched_posts.append(post)
        
        return enriched_posts
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/posts-by-author/{username}")
async def get_posts_by_author(
    username: str,
    limit: int = 12,
    include_pending: bool = False
):
    """
    Get blog posts by specific author (public for published, auth required for pending)
    Shows only published posts by default for public viewing
    """
    try:
        # Get posts by author
        posts = await get_blog_posts(
            author=username,
            status=None if include_pending else "published",
            limit=limit
        )
        
        # Enrich with author profiles
        enriched_posts = await enrich_posts_with_author_profiles(posts)
        
        return {
            "success": True,
            "posts": enriched_posts,
            "count": len(enriched_posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch author posts: {str(e)}")

# Engagement Endpoints

class ReactRequest(BaseModel):
    reaction_type: str  # "like" or "dislike"

@router.post("/post/{post_id}/view")
async def track_post_view(
    post_id: str, 
    request: Request,
    current_user: Optional[dict] = Depends(get_optional_inews_user)
):
    """
    Track unique view from IP address (and username if logged in)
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
        is_unique = await track_unique_view(post_id, client_host, username=username)
        
        return {
            "success": True,
            "unique_view": is_unique
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to track view: {str(e)}")

@router.post("/post/{post_id}/react")
async def react_to_blog_post(
    post_id: str,
    request: ReactRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """React to blog post (like/dislike) - requires authentication"""
    try:
        result = await react_to_post(
            post_id=post_id,
            username=current_user["username"],
            reaction_type=request.reaction_type
        )
        
        if not result.get("success"):
            raise HTTPException(400, result.get("error", "Failed to react"))
        
        return result
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to react to post: {str(e)}")

@router.get("/post/{post_id}/my-reaction")
async def get_my_reaction(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get current user's reaction to a post"""
    try:
        reaction = await get_user_reaction(post_id, current_user["username"])
        
        return {
            "success": True,
            "reaction": reaction  # "like", "dislike", or null
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to get reaction: {str(e)}")

# User Endpoints (Authenticated users)

@router.post("/create")
async def create_post(
    request: CreatePostRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Create blog post with AI-generated SEO slug
    - ALL posts are published immediately (no approval needed)
    - Admins can feature high-quality posts for curation
    - Auto-generates SEO-friendly URL using Gemini AI
    """
    try:
        # Generate AI-powered SEO slug
        ai_slug = await generate_seo_slug(
            title=request.title,
            content=request.content[:500],  # First 500 chars for context
            category=request.category
        )
        
        # Ensure slug is unique (add suffix if needed)
        final_slug = ai_slug
        counter = 1
        while not await is_slug_available(final_slug):
            final_slug = f"{ai_slug}-{counter}"
            counter += 1
        
        post = await create_blog_post(
            title=request.title,
            content=request.content,
            author=current_user["username"],
            category=request.category,
            tags=request.tags,
            is_admin=True,  # Everyone auto-publishes now
            slug=final_slug,
            thread_slug=request.thread_slug
        )
        
        message = "Post published successfully!"
        
        return {
            "success": True,
            "message": message,
            "post": post,
            "status": post["status"],
            "seo_url": f"/news/blog/{final_slug}"
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to create post: {str(e)}")

@router.get("/my-posts")
async def get_my_posts(
    current_user: dict = Depends(get_current_inews_user)
):
    """Get current user's posts"""
    try:
        posts = await get_blog_posts(
            author=current_user["username"],
            limit=100
        )
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch posts: {str(e)}")

@router.put("/post/{post_id}")
async def update_post(
    post_id: str,
    request: UpdatePostRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Update own blog post"""
    try:
        # Get post
        post = await get_blog_post(post_id)
        
        if not post:
            raise HTTPException(404, "Post not found")
        
        # Check ownership (or admin/super_admin)
        if post["author"] != current_user["username"] and current_user["role"] not in ["admin", "super_admin"]:
            raise HTTPException(403, "Not authorized to edit this post")
        
        # Update post
        success = await update_blog_post(
            post_id=post_id,
            title=request.title,
            content=request.content,
            category=request.category,
            tags=request.tags
        )
        
        if not success:
            raise HTTPException(500, "Failed to update post")
        
        return {
            "success": True,
            "message": "Post updated successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to update post: {str(e)}")

@router.delete("/post/{post_id}")
async def delete_post(
    post_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Delete own blog post"""
    try:
        # Get post
        post = await get_blog_post(post_id)
        
        if not post:
            raise HTTPException(404, "Post not found")
        
        # Check ownership (or admin/super_admin)
        if post["author"] != current_user["username"] and current_user["role"] not in ["admin", "super_admin"]:
            raise HTTPException(403, "Not authorized to delete this post")
        
        # Delete post
        success = await delete_blog_post(post_id)
        
        if not success:
            raise HTTPException(500, "Failed to delete post")
        
        return {
            "success": True,
            "message": "Post deleted successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to delete post: {str(e)}")

# Admin Endpoints

@router.get("/admin/pending")
async def get_pending_posts(
    _user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get pending posts for approval (admin only)"""
    try:
        posts = await get_blog_posts(status="pending", limit=100)
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch pending posts: {str(e)}")

@router.get("/admin/all")
async def get_all_posts_admin(
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    _user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get all posts (admin only)"""
    try:
        posts = await get_blog_posts(
            status=status,
            limit=limit,
            offset=offset
        )
        
        return {
            "success": True,
            "posts": posts,
            "count": len(posts)
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch posts: {str(e)}")

@router.post("/admin/approve/{post_id}")
async def approve_post(
    post_id: str,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Approve pending post (admin only)"""
    try:
        success = await approve_blog_post(post_id, current_user["username"])
        
        if not success:
            raise HTTPException(400, "Post not found or already processed")
        
        return {
            "success": True,
            "message": "Post approved and published!"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to approve post: {str(e)}")

@router.post("/admin/reject/{post_id}")
async def reject_post(
    post_id: str,
    request: RejectPostRequest,
    current_user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Reject pending post (admin only)"""
    try:
        success = await reject_blog_post(
            post_id,
            current_user["username"],
            request.reason
        )
        
        if not success:
            raise HTTPException(400, "Post not found or already processed")
        
        return {
            "success": True,
            "message": "Post rejected"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to reject post: {str(e)}")

@router.get("/admin/stats")
async def get_admin_stats(
    _user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Get detailed blog statistics (admin only)"""
    try:
        stats = await get_blog_stats()
        
        return {
            "success": True,
            "stats": stats
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch stats: {str(e)}")

@router.post("/admin/generate-ai")
async def generate_content_with_ai(
    request: AIGenerationRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Generate SEO-optimized crypto news content using Gemini 2.0 Flash (Groq fallback)
    - Admins: Unlimited
    - Premium subscribers: 5 generations per day
    - Free users: 0 (Premium-only feature)
    """
    if not GEMINI_AVAILABLE:
        raise HTTPException(503, "AI generation service unavailable")
    
    # Check permissions and rate limits
    import redis.asyncio as redis
    from datetime import datetime, date
    redis_client = None
    try:
        redis_client = await redis.from_url(
            f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}",
            decode_responses=True
        )
        
        username = current_user['username']
        role = current_user['role']
        
        # Admins have unlimited access
        if role == "admin":
            pass  # No rate limit check needed
        else:
            # Check for active premium subscription
            sub_key = f"inews:subscription:{username}"
            sub_data = await redis_client.hgetall(sub_key)
            
            is_premium = False
            if sub_data:
                is_active = sub_data.get("is_active", "false") == "true"
                tier = sub_data.get("tier", "")
                end_date_str = sub_data.get("end_date", "")
                
                if is_active and tier and end_date_str:
                    try:
                        end_date = datetime.fromisoformat(end_date_str)
                        if end_date > datetime.utcnow():
                            is_premium = True
                    except Exception:
                        pass
            
            if not is_premium:
                raise HTTPException(
                    403,
                    "AI content generation is a Premium+ exclusive feature. Upgrade to Premium+ to unlock 5 AI-generated blog posts per day. Free users: 0. Premium users: 5 per day."
                )
            
            # Rate limit for premium users: 5 generations per day
            today = date.today().isoformat()
            rate_key = f"inews:ai_generation:{username}:{today}"
            
            count = await redis_client.get(rate_key)
            count = int(count) if count else 0
            
            DAILY_LIMIT = 5
            if count >= DAILY_LIMIT:
                raise HTTPException(
                    429,
                    f"Daily AI generation limit reached ({DAILY_LIMIT}/5 for premium users). Resets daily. Admins have unlimited access."
                )
            
            # Increment counter
            await redis_client.incr(rate_key)
            await redis_client.expire(rate_key, 86400)  # 24 hour TTL
    
    finally:
        if redis_client:
            await redis_client.aclose()
    
    try:
        # Create AI prompt for crypto news content
        prompt = f"""You are an expert crypto journalist and analyst for iNEWS, the next-generation cryptocurrency market intelligence platform.

PLATFORM CONTEXT:
- iNEWS is a comprehensive crypto news and live market intelligence portal
- Real-time aggregation from 67+ cryptocurrency exchanges using CCXT
- Combined order books and true market VWAP calculations
- Arbitrage detection across exchanges
- Professional exchange-style UX (think CoinTelegraph meets CoinGecko but better)
- Focus on BTC, ETH, BNB market data and analysis
- WebSocket real-time updates for live market feeds
- Advanced trading intelligence and crypto news coverage

USER REQUEST:
{request.context}

Generate a comprehensive, SEO-optimized crypto news article following these requirements:

1. **Title**: Catchy, newsworthy, includes crypto keywords (50-70 characters)
2. **Content**: 
   - Professional markdown format with ## headings, ### subheadings
   - 800-1500 words minimum
   - Data-driven analysis with real market insights
   - Naturally incorporate these keywords throughout:
     * cryptocurrency
     * Bitcoin (BTC)
     * Ethereum (ETH)
     * Binance Coin (BNB)
     * crypto trading
     * market analysis
     * VWAP
     * order book
     * arbitrage opportunities
     * exchange aggregation
     * crypto market intelligence
     * trading volume
     * price action
   - Use emojis sparingly for visual appeal (📈 📉 🚀 💰 ⚡ 🔥)
   - Include market data, price levels, and trading insights
   - Technical analysis when applicable
   - Clear, accessible language for both traders and newcomers
   - Strong call-to-action at the end
3. **Tags**: 4-8 comma-separated tags (e.g., "Bitcoin, Market Analysis, Trading, DeFi")

TONE & STYLE:
- Professional yet engaging
- Data-driven with concrete numbers
- Balanced perspective (not overly bullish or bearish)
- Educational for readers
- Real-time market focus
- Trading intelligence emphasis

CRITICAL JSON FORMATTING RULES:
- Properly escape ALL double quotes in content using backslash: \\"
- Properly escape ALL backslashes: \\\\
- Use \\n for newlines in the content field
- Ensure all string values are properly terminated
- No line breaks inside string values
- The content field must be a single properly escaped string

Return ONLY valid, properly escaped JSON in this exact format:
{{
  "title": "Your Crypto News Title Here 📈",
  "content": "## Main Headline\\n\\nYour full markdown content here with \\"escaped quotes\\" and proper analysis...\\n\\n### Subheading\\n\\nMore content...",
  "tags": "Bitcoin, Ethereum, Market Analysis, Trading"
}}

Do NOT use markdown code blocks. Return ONLY the raw JSON object."""

        # Try Gemini first, fallback to GROQ if it fails
        ai_response = None
        used_ai = None
        
        if GEMINI_AVAILABLE:
            try:
                print("[iNEWS AI] Trying Gemini 2.0 Flash...")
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
                used_ai = "Gemini 2.0 Flash"
                print(f"[iNEWS AI] ✅ Success with {used_ai}")
            except Exception as gemini_error:
                print(f"[iNEWS AI] ❌ Gemini failed: {type(gemini_error).__name__}: {str(gemini_error)}")
                
                # Fallback to GROQ
                if GROQ_AVAILABLE:
                    try:
                        print("[iNEWS AI] Trying GROQ fallback...")
                        response = groq_client.chat.completions.create(
                            model="llama-3.3-70b-versatile",
                            messages=[
                                {"role": "system", "content": "You are an expert crypto journalist who creates engaging, insightful blog posts."},
                                {"role": "user", "content": prompt}
                            ],
                            temperature=0.7,
                            max_tokens=8192,
                        )
                        ai_response = response.choices[0].message.content.strip()
                        used_ai = "GROQ Llama 3.3 70B"
                        print(f"[iNEWS AI] ✅ Success with {used_ai} (fallback)")
                    except Exception as groq_error:
                        print(f"[iNEWS AI] ❌ GROQ also failed: {type(groq_error).__name__}: {str(groq_error)}")
                        raise HTTPException(
                            503,
                            "AI services are currently unavailable. Both Gemini and GROQ failed. Please try again later."
                        )
                else:
                    raise HTTPException(
                        503,
                        f"Gemini API failed ({type(gemini_error).__name__}) and GROQ fallback not available. Please try again later."
                    )
        elif GROQ_AVAILABLE:
            try:
                print("[iNEWS AI] Gemini not available, using GROQ...")
                response = groq_client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[
                        {"role": "system", "content": "You are an expert crypto journalist who creates engaging, insightful blog posts."},
                        {"role": "user", "content": prompt}
                    ],
                    temperature=0.7,
                    max_tokens=8192,
                )
                ai_response = response.choices[0].message.content.strip()
                used_ai = "GROQ Llama 3.3 70B"
                print(f"[iNEWS AI] ✅ Success with {used_ai}")
            except Exception as groq_error:
                print(f"[iNEWS AI] ❌ GROQ failed: {type(groq_error).__name__}: {str(groq_error)}")
                raise HTTPException(
                    503,
                    f"AI generation failed: {str(groq_error)}. Please try again later."
                )
        else:
            raise HTTPException(
                503,
                "AI services are not configured. Please contact support."
            )
        
        if not ai_response:
            raise HTTPException(500, "Failed to generate content with any AI service")
        
        print(f"[iNEWS AI] Raw AI response length: {len(ai_response)} chars")
        
        # Clean the response (remove markdown code blocks if present)
        if ai_response.startswith('```json'):
            ai_response = ai_response[7:]
        if ai_response.startswith('```'):
            ai_response = ai_response[3:]
        if ai_response.endswith('```'):
            ai_response = ai_response[:-3]
        ai_response = ai_response.strip()
        
        # Parse AI response
        try:
            generated_data = json.loads(ai_response)
            print("[iNEWS AI] Successfully parsed JSON")
        except json.JSONDecodeError as e:
            print(f"[iNEWS AI ERROR] JSON parse failed: {str(e)}")
            raise HTTPException(
                500, 
                "AI generated invalid JSON. Please try again or simplify your request."
            )
        
        # Validate required fields
        required_fields = ["title", "content"]
        missing_fields = [f for f in required_fields if not generated_data.get(f)]
        if missing_fields:
            print(f"[iNEWS AI ERROR] Missing fields: {missing_fields}")
            raise HTTPException(
                500,
                f"AI didn't generate required fields: {', '.join(missing_fields)}. Please try again."
            )
        
        print(f"[iNEWS AI] Successfully generated: {generated_data.get('title')}")
        
        # Return generated content (admin can review/edit before publishing)
        return {
            "success": True,
            "generated": {
                "title": str(generated_data.get("title", "")),
                "content": str(generated_data.get("content", "")),
                "category": request.category,
                "tags": generated_data.get("tags", "").split(", ") if generated_data.get("tags") else []
            },
            "ai_model": used_ai,
            "message": f"Content generated successfully using {used_ai}! Review and edit before publishing."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[iNEWS AI ERROR] {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            500, 
            f"AI generation failed: {str(e)}. Please try again."
        )


@router.post("/admin/slug-suggestions")
async def get_slug_suggestions(
    request: SlugSuggestionsRequest,
    _user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """
    Generate AI-powered SEO slug suggestions for blog post
    Returns 3 unique slug options for admin to choose from
    """
    try:
        suggestions = await generate_slug_suggestions(
            title=request.title,
            content=request.content,
            count=3
        )
        
        # Check availability for each suggestion
        suggestions_with_status = []
        for slug in suggestions:
            is_available = await is_slug_available(slug)
            suggestions_with_status.append({
                "slug": slug,
                "available": is_available
            })
        
        return {
            "success": True,
            "suggestions": suggestions_with_status
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to generate slug suggestions: {str(e)}")


@router.post("/admin/check-slug")
async def check_slug_availability(
    slug: str,
    post_id: Optional[str] = None,
    _user: dict = Depends(require_inews_role("admin", "super_admin"))
):
    """Check if a slug is available for use"""
    try:
        available = await is_slug_available(slug, exclude_post_id=post_id)
        
        return {
            "success": True,
            "slug": slug,
            "available": available
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to check slug availability: {str(e)}")
