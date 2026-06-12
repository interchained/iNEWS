"""
iNEWS Advertising Platform API
Self-serve ad creation, management, and analytics
"""
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
import redis.asyncio as redis
import uuid
import os

from api.inews_auth import get_current_inews_user
from news.ad_billing import AdBillingManager
from news.ad_selector import AdSelector
from news.ad_analytics import AdAnalytics
from news.image_validator import ImageValidator

router = APIRouter()

def get_redis_url():
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

# ============================================================================
# Request/Response Models
# ============================================================================

class CreateAdRequest(BaseModel):
    title: str
    content: str  # Markdown content
    content_type: str = "markdown"  # "markdown" or "image_cta"
    image_url: Optional[str] = None
    cta_text: Optional[str] = None
    cta_url: Optional[str] = None
    package_days: int  # 7, 14, 30, 60, 90, 180, 365
    daily_budget_cap: float  # User-defined daily max spend

class UpdateAdRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    daily_budget_cap: Optional[float] = None
    status: Optional[str] = None  # "active" or "paused"

class SetRatesRequest(BaseModel):
    daily_minimum: Optional[float] = None
    ppc_rate: Optional[float] = None
    ppi_rate: Optional[float] = None

# ============================================================================
# Helper Functions
# ============================================================================

def get_client_ip(request: Request) -> str:
    """Extract client IP from request"""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0]
    return request.client.host if request.client else "unknown"

def get_user_agent(request: Request) -> str:
    """Extract user agent from request"""
    return request.headers.get("User-Agent", "unknown")

def detect_device_type(user_agent: str) -> str:
    """Detect device type from user agent"""
    ua_lower = user_agent.lower()
    if "mobile" in ua_lower or "android" in ua_lower or "iphone" in ua_lower:
        return "mobile"
    elif "tablet" in ua_lower or "ipad" in ua_lower:
        return "tablet"
    else:
        return "desktop"

# ============================================================================
# Public Endpoints
# ============================================================================

@router.get("/ads/rates")
async def get_platform_rates():
    """Get current platform advertising rates (public endpoint)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        billing_manager = AdBillingManager(redis_client)
        rates = await billing_manager.get_platform_rates()
        
        return {
            "success": True,
            "rates": rates
        }
        
    except Exception as e:
        print(f"[GetRates] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()


@router.get("/ads/active")
async def get_active_ads():
    """
    Get all active ads for carousel display (public endpoint)
    Returns list of all currently active advertisements
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get all ads in rotation
        rotation_key = "inews:ads:rotation"
        ad_ids = await redis_client.zrange(rotation_key, 0, -1)
        
        active_ads = []
        current_time = datetime.utcnow()
        
        for ad_id in ad_ids:
            ad_key = f"inews:ad:{ad_id}"
            ad_data = await redis_client.hgetall(ad_key)
            
            if not ad_data:
                continue
            
            # Check if ad is active and not expired
            status = ad_data.get("status", "")
            end_date_str = ad_data.get("end_date", "")
            
            if status != "active":
                continue
            
            # Check expiration
            try:
                end_date = datetime.fromisoformat(end_date_str)
                if current_time > end_date:
                    # Expired, skip
                    continue
            except:
                pass
            
            # Build ad object for frontend
            active_ads.append({
                "id": ad_data.get("id"),
                "title": ad_data.get("title"),
                "description": ad_data.get("description", ad_data.get("content", "")),
                "image_url": ad_data.get("image_url", ""),
                "destination_url": ad_data.get("destination_url", ad_data.get("cta_url", "")),
                "sponsor_name": ad_data.get("sponsor_name", ad_data.get("advertiser", ""))
            })
        
        return active_ads
        
    except Exception as e:
        print(f"[GetActiveAds] Error: {e}")
        return []
    finally:
        if redis_client:
            await redis_client.close()


