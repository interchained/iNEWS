"""
Hosting Platform API Endpoints
Crypto-powered VPS hosting with USDx balance
"""
from fastapi import APIRouter, Depends, HTTPException, Header, Request, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List
import uuid
import json
import secrets
import string
import pyotp
import qrcode
import io
import base64
from datetime import datetime, timezone, timedelta
import redis.asyncio as redis

from hosting.database import HostingDatabase, HostingUser
from hosting.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    register_user,
    authenticate_user,
    create_user_token,
    get_current_user
)
from hosting.atomic_balance import USDxAtomicBalanceManager
from hosting.nowpayments import NowPaymentsClient
from hosting.server_provisioner import ServerProvisioner

router = APIRouter(prefix="/api/hosting", tags=["hosting"])


# Helper to get Redis connection
async def get_redis_connection(request: Request):
    """Helper dependency to get Redis connection"""
    return request.app.state.redis


# Maintenance mode checker
async def check_maintenance_mode(request: Request):
    """Check if maintenance mode is enabled and block non-admin access"""
    redis_client = request.app.state.redis
    
    # Get maintenance mode setting
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    if settings_data:
        maintenance_mode = settings_data.get(b"maintenance_mode", b"false").decode()
        if maintenance_mode == "true":
            # Check if user is admin
            authorization = request.headers.get("Authorization", "")
            if authorization.startswith("Bearer "):
                token = authorization.split("Bearer ")[1]
                db = HostingDatabase(redis_client)
                user = await get_current_user(db, token)
                
                # Allow admins to access during maintenance
                if user and user.role in ["admin", "super_admin"]:
                    return
            
            # Block non-admin access
            raise HTTPException(
                status_code=503,
                detail="Platform is currently under maintenance. Please try again later."
            )


# Dependency to get current hosting user
async def get_hosting_user(
    authorization: Optional[str] = Header(None),
    request: Request = None
) -> HostingUser:
    """Get current authenticated hosting user from JWT token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.split("Bearer ")[1]
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    user = await get_current_user(db, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    # Check maintenance mode (admins can still access)
    await check_maintenance_mode(request)
    
    return user


# Public endpoints
@router.get("/maintenance-status")
async def get_maintenance_status(request: Request):
    """Check if platform is in maintenance mode"""
    redis_client = request.app.state.redis
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    
    if settings_data:
        maintenance_mode = settings_data.get(b"maintenance_mode", b"false").decode()
        return {
            "maintenance_mode": maintenance_mode == "true",
            "message": "Platform is currently under maintenance" if maintenance_mode == "true" else None
        }
    
    return {"maintenance_mode": False, "message": None}


# Auth endpoints
@router.post("/auth/register")
async def register(req: RegisterRequest, request: Request):
    """Register a new hosting account - requires 2FA setup"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    success, user, error = await register_user(db, req)
    
    if not success:
        raise HTTPException(status_code=400, detail=error)
    
    token = create_user_token(user)
    
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "created_at": user.created_at.isoformat(),
            "two_factor_enabled": False
        },
        "requires_2fa_setup": True
    }


@router.post("/auth/login")
async def login(req: LoginRequest, request: Request):
    """Login to hosting account"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    user = await authenticate_user(db, req.username, req.password)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # Check if 2FA is enabled
    if user.two_factor_enabled:
        return {
            "requires_2fa": True,
            "username": user.username
        }
    
    token = create_user_token(user)
    
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "created_at": user.created_at.isoformat(),
            "last_login": user.last_login.isoformat() if user.last_login else None,
            "two_factor_enabled": user.two_factor_enabled
        }
    }


# Account Recovery Endpoints
class RecoveryInitiateRequest(BaseModel):
    email: str


class RecoveryVerifyRequest(BaseModel):
    email: str
    two_factor_code: str


class RecoveryResetRequest(BaseModel):
    email: str
    verification_token: str
    new_password: str


@router.post("/auth/recovery/initiate")
async def initiate_recovery(req: RecoveryInitiateRequest, request: Request):
    """Initiate account recovery by email - returns username and prompts for 2FA"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Normalize email
    normalized_email = req.email.strip().lower()
    
    # Find user by email
    user = await db.get_user_by_email(normalized_email)
    
    if not user:
        # Don't reveal if email exists or not (security)
        raise HTTPException(status_code=404, detail="If this email is registered, recovery instructions have been sent")
    
    if not user.two_factor_enabled:
        raise HTTPException(status_code=400, detail="2FA must be enabled to recover account. Please contact support.")
    
    return {
        "username": user.username,
        "email": user.email,
        "requires_2fa": True,
        "message": "Please enter your 2FA code to verify your identity"
    }


