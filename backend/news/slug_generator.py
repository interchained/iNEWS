"""
AI-Powered SEO Slug Generator for iNEWS
Uses Google Gemini with GROQ fallback to create optimized, readable URLs
"""
import re
from typing import Optional

# Gemini Setup
try:
    import google.generativeai as genai
    from config import settings
    genai.configure(api_key=settings.GOOGLE_GEMINI_API_KEY_INEWS)
    GEMINI_AVAILABLE = True
except Exception:
    GEMINI_AVAILABLE = False

# GROQ Setup
try:
    from groq import Groq
    from config import settings
    groq_client = Groq(api_key=settings.GROQ_API_KEY_NEW)
    GROQ_AVAILABLE = True
    print("[Slug Generator] ✅ GROQ initialized successfully")
except Exception as e:
    GROQ_AVAILABLE = False
    print(f"[Slug Generator] ⚠️ GROQ initialization failed: {e}")


def slugify(text: str) -> str:
    """
    Convert text to URL-safe slug
    - Lowercase
    - Replace spaces with hyphens
    - Remove special characters
    - Max 60 characters for SEO
    """
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)  # Remove special chars
    text = re.sub(r'[\s_-]+', '-', text)  # Replace spaces/underscores with single hyphen
    text = re.sub(r'^-+|-+$', '', text)   # Remove leading/trailing hyphens
    return text[:60]  # SEO-friendly length


async def generate_seo_slug(title: str, content: Optional[str] = None, category: str = "News") -> str:
    """
    Generate SEO-optimized slug using AI
    
    AI analyzes title + content to create:
    - Keyword-rich URLs
    - Reader-friendly phrases
    - Google-optimized structure
    
    Fallback chain: GROQ → Gemini → Basic slugify
    """
    
    # AI Prompt: Generate SEO-optimized slug
    prompt = f"""You are an SEO expert creating URL slugs for crypto/blockchain news articles.

Generate a single, SEO-optimized URL slug (3-6 words) for this article:

Title: {title}
Category: {category}
{f'Preview: {content[:200]}...' if content else ''}

Requirements:
- 3-6 words maximum
- Use hyphens between words
- Include relevant keywords (bitcoin, ethereum, crypto, blockchain, defi, nft, etc.)
- Make it click-worthy and descriptive
- Use lowercase only
- No special characters
- Target 30-50 characters

Examples of GOOD slugs:
- bitcoin-price-surge-2025
- ethereum-defi-protocol-hack
- sec-crypto-regulation-update
- nft-market-analysis-report

Return ONLY the slug, no explanation."""
    
    # Try GROQ first (fast and free!)
    if GROQ_AVAILABLE:
        try:
            response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=100
            )
            ai_slug = response.choices[0].message.content.strip()
            
            # Clean AI output
            ai_slug = re.sub(r'["\'\n\r]', '', ai_slug)
            final_slug = slugify(ai_slug)
            
            if final_slug and len(final_slug) >= 3:
                print(f"[Slug Generator] ✅ GROQ generated: {final_slug}")
                return final_slug
        
        except Exception as e:
            print(f"[Slug Generator] GROQ failed: {e}, trying Gemini...")
    
    # Fallback to Gemini
    if GEMINI_AVAILABLE:
        try:
            model = genai.GenerativeModel('gemini-2.0-flash-exp')
            response = model.generate_content(prompt)
            ai_slug = response.text.strip()
            
            # Clean AI output (remove quotes, newlines, etc.)
            ai_slug = re.sub(r'["\'\n\r]', '', ai_slug)
            
            # Slugify to ensure URL safety
            final_slug = slugify(ai_slug)
            
            # Verify it's not empty after cleaning
            if final_slug and len(final_slug) >= 3:
                print(f"[Slug Generator] ✅ Gemini generated: {final_slug}")
                return final_slug
        
        except Exception as e:
            print(f"[Slug Generator] Gemini failed: {e}, using basic slugify...")
    
    # Final fallback: Basic slugify
    basic_slug = slugify(title)
    print(f"[Slug Generator] ⚠️ Using basic slugify: {basic_slug}")
    return basic_slug


async def generate_slug_suggestions(title: str, content: Optional[str] = None, count: int = 3) -> list[str]:
    """
    Generate multiple slug suggestions for admin to choose from
    Returns list of 3 AI-generated alternatives
    Fallback chain: GROQ → Gemini → Basic variations
    """
    
    prompt = f"""Generate {count} different SEO-optimized URL slugs for this crypto news article:

Title: {title}
{f'Content preview: {content[:200]}...' if content else ''}

Requirements for each slug:
- 3-6 words
- Hyphens between words
- Include crypto keywords
- Unique angle for each option
- 30-50 characters

Return ONLY the slugs, one per line, no numbering or explanation."""
    
    # Try GROQ first
    if GROQ_AVAILABLE:
        try:
            response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.8,
                max_tokens=200
            )
            suggestions = response.choices[0].message.content.strip().split('\n')
            
            # Clean and validate
            cleaned_suggestions = []
            for suggestion in suggestions[:count]:
                cleaned = slugify(suggestion)
                if cleaned and len(cleaned) >= 3:
                    cleaned_suggestions.append(cleaned)
            
            if len(cleaned_suggestions) >= count:
                print(f"[Slug Generator] ✅ GROQ generated {len(cleaned_suggestions)} suggestions")
                return cleaned_suggestions[:count]
        
        except Exception as e:
            print(f"[Slug Generator] GROQ suggestions failed: {e}, trying Gemini...")
    
    # Fallback to Gemini
    if GEMINI_AVAILABLE:
        try:
            model = genai.GenerativeModel('gemini-2.0-flash-exp')
            response = model.generate_content(prompt)
            suggestions = response.text.strip().split('\n')
            
            # Clean and validate each suggestion
            cleaned = []
            for suggestion in suggestions[:count]:
                cleaned_slug = slugify(re.sub(r'["\'\n\r\d\.\-\s]+$', '', suggestion))
                if cleaned_slug and len(cleaned_slug) >= 3:
                    cleaned.append(cleaned_slug)
            
            if cleaned and len(cleaned) >= count:
                print(f"[Slug Generator] ✅ Gemini generated {len(cleaned)} suggestions")
                return cleaned[:count]
        
        except Exception as e:
            print(f"[Slug Generator] Gemini suggestions failed: {e}, trying GROQ...")
    
    # Fallback to GROQ
    if GROQ_AVAILABLE:
        try:
            response = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.9,
                max_tokens=200
            )
            suggestions = response.choices[0].message.content.strip().split('\n')
            
            # Clean and validate
            cleaned = []
            for suggestion in suggestions[:count]:
                cleaned_slug = slugify(re.sub(r'["\'\n\r\d\.\-\s]+$', '', suggestion))
                if cleaned_slug and len(cleaned_slug) >= 3:
                    cleaned.append(cleaned_slug)
            
            if cleaned and len(cleaned) >= count:
                print(f"[Slug Generator] ✅ GROQ generated {len(cleaned)} suggestions")
                return cleaned[:count]
        
        except Exception as e:
            print(f"[Slug Generator] GROQ suggestions failed: {e}, using basic variations...")
    
    # Final fallback: Basic variations
    base_slug = slugify(title)
    suggestions = [base_slug, f"{base_slug}-news", f"{base_slug}-report"]
    print(f"[Slug Generator] ⚠️ Using basic variations: {suggestions}")
    return suggestions[:count]