@router.get("/ads/next")
async def get_next_ad():
    """
    Get next ad for display (public endpoint)
    Uses round-robin algorithm for fair distribution
    Returns None if no eligible ads available
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        selector = AdSelector(redis_client)
        ad_data = await selector.get_next_ad()
        
        if not ad_data:
            return {
                "success": True,
                "ad": None
            }
        
        return {
            "success": True,
            "ad": ad_data
        }
        
    except Exception as e:
        print(f"[GetNextAd] Error: {e}")
        # Return None instead of error to not break feed
        return {
            "success": True,
            "ad": None
        }
    finally:
        if redis_client:
            await redis_client.close()

# ============================================================================
# Ad Creation & Management
# ============================================================================

@router.post("/ads/validate-image")
async def validate_ad_image(
    image_url: str,
    user: dict = Depends(get_current_inews_user)
):
    """
    Validate ad image URL - download, check dimensions, convert to PNG, save locally.
    Required: 1200x630 pixels (16:9 aspect ratio)
    """
    try:
        validator = ImageValidator()
        result = await validator.validate_and_save_image(image_url)
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["error"])
        
        return {
            "success": True,
            "local_url": result["local_url"],
            "filename": result["filename"],
            "size": result["size"],
            "message": "Image validated and saved successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ValidateImage] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/ads/create")
async def create_ad(
    request: CreateAdRequest,
    user: dict = Depends(get_current_inews_user)
):
    """
    Create new ad campaign with upfront billing
    Charges: package_days × daily_minimum (from platform config)
    Images are validated (1200x630, PNG only) before campaign creation
    """
    redis_client = None
    try:
        print(f"[CreateAd] Request from {user['username']}: {request.dict()}")
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Validate package days
        valid_packages = [7, 14, 30, 60, 90, 180, 365]
        if request.package_days not in valid_packages:
            print(f"[CreateAd] Invalid package_days: {request.package_days}")
            raise HTTPException(status_code=400, detail=f"Invalid package. Choose from: {valid_packages}")
        
        # Validate and process image if provided
        local_image_url = None
        if request.content_type == "image" and request.image_url:
            print(f"[CreateAd] Validating image: {request.image_url}")
            validator = ImageValidator()
            image_result = await validator.validate_and_save_image(request.image_url)
            
            if not image_result["success"]:
                print(f"[CreateAd] Image validation failed: {image_result['error']}")
                raise HTTPException(status_code=400, detail=f"Image validation failed: {image_result['error']}")
            
            print(f"[CreateAd] Image validated: {image_result['local_url']}")
            local_image_url = image_result["local_url"]
        
        # Generate ad ID
        ad_id = str(uuid.uuid4())
        
        # Bill upfront package cost
        print(f"[CreateAd] Billing upfront package for {request.package_days} days")
        billing_manager = AdBillingManager(redis_client)
        success, message, charged_amount = await billing_manager.bill_upfront_package(
            ad_id=ad_id,
            advertiser_username=user["username"],
            package_days=request.package_days
        )
        
        print(f"[CreateAd] Billing result: success={success}, message={message}, amount={charged_amount}")
        if not success:
            raise HTTPException(status_code=400, detail=message)
        
        # Calculate campaign dates
        start_date = datetime.utcnow()
        end_date = start_date + timedelta(days=request.package_days)
        
        # Create ad campaign (use local image URL if validated)
        ad_data = {
            "id": ad_id,
            "advertiser": user["username"],
            "title": request.title,
            "content": request.content,
            "content_type": request.content_type,
            "image_url": local_image_url or "",
            "cta_text": request.cta_text or "",
            "cta_url": request.cta_url or "",
            "package_days": str(request.package_days),
            "daily_budget_cap": str(request.daily_budget_cap),
            "status": "active",
            "created_at": start_date.isoformat(),
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "total_spend": str(charged_amount),
            "impression_count": "0",
            "click_count": "0",
        }
        
        ad_key = f"inews:ad:{ad_id}"
        await redis_client.hset(ad_key, mapping=ad_data)
        
        # Add to active rotation
        ad_selector = AdSelector(redis_client)
        await ad_selector.add_ad_to_rotation(ad_id)
        
        # Track advertiser's ads
        advertiser_ads_key = f"inews:user:{user['username']}:ads"
        await redis_client.zadd(advertiser_ads_key, {ad_id: datetime.utcnow().timestamp()})
        
        return {
            "success": True,
            "ad_id": ad_id,
            "message": f"Campaign created! {message}",
            "charged_amount": charged_amount,
            "end_date": end_date.isoformat(),
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[CreateAd] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

@router.get("/ads/my-ads")
async def get_my_ads(user: dict = Depends(get_current_inews_user)):
    """Get all ads created by current user"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get user's ad IDs
        advertiser_ads_key = f"inews:user:{user['username']}:ads"
        ad_ids = await redis_client.zrevrange(advertiser_ads_key, 0, -1)
        
        ads = []
        for ad_id in ad_ids:
            ad_key = f"inews:ad:{ad_id}"
            ad_data = await redis_client.hgetall(ad_key)
            
            if ad_data:
                # Get analytics
                analytics = AdAnalytics(redis_client)
                stats = await analytics.get_ad_stats(ad_id)
                
                # Get daily spend
                billing = AdBillingManager(redis_client)
                daily_spend = await billing.get_daily_spend(ad_id)
                
                # Convert string fields to proper types
                campaign = {
                    "id": ad_data.get("id"),
                    "title": ad_data.get("title"),
                    "content": ad_data.get("content"),
                    "content_type": ad_data.get("content_type"),
                    "image_url": ad_data.get("image_url"),
                    "cta_text": ad_data.get("cta_text"),
                    "cta_url": ad_data.get("cta_url"),
                    "package_days": int(ad_data.get("package_days", 0)),
                    "daily_budget_cap": float(ad_data.get("daily_budget_cap", 0)),
                    "created_at": ad_data.get("created_at"),
                    "expires_at": ad_data.get("end_date"),
                    "status": ad_data.get("status"),
                    "advertiser": ad_data.get("advertiser"),
                    "total_impressions": int(stats.get("impressions", 0)),
                    "total_clicks": int(stats.get("clicks", 0)),
                    "total_spent": float(stats.get("total_spend", 0)),
                    "daily_spend_today": round(daily_spend, 4),
                }
                
                ads.append(campaign)
        
        return {"success": True, "campaigns": ads}
        
    except Exception as e:
        print(f"[GetMyAds] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

@router.put("/ads/{ad_id}")
async def update_ad(
    ad_id: str,
    request: UpdateAdRequest,
    user: dict = Depends(get_current_inews_user)
):
    """Update ad campaign (owner or admin only)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await redis_client.hgetall(ad_key)
        
        if not ad_data:
            raise HTTPException(status_code=404, detail="Ad not found")
        
        # Check ownership
        if ad_data["advertiser"] != user["username"] and user.get("role") not in ["admin", "super_admin"]:
            raise HTTPException(status_code=403, detail="Not authorized to edit this ad")
        
        # Update fields
        updates = {}
        if request.title:
            updates["title"] = request.title
        if request.content:
            updates["content"] = request.content
        if request.daily_budget_cap is not None:
            updates["daily_budget_cap"] = str(request.daily_budget_cap)
        if request.status:
            if request.status not in ["active", "paused"]:
                raise HTTPException(status_code=400, detail="Invalid status")
            updates["status"] = request.status
        
        if updates:
            await redis_client.hset(ad_key, mapping=updates)
            
            # Update rotation status
            ad_selector = AdSelector(redis_client)
            if request.status == "active":
                await ad_selector.add_ad_to_rotation(ad_id)
            elif request.status == "paused":
                await ad_selector.remove_ad_from_rotation(ad_id)
        
        return {"success": True, "message": "Ad updated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[UpdateAd] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

@router.post("/ads/{ad_id}/resume")
async def resume_ad(
    ad_id: str,
    user: dict = Depends(get_current_inews_user)
):
    """Resume paused ad campaign"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await redis_client.hgetall(ad_key)
        
        if not ad_data:
            raise HTTPException(status_code=404, detail="Ad not found")
        
        # Check ownership
        if ad_data["advertiser"] != user["username"]:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        # Check balance
        balance_key = f"inews:user:{user['username']}:balance"
        balance_data = await redis_client.hget(balance_key, "balance")
        current_balance = float(balance_data) if balance_data else 0.0
        
        billing_manager = AdBillingManager(redis_client)
        rates = await billing_manager.get_platform_rates()
        
        if current_balance < rates["daily_minimum_usdx"]:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient balance. Need at least ${rates['daily_minimum_usdx']:.2f} USDx to resume"
            )
        
        # Resume ad
        await redis_client.hset(ad_key, "status", "active")
        await redis_client.hdel(ad_key, "pause_reason")
        
        # Add back to rotation
        ad_selector = AdSelector(redis_client)
        await ad_selector.add_ad_to_rotation(ad_id)
        
        return {"success": True, "message": "Ad campaign resumed"}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ResumeAd] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