@router.post("/auth/recovery/verify")
async def verify_recovery(req: RecoveryVerifyRequest, request: Request):
    """Verify 2FA code and generate recovery token"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Normalize email
    normalized_email = req.email.strip().lower()
    
    # Find user by email
    user = await db.get_user_by_email(normalized_email)
    
    if not user or not user.two_factor_enabled:
        raise HTTPException(status_code=400, detail="Invalid request")
    
    # Verify 2FA code
    totp = pyotp.TOTP(user.two_factor_secret)
    if not totp.verify(req.two_factor_code, valid_window=1):
        raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Generate one-time recovery token (valid for 15 minutes)
    recovery_token = secrets.token_urlsafe(32)
    recovery_key = f"hosting:recovery:{recovery_token}"
    
    # Store recovery session in Redis
    await redis_client.setex(
        recovery_key,
        900,  # 15 minutes
        json.dumps({
            "user_id": user.id,
            "email": user.email,
            "created_at": datetime.utcnow().isoformat()
        })
    )
    
    return {
        "verification_token": recovery_token,
        "expires_in": 900,
        "message": "Identity verified. You can now reset your password."
    }


@router.post("/auth/recovery/reset")
async def reset_password(req: RecoveryResetRequest, request: Request):
    """Reset password using verification token"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Validate recovery token
    recovery_key = f"hosting:recovery:{req.verification_token}"
    recovery_data = await redis_client.get(recovery_key)
    
    if not recovery_data:
        raise HTTPException(status_code=400, detail="Invalid or expired recovery token")
    
    recovery_info = json.loads(recovery_data)
    
    # Normalize email
    normalized_email = req.email.strip().lower()
    
    # Verify email matches
    if recovery_info["email"] != normalized_email:
        raise HTTPException(status_code=400, detail="Invalid request")
    
    # Get user
    user = await db.get_user_by_id(recovery_info["user_id"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate new password
    if len(req.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    # Update password
    from hosting.auth import hash_password
    user.password_hash = hash_password(req.new_password)
    await db.create_user(user)  # Update user
    
    # Delete recovery token (one-time use)
    await redis_client.delete(recovery_key)
    
    return {
        "success": True,
        "message": "Password reset successfully. You can now login with your new password."
    }


@router.get("/auth/me")
async def get_me(user: HostingUser = Depends(get_hosting_user)):
    """Get current user info"""
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "created_at": user.created_at.isoformat(),
        "last_login": user.last_login.isoformat() if user.last_login else None,
        "is_active": user.is_active
    }


# Balance endpoints
@router.get("/balance")
async def get_balance(user: HostingUser = Depends(get_hosting_user), request: Request = None):
    """Get USDx balance"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    balance = await db.get_balance(user.id)
    
    return {
        "balance": balance.balance,
        "pending": balance.pending,
        "total_credited": balance.total_credited,
        "total_spent": balance.total_spent,
        "last_updated": balance.last_updated.isoformat()
    }


@router.get("/balance/history")
async def get_balance_history(
    limit: int = 50,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get transaction history"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    transactions = await db.get_transactions(user.id, limit=limit)
    
    return {
        "transactions": [
            {
                "id": tx.id,
                "type": tx.type,
                "amount": tx.amount,
                "balance_after": tx.balance_after,
                "description": tx.description,
                "reference_id": tx.reference_id,
                "created_at": tx.created_at.isoformat()
            }
            for tx in transactions
        ]
    }


@router.get("/balance/billing-summary")
async def get_billing_summary(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get billing summary (recurring costs for all servers)"""
    redis_client = request.app.state.redis
    from hosting.billing_worker import BillingWorker
    
    billing_worker = BillingWorker(redis_client)
    summary = await billing_worker.get_billing_summary(user.id)
    
    return summary


# Server endpoints
@router.get("/servers")
async def list_servers(user: HostingUser = Depends(get_hosting_user), request: Request = None):
    """List user's servers"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Clean up orphaned servers (stuck in provisioning with no droplet)
    from hosting.server_provisioner import ServerProvisioner
    provisioner = ServerProvisioner(redis_client)
    cleaned = await provisioner.cleanup_orphaned_servers(user.id)
    if cleaned > 0:
        print(f"🧹 Cleaned up {cleaned} orphaned server(s) for user {user.id}")
    
    servers = await db.get_user_servers(user.id)
    
    return {
        "servers": [
            {
                "id": server.id,
                "name": server.name,
                "status": server.status,
                "account_status": server.account_status,
                "product_slug": server.product_slug,
                "product_name": server.metadata.get("product_name", "Unknown") if server.metadata else "Unknown",
                "cpu": server.cpu,
                "ram": server.ram,
                "storage": server.storage,
                "bandwidth": server.bandwidth,
                "ip_address": server.ip_address,
                "root_password": server.root_password,
                "region": server.region,
                "billing_cycle": server.billing_cycle or "monthly",
                "monthly_cost": server.monthly_cost,
                "hourly_cost": server.hourly_cost or 0.0,
                "next_billing_at": server.next_billing_at.isoformat() if server.next_billing_at else None,
                "suspended_at": server.suspended_at.isoformat() if server.suspended_at else None,
                "created_at": server.created_at.isoformat(),
                "expires_at": server.expires_at.isoformat() if server.expires_at else None
            }
            for server in servers
        ]
    }


@router.get("/servers/{server_id}")
async def get_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get server details"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    
    if not server or server.account_status == "deleted":
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return {
        "id": server.id,
        "name": server.name,
        "status": server.status,
        "product_name": server.metadata.get("product_name", "Unknown") if server.metadata else "Unknown",
        "product_slug": server.product_slug,
        "cpu": server.cpu,
        "ram": server.ram,
        "storage": server.storage,
        "bandwidth": server.bandwidth,
        "ip_address": server.ip_address,
        "root_password": server.root_password,
        "region": server.region,
        "droplet_id": server.droplet_id,
        "billing_cycle": server.billing_cycle or "monthly",
        "monthly_cost": server.monthly_cost,
        "hourly_cost": server.hourly_cost,
        "balance_reserved": server.balance_reserved,
        "created_at": server.created_at.isoformat(),
        "provisioned_at": server.provisioned_at.isoformat() if server.provisioned_at else None,
        "expires_at": server.expires_at.isoformat() if server.expires_at else None,
        "metadata": server.metadata
    }


# DigitalOcean Live API Endpoints

@router.get("/do/regions")
async def get_digitalocean_regions():
    """Get available DigitalOcean regions (live API)"""
    from hosting.digitalocean import DigitalOceanClient
    
    client = DigitalOceanClient()
    regions = await client.list_regions()
    
    # Filter to only available regions
    available_regions = [
        {
            "slug": r["slug"],
            "name": r["name"],
            "available": r.get("available", False),
            "features": r.get("features", []),
            "sizes": r.get("sizes", [])
        }
        for r in regions
        if r.get("available", False)
    ]
    
    return {"regions": available_regions}


@router.get("/do/images")
async def get_digitalocean_images(region: Optional[str] = None):
    """Get available DigitalOcean OS images (live API)"""
    from hosting.digitalocean import DigitalOceanClient
    
    client = DigitalOceanClient()
    images = await client.list_images(image_type="distribution")
    
    # Filter to commonly used distributions
    featured_slugs = [
        "ubuntu-22-04-x64", "ubuntu-20-04-x64", "ubuntu-24-04-x64",
        "debian-11-x64", "debian-12-x64",
        "fedora-39-x64", "fedora-40-x64",
        "centos-stream-9-x64",
        "rocky-9-x64",
        "almalinux-9-x64"
    ]
    
    formatted_images = []
    for img in images:
        if img.get("slug") in featured_slugs or img.get("public", False):
            formatted_images.append({
                "id": img.get("id"),
                "slug": img.get("slug"),
                "name": img.get("name"),
                "distribution": img.get("distribution"),
                "description": img.get("description", ""),
                "min_disk_size": img.get("min_disk_size", 0),
                "regions": img.get("regions", []),
                "public": img.get("public", False),
                "type": img.get("type", "snapshot")
            })
    
    # If region specified, filter to images available in that region
    if region:
        formatted_images = [
            img for img in formatted_images
            if not img["regions"] or region in img["regions"]
        ]
    
    return {"images": formatted_images}


@router.get("/products")
async def get_products(request: Request):
    """Get available DigitalOcean products (live API with pricing)"""
    from hosting.digitalocean import DigitalOceanClient
    
    client = DigitalOceanClient()
    sizes = await client.list_sizes()
    
    # Get pricing margins from platform settings (separate for hourly and monthly)
    redis_client = request.app.state.redis
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    
    # Default margins: 20% monthly, 50% hourly (premium for flexibility)
    MONTHLY_MARGIN = 0.20
    HOURLY_MARGIN = 0.50
    
    if settings_data:
        # Settings can be bytes or strings depending on Redis client config
        monthly_value = settings_data.get("monthly_margin") or settings_data.get(b"monthly_margin")
        hourly_value = settings_data.get("hourly_margin") or settings_data.get(b"hourly_margin")
        
        if monthly_value:
            monthly_str = monthly_value.decode() if isinstance(monthly_value, bytes) else monthly_value
            MONTHLY_MARGIN = float(monthly_str) / 100.0  # Convert percentage to decimal
        
        if hourly_value:
            hourly_str = hourly_value.decode() if isinstance(hourly_value, bytes) else hourly_value
            HOURLY_MARGIN = float(hourly_str) / 100.0  # Convert percentage to decimal
    
    # Category mapping
    def categorize_size(slug: str, description: str) -> str:
        slug_lower = slug.lower()
        desc_lower = description.lower()
        
        if "gpu" in slug_lower or "gpu" in desc_lower:
            return "GPU"
        elif "c-" in slug or "cpu" in slug_lower or "optimized" in desc_lower:
            return "CPU-Optimized"
        elif "m-" in slug or "memory" in slug_lower:
            return "Memory-Optimized"
        elif "so-" in slug or "storage" in slug_lower:
            return "Specialized"
        else:
            return "General Purpose"
    
    products = []
    for size in sizes:
        if not size.get("available", False):
            continue
        
        # Calculate price with separate margins for hourly and monthly
        base_monthly = size.get("price_monthly", 0)
        base_hourly = size.get("price_hourly", 0)
        
        effective_monthly = base_monthly * (1 + MONTHLY_MARGIN)
        effective_hourly = base_hourly * (1 + HOURLY_MARGIN)
        
        products.append({
            "id": size.get("slug"),
            "slug": size.get("slug"),
            "name": size.get("description", ""),
            "category": categorize_size(size.get("slug", ""), size.get("description", "")),
            "cpu": size.get("vcpus", 0),
            "ram": size.get("memory", 0) / 1024,  # Convert MB to GB
            "storage": size.get("disk", 0),
            "bandwidth": size.get("transfer", 0),
            "effective_price": round(effective_monthly, 2),
            "price_hourly": round(effective_hourly, 4),
            "base_price": base_monthly,
            "regions": size.get("regions", []),
            "available": size.get("available", False),
            "description": size.get("description", "")
        })
    
    # Sort by category and price
    category_order = {"General Purpose": 0, "CPU-Optimized": 1, "Memory-Optimized": 2, "GPU": 3, "Specialized": 4}
    products.sort(key=lambda x: (category_order.get(x["category"], 99), x["effective_price"]))
    
    return {"products": products, "count": len(products), "source": "digitalocean_live_api"}


# Payment endpoints
class CreateDepositRequest(BaseModel):
    amount: float
    currency: str = "USD"


class ProvisionServerRequest(BaseModel):
    product_slug: str
    server_name: str
    region: str
    os_image: str = "ubuntu-22-04-x64"
    billing_cycle: str = "hourly"


@router.post("/payments/create-invoice")
async def create_deposit_invoice(
    req: CreateDepositRequest,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Create NowPayments invoice for USDx deposit"""
    
    # Get min/max deposit from platform settings
    redis_client = request.app.state.redis
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    
    min_deposit = 5.0  # Default
    max_deposit = 10000.0  # Default
    
    if settings_data:
        # Settings can be bytes or strings depending on Redis client config
        min_val = settings_data.get("min_deposit") or settings_data.get(b"min_deposit", b"5.0")
        max_val = settings_data.get("max_deposit") or settings_data.get(b"max_deposit", b"10000.0")
        min_deposit = float(min_val.decode() if isinstance(min_val, bytes) else min_val)
        max_deposit = float(max_val.decode() if isinstance(max_val, bytes) else max_val)
    
    if req.amount < min_deposit:
        raise HTTPException(status_code=400, detail=f"Minimum deposit is ${min_deposit:.2f} USD")
    
    if req.amount > max_deposit:
        raise HTTPException(status_code=400, detail=f"Maximum deposit is ${max_deposit:,.2f} USD")
    
    np_client = NowPaymentsClient()
    db = HostingDatabase(redis_client)
    
    # Generate order ID
    import uuid
    order_id = f"deposit_{user.id[:8]}_{uuid.uuid4().hex[:8]}"
    
    # Create payment record
    from hosting.database import HostingPayment
    from datetime import datetime, timezone, timedelta
    
    payment = HostingPayment(
        id=str(uuid.uuid4()),
        user_id=user.id,
        amount=req.amount,
        currency=req.currency,
        status="pending",
        provider="nowpayments",
        created_at=datetime.utcnow(),
        metadata={"order_id": order_id}
    )
    
    await db.create_payment(payment)
    
    # Create invoice
    base_url = request.url.scheme + "://" + request.url.netloc
    
    invoice = await np_client.create_invoice(
        price_amount=req.amount,
        price_currency=req.currency,
        order_id=order_id,
        order_description=f"USDx Deposit - ${req.amount} {req.currency}",
        success_url=f"{base_url}/hosting/dashboard?payment=success",
        cancel_url=f"{base_url}/hosting/dashboard?payment=cancelled",
        ipn_callback_url=f"{base_url}/api/hosting/payments/webhook"
    )
    
    if not invoice:
        raise HTTPException(status_code=500, detail="Failed to create payment invoice")
    
    # Update payment with invoice details
    payment.provider_payment_id = str(invoice.get("id"))
    payment.metadata["invoice_url"] = invoice.get("invoice_url")
    payment.metadata["invoice_data"] = invoice
    await db.create_payment(payment)
    
    return {
        "payment_id": payment.id,
        "invoice_url": invoice.get("invoice_url"),
        "invoice_id": invoice.get("id"),
        "amount": req.amount,
        "currency": req.currency
    }


@router.get("/payments/{payment_id}/status")
async def get_payment_status(
    payment_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Check payment status"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    payment = await db.get_payment(payment_id)
    
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    if payment.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Poll NowPayments for latest status
    if payment.provider_payment_id and payment.status == "pending":
        np_client = NowPaymentsClient()
        invoice = await np_client.get_invoice_status(payment.provider_payment_id)
        
        if invoice:
            invoice_status = invoice.get("payment_status")
            
            if invoice_status in ["finished", "confirmed"]:
                # Payment confirmed, credit user
                payment.status = "completed"
                payment.completed_at = datetime.utcnow()
                await db.create_payment(payment)
                
                # Credit USDx balance
                balance_mgr = USDxAtomicBalanceManager(redis_client)
                await balance_mgr.add_usdx(
                    user.id,
                    payment.amount,
                    f"Deposit from {payment.currency} payment",
                    reference_id=payment.id
                )
                
                print(f"✅ Payment completed: ${payment.amount} credited to {user.username}")
            
            elif invoice_status in ["failed", "expired", "refunded"]:
                payment.status = "failed"
                await db.create_payment(payment)
    
    return {
        "id": payment.id,
        "amount": payment.amount,
        "currency": payment.currency,
        "status": payment.status,
        "created_at": payment.created_at.isoformat(),
        "completed_at": payment.completed_at.isoformat() if payment.completed_at else None
    }


@router.post("/payments/webhook")
async def payment_webhook(request: Request):
    """NowPayments IPN webhook - Receives payment_id, updates our records"""
    from hosting.payment_reconciliation import process_successful_payment
    
    # Get raw body for signature verification
    body = await request.body()
    signature = request.headers.get("x-nowpayments-sig", "")
    
    np_client = NowPaymentsClient()
    
    # Verify signature
    if not np_client.verify_ipn_signature(body, signature):
        print("⚠️  Invalid IPN signature")
        raise HTTPException(status_code=401, detail="Invalid signature")
    
    # Parse payload
    import json
    payload = json.loads(body)
    
    order_id = payload.get("order_id")  # Format: deposit_{user_id}_{payment_id_prefix}
    payment_status = payload.get("payment_status")
    payment_id = payload.get("payment_id")  # NowPayments payment_id (different from invoice_id)
    
    print(f"[Webhook] Payment update: order_id={order_id}, payment_id={payment_id}, status={payment_status}")
    
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Try to find payment by provider_payment_id first (might be invoice_id or payment_id)
    payment = await db.get_payment_by_provider_id(str(payment_id))
    
    # If not found, try finding by order_id and update with correct payment_id
    if not payment and order_id:
        # Extract payment UUID from order_id format: deposit_{user_id}_{payment_id_prefix}
        parts = order_id.split("_")
        if len(parts) >= 3:
            payment_id_prefix = parts[2]
            # Scan for payment starting with this prefix
            cursor = 0
            while True:
                cursor, keys = await redis_client.scan(cursor, match=f"hosting:payment:{payment_id_prefix}*", count=100)
                for key in keys:
                    candidate = await db.get_payment(key.decode().split(":")[-1] if isinstance(key, bytes) else key.split(":")[-1])
                    if candidate and candidate.user_id == parts[1]:
                        payment = candidate
                        # Update with correct payment_id from NowPayments
                        print(f"[Webhook] Updating payment {payment.id}: invoice_id={payment.provider_payment_id} → payment_id={payment_id}")
                        payment.provider_payment_id = str(payment_id)
                        await db.update_payment(payment)
                        # Update index
                        await redis_client.set(f"hosting:payment_provider_index:{payment_id}", payment.id)
                        break
                if payment or cursor == 0:
                    break
    
    if not payment:
        print(f"⚠️  Payment not found for order_id={order_id}, payment_id={payment_id}")
        return {"status": "payment_not_found"}
    
    print(f"[Webhook] Found payment {payment.id} for user {payment.user_id}")
    
    # ⚠️ AUTOMATIC CREDITING DISABLED FOR SECURITY (matching iNEWS security upgrade)
    # Process based on status - UPDATE STATUS ONLY (no balance credit)
    if payment_status == "finished":
        # Payment completed - UPDATE STATUS ONLY (admin must verify manually)
        payment.webhook_status = "finished"
        payment.webhook_received_at = datetime.utcnow()
        await db.update_payment(payment)
        
        print(f"📝 [iHOST] Webhook: Payment finished for order {payment.order_id} - ADMIN MUST VERIFY MANUALLY with Payment ID: {payment.nowpayments_id}")
        # NOTE: Balance crediting disabled - use manual verification like iNEWS /verify-payment
        
    elif payment_status in ["failed", "expired", "refunded"]:
        payment.status = "failed"
        await db.update_payment(payment)
        print(f"⚠️  [Webhook] Payment failed/expired: {payment.id}")
    
    return {"status": "processed"}


# Server provisioning endpoints
@router.post("/servers/provision")
async def provision_server(
    req: ProvisionServerRequest,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Provision a new VPS server"""
    redis_client = request.app.state.redis
    
    # RACE CONDITION PROTECTION: Use distributed lock to prevent duplicate provisioning
    lock_key = f"hosting:provision_lock:{user.id}:{req.server_name}"
    lock_acquired = await redis_client.set(lock_key, "1", ex=60, nx=True)
    
    if not lock_acquired:
        raise HTTPException(
            status_code=409, 
            detail="Server provisioning already in progress. Please wait..."
        )
    
    try:
        provisioner = ServerProvisioner(redis_client)
        
        success, server, error = await provisioner.provision_server(
            user_id=user.id,
            product_slug=req.product_slug,
            server_name=req.server_name,
            region=req.region,
            os_image=req.os_image,
            billing_cycle=req.billing_cycle
        )
        
        if not success:
            raise HTTPException(status_code=400, detail=error)
    finally:
        # Always release the lock
        await redis_client.delete(lock_key)
    
    return {
        "id": server.id,
        "name": server.name,
        "status": server.status,
        "ip_address": server.ip_address,
        "region": server.region,
        "created_at": server.created_at.isoformat()
    }


@router.delete("/servers/{server_id}")
async def delete_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Delete a server"""
    redis_client = request.app.state.redis
    provisioner = ServerProvisioner(redis_client)
    
    success, message = await provisioner.delete_server(server_id, user.id)
    
    if not success:
        raise HTTPException(status_code=400, detail=message)
    
    return {"message": message}


@router.get("/servers/{server_id}/status")
async def check_server_status(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Check current server status from DigitalOcean"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    provisioner = ServerProvisioner(redis_client)
    status = await provisioner.check_server_status(server_id)
    
    return {
        "server_id": server_id,
        "status": status or server.status,
        "ip_address": server.ip_address,
        "updated_at": datetime.utcnow().isoformat()
    }


@router.post("/servers/{server_id}/reboot")
async def reboot_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Reboot user's server"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    from hosting.digitalocean import DigitalOceanClient
    do_client = DigitalOceanClient()
    
    success = await do_client.reboot_droplet(server.droplet_id)
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to reboot server")
    
    # Update status to reflect rebooting state
    server.status = "rebooting"
    await db.update_server(server)
    
    return {"message": f"Server {server.name} rebooting"}


@router.post("/servers/{server_id}/shutdown")
async def shutdown_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Shutdown user's server"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    from hosting.digitalocean import DigitalOceanClient
    do_client = DigitalOceanClient()
    
    success = await do_client.power_off_droplet(server.droplet_id)
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to shutdown server")
    
    # Update status to reflect powered off state
    server.status = "offline"
    await db.update_server(server)
    
    return {"message": f"Server {server.name} shut down"}


@router.post("/servers/{server_id}/power-on")
async def power_on_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Power on user's server"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    from hosting.digitalocean import DigitalOceanClient
    do_client = DigitalOceanClient()
    
    success = await do_client.power_on_droplet(server.droplet_id)
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to power on server")
    
    # Update status to reflect powered on state
    server.status = "online"
    await db.update_server(server)
    
    return {"message": f"Server {server.name} is powering on"}


@router.post("/servers/{server_id}/upgrade-to-monthly")
async def upgrade_server_to_monthly(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """
    Upgrade server from hourly to monthly billing
    Validates balance is sufficient for monthly cost
    """
    try:
        redis_client = request.app.state.redis
        db = HostingDatabase(redis_client)
        balance_mgr = USDxAtomicBalanceManager(redis_client)
        
        # Get server
        server = await db.get_server(server_id)
        if not server:
            raise HTTPException(status_code=404, detail="Server not found")
        
        # Check ownership
        if server.user_id != user.id:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        # Check if server is currently on hourly billing
        if server.billing_cycle != "hourly":
            raise HTTPException(
                status_code=400, 
                detail="Server is already on monthly billing"
            )
        
        # Get current balance
        current_balance = await balance_mgr.get_balance(user.id)
        
        # Check if balance is sufficient for monthly cost
        if current_balance < server.monthly_cost:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient balance. Need ${server.monthly_cost:.2f} USDx for monthly billing, have ${current_balance:.2f} USDx"
            )
        
        # BILL MONTHLY COST UPFRONT
        await balance_mgr.deduct_usdx(
            user.id,
            server.monthly_cost,
            f"Monthly billing upgrade for {server.name} ({server.product_slug})",
            reference_id=f"monthly_upgrade_{server_id}_{datetime.now(timezone.utc).isoformat()}"
        )
        
        # Transaction is automatically created by deduct_usdx()
        
        # Switch to monthly billing
        server.billing_cycle = "monthly"
        
        # Update next billing to 30 days from now
        server.next_billing_at = datetime.now(timezone.utc) + timedelta(days=30)
        server.last_billed_at = datetime.now(timezone.utc)
        
        # Clear auto-downgrade metadata
        if server.metadata:
            server.metadata.pop("auto_downgraded", None)
            server.metadata.pop("downgrade_date", None)
            server.metadata.pop("old_billing_cycle", None)
            server.metadata.pop("downgrade_reason", None)
            
            # Add upgrade metadata
            server.metadata["upgraded_to_monthly"] = True
            server.metadata["upgrade_date"] = datetime.now(timezone.utc).isoformat()
            server.metadata["monthly_paid_until"] = server.next_billing_at.isoformat()
        else:
            server.metadata = {
                "upgraded_to_monthly": True,
                "upgrade_date": datetime.now(timezone.utc).isoformat(),
                "monthly_paid_until": server.next_billing_at.isoformat()
            }
        
        # Save changes
        await db.update_server(server)
        
        # Calculate savings
        daily_cost = server.hourly_cost * 24
        monthly_savings = (daily_cost * 30) - server.monthly_cost
        new_balance = await balance_mgr.get_balance(user.id)
        
        # Send email notification
        from hosting.email_notifications import send_billing_upgrade_email
        try:
            await send_billing_upgrade_email(
                user_email=user.email,
                server_name=server.name,
                monthly_cost=server.monthly_cost,
                monthly_savings=monthly_savings,
                next_billing_date=server.next_billing_at,
                new_balance=new_balance
            )
        except Exception as e:
            print(f"[Upgrade] Failed to send email: {e}")
    
        return {
            "message": f"Server {server.name} upgraded to monthly billing! Charged ${server.monthly_cost:.2f} USDx.",
            "server_id": server.id,
            "billing_cycle": "monthly",
            "amount_charged": server.monthly_cost,
            "monthly_cost": server.monthly_cost,
            "next_billing_at": server.next_billing_at.isoformat(),
            "paid_until": server.next_billing_at.isoformat(),
            "monthly_savings": round(monthly_savings, 2),
            "new_balance": new_balance
        }
    except Exception as e:
        import traceback
        print(f"[Upgrade] ERROR: {e}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Upgrade failed: {str(e)}")


# Snapshot Management Endpoints

async def _poll_snapshot_completion(
    redis_client,
    snapshot_id: str,
    droplet_id: int,
    action_id: int,
    snapshot_name: str
):
    """
    Background task to poll DigitalOcean for snapshot completion
    and update our database with the snapshot_id
    """
    import asyncio
    from hosting.digitalocean import DigitalOceanClient
    from hosting.database import HostingDatabase
    
    db = HostingDatabase(redis_client)
    do_client = DigitalOceanClient()
    
    print(f"[Snapshot Poller] Starting poll for snapshot {snapshot_name} (action: {action_id})")
    
    # Poll for up to 15 minutes (snapshots can take a while)
    max_polls = 90  # 15 minutes at 10-second intervals
    poll_count = 0
    
    while poll_count < max_polls:
        await asyncio.sleep(10)  # Wait 10 seconds between polls
        poll_count += 1
        
        try:
            # Check action status
            action_status = await do_client.get_action_status(action_id)
            
            if not action_status:
                print(f"[Snapshot Poller] Failed to get action status for {action_id}")
                continue
            
            status = action_status.get("status", "").lower()
            
            if status == "completed":
                print(f"[Snapshot Poller] Snapshot action completed! Fetching snapshot details...")
                
                # Wait a moment for DigitalOcean to finalize
                await asyncio.sleep(3)
                
                # Fetch droplet snapshots to get the snapshot_id
                droplet_snapshots = await do_client.get_droplet_snapshots(droplet_id)
                
                if droplet_snapshots:
                    # Find our snapshot by name (it should be the newest one with this name)
                    matching_snapshot = None
                    for snap in droplet_snapshots:
                        if snap.get("name") == snapshot_name:
                            matching_snapshot = snap
                            break
                    
                    if matching_snapshot:
                        # Update our database
                        snapshot = await db.get_snapshot(snapshot_id)
                        if snapshot:
                            snapshot.snapshot_id = str(matching_snapshot.get("id"))
                            snapshot.size_gb = matching_snapshot.get("size_gigabytes", snapshot.size_gb)
                            snapshot.status = "active"
                            # NOTE: Keep original monthly_cost - we charge based on FULL disk size, not actual snapshot size
                            
                            await db.update_snapshot(snapshot)
                            
                            print(f"[Snapshot Poller] ✅ Updated snapshot {snapshot_name}: "
                                  f"ID={matching_snapshot.get('id')}, "
                                  f"Size={snapshot.size_gb}GB (actual), "
                                  f"Cost=${snapshot.monthly_cost}/mo (based on full disk)")
                        else:
                            print(f"[Snapshot Poller] ⚠️  Snapshot record not found: {snapshot_id}")
                    else:
                        print(f"[Snapshot Poller] ⚠️  Could not find snapshot '{snapshot_name}' in droplet snapshots")
                else:
                    print(f"[Snapshot Poller] ⚠️  No snapshots found for droplet {droplet_id}")
                
                return  # Done!
            
            elif status == "errored":
                print(f"[Snapshot Poller] ❌ Snapshot action failed!")
                # Mark snapshot as failed
                snapshot = await db.get_snapshot(snapshot_id)
                if snapshot:
                    snapshot.status = "failed"
                    await db.update_snapshot(snapshot)
                return
            
            else:
                # Still in progress
                print(f"[Snapshot Poller] Poll {poll_count}/{max_polls}: Status = {status}")
        
        except Exception as e:
            print(f"[Snapshot Poller] Error during poll: {e}")
            continue
    
    print(f"[Snapshot Poller] ⏰ Timeout after {max_polls} polls")


class CreateSnapshotRequest(BaseModel):
    snapshot_name: str


@router.post("/servers/{server_id}/snapshots")
async def create_server_snapshot(
    server_id: str,
    req: CreateSnapshotRequest,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Create a snapshot of a server (charges USDx creation fee)"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Get server
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    # Get snapshot pricing
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    creation_fee = 2.00  # Default
    storage_markup = 0.075  # Default $0.075/GB/month
    
    if settings_data:
        fee_value = settings_data.get("snapshot_creation_fee") or settings_data.get(b"snapshot_creation_fee")
        if fee_value:
            fee_str = fee_value.decode() if isinstance(fee_value, bytes) else fee_value
            creation_fee = float(fee_str)
        
        markup_value = settings_data.get("snapshot_storage_markup") or settings_data.get(b"snapshot_storage_markup")
        if markup_value:
            markup_str = markup_value.decode() if isinstance(markup_value, bytes) else markup_value
            storage_markup = float(markup_str)
    
    # Calculate storage cost based on server disk size (charge first month upfront)
    storage_cost = server.storage * storage_markup
    total_charge = creation_fee + storage_cost
    
    # Atomic lock for snapshot creation
    lock_key = f"hosting:snapshot_lock:{server_id}"
    lock_acquired = await redis_client.set(lock_key, "1", ex=60, nx=True)
    
    if not lock_acquired:
        raise HTTPException(status_code=409, detail="Snapshot operation already in progress")
    
    try:
        # Charge creation fee + first month storage
        from hosting.atomic_balance import USDxAtomicBalanceManager
        balance_mgr = USDxAtomicBalanceManager(redis_client)
        
        try:
            await balance_mgr.deduct_usdx(
                user.id,
                total_charge,
                f"Snapshot creation + storage for {server.name} ({server.storage}GB)",
                reference_id=f"snapshot_create_{server_id}_{datetime.utcnow().isoformat()}"
            )
        except Exception as e:
            await redis_client.delete(lock_key)
            raise HTTPException(status_code=402, detail=f"Insufficient balance: {str(e)}")
        
        # Create snapshot record first
        from hosting.database import HostingSnapshot
        
        snapshot = HostingSnapshot(
            id=str(uuid.uuid4()),
            user_id=user.id,
            server_id=server_id,
            server_name=server.name,
            snapshot_name=req.snapshot_name,
            size_gb=float(server.storage),
            region=server.region,
            monthly_cost=storage_cost,
            status="pending",
            created_at=datetime.now(timezone.utc),
            next_billing_at=datetime.now(timezone.utc) + timedelta(days=30)  # Bill in 30 days
        )
        
        await db.create_snapshot(snapshot)
        
        # Create snapshot via DigitalOcean
        from hosting.digitalocean import DigitalOceanClient
        do_client = DigitalOceanClient()
        
        action = await do_client.create_snapshot(server.droplet_id, req.snapshot_name)
        
        if not action:
            # Refund on failure and mark snapshot as deleted
            await balance_mgr.refund_usdx(
                user.id,
                total_charge,
                f"Refund for failed snapshot creation",
                reference_id=f"snapshot_refund_{server_id}"
            )
            snapshot.status = "deleted"
            snapshot.deleted_at = datetime.now(timezone.utc)
            await db.update_snapshot(snapshot)
            await redis_client.delete(lock_key)
            raise HTTPException(status_code=500, detail="Failed to create snapshot")
        
        # Update snapshot with action metadata
        if not snapshot.metadata:
            snapshot.metadata = {}
        snapshot.metadata["action_id"] = action.get("id")
        await db.update_snapshot(snapshot)
        
        # Start background task to poll for completion and get snapshot_id
        import asyncio
        asyncio.create_task(
            _poll_snapshot_completion(
                redis_client,
                snapshot.id,
                server.droplet_id,
                action.get("id"),
                req.snapshot_name
            )
        )
        
        return {
            "message": f"Snapshot '{req.snapshot_name}' creation started",
            "snapshot_id": snapshot.id,
            "snapshot_name": req.snapshot_name,
            "charged": total_charge,
            "breakdown": {
                "creation_fee": creation_fee,
                "storage_cost": storage_cost,
                "storage_gb": server.storage
            },
            "monthly_billing": storage_cost,
            "next_billing_date": snapshot.next_billing_at.isoformat(),
            "action_id": action.get("id"),
            "estimated_time": "1-3 minutes per GB of used disk space"
        }
        
    finally:
        await redis_client.delete(lock_key)


@router.get("/servers/{server_id}/snapshots")
async def list_server_snapshots(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """List all snapshots for a server"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get snapshots from our database
    snapshots = await db.get_server_snapshots(server_id)
    
    # Format for frontend
    snapshot_list = []
    for snapshot in snapshots:
        snapshot_list.append({
            "id": snapshot.id,
            "snapshot_id": snapshot.snapshot_id,  # DigitalOcean ID
            "name": snapshot.snapshot_name,
            "size_gigabytes": snapshot.size_gb,
            "monthly_cost": snapshot.monthly_cost,
            "status": snapshot.status,
            "created_at": snapshot.created_at.isoformat(),
            "next_billing_at": snapshot.next_billing_at.isoformat() if snapshot.next_billing_at else None,
            "last_billed_at": snapshot.last_billed_at.isoformat() if snapshot.last_billed_at else None
        })
    
    # Get storage pricing
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    storage_markup = 0.075  # Default $0.075/GB/mo
    if settings_data:
        markup_value = settings_data.get("snapshot_storage_markup") or settings_data.get(b"snapshot_storage_markup")
        if markup_value:
            markup_str = markup_value.decode() if isinstance(markup_value, bytes) else markup_value
            storage_markup = float(markup_str)
    
    return {
        "snapshots": snapshot_list,
        "pricing": {
            "cost_per_gb_per_month": storage_markup
        }
    }


class RestoreSnapshotRequest(BaseModel):
    snapshot_id: str


@router.post("/servers/{server_id}/snapshots/restore")
async def restore_from_snapshot(
    server_id: str,
    req: RestoreSnapshotRequest,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Restore server from a snapshot (charges USDx restoration fee)"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if server.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    # Get restoration fee
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    restoration_fee = 3.00  # Default
    if settings_data:
        fee_value = settings_data.get("snapshot_restoration_fee") or settings_data.get(b"snapshot_restoration_fee")
        if fee_value:
            fee_str = fee_value.decode() if isinstance(fee_value, bytes) else fee_value
            restoration_fee = float(fee_str)
    
    # Atomic lock
    lock_key = f"hosting:restore_lock:{server_id}"
    lock_acquired = await redis_client.set(lock_key, "1", ex=300, nx=True)  # 5 min lock
    
    if not lock_acquired:
        raise HTTPException(status_code=409, detail="Restore operation already in progress")
    
    try:
        # Charge restoration fee
        from hosting.atomic_balance import USDxAtomicBalanceManager
        balance_mgr = USDxAtomicBalanceManager(redis_client)
        
        try:
            await balance_mgr.deduct_usdx(
                user.id,
                restoration_fee,
                f"Snapshot restoration fee for {server.name}",
                reference_id=f"snapshot_restore_{server_id}_{datetime.utcnow().isoformat()}"
            )
        except Exception as e:
            await redis_client.delete(lock_key)
            raise HTTPException(status_code=402, detail=f"Insufficient balance: {str(e)}")
        
        # Restore from snapshot via DigitalOcean
        from hosting.digitalocean import DigitalOceanClient
        do_client = DigitalOceanClient()
        
        # Verify droplet exists and is online
        droplet_info = await do_client.get_droplet(server.droplet_id)
        if not droplet_info:
            # Refund - droplet doesn't exist
            await balance_mgr.refund_usdx(
                user.id,
                restoration_fee,
                f"Refund for failed snapshot restoration",
                reference_id=f"restore_refund_{server_id}"
            )
            await redis_client.delete(lock_key)
            raise HTTPException(
                status_code=404, 
                detail="Server not found in DigitalOcean. Please contact support."
            )
        
        # Check if droplet is powered on (required for rebuild)
        droplet_status = droplet_info.get("status", "").lower()
        if droplet_status != "active":
            # Refund - server must be online
            await balance_mgr.refund_usdx(
                user.id,
                restoration_fee,
                f"Refund for failed snapshot restoration - server was offline",
                reference_id=f"restore_refund_{server_id}"
            )
            await redis_client.delete(lock_key)
            raise HTTPException(
                status_code=400, 
                detail="Server must be powered ON before restoring from snapshot. Please power on your server and try again."
            )
        
        # Look up snapshot to get DigitalOcean snapshot_id
        snapshot = await db.get_snapshot(req.snapshot_id)
        if not snapshot or not snapshot.snapshot_id:
            # Refund - snapshot not found
            await balance_mgr.refund_usdx(
                user.id,
                restoration_fee,
                f"Refund for failed snapshot restoration - snapshot not found",
                reference_id=f"restore_refund_{server_id}"
            )
            await redis_client.delete(lock_key)
            raise HTTPException(status_code=404, detail="Snapshot not found")
        
        # Use the DigitalOcean snapshot_id (numeric), not our UUID
        action = await do_client.rebuild_droplet(server.droplet_id, str(snapshot.snapshot_id))
        
        if not action:
            # Refund on failure
            await balance_mgr.refund_usdx(
                user.id,
                restoration_fee,
                f"Refund for failed snapshot restoration",
                reference_id=f"restore_refund_{server_id}"
            )
            await redis_client.delete(lock_key)
            raise HTTPException(status_code=500, detail="Failed to restore from snapshot. The snapshot may be invalid or incompatible.")
        
        # Update server status
        server.status = "rebuilding"
        if not server.metadata:
            server.metadata = {}
        server.metadata["last_restore"] = {
            "snapshot_id": req.snapshot_id,
            "action_id": action.get("id"),
            "restored_at": datetime.utcnow().isoformat()
        }
        await db.update_server(server)
        
        return {
            "message": f"Server {server.name} restoration started from snapshot",
            "charged": restoration_fee,
            "action_id": action.get("id"),
            "estimated_time": "5-10 minutes"
        }
        
    finally:
        await redis_client.delete(lock_key)


@router.delete("/servers/{server_id}/snapshots/{snapshot_id}")
async def delete_server_snapshot(
    server_id: str,
    snapshot_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Delete a snapshot (stops billing)"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Get snapshot from our database
    snapshot = await db.get_snapshot(snapshot_id)
    if not snapshot:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    
    # Verify ownership
    if snapshot.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Verify it belongs to the specified server
    if snapshot.server_id != server_id:
        raise HTTPException(status_code=400, detail="Snapshot doesn't belong to this server")
    
    # Delete from DigitalOcean if it has a DO snapshot ID
    if snapshot.snapshot_id:
        from hosting.digitalocean import DigitalOceanClient
        do_client = DigitalOceanClient()
        
        try:
            await do_client.delete_snapshot(snapshot.snapshot_id)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to delete snapshot from DigitalOcean: {str(e)}")
    
    # Mark as deleted in our database (stops billing)
    snapshot.status = "deleted"
    snapshot.deleted_at = datetime.now(timezone.utc)
    await db.update_snapshot(snapshot)
    
    return {
        "message": f"Snapshot '{snapshot.snapshot_name}' deleted successfully. Billing stopped.",
        "snapshot_id": snapshot_id
    }


# Helper function to generate recovery codes
def generate_recovery_codes(count: int = 8) -> list:
    """Generate recovery codes for 2FA backup"""
    codes = []
    for _ in range(count):
        code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
        codes.append(f"{code[:4]}-{code[4:]}")
    return codes


# 2FA Endpoints
@router.post("/auth/2fa/setup")
async def setup_2fa_hosting(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Generate TOTP secret, QR code, and recovery codes for 2FA setup"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Check if there's already a pending setup
    existing_setup_json = await redis_client.get(f"hosting:2fa_setup:{user.id}")
    if existing_setup_json:
        setup_data = json.loads(existing_setup_json)
        totp_secret = setup_data["secret"]
        recovery_codes = setup_data["recovery_codes"]
        totp_uri = setup_data.get("totp_uri")
    else:
        # Generate new TOTP secret
        totp_secret = pyotp.random_base32()
        totp_uri = pyotp.totp.TOTP(totp_secret).provisioning_uri(
            name=user.email,
            issuer_name="Interchained Hosting"
        )
        
        # Generate recovery codes
        recovery_codes = generate_recovery_codes()
        
        # Store temporarily (will be saved permanently when user confirms)
        await redis_client.setex(
            f"hosting:2fa_setup:{user.id}",
            600,  # 10 minutes expiration
            json.dumps({
                "secret": totp_secret,
                "totp_uri": totp_uri,
                "recovery_codes": recovery_codes
            })
        )
    
    # Generate QR code from URI
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(totp_uri)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    qr_code_base64 = base64.b64encode(buffer.getvalue()).decode()
    
    return {
        "secret": totp_secret,
        "qr_code": f"data:image/png;base64,{qr_code_base64}",
        "recovery_codes": recovery_codes,
        "manual_entry_key": totp_secret
    }


@router.post("/auth/2fa/enable")
async def enable_2fa_hosting(
    verification_code: dict,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Enable 2FA after verifying the TOTP code"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    code = verification_code.get("code")
    if not code:
        raise HTTPException(status_code=400, detail="Verification code required")
    
    # Get pending setup data
    setup_json = await redis_client.get(f"hosting:2fa_setup:{user.id}")
    if not setup_json:
        raise HTTPException(status_code=400, detail="No 2FA setup in progress. Please start setup again.")
    
    setup_data = json.loads(setup_json)
    totp_secret = setup_data["secret"]
    recovery_codes = setup_data["recovery_codes"]
    
    # Verify the code
    totp = pyotp.TOTP(totp_secret)
    if not totp.verify(code, valid_window=1):
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Enable 2FA for user
    user.two_factor_enabled = True
    user.two_factor_secret = totp_secret
    user.recovery_codes = json.dumps(recovery_codes)
    
    await db.update_user(user)
    
    # Clean up temporary setup data
    await redis_client.delete(f"hosting:2fa_setup:{user.id}")
    
    return {
        "success": True,
        "recovery_codes": recovery_codes,
        "message": "2FA enabled successfully"
    }


@router.post("/auth/2fa/verify")
async def verify_2fa_hosting(verification_data: dict, request: Request):
    """Verify 2FA code during login"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    username = verification_data.get("username")
    code = verification_data.get("code")
    is_recovery = verification_data.get("is_recovery", False)
    
    if not username or not code:
        raise HTTPException(status_code=400, detail="Username and code required")
    
    # Normalize username to lowercase for case-insensitive lookup
    normalized_username = username.strip().lower()
    
    user = await db.get_user_by_username(normalized_username)
    if not user or not user.two_factor_enabled:
        raise HTTPException(status_code=400, detail="2FA not enabled for this user")
    
    verified = False
    
    if is_recovery:
        # Verify recovery code
        if user.recovery_codes:
            codes_list = json.loads(user.recovery_codes)
            if code.upper() in codes_list:
                # Remove used recovery code
                codes_list.remove(code.upper())
                user.recovery_codes = json.dumps(codes_list)
                await db.update_user(user)
                verified = True
    else:
        # Verify TOTP code
        totp = pyotp.TOTP(user.two_factor_secret)
        if totp.verify(code, valid_window=1):
            verified = True
    
    if not verified:
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    # Create token
    from hosting.auth import create_user_token
    token = create_user_token(user)
    
    recovery_codes_remaining = 0
    if user.recovery_codes:
        recovery_codes_remaining = len(json.loads(user.recovery_codes))
    
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "two_factor_enabled": user.two_factor_enabled
        },
        "recovery_codes_remaining": recovery_codes_remaining
    }


@router.get("/auth/2fa/status")
async def get_2fa_status_hosting(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get current 2FA status for user"""
    recovery_codes_count = 0
    if user.recovery_codes:
        recovery_codes_count = len(json.loads(user.recovery_codes))
    
    return {
        "enabled": user.two_factor_enabled or False,
        "recovery_codes_count": recovery_codes_count
    }


@router.post("/auth/2fa/disable")
async def disable_2fa_hosting(
    password_data: dict,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Disable 2FA after password verification"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    password = password_data.get("password")
    if not password:
        raise HTTPException(status_code=400, detail="Password required")
    
    # Verify password
    from hosting.auth import verify_password
    if not verify_password(password, user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid password")
    
    # Disable 2FA
    user.two_factor_enabled = False
    user.two_factor_secret = None
    user.recovery_codes = None
    
    await db.update_user(user)
    
    return {
        "success": True,
        "message": "2FA disabled successfully"
    }


# Admin endpoints
@router.get("/admin/stats")
async def get_admin_stats(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get admin dashboard statistics"""
    # Check admin permissions
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    
    from datetime import datetime, timezone, timedelta, timedelta
    import json
    
    # Count users by scanning Redis keys
    user_keys = []
    cursor = 0
    while True:
        cursor, keys = await redis_client.scan(cursor, match="hosting:user:*", count=100)
        user_keys.extend([k.decode() if isinstance(k, bytes) else k for k in keys])
        if cursor == 0:
            break
    
    # Filter only actual user data keys (not username/email indexes)
    user_ids = [k.split(":")[-1] for k in user_keys if k.count(":") == 2 and k.split(":")[-1] != "username" and k.split(":")[-1] != "email"]
    total_users = len(set(user_ids))  # Deduplicate
    
    # Calculate total balance and recent signups
    total_balance = 0.0
    recent_signups = 0
    seven_days_ago = datetime.now() - timedelta(days=7)
    
    for user_id in set(user_ids):
        # Get balance (stored as hash with "balance" field)
        balance_key = f"hosting:balance:{user_id}"
        balance_data = await redis_client.hget(balance_key, "balance")
        if balance_data:
            balance_str = balance_data.decode() if isinstance(balance_data, bytes) else balance_data
            try:
                total_balance += float(balance_str)
            except:
                pass
        
        # Check if recent signup (stored as hash)
        user_data = await redis_client.hgetall(f"hosting:user:{user_id}")
        if user_data:
            # Decode hash data
            decoded_data = {
                (k.decode() if isinstance(k, bytes) else k): (v.decode() if isinstance(v, bytes) else v)
                for k, v in user_data.items()
            }
            try:
                created_at = datetime.fromisoformat(decoded_data.get("created_at", ""))
                if created_at >= seven_days_ago:
                    recent_signups += 1
            except:
                pass
    
    # Count servers and calculate stats
    server_keys = []
    cursor = 0
    while True:
        cursor, keys = await redis_client.scan(cursor, match="hosting:server:*", count=100)
        server_keys.extend([k.decode() if isinstance(k, bytes) else k for k in keys])
        if cursor == 0:
            break
    
    total_servers = len(server_keys)
    active_servers = 0
    recent_servers = 0
    servers_by_status = {
        "online": 0,
        "provisioning": 0,
        "installing": 0,
        "offline": 0,
        "error": 0,
        "suspended": 0
    }
    
    # Analyze each server (stored as hash)
    for server_key in server_keys:
        server_data = await redis_client.hgetall(server_key)
        if server_data:
            # Decode hash data
            decoded_data = {
                (k.decode() if isinstance(k, bytes) else k): (v.decode() if isinstance(v, bytes) else v)
                for k, v in server_data.items()
            }
            try:
                status = decoded_data.get("status", "offline")
                
                # Count by status
                if status in servers_by_status:
                    servers_by_status[status] += 1
                
                # Count active (online) servers
                if status == "online":
                    active_servers += 1
                
                # Count recent servers
                created_at_str = decoded_data.get("created_at", "")
                if created_at_str:
                    created_at = datetime.fromisoformat(created_at_str)
                    if created_at >= seven_days_ago:
                        recent_servers += 1
            except:
                pass
    
    # Calculate total revenue from transactions
    total_revenue = 0.0
    total_spent = 0.0
    tx_keys = []
    cursor = 0
    while True:
        cursor, keys = await redis_client.scan(cursor, match="hosting:transaction:*", count=100)
        tx_keys.extend([k.decode() if isinstance(k, bytes) else k for k in keys])
        if cursor == 0:
            break
    
    for tx_key in tx_keys:
        tx_data = await redis_client.hgetall(tx_key)
        if tx_data:
            # Decode hash data
            decoded_data = {
                (k.decode() if isinstance(k, bytes) else k): (v.decode() if isinstance(v, bytes) else v)
                for k, v in tx_data.items()
            }
            try:
                tx_type = decoded_data.get("type", "")
                amount = float(decoded_data.get("amount", 0))
                
                if tx_type == "deposit":
                    total_revenue += amount
                elif tx_type in ["server_charge", "hourly_billing"]:
                    total_spent += amount
            except:
                pass
    
    # Return real stats
    return {
        "total_users": total_users,
        "active_users": total_users,
        "total_servers": total_servers,
        "active_servers": active_servers,
        "total_balance": total_balance,
        "total_revenue": total_revenue,
        "total_spent": total_spent,
        "servers_by_status": servers_by_status,
        "recent_signups": recent_signups,
        "recent_servers": recent_servers
    }


@router.get("/admin/margins")
async def get_pricing_margins(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get current pricing margins (admin only)"""
    # Check admin permissions
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    
    # Default margins
    monthly_margin = 20.0
    hourly_margin = 50.0
    
    if settings_data:
        monthly_value = settings_data.get("monthly_margin") or settings_data.get(b"monthly_margin")
        hourly_value = settings_data.get("hourly_margin") or settings_data.get(b"hourly_margin")
        
        if monthly_value:
            monthly_str = monthly_value.decode() if isinstance(monthly_value, bytes) else monthly_value
            monthly_margin = float(monthly_str)
        
        if hourly_value:
            hourly_str = hourly_value.decode() if isinstance(hourly_value, bytes) else hourly_value
            hourly_margin = float(hourly_str)
    
    return {
        "monthly_margin": monthly_margin,
        "hourly_margin": hourly_margin
    }


class UpdateMarginsRequest(BaseModel):
    monthly_margin: float
    hourly_margin: float


class UpdateSnapshotPricingRequest(BaseModel):
    creation_fee: float  # One-time fee to create snapshot
    storage_markup: float  # % markup on DigitalOcean storage ($0.06/GiB/mo)
    restoration_fee: float  # One-time fee to restore from snapshot


@router.post("/admin/margins")
async def update_pricing_margins(
    req: UpdateMarginsRequest,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Update pricing margins (super admin only)"""
    # Check super admin permissions
    if user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    # Validate margins (0% to 500%)
    if not (0 <= req.monthly_margin <= 500):
        raise HTTPException(status_code=400, detail="Monthly margin must be between 0% and 500%")
    
    if not (0 <= req.hourly_margin <= 500):
        raise HTTPException(status_code=400, detail="Hourly margin must be between 0% and 500%")
    
    redis_client = request.app.state.redis
    
    # Update settings in Redis
    await redis_client.hset("hosting:platform:settings", "monthly_margin", str(req.monthly_margin))
    await redis_client.hset("hosting:platform:settings", "hourly_margin", str(req.hourly_margin))
    
    return {
        "success": True,
        "message": "Pricing margins updated successfully",
        "monthly_margin": req.monthly_margin,
        "hourly_margin": req.hourly_margin
    }


@router.get("/admin/snapshot-pricing")
async def get_snapshot_pricing(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Get snapshot pricing configuration (admin only)"""
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    settings_data = await redis_client.hgetall("hosting:platform:settings")
    
    # Default snapshot pricing
    creation_fee = 2.00  # $2.00 to create a snapshot
    storage_markup = 25.0  # 25% markup on DO storage
    restoration_fee = 3.00  # $3.00 to restore
    
    if settings_data:
        creation_value = settings_data.get("snapshot_creation_fee") or settings_data.get(b"snapshot_creation_fee")
        storage_value = settings_data.get("snapshot_storage_markup") or settings_data.get(b"snapshot_storage_markup")
        restoration_value = settings_data.get("snapshot_restoration_fee") or settings_data.get(b"snapshot_restoration_fee")
        
        if creation_value:
            creation_str = creation_value.decode() if isinstance(creation_value, bytes) else creation_value
            creation_fee = float(creation_str)
        
        if storage_value:
            storage_str = storage_value.decode() if isinstance(storage_value, bytes) else storage_value
            storage_markup = float(storage_str)
        
        if restoration_value:
            restoration_str = restoration_value.decode() if isinstance(restoration_value, bytes) else restoration_value
            restoration_fee = float(restoration_str)
    
    return {
        "creation_fee": creation_fee,
        "storage_markup": storage_markup,
        "restoration_fee": restoration_fee,
        "base_storage_cost": 0.06  # DigitalOcean: $0.06/GiB/mo
    }


@router.post("/admin/snapshot-pricing")
async def update_snapshot_pricing(
    req: UpdateSnapshotPricingRequest,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Update snapshot pricing (super admin only)"""
    if user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    # Validate fees
    if req.creation_fee < 0 or req.creation_fee > 100:
        raise HTTPException(status_code=400, detail="Creation fee must be between $0 and $100")
    
    if req.storage_markup < 0 or req.storage_markup > 500:
        raise HTTPException(status_code=400, detail="Storage markup must be between 0% and 500%")
    
    if req.restoration_fee < 0 or req.restoration_fee > 100:
        raise HTTPException(status_code=400, detail="Restoration fee must be between $0 and $100")
    
    redis_client = request.app.state.redis
    
    # Update settings in Redis
    await redis_client.hset("hosting:platform:settings", "snapshot_creation_fee", str(req.creation_fee))
    await redis_client.hset("hosting:platform:settings", "snapshot_storage_markup", str(req.storage_markup))
    await redis_client.hset("hosting:platform:settings", "snapshot_restoration_fee", str(req.restoration_fee))
    
    return {
        "success": True,
        "message": "Snapshot pricing updated successfully",
        "creation_fee": req.creation_fee,
        "storage_markup": req.storage_markup,
        "restoration_fee": req.restoration_fee
    }


@router.get("/admin/servers")
async def get_admin_servers(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None,
    status: Optional[str] = None,
    include_deleted: bool = False
):
    """Get all servers (admin only)"""
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Get all server keys from Redis (including deleted ones if requested)
    if include_deleted:
        # Scan all server keys
        cursor = 0
        all_server_ids = []
        while True:
            cursor, keys = await redis_client.scan(cursor, match="hosting:server:*", count=100)
            for key in keys:
                server_id = key.replace("hosting:server:", "")
                all_server_ids.append(server_id)
            if cursor == 0:
                break
    else:
        # Only get servers from the active set
        all_server_ids = await redis_client.smembers("hosting:servers")
    
    servers = []
    
    for server_id in all_server_ids:
        server = await db.get_server(server_id)
        if not server:
            continue
        
        # Filter by status (checks both droplet status and account status)
        if status:
            # Check if status matches either droplet status or account status
            if server.status != status and server.account_status != status:
                continue
        
        # Get username
        user_data = await redis_client.hgetall(f"hosting:user:{server.user_id}")
        username = user_data.get("username", "unknown") if user_data else "unknown"
        username = username.decode() if isinstance(username, bytes) else username
        
        servers.append({
            "id": server.id,
            "user_id": server.user_id,
            "username": username,
            "name": server.name,
            "status": server.status,  # Droplet state (online, offline, etc.)
            "account_status": server.account_status,  # Billing state (active, suspended, deleted)
            "product_slug": server.product_slug,
            "region": server.region,
            "ip_address": server.ip_address,
            "root_password": server.root_password,
            "droplet_id": server.droplet_id,
            "billing_cycle": server.billing_cycle,
            "created_at": server.created_at.isoformat(),
            "hourly_cost": server.hourly_cost,
            "monthly_cost": server.monthly_cost,
            "next_billing_at": server.next_billing_at.isoformat() if server.next_billing_at else None,
            "suspended_at": server.suspended_at.isoformat() if server.suspended_at else None
        })
    
    # Calculate stats
    total_servers = len(servers)
    online_servers = sum(1 for s in servers if s["status"] == "online")
    deploying_servers = sum(1 for s in servers if s["status"] in ["provisioning", "allocating", "installing"])
    suspended_servers = sum(1 for s in servers if s["account_status"] == "suspended")
    deleted_servers = sum(1 for s in servers if s["account_status"] == "deleted")
    
    # Calculate monthly revenue (only from active servers)
    monthly_revenue = sum(
        s["monthly_cost"] for s in servers 
        if s["account_status"] == "active"
    )
    
    return {
        "servers": servers,
        "stats": {
            "total": total_servers,
            "online": online_servers,
            "deploying": deploying_servers,
            "suspended": suspended_servers,
            "deleted": deleted_servers,
            "monthly_revenue": round(monthly_revenue, 2)
        }
    }


@router.post("/admin/trigger-billing")
async def trigger_billing(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Manually trigger billing check (super admin only - for testing)"""
    if user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    redis_client = request.app.state.redis
    from hosting.billing_worker import BillingWorker
    
    worker = BillingWorker(redis_client)
    await worker.process_all_servers()
    
    return {"message": "Billing check triggered successfully"}


@router.get("/admin/financials/transactions")
async def get_all_transactions(
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None,
    limit: int = 100,
    offset: int = 0,
    tx_type: Optional[str] = None,
    user_filter: Optional[str] = None
):
    """Get all USDx transactions across all users (admin only) for financial monitoring"""
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    # Get all transactions
    transactions, total_count = await db.get_all_transactions(limit=limit, offset=offset)
    
    # Enrich with usernames
    enriched_transactions = []
    for tx in transactions:
        user_data = await redis_client.hgetall(f"hosting:user:{tx.user_id}")
        username = "unknown"
        email = "unknown"
        
        if user_data:
            username = user_data.get("username") or user_data.get(b"username") or "unknown"
            username = username.decode() if isinstance(username, bytes) else username
            email = user_data.get("email") or user_data.get(b"email") or "unknown"
            email = email.decode() if isinstance(email, bytes) else email
        
        tx_dict = {
            "id": tx.id,
            "user_id": tx.user_id,
            "username": username,
            "email": email,
            "type": tx.type,
            "amount": tx.amount,
            "balance_after": tx.balance_after,
            "description": tx.description,
            "reference_id": tx.reference_id,
            "metadata": tx.metadata,
            "created_at": tx.created_at.isoformat() if hasattr(tx.created_at, 'isoformat') else tx.created_at
        }
        
        # Apply filters
        if tx_type and tx.type != tx_type:
            continue
        
        if user_filter:
            if user_filter.lower() not in username.lower() and user_filter.lower() not in email.lower():
                continue
        
        enriched_transactions.append(tx_dict)
    
    # Calculate totals
    total_credited = sum(tx["amount"] for tx in enriched_transactions if tx["type"] == "credit")
    total_debited = sum(tx["amount"] for tx in enriched_transactions if tx["type"] == "debit")
    total_refunded = sum(tx["amount"] for tx in enriched_transactions if tx["type"] == "refund")
    
    return {
        "transactions": enriched_transactions,
        "pagination": {
            "total": total_count,
            "limit": limit,
            "offset": offset,
            "has_more": (offset + limit) < total_count
        },
        "summary": {
            "total_credited": round(total_credited, 2),
            "total_debited": round(total_debited, 2),
            "total_refunded": round(total_refunded, 2),
            "net_flow": round(total_credited - total_debited + total_refunded, 2)
        }
    }


@router.post("/admin/servers/{server_id}/reboot")
async def admin_reboot_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Reboot a server (admin only)"""
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    from hosting.digitalocean import DigitalOceanClient
    do_client = DigitalOceanClient()
    
    success = await do_client.reboot_droplet(server.droplet_id)
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to reboot server")
    
    # Update status to reflect rebooting state
    server.status = "rebooting"
    await db.update_server(server)
    
    return {"message": f"Server {server.name} rebooting"}


@router.post("/admin/servers/{server_id}/shutdown")
async def admin_shutdown_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Shutdown a server (admin only)"""
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if not server.droplet_id:
        raise HTTPException(status_code=400, detail="Server has no droplet ID")
    
    from hosting.digitalocean import DigitalOceanClient
    do_client = DigitalOceanClient()
    
    success = await do_client.power_off_droplet(server.droplet_id)
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to shutdown server")
    
    # Update status to reflect powered off state
    server.status = "offline"
    await db.update_server(server)
    
    return {"message": f"Server {server.name} shut down"}


@router.delete("/admin/servers/{server_id}")
async def admin_delete_server(
    server_id: str,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Delete a server (admin only)"""
    if user.role not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    server = await db.get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    # Use provisioner to delete server and cleanup
    from hosting.server_provisioner import ServerProvisioner
    provisioner = ServerProvisioner(redis_client)
    
    # Delete server (admin can delete any server without ownership check)
    if server.droplet_id:
        from hosting.digitalocean import DigitalOceanClient
        do_client = DigitalOceanClient()
        await do_client.delete_droplet(server.droplet_id)
    
    # Mark as deleted
    server.status = "deleted"
    await db.update_server(server)
    
    # Remove from active servers set
    await redis_client.srem("hosting:servers", server_id)
    
    return {"message": f"Server {server.name} deleted successfully"}


@router.post("/auth/2fa/reset")
async def reset_2fa_with_recovery_code(
    reset_data: dict,
    user: HostingUser = Depends(get_hosting_user),
    request: Request = None
):
    """Reset 2FA using a recovery code - generates new QR and recovery codes"""
    redis_client = request.app.state.redis
    db = HostingDatabase(redis_client)
    
    recovery_code = reset_data.get("recovery_code")
    if not recovery_code:
        raise HTTPException(status_code=400, detail="Recovery code required")
    
    # Verify recovery code
    if not user.two_factor_enabled or not user.recovery_codes:
        raise HTTPException(status_code=400, detail="2FA is not enabled")
    
    codes_list = json.loads(user.recovery_codes)
    if recovery_code.upper() not in codes_list:
        raise HTTPException(status_code=400, detail="Invalid recovery code")
    
    # Disable current 2FA
    user.two_factor_enabled = False
    user.two_factor_secret = None
    user.recovery_codes = None
    
    await db.update_user(user)
    
    return {
        "success": True,
        "message": "2FA reset successful. You can now set up 2FA again with new codes."
    }

# =============================================================================
# ORACLE AI ENDPOINTS
# =============================================================================

from hosting.oracle_service import ihost_oracle_service
from config import settings

# Rate limiting configuration - tiered by user status (5-10x generous limits)
GLOBAL_DAILY_LIMIT = 10000  # Generous global limit

# Anonymous users (not logged in) - 5x increase
ANONYMOUS_HOURLY_LIMIT = 15
ANONYMOUS_DAILY_LIMIT = 50

# Logged-in users - 5x increase
LOGGED_IN_HOURLY_LIMIT = 50
LOGGED_IN_DAILY_LIMIT = 250


async def check_oracle_rate_limit(client_ip: str, username: Optional[str] = None) -> dict:
    """
    Check if request is within rate limits
    - Anonymous: 15/hour, 50/day
    - Logged in: 50/hour, 250/day
    Returns: dict with 'allowed' boolean and 'details' for error messages
    """
    from config import settings
    db = await redis.from_url(
        settings.REDIS_URL,
        encoding="utf-8",
        decode_responses=True
    )
    
    try:
        # Determine user tier and limits
        if username:
            hourly_limit = LOGGED_IN_HOURLY_LIMIT
            daily_limit = LOGGED_IN_DAILY_LIMIT
            tier_name = "Logged In"
        else:
            hourly_limit = ANONYMOUS_HOURLY_LIMIT
            daily_limit = ANONYMOUS_DAILY_LIMIT
            tier_name = "Anonymous"
        
        # Get current date for daily limits
        today = datetime.utcnow().strftime("%Y-%m-%d")
        current_hour = datetime.utcnow().strftime("%Y-%m-%d-%H")
        
        # Check global daily limit
        global_key = f"ihost:oracle:global:requests:{today}"
        global_count = await db.get(global_key)
        global_count = int(global_count) if global_count else 0
        
        if global_count >= GLOBAL_DAILY_LIMIT:
            return {
                "allowed": False,
                "reason": "global_limit",
                "message": f"🚫 Daily AI request limit reached ({GLOBAL_DAILY_LIMIT} requests). Please try again tomorrow.",
                "reset_time": "midnight UTC"
            }
        
        # Use username for tracking if available, otherwise IP
        user_id = username if username else f"ip:{client_ip}"
        
        # Check per-user daily limit
        daily_key = f"ihost:oracle:user:{user_id}:daily:{today}"
        daily_count = await db.get(daily_key)
        daily_count = int(daily_count) if daily_count else 0
        
        if daily_count >= daily_limit:
            return {
                "allowed": False,
                "reason": "daily_limit",
                "message": f"🚫 You've reached your daily limit of {daily_limit} AI requests. Please try again tomorrow.",
                "reset_time": "midnight UTC",
                "requests_used": daily_count,
                "requests_limit": daily_limit,
                "tier": tier_name
            }
        
        # Check per-user hourly limit
        hourly_key = f"ihost:oracle:user:{user_id}:hourly:{current_hour}"
        hourly_count = await db.get(hourly_key)
        hourly_count = int(hourly_count) if hourly_count else 0
        
        if hourly_count >= hourly_limit:
            return {
                "allowed": False,
                "reason": "hourly_limit",
                "message": f"⏱️ Too many requests. You can make {hourly_limit} requests per hour ({tier_name} tier). Please slow down.",
                "reset_time": "next hour",
                "requests_used": hourly_count,
                "requests_limit": hourly_limit,
                "tier": tier_name
            }
        
        # All checks passed - increment counters
        pipe = db.pipeline()
        
        # Increment global daily counter
        pipe.incr(global_key)
        pipe.expire(global_key, 86400)  # Expire after 24 hours
        
        # Increment user daily counter
        pipe.incr(daily_key)
        pipe.expire(daily_key, 86400)
        
        # Increment user hourly counter
        pipe.incr(hourly_key)
        pipe.expire(hourly_key, 3600)  # Expire after 1 hour
        
        await pipe.execute()
        
        return {
            "allowed": True,
            "global_remaining": GLOBAL_DAILY_LIMIT - global_count - 1,
            "daily_remaining": daily_limit - daily_count - 1,
            "hourly_remaining": hourly_limit - hourly_count - 1,
            "daily_limit": daily_limit,
            "hourly_limit": hourly_limit,
            "tier": tier_name
        }
        
    finally:
        await db.close()


def get_client_ip_oracle(request: Request) -> str:
    """Extract client IP from request (handles proxies)"""
    # Check X-Forwarded-For header first (for proxies/load balancers)
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    
    # Check X-Real-IP header
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    
    # Fallback to direct client
    return request.client.host if request.client else "unknown"


class OracleChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class OracleChatRequest(BaseModel):
    message: str
    conversation_history: Optional[List[OracleChatMessage]] = []


async def get_optional_hosting_user(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    """Get current hosting user if authenticated, None otherwise"""
    if not authorization:
        print("[Oracle Auth] No authorization header")
        return None
    try:
        from jose import jwt, JWTError
        import os
        
        token = authorization.replace("Bearer ", "")
        # Use the same SESSION_SECRET environment variable as the rest of the app
        secret = os.getenv("SESSION_SECRET")
        if not secret:
            print("[Oracle Auth] No SESSION_SECRET found")
            return None
            
        payload = jwt.decode(token, secret, algorithms=["HS256"], audience="hosting")
        print(f"[Oracle Auth] Token payload: aud={payload.get('aud')}, sub={payload.get('sub')}")
        
        # Audience is already validated by jwt.decode above
        username = payload.get("sub")
        return {"username": username}
    except Exception as e:
        print(f"[Oracle Auth] Token decode error: {e}")
        return None


@router.post("/oracle/chat")
async def chat_with_ihost_oracle(
    request_data: OracleChatRequest,
    request: Request,
    current_user: Optional[dict] = Depends(get_optional_hosting_user)
):
    """
    Stream chat responses from iHOST Oracle AI assistant with tiered rate limiting
    
    - **message**: User's question or message
    - **conversation_history**: Optional previous conversation for context
    
    Rate Limits (never exceeds 1,400 global daily to stay in free tier):
    - Anonymous: 3/hour, 10/day
    - Logged in: 10/hour, 50/day
    
    Returns streaming text response
    """
    
    if not request_data.message or len(request_data.message.strip()) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty"
        )
    
    if len(request_data.message) > 2000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message too long (max 2000 characters)"
        )
    
    # Get user info for tiered rate limiting
    client_ip = get_client_ip_oracle(request)
    username = current_user.get("username") if current_user else None
    
    # Debug logging
    print(f"[Oracle] Auth Debug - current_user: {current_user}, username: {username}, IP: {client_ip}")
    
    # Rate limiting check
    rate_limit_result = await check_oracle_rate_limit(client_ip, username)
    
    if not rate_limit_result["allowed"]:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=rate_limit_result["message"],
            headers={
                "X-RateLimit-Reset": rate_limit_result.get("reset_time", "unknown"),
                "Retry-After": "3600" if "hourly" in rate_limit_result.get("reason", "") else "86400"
            }
        )
    
    async def generate_stream():
        """Generator for streaming response"""
        try:
            # Convert conversation history to dict format
            history = [
                {"role": msg.role, "content": msg.content}
                for msg in request_data.conversation_history
            ] if request_data.conversation_history else []
            
            async for chunk in ihost_oracle_service.chat_stream(
                user_message=request_data.message,
                username=username,
                conversation_history=history
            ):
                # Send each chunk as server-sent event
                yield f"data: {json.dumps({'chunk': chunk})}\n\n"
            
            # Send completion signal with rate limit info
            completion_data = {
                'done': True,
                'rate_limit': {
                    'tier': rate_limit_result.get('tier', 'Anonymous'),
                    'daily_limit': rate_limit_result.get('daily_limit', 10),
                    'hourly_limit': rate_limit_result.get('hourly_limit', 3),
                    'daily_remaining': rate_limit_result.get('daily_remaining', 0),
                    'hourly_remaining': rate_limit_result.get('hourly_remaining', 0)
                }
            }
            yield f"data: {json.dumps(completion_data)}\n\n"
            
        except Exception as e:
            error_msg = f"⚠️ An error occurred: {str(e)}"
            yield f"data: {json.dumps({'chunk': error_msg, 'error': True})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
    
    return StreamingResponse(
        generate_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
            "X-RateLimit-Tier": rate_limit_result.get("tier", "Anonymous"),
            "X-RateLimit-Limit-Daily": str(rate_limit_result.get("daily_limit", 10)),
            "X-RateLimit-Limit-Hourly": str(rate_limit_result.get("hourly_limit", 3)),
            "X-RateLimit-Remaining-Daily": str(rate_limit_result.get("daily_remaining", 0)),
            "X-RateLimit-Remaining-Hourly": str(rate_limit_result.get("hourly_remaining", 0))
        }
    )


@router.get("/oracle/health")
async def ihost_oracle_health():
    """Check Oracle service health and current limits"""
    try:
        platform_stats = await ihost_oracle_service.get_platform_stats()
        
        # Get current global usage
        from config import settings
        db = await redis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True
        )
        today = datetime.utcnow().strftime("%Y-%m-%d")
        global_key = f"ihost:oracle:global:requests:{today}"
        global_count = await db.get(global_key)
        global_count = int(global_count) if global_count else 0
        await db.close()
        
        return {
            "status": "healthy",
            "total_servers": platform_stats.get("total_servers", 0),
            "active_servers": platform_stats.get("active_servers", 0),
            "timestamp": platform_stats.get("timestamp"),
            "rate_limits": {
                "global_daily_limit": GLOBAL_DAILY_LIMIT,
                "global_used_today": global_count,
                "global_remaining": GLOBAL_DAILY_LIMIT - global_count,
                "tiers": {
                    "anonymous": {"hourly": ANONYMOUS_HOURLY_LIMIT, "daily": ANONYMOUS_DAILY_LIMIT},
                    "logged_in": {"hourly": LOGGED_IN_HOURLY_LIMIT, "daily": LOGGED_IN_DAILY_LIMIT}
                }
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Oracle service unhealthy: {str(e)}"
        )


@router.get("/oracle/suggestions")
async def get_ihost_oracle_suggestions():
    """Get pre-built question suggestions for users"""
    return {
        "suggestions": [
            {
                "id": "deploy_server",
                "title": "How do I deploy a server?",
                "message": "How do I deploy my first server on iHOST?"
            },
            {
                "id": "add_funds",
                "title": "How do I add funds?",
                "message": "How do I deposit cryptocurrency to my wallet?"
            },
            {
                "id": "pricing",
                "title": "How much does it cost?",
                "message": "What are the server prices and billing options?"
            },
            {
                "id": "billing",
                "title": "How does billing work?",
                "message": "Explain hourly vs monthly billing and how charges work"
            },
            {
                "id": "cryptocurrencies",
                "title": "What crypto can I use?",
                "message": "What cryptocurrencies can I use to pay for servers?"
            },
            {
                "id": "server_access",
                "title": "How do I connect to my server?",
                "message": "How do I access and connect to my deployed server?"
            },
            {
                "id": "2fa_security",
                "title": "Why do I need 2FA?",
                "message": "Why is 2FA required and how do I enable it?"
            },
            {
                "id": "server_regions",
                "title": "Which region should I choose?",
                "message": "What data center regions are available and which should I pick?"
            }
        ]
    }