# ============================================================================
# Analytics & Tracking
# ============================================================================

@router.post("/ads/{ad_id}/track-impression")
async def track_impression(
    ad_id: str,
    request: Request,
    user: Optional[dict] = None
):
    """Track ad impression (called when ad enters viewport) - works for both authenticated and anonymous users"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get ad data to find advertiser
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await redis_client.hgetall(ad_key)
        
        if not ad_data:
            raise HTTPException(status_code=404, detail="Ad not found")
        
        advertiser = ad_data.get("advertiser")
        if not advertiser:
            print(f"[TrackImpression] ERROR: Ad {ad_id} missing 'advertiser' field in Redis!")
            raise HTTPException(status_code=500, detail="Ad configuration error: missing advertiser")
        
        # Bill impression
        billing_manager = AdBillingManager(redis_client)
        success, message, charged = await billing_manager.bill_impression(ad_id, advertiser)
        
        if not success:
            # Silently fail billing (don't show error to viewer)
            print(f"[TrackImpression] Billing failed: {message}")
        
        # Track analytics regardless of billing
        analytics = AdAnalytics(redis_client)
        user_metadata = {
            "user_id": user.get("username", "anonymous") if user else "anonymous",
            "ip_address": get_client_ip(request),
            "user_agent": get_user_agent(request),
            "referrer": request.headers.get("Referer", ""),
            "device_type": detect_device_type(get_user_agent(request)),
        }
        
        event_id = await analytics.track_impression(ad_id, user_metadata)
        
        return {"success": True, "event_id": event_id, "billed": success}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[TrackImpression] Error: {e}")
        return {"success": False, "error": str(e)}
    finally:
        if redis_client:
            await redis_client.close()

@router.post("/ads/{ad_id}/track-click")
async def track_click(
    ad_id: str,
    request: Request,
    user: Optional[dict] = None
):
    """Track ad click (called when user clicks ad) - works for both authenticated and anonymous users"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get ad data to find advertiser
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await redis_client.hgetall(ad_key)
        
        if not ad_data:
            raise HTTPException(status_code=404, detail="Ad not found")
        
        advertiser = ad_data.get("advertiser")
        if not advertiser:
            print(f"[TrackClick] ERROR: Ad {ad_id} missing 'advertiser' field in Redis!")
            raise HTTPException(status_code=500, detail="Ad configuration error: missing advertiser")
        
        # Bill click
        billing_manager = AdBillingManager(redis_client)
        success, message, charged = await billing_manager.bill_click(ad_id, advertiser)
        
        if not success:
            # Silently fail billing (don't show error to viewer)
            print(f"[TrackClick] Billing failed: {message}")
        
        # Track analytics regardless of billing
        analytics = AdAnalytics(redis_client)
        user_metadata = {
            "user_id": user.get("username", "anonymous") if user else "anonymous",
            "ip_address": get_client_ip(request),
            "user_agent": get_user_agent(request),
            "referrer": request.headers.get("Referer", ""),
            "device_type": detect_device_type(get_user_agent(request)),
        }
        
        event_id = await analytics.track_click(ad_id, user_metadata)
        
        return {"success": True, "event_id": event_id, "billed": success}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[TrackClick] Error: {e}")
        return {"success": False, "error": str(e)}
    finally:
        if redis_client:
            await redis_client.close()

@router.get("/ads/{ad_id}/analytics")
async def get_ad_analytics(
    ad_id: str,
    user: dict = Depends(get_current_inews_user)
):
    """Get comprehensive analytics for specific ad (owner or admin)"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        ad_key = f"inews:ad:{ad_id}"
        ad_data = await redis_client.hgetall(ad_key)
        
        if not ad_data:
            raise HTTPException(status_code=404, detail="Ad not found")
        
        # Check ownership
        if ad_data["advertiser"] != user["username"] and user.get("role") not in ["admin", "super_admin"]:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        analytics = AdAnalytics(redis_client)
        billing_manager = AdBillingManager(redis_client)
        
        # Get stats
        stats = await analytics.get_ad_stats(ad_id)
        
        # Get hourly data
        hourly_stats = await analytics.get_hourly_stats(ad_id, hours=24)
        
        # Get recent impressions/clicks
        recent_impressions = await analytics.get_recent_impressions(ad_id, limit=50)
        recent_clicks = await analytics.get_recent_clicks(ad_id, limit=50)
        
        # Get platform rates
        rates = await billing_manager.get_platform_rates()
        
        # Format response to match frontend expectations
        impressions = int(ad_data.get("impression_count", "0"))
        clicks = int(ad_data.get("click_count", "0"))
        total_cost = float(ad_data.get("total_spend", "0.0"))
        
        # Calculate device breakdown from recent impressions
        device_counts = {"mobile": 0, "desktop": 0, "tablet": 0}
        device_clicks = {"mobile": 0, "desktop": 0, "tablet": 0}
        
        for imp in recent_impressions:
            device = imp.get("device_type", "unknown").lower()
            if device in device_counts:
                device_counts[device] += 1
        
        for click in recent_clicks:
            device = click.get("device_type", "unknown").lower()
            if device in device_clicks:
                device_clicks[device] += 1
        
        device_breakdown = []
        for device in ["mobile", "desktop", "tablet"]:
            imp_count = device_counts[device]
            click_count = device_clicks[device]
            ctr = (click_count / imp_count * 100) if imp_count > 0 else 0.0
            device_breakdown.append({
                "device": device,
                "impressions": imp_count,
                "clicks": click_count,
                "ctr": round(ctr, 2)
            })
        
        # Calculate user breakdown
        auth_impressions = sum(1 for imp in recent_impressions if imp.get("user_id") != "anonymous")
        anon_impressions = sum(1 for imp in recent_impressions if imp.get("user_id") == "anonymous")
        auth_clicks = sum(1 for click in recent_clicks if click.get("user_id") != "anonymous")
        anon_clicks = sum(1 for click in recent_clicks if click.get("user_id") == "anonymous")
        
        # Format time series data
        time_series = []
        for hour_stat in hourly_stats:
            time_series.append({
                "hour": hour_stat.get("hour", ""),
                "impressions": hour_stat.get("impressions", 0),
                "clicks": hour_stat.get("clicks", 0),
                "ctr": hour_stat.get("ctr", 0.0)
            })
        
        return {
            "campaign": {
                "id": ad_id,
                "title": ad_data.get("title", ""),
                "status": ad_data.get("status", "unknown"),
                "created_at": ad_data.get("created_at", ""),
                "end_date": ad_data.get("end_date", ""),
            },
            "overview": {
                "total_impressions": impressions,
                "total_clicks": clicks,
                "overall_ctr": round((clicks / impressions * 100) if impressions > 0 else 0.0, 2),
                "total_cost": round(total_cost, 4),
                "impression_cost": round(impressions * rates["ppi_rate_usdx"], 4),
                "click_cost": round(clicks * rates["ppc_rate_usdx"], 4),
                "avg_cost_per_click": round((total_cost / clicks) if clicks > 0 else 0.0, 4),
            },
            "time_series": time_series,
            "device_breakdown": device_breakdown,
            "user_breakdown": {
                "impressions": {
                    "authenticated": auth_impressions,
                    "anonymous": anon_impressions
                },
                "clicks": {
                    "authenticated": auth_clicks,
                    "anonymous": anon_clicks
                }
            },
            "current_rates": {
                "daily_minimum": rates["daily_minimum_usdx"],
                "ppc_rate": rates["ppc_rate_usdx"],
                "ppi_rate": rates["ppi_rate_usdx"],
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"[GetAdAnalytics] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

# ============================================================================
# Admin Endpoints
# ============================================================================

@router.post("/admin/ads/set-rates")
async def set_advertising_rates(
    request: SetRatesRequest,
    user: dict = Depends(get_current_inews_user)
):
    """Set platform advertising rates (admin only)"""
    if user.get("role") not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        billing_manager = AdBillingManager(redis_client)
        await billing_manager.set_platform_rates(
            daily_minimum=request.daily_minimum,
            ppc_rate=request.ppc_rate,
            ppi_rate=request.ppi_rate
        )
        
        return {"success": True, "message": "Rates updated successfully"}
        
    except Exception as e:
        print(f"[SetRates] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()

@router.get("/admin/ads/platform-stats")
async def get_platform_ad_stats(user: dict = Depends(get_current_inews_user)):
    """Get platform-wide advertising statistics (admin only)"""
    if user.get("role") not in ["admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get ALL ads (not just those in rotation)
        all_ad_keys = []
        async for key in redis_client.scan_iter(match="inews:ad:*"):
            # Only include hash keys (actual ads, not analytics)
            key_type = await redis_client.type(key)
            if key_type == "hash":
                all_ad_keys.append(key)
        
        # Aggregate stats
        total_impressions = 0
        total_clicks = 0
        total_revenue = 0.0
        active_campaigns = 0
        paused_campaigns = 0
        
        ads_list = []
        
        for ad_key in all_ad_keys:
            ad_id = ad_key.replace("inews:ad:", "") if isinstance(ad_key, str) else ad_key.decode().replace("inews:ad:", "")
            ad_data = await redis_client.hgetall(ad_key)
            
            if ad_data:
                impressions = int(ad_data.get("impression_count", "0"))
                clicks = int(ad_data.get("click_count", "0"))
                spend = float(ad_data.get("total_spend", "0.0"))
                status = ad_data.get("status", "")
                
                total_impressions += impressions
                total_clicks += clicks
                total_revenue += spend
                
                if status == "active":
                    active_campaigns += 1
                elif status == "paused":
                    paused_campaigns += 1
                
                ads_list.append({
                    "ad_id": ad_id,
                    "advertiser": ad_data.get("advertiser", ""),
                    "title": ad_data.get("title", ""),
                    "status": status,
                    "impressions": impressions,
                    "clicks": clicks,
                    "spend": round(spend, 4),
                })
        
        # Get platform rates
        billing_manager = AdBillingManager(redis_client)
        rates = await billing_manager.get_platform_rates()
        
        return {
            "success": True,
            "platform_stats": {
                "total_impressions": total_impressions,
                "total_clicks": total_clicks,
                "total_revenue_usdx": round(total_revenue, 2),
                "active_campaigns": active_campaigns,
                "paused_campaigns": paused_campaigns,
            },
            "current_rates": rates,
            "active_ads": ads_list,
        }
        
    except Exception as e:
        print(f"[GetPlatformStats] Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if redis_client:
            await redis_client.close()
