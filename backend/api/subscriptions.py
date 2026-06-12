from fastapi import APIRouter, HTTPException, Depends, Request
from database import RedisDB
from auth import require_role
from models import (
    SubscriptionTier, SubscriptionTierCreate, Subscription, 
    Invoice, InvoiceCreate, DailyAirdrop, AirdropClaimRequest,
    PublicSubscriptionPurchase
)
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
import uuid
import httpx
import os

router = APIRouter()
import secrets
import string
from utils.email_sender import email_sender

NOWPAYMENTS_API_KEY = os.getenv("NOWPAYMENTS_API_KEY")
NOWPAYMENTS_EMAIL = os.getenv("NOWPAYMENTS_EMAIL", "interchained@gmail.com")
NOWPAYMENTS_PASSWORD = os.getenv("NOWPAYMENTS_PASSWORD")
NOWPAYMENTS_API_URL = "https://api.nowpayments.io/v1"
REPLIT_DEV_DOMAIN = os.getenv("REPLIT_DEV_DOMAIN", "localhost:5000")

def generate_subscription_token() -> str:
    """Generate a unique subscription purchase token"""
    chars = string.ascii_uppercase + string.ascii_lowercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(32))

# Helper function to create NowPayments invoice with automatic fallback
async def create_nowpayments_invoice(invoice_id: str, tier_name: str, tier_price: float, tier_days: int, currency: str = "usdtbsc"):
    """Create a NowPayments invoice with automatic USDC/USDT fallback"""
    if not NOWPAYMENTS_API_KEY:
        raise HTTPException(status_code=500, detail="NowPayments API key not configured")
    
    # Use proper callback URLs
    base_url = f"https://{REPLIT_DEV_DOMAIN}"
    
    # Define fallback currencies based on primary choice
    primary_currency = currency.lower()
    fallback_currencies = []
    
    # Stablecoin fallbacks (USDC/USDT variants)
    if primary_currency in ['usdc', 'usdcerc20', 'usdctrc20']:
        fallback_currencies = ['usdtbsc', 'usdterc20', 'usdttrc20', 'usdt']
    elif primary_currency in ['usdt', 'usdtbsc', 'usdttrc20', 'usdterc20', 'usdtbep20']:
        fallback_currencies = ['usdtbsc', 'usdterc20', 'usdc', 'usdcerc20']
    # Crypto fallbacks
    elif primary_currency == 'btc':
        fallback_currencies = ['usdtbsc', 'usdc', 'usdterc20']
    elif primary_currency == 'eth':
        fallback_currencies = ['usdtbsc', 'usdc', 'usdterc20']
    
    currencies_to_try = [primary_currency] + fallback_currencies
    last_error = None
    
    for attempt_currency in currencies_to_try:
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{NOWPAYMENTS_API_URL}/invoice",
                    headers={
                        "x-api-key": NOWPAYMENTS_API_KEY,
                        "Content-Type": "application/json"
                    },
                    json={
                        "price_amount": float(tier_price),
                        "price_currency": "usd",
                        "pay_currency": attempt_currency,
                        "order_id": invoice_id,
                        "order_description": f"Subscription: {tier_name} ({tier_days} days)",
                        "ipn_callback_url": f"{base_url}/api/subscriptions/webhook/nowpayments",
                        "success_url": f"{base_url}/subscription?payment=success",
                        "cancel_url": f"{base_url}/subscription?payment=cancelled"
                    }
                )
                
                if response.status_code == 200 or response.status_code == 201:
                    result = response.json()
                    result['used_currency'] = attempt_currency  # Track which currency worked
                    if attempt_currency != primary_currency:
                        print(f"✓ Fallback successful: {primary_currency} → {attempt_currency}")
                    return result
                else:
                    last_error = f"{response.status_code}: {response.text}"
                    # If currency unavailable, try next one
                    if response.status_code == 400 and 'currency' in response.text.lower():
                        print(f"⚠ {attempt_currency} unavailable, trying fallback...")
                        continue
                    else:
                        # For other errors, raise immediately
                        raise HTTPException(
                            status_code=500, 
                            detail=f"NowPayments API error: {last_error}"
                        )
        except httpx.TimeoutException:
            last_error = "API timeout"
            continue
        except httpx.RequestError as e:
            last_error = f"Connection error: {str(e)}"
            continue
    
    # If all currencies failed
    raise HTTPException(
        status_code=500, 
        detail=f"All payment currencies failed. Last error: {last_error}"
    )

# Public Endpoints - No Authentication Required

@router.get("/tiers")
async def get_public_tiers(request: Request):
    """Get all active subscription tiers (public endpoint)"""
    db = RedisDB(request.app.state.redis)
    all_tiers = await db.get_all_subscription_tiers()
    # Filter to only active tiers
    active_tiers = [tier for tier in all_tiers if tier.is_active]
    return {"tiers": active_tiers}

@router.get("/public/stats")
async def get_public_subscription_stats(request: Request):
    """Get aggregate subscription statistics (public endpoint)"""
    db = RedisDB(request.app.state.redis)
    
    # Get all usernames
    all_usernames = await db.redis.smembers("users")
    
    total_active_subscriptions = 0
    total_subscribers = 0
    total_daily_airdrop_pool = 0.0
    tier_breakdown = {}
    
    for username in all_usernames:
        subscription = await db.get_subscription(username)
        if subscription and subscription.is_active:
            # Check if subscription is actually active (not expired)
            end_date = datetime.fromisoformat(subscription.end_date)
            if end_date >= datetime.utcnow():
                total_active_subscriptions += 1
                total_subscribers += 1
                
                # Get tier to add daily airdrop to pool
                tier = await db.get_subscription_tier(subscription.tier_id)
                if tier:
                    total_daily_airdrop_pool += tier.daily_airdrop_amount
                
                # Count by tier
                tier_id = subscription.tier_id
                if tier_id not in tier_breakdown:
                    tier_name = tier.name if tier else tier_id
                    tier_breakdown[tier_id] = {
                        "name": tier_name,
                        "count": 0
                    }
                tier_breakdown[tier_id]["count"] += 1
    
    # Get total public subscription purchases (people who bought but haven't registered yet)
    all_purchases_keys = await db.redis.keys("public_subscription:*")
    pending_purchases = 0
    for key in all_purchases_keys:
        purchase_data = await db.redis.hgetall(key)
        if purchase_data and not purchase_data.get("used"):
            payment_status = purchase_data.get("payment_status", "")
            if payment_status in ["finished", "paid", "confirmed"]:
                pending_purchases += 1
    
    return {
        "total_active_subscriptions": total_active_subscriptions,
        "total_subscribers": total_subscribers,
        "total_daily_airdrop_pool": total_daily_airdrop_pool,
        "pending_purchases": pending_purchases,
        "tier_breakdown": list(tier_breakdown.values())
    }

@router.post("/public/verify-payment")
async def verify_payment_status(
    payment_id: str,
    request: Request
):
    """Manually verify payment status and recover subscription token (webhook failure recovery)"""
    db = RedisDB(request.app.state.redis)
    
    # STEP 1: Try to find purchase locally first (more efficient)
    purchase = await db.get_public_subscription_purchase_by_any_id(payment_id)
    
    # If found locally and already verified/paid, return immediately
    if purchase:
        if purchase.used:
            raise HTTPException(
                status_code=400, 
                detail=f"This subscription has already been used by {purchase.used_by}"
            )
        if purchase.payment_status in ["finished", "paid", "confirmed"]:
            return {
                "verified": True,
                "token": purchase.token,
                "tier_name": purchase.tier_name,
                "duration_days": purchase.duration_days,
                "payment_status": purchase.payment_status,
                "message": "Payment verified! Use your token to register.",
                "register_url": f"/auth/register?token={purchase.token}"
            }
    
    # STEP 2: Query NowPayments API first to get payment details
    if not NOWPAYMENTS_API_KEY:
        raise HTTPException(status_code=500, detail="NowPayments API not configured")
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Try to get payment info from NowPayments
            # First try as payment_id (the transaction number from email like 4936225831)
            invoice_data = None
            
            # Try payment endpoint first (for transaction numbers)
            try:
                response = await client.get(
                    f"{NOWPAYMENTS_API_URL}/payment/{payment_id}",
                    headers={"x-api-key": NOWPAYMENTS_API_KEY}
                )
                if response.status_code == 200:
                    invoice_data = response.json()
            except Exception:
                pass
            
            # If payment endpoint failed, try invoice endpoint (for invoice IDs)
            if not invoice_data:
                try:
                    response = await client.get(
                        f"{NOWPAYMENTS_API_URL}/invoice/{payment_id}",
                        headers={"x-api-key": NOWPAYMENTS_API_KEY}
                    )
                    if response.status_code == 200:
                        invoice_data = response.json()
                except Exception:
                    pass
            
            if not invoice_data:
                raise HTTPException(
                    status_code=404,
                    detail="Payment not found in NowPayments. Please verify your Payment ID (transaction number from email)."
                )
            
            nowpayments_invoice_id = str(invoice_data.get("invoice_id", invoice_data.get("id", "")))
            order_id = str(invoice_data.get("order_id", ""))
            payment_status = invoice_data.get("payment_status", "").lower()
            
            # CASE A: Try to find public purchase record (for new user registration)
            purchase = None
            
            # First try by invoice_id
            if nowpayments_invoice_id:
                purchase = await db.get_public_subscription_purchase_by_invoice(nowpayments_invoice_id)
            
            # If not found and we have order_id, search by that
            if not purchase and order_id:
                purchase = await db.get_public_subscription_purchase_by_invoice(order_id)
            
            # If still not found, search all purchases
            if not purchase:
                all_purchases = await db.redis.smembers("public_subscription_purchases")
                for token in all_purchases:
                    temp_purchase = await db.get_public_subscription_purchase(token)
                    if temp_purchase and (
                        temp_purchase.invoice_id == order_id or 
                        temp_purchase.invoice_id == nowpayments_invoice_id
                    ):
                        purchase = temp_purchase
                        break
            
            # CASE B: Try to find authenticated user invoice (for logged-in users)
            invoice = None
            if not purchase and order_id:
                invoice = await db.get_invoice(order_id)
            
            # Also check by scanning all invoices
            if not invoice:
                all_invoices = await db.redis.smembers("invoices")
                for inv_id in all_invoices:
                    inv_data = await db.redis.hgetall(f"invoice:{inv_id}")
                    if inv_data and inv_data.get("id") == order_id:
                        # Reconstruct invoice object
                        from models import Invoice
                        invoice = Invoice(**{
                            k: v for k, v in inv_data.items()
                            if k in Invoice.__annotations__
                        })
                        break
            
            # If we found an authenticated invoice, activate the subscription
            if invoice:
                if payment_status not in ["finished", "confirmed", "sending", "sent"]:
                    return {
                        "verified": False,
                        "payment_status": payment_status,
                        "message": f"Payment status: {payment_status}. Please complete your payment first."
                    }
                
                # Payment is confirmed, activate subscription
                tier = await db.get_subscription_tier(invoice.tier_id)
                if not tier:
                    raise HTTPException(status_code=404, detail="Subscription tier not found")
                
                # Update invoice status
                invoice.payment_status = payment_status
                invoice.status = "paid"
                if not invoice.paid_at:
                    invoice.paid_at = datetime.utcnow().isoformat()
                invoice.nowpayments_payment_id = str(invoice_data.get("payment_id", ""))
                await db.update_invoice(invoice)
                
                # Check if user already has subscription
                existing_subscription = await db.get_subscription(invoice.username)
                
                if existing_subscription and existing_subscription.is_active:
                    # Extend existing subscription
                    current_end = datetime.fromisoformat(existing_subscription.end_date)
                    if current_end < datetime.utcnow():
                        new_expiry = datetime.utcnow() + timedelta(days=tier.duration_days)
                    else:
                        new_expiry = current_end + timedelta(days=tier.duration_days)
                    
                    # Retrieve and decode wallet_address if provided during invoice creation
                    wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice.id}")
                    if wallet_address_bytes:
                        wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
                        if wallet_address:
                            existing_subscription.wallet_address = wallet_address
                        # Clear the Redis key after use
                        await request.app.state.redis.delete(f"invoice_wallet:{invoice.id}")
                    
                    existing_subscription.end_date = new_expiry.isoformat()
                    existing_subscription.tier_name = tier.name
                    existing_subscription.tier_id = tier.id
                    await db.update_subscription(existing_subscription)
                    
                    # Send activation email (don't fail if email fails)
                    try:
                        user = await db.get_user(invoice.username)
                        if user and user.email:
                            from utils.email_sender import email_sender
                            await email_sender.send_subscription_activated(
                                to_email=user.email,
                                username=user.username,
                                tier_name=tier.name,
                                duration_days=tier.duration_days,
                                boost_percentage=tier.points_boost_percentage,
                                node_limit=str(tier.max_nodes),
                                airdrop_amount=tier.daily_airdrop_amount,
                                expires_at=new_expiry.strftime('%B %d, %Y'),
                                dashboard_url="https://your-domain.com/dashboard"
                            )
                    except Exception as e:
                        print(f"Failed to send activation email to {invoice.username}: {str(e)}")
                    
                    return {
                        "verified": True,
                        "activated": True,
                        "username": invoice.username,
                        "tier_name": tier.name,
                        "extended_until": new_expiry.isoformat(),
                        "message": f"Subscription activated! Extended until {new_expiry.strftime('%Y-%m-%d')}"
                    }
                else:
                    # Create new subscription
                    expiry_date = datetime.utcnow() + timedelta(days=tier.duration_days)
                    
                    # Retrieve and decode wallet_address if provided during invoice creation
                    wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice.id}")
                    wallet_address = None
                    if wallet_address_bytes:
                        wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
                        # Clear the Redis key after use
                        await request.app.state.redis.delete(f"invoice_wallet:{invoice.id}")
                    
                    new_subscription = Subscription(
                        id=str(uuid.uuid4()),
                        username=invoice.username,
                        tier_id=tier.id,
                        tier_name=tier.name,
                        start_date=datetime.utcnow().isoformat(),
                        end_date=expiry_date.isoformat(),
                        is_active=True,
                        invoice_id=invoice.id,
                        wallet_address=wallet_address,
                        created_at=datetime.utcnow().isoformat()
                    )
                    await db.create_subscription(new_subscription)
                    
                    # Auto-provision managed VPS node if conditions are met
                    vps_provisioned = False
                    vps_provision_error = None
                    if wallet_address and tier.managed_nodes_limit > 0:
                        try:
                            # Check if user hasn't reached managed node limit
                            existing_managed_nodes = await db.get_user_managed_nodes(invoice.username)
                            if len(existing_managed_nodes) < tier.managed_nodes_limit:
                                # Check if custom image is configured
                                from utils.cloud_init_template import get_custom_image_id, generate_cloud_init_script, get_api_url
                                from utils.provider_factory import get_provider_client
                                from models import ManagedNode, ManagedNodeStatus
                                
                                # Get default provider from admin settings
                                default_provider = await request.app.state.redis.get("admin:default_provider")
                                if default_provider:
                                    default_provider = default_provider.decode('utf-8') if isinstance(default_provider, bytes) else default_provider
                                else:
                                    default_provider = "contabo"
                                
                                # Get custom image (only required for Contabo)
                                custom_image_id = await get_custom_image_id(db)
                                if custom_image_id or default_provider in ["cloudblast", "digitalocean"]:
                                    managed_node_id = str(uuid.uuid4())
                                    
                                    # Get managed node settings for provider-specific configurations
                                    settings = await db.get_managed_node_settings()
                                    
                                    # Use provider-specific default product IDs and regions
                                    if default_provider == "cloudblast":
                                        product_id = "20"  # Cloudblast VMA21 plan
                                        region = "1"  # Amsterdam
                                    elif default_provider == "digitalocean":
                                        product_id = settings.get("digitalocean_product_id", "s-1vcpu-2gb")  # Configured in settings
                                        region = "ams3"  # Amsterdam datacenter
                                    else:
                                        product_id = tier.default_product_id or "V91"  # Contabo
                                        region = "EU"  # Contabo Europe region
                                    
                                    cloud_init_script = generate_cloud_init_script(
                                        username=invoice.username,
                                        tier=tier.name,
                                        instance_id="",
                                        user_id=invoice.username,
                                        managed_node_id=managed_node_id,
                                        api_url=get_api_url()
                                    )
                                    
                                    # Prepare SSH setup params (only for Cloudblast - DigitalOcean requires SSH keys which we'll add later)
                                    ssh_setup_enabled = (default_provider == "cloudblast")
                                    ssh_params = None
                                    
                                    if ssh_setup_enabled:
                                        ssh_params = {
                                            "username": invoice.username,
                                            "tier": tier.name,
                                            "user_id": invoice.username,
                                            "managed_node_id": managed_node_id,
                                            "api_url": get_api_url()
                                        }
                                    
                                    provider = get_provider_client(default_provider)
                                    
                                    # Use empty image_id for Cloudblast (auto-selects Ubuntu), ubuntu-22-04-x64 for DigitalOcean, Contabo uses custom_image_id
                                    if default_provider == "cloudblast":
                                        provider_image_id = ""
                                    elif default_provider == "digitalocean":
                                        provider_image_id = "ubuntu-22-04-x64"
                                    else:
                                        provider_image_id = custom_image_id
                                    
                                    response = await provider.create_instance(
                                        hostname=f"INOP-{invoice.username}-{tier.name}",
                                        image_id=provider_image_id,
                                        product_id=product_id,
                                        region=region,
                                        user_data=cloud_init_script,
                                        setup_via_ssh=ssh_setup_enabled,
                                        ssh_setup_params=ssh_params
                                    )
                                    
                                    # Handle different response formats
                                    if default_provider in ["cloudblast", "digitalocean"]:
                                        instance_id = response.get("instance_id")
                                        ip_address = response.get("ip_address")
                                    else:
                                        # Contabo format
                                        data = response.get("data", [])
                                        if data and len(data) > 0:
                                            instance_data = data[0]
                                            instance_id = str(instance_data.get("instanceId"))
                                            ip_address = None
                                        else:
                                            instance_id = None
                                            ip_address = None
                                    
                                    if instance_id:
                                        # Create managed node record with wallet address
                                        managed_node = ManagedNode(
                                            id=managed_node_id,
                                            username=invoice.username,
                                            subscription_id=new_subscription.id,
                                            instance_id=instance_id,
                                            ip_address=ip_address,
                                            tier=tier.name,
                                            provider=default_provider,
                                            wallet_address=wallet_address,  # Use wallet from subscription
                                            status=ManagedNodeStatus.PROVISIONING,
                                            created_at=datetime.utcnow().isoformat(),
                                            expires_at=expiry_date.isoformat(),
                                            product_id=product_id
                                        )
                                        await db.create_managed_node(managed_node)
                                        
                                        # Register P2P node immediately if we have IP address and wallet
                                        if ip_address and wallet_address:
                                            try:
                                                from models import Node
                                                node_id = str(uuid.uuid4())
                                                node = Node(
                                                    id=node_id,
                                                    operator_username=invoice.username,
                                                    node_name=f"Managed-{invoice.username}-{tier.name}",
                                                    p2p_host=ip_address,
                                                    p2p_port=17333,
                                                    wallet_address=wallet_address,  # Use wallet from subscription
                                                    created_at=datetime.utcnow().isoformat(),
                                                    is_active=True,
                                                    flagged=False,
                                                    flagged_reason=None
                                                )
                                                await db.create_node(node)
                                                
                                                # Link node to managed node
                                                managed_node.node_id = node_id
                                                await db.update_managed_node(managed_node)
                                                
                                                print(f"✅ P2P node registered immediately during subscription: {node_id} ({ip_address}) wallet={wallet_address[:10]}...")
                                            except Exception as e:
                                                print(f"⚠️ Failed to register P2P node immediately: {e}")
                                        
                                        vps_provisioned = True
                                        print(f"✅ Auto-provisioned managed VPS for {invoice.username} via {default_provider} (instance: {instance_id})")
                        except Exception as e:
                            vps_provision_error = str(e)
                            print(f"⚠️ Failed to auto-provision VPS for {invoice.username}: {e}")
                    
                    # Send activation email (don't fail if email fails)
                    try:
                        user = await db.get_user(invoice.username)
                        if user and user.email:
                            from utils.email_sender import email_sender
                            await email_sender.send_subscription_activated(
                                to_email=user.email,
                                username=user.username,
                                tier_name=tier.name,
                                duration_days=tier.duration_days,
                                boost_percentage=tier.points_boost_percentage,
                                node_limit=str(tier.max_nodes),
                                airdrop_amount=tier.daily_airdrop_amount,
                                expires_at=expiry_date.strftime('%B %d, %Y'),
                                dashboard_url="https://your-domain.com/dashboard"
                            )
                    except Exception as e:
                        print(f"Failed to send activation email to {invoice.username}: {str(e)}")
                    
                    response_data = {
                        "verified": True,
                        "activated": True,
                        "username": invoice.username,
                        "tier_name": tier.name,
                        "expires_at": new_subscription.end_date,
                        "message": f"Subscription activated for {tier.duration_days} days!"
                    }
                    
                    if vps_provisioned:
                        response_data["vps_provisioned"] = True
                        response_data["message"] += " Your managed VPS node is being provisioned and will be ready in 5-10 minutes."
                    elif vps_provision_error:
                        response_data["vps_provisioned"] = False
                        response_data["vps_error"] = vps_provision_error
                    
                    return response_data
            
            # Neither public purchase nor authenticated invoice found
            if not purchase:
                raise HTTPException(
                    status_code=404,
                    detail="Payment not found in our system. This may be a payment for a different service, or it hasn't been recorded yet."
                )
            
            # If already used, return error
            if purchase.used:
                raise HTTPException(
                    status_code=400, 
                    detail=f"This subscription has already been used by {purchase.used_by}"
                )
            
            # Update purchase with payment_id and order_id from NowPayments
            if invoice_data.get("payment_id"):
                purchase.payment_id = str(invoice_data["payment_id"])
            if invoice_data.get("order_id"):
                purchase.order_id = str(invoice_data["order_id"])
            
            # Update purchase status if paid
            if payment_status in ["finished", "paid", "confirmed"]:
                purchase.payment_status = payment_status
                await db.update_public_subscription_purchase(purchase)
                
                return {
                    "verified": True,
                    "token": purchase.token,
                    "tier_name": purchase.tier_name,
                    "duration_days": purchase.duration_days,
                    "payment_status": payment_status,
                    "message": "Payment verified! Use your token to register.",
                    "register_url": f"/auth/register?token={purchase.token}"
                }
            else:
                # Update purchase with new IDs even if not paid
                await db.update_public_subscription_purchase(purchase)
                
                return {
                    "verified": False,
                    "payment_status": payment_status,
                    "message": f"Payment status: {payment_status}. Please complete your payment first.",
                    "invoice_url": invoice_data.get("invoice_url")
                }
    
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Payment verification timed out. Please try again.")
    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"Network error: {str(e)}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")

class PublicPurchaseRequest(BaseModel):
    email: str

@router.post("/public/purchase")
async def create_public_subscription_purchase(
    tier_id: str,
    currency: str,
    request: Request,
    purchase_request: Optional[PublicPurchaseRequest] = None
):
    """Create a public subscription purchase (no auth required) - returns token for registration"""
    db = RedisDB(request.app.state.redis)
    
    # Extract email if provided
    email = purchase_request.email if purchase_request else None
    
    # Get tier
    tier = await db.get_subscription_tier(tier_id)
    if not tier or not tier.is_active:
        raise HTTPException(status_code=404, detail="Subscription tier not found or inactive")
    
    # Generate unique token and invoice ID
    token = generate_subscription_token()
    # Ensure token is unique
    while await db.get_public_subscription_purchase(token):
        token = generate_subscription_token()
    
    invoice_id = f"PUB-{str(uuid.uuid4())[:8]}"
    
    # Create public subscription purchase record
    purchase = PublicSubscriptionPurchase(
        token=token,
        invoice_id=invoice_id,
        tier_id=tier.id,
        tier_name=tier.name,
        duration_days=tier.duration_days,
        payment_status="pending",
        created_at=datetime.utcnow().isoformat(),
        used=False,
        email=email
    )
    
    await db.create_public_subscription_purchase(purchase)
    
    # Create NowPayments invoice
    try:
        nowpayments_response = await create_nowpayments_invoice(
            invoice_id=invoice_id,
            tier_name=tier.name,
            tier_price=tier.price_usd,
            tier_days=tier.duration_days,
            currency=currency
        )
        
        # Update purchase with NowPayments IDs
        nowpayments_invoice_id = str(nowpayments_response.get("id", ""))
        nowpayments_order_id = str(nowpayments_response.get("order_id", ""))
        nowpayments_payment_id = str(nowpayments_response.get("payment_id", ""))
        
        if nowpayments_invoice_id:
            purchase.invoice_id = nowpayments_invoice_id
        if nowpayments_order_id:
            purchase.order_id = nowpayments_order_id
        if nowpayments_payment_id:
            purchase.payment_id = nowpayments_payment_id
        
        # Update the purchase with NowPayments IDs
        await db.update_public_subscription_purchase(purchase)
        
        # Send invoice email if email was provided (don't fail if email fails)
        if email:
            try:
                from utils.email_sender import email_sender
                recovery_url = f"https://{REPLIT_DEV_DOMAIN}/recover-purchase"
                await email_sender.send_subscription_invoice(
                    to_email=email,
                    tier_name=tier.name,
                    duration_days=tier.duration_days,
                    price_usd=tier.price_usd,
                    boost_percentage=tier.points_boost_percentage,
                    airdrop_amount=tier.daily_airdrop_amount,
                    node_limit=f"{tier.max_nodes} Nodes",
                    order_id=nowpayments_order_id or invoice_id,
                    invoice_id=nowpayments_invoice_id or invoice_id,
                    payment_url=nowpayments_response.get("invoice_url", ""),
                    recovery_url=recovery_url
                )
            except Exception as e:
                print(f"Failed to send invoice email to {email}: {str(e)}")
        
        return {
            "token": token,
            "invoice_id": nowpayments_invoice_id or invoice_id,
            "tier_name": tier.name,
            "duration_days": tier.duration_days,
            "price_usd": tier.price_usd,
            "payment_url": nowpayments_response.get("invoice_url"),
            "pay_address": nowpayments_response.get("pay_address"),
            "pay_amount": nowpayments_response.get("pay_amount"),
            "pay_currency": nowpayments_response.get("used_currency", currency),
            "message": "Subscription purchase created. Complete payment and use the token to register."
        }
    except Exception as e:
        # Delete the purchase if payment creation fails
        # await db.delete_public_subscription_purchase(token)  # We could add this method
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create payment: {str(e)}"
        )

# Admin Endpoints - Subscription Tier Management

@router.post("/admin/tiers")
async def create_tier(
    tier_data: SubscriptionTierCreate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Create a new subscription tier (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    tier = SubscriptionTier(
        id=str(uuid.uuid4()),
        name=tier_data.name,
        duration_days=tier_data.duration_days,
        price_usd=tier_data.price_usd,
        points_boost_percentage=tier_data.points_boost_percentage,
        daily_airdrop_amount=tier_data.daily_airdrop_amount,
        max_nodes=tier_data.max_nodes,
        managed_nodes_limit=tier_data.managed_nodes_limit,
        default_product_id=tier_data.default_product_id,
        is_active=True,
        created_at=datetime.utcnow().isoformat(),
        benefits=tier_data.benefits
    )
    
    await db.create_subscription_tier(tier)
    return {"message": "Subscription tier created", "tier": tier}

@router.get("/admin/tiers")
async def get_all_tiers(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all subscription tiers (admin/moderator)"""
    db = RedisDB(request.app.state.redis)
    tiers = await db.get_all_subscription_tiers()
    return {"tiers": tiers}

@router.put("/admin/tiers/{tier_id}")
async def update_tier(
    tier_id: str,
    tier_data: SubscriptionTierCreate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Update a subscription tier (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    existing_tier = await db.get_subscription_tier(tier_id)
    if not existing_tier:
        raise HTTPException(status_code=404, detail="Tier not found")
    
    updated_tier = SubscriptionTier(
        id=tier_id,
        name=tier_data.name,
        duration_days=tier_data.duration_days,
        price_usd=tier_data.price_usd,
        points_boost_percentage=tier_data.points_boost_percentage,
        daily_airdrop_amount=tier_data.daily_airdrop_amount,
        max_nodes=tier_data.max_nodes,
        managed_nodes_limit=tier_data.managed_nodes_limit,
        default_product_id=tier_data.default_product_id,
        is_active=existing_tier.is_active,
        created_at=existing_tier.created_at,
        benefits=tier_data.benefits
    )
    
    await db.update_subscription_tier(updated_tier)
    return {"message": "Tier updated", "tier": updated_tier}

@router.delete("/admin/tiers/{tier_id}")
async def delete_tier(
    tier_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Delete a subscription tier (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    existing_tier = await db.get_subscription_tier(tier_id)
    if not existing_tier:
        raise HTTPException(status_code=404, detail="Tier not found")
    
    await db.delete_subscription_tier(tier_id)
    return {"message": "Tier deleted"}

@router.get("/admin/all-subscriptions")
async def get_all_subscriptions(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all subscriptions with details (admin/moderator)"""
    db = RedisDB(request.app.state.redis)
    
    # Get all subscriptions
    all_subs = await db.get_all_subscriptions()
    
    # Enrich with tier details
    enriched_subs = []
    for sub in all_subs:
        tier = await db.get_subscription_tier(sub.tier_id)
        sub_dict = {
            "id": sub.id,
            "username": sub.username,
            "tier_id": sub.tier_id,
            "tier_name": sub.tier_name,
            "start_date": sub.start_date,
            "end_date": sub.end_date,
            "is_active": sub.is_active,
            "wallet_address": sub.wallet_address,
            "created_at": sub.created_at,
            "managed_nodes_limit": tier.managed_nodes_limit if tier else 0,
        }
        enriched_subs.append(sub_dict)
    
    return {"subscriptions": enriched_subs}

@router.get("/admin/invoices")
async def get_all_invoices(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all invoices (admin/moderator)"""
    db = RedisDB(request.app.state.redis)
    invoices = await db.get_all_invoices()
    return {"invoices": invoices}

@router.post("/admin/invoices/{invoice_id}/mark-paid")
async def mark_invoice_paid(
    invoice_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Mark an invoice as paid and activate subscription (admin/moderator)"""
    db = RedisDB(request.app.state.redis)
    
    invoice = await db.get_invoice(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if invoice.payment_status == "paid":
        raise HTTPException(status_code=400, detail="Invoice already marked as paid")
    
    # Mark invoice as paid
    await db.mark_invoice_paid(invoice_id, current_user["username"])
    
    # Get tier info
    tier = await db.get_subscription_tier(invoice.tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Subscription tier not found")
    
    # Create/update subscription
    start_date = datetime.utcnow()
    end_date = start_date + timedelta(days=tier.duration_days)
    
    # Retrieve and decode wallet_address if provided during invoice creation
    wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice_id}")
    wallet_address = None
    if wallet_address_bytes:
        wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
        # Clear the Redis key after use
        await request.app.state.redis.delete(f"invoice_wallet:{invoice_id}")
    
    subscription = Subscription(
        id=str(uuid.uuid4()),
        username=invoice.username,
        tier_id=tier.id,
        tier_name=tier.name,
        start_date=start_date.isoformat(),
        end_date=end_date.isoformat(),
        is_active=True,
        invoice_id=invoice_id,
        wallet_address=wallet_address,
        created_at=datetime.utcnow().isoformat()
    )
    
    await db.create_subscription(subscription)
    
    return {
        "message": "Invoice marked as paid and subscription activated",
        "subscription": subscription
    }

@router.post("/admin/invoices/{invoice_id}/generate-payment-link")
async def generate_payment_link(
    invoice_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Generate/regenerate NowPayments payment link for an invoice (admin backfill)"""
    db = RedisDB(request.app.state.redis)
    
    # Get invoice
    invoice = await db.get_invoice(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Check if already paid
    if invoice.payment_status == "paid":
        raise HTTPException(status_code=400, detail="Cannot generate payment link for paid invoice")
    
    # Get tier info
    tier = await db.get_subscription_tier(invoice.tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Subscription tier not found")
    
    # Generate NowPayments invoice
    try:
        nowpayments_data = await create_nowpayments_invoice(
            invoice_id=invoice_id,
            tier_name=tier.name,
            tier_price=tier.price_usd,
            tier_days=tier.duration_days,
            currency=invoice.currency if invoice.currency else "usdtbsc"
        )
        
        # Update invoice with payment link
        invoice.nowpayments_invoice_id = nowpayments_data.get("id")
        invoice.nowpayments_invoice_url = nowpayments_data.get("invoice_url")
        invoice.pay_address = nowpayments_data.get("pay_address")
        invoice.pay_amount = nowpayments_data.get("pay_amount")
        
        # Update currency if fallback was used
        if nowpayments_data.get("used_currency"):
            invoice.currency = nowpayments_data["used_currency"]
        
        await db.update_invoice_payment_data(invoice)
        
        return {
            "message": "Payment link generated successfully",
            "invoice": invoice
        }
        
    except HTTPException as e:
        print(f"HTTPException in generate_payment_link: {e.detail}")
        raise e
    except Exception as e:
        import traceback
        print(f"Exception in generate_payment_link: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to generate payment link: {str(e)}")

# User Endpoints - Subscription Management

@router.get("/tiers")
async def get_active_tiers(request: Request):
    """Get all active subscription tiers"""
    db = RedisDB(request.app.state.redis)
    all_tiers = await db.get_all_subscription_tiers()
    active_tiers = [tier for tier in all_tiers if tier.is_active]
    return {"tiers": active_tiers}

@router.get("/my-subscription")
async def get_my_subscription(
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Get current user's active subscription"""
    db = RedisDB(request.app.state.redis)
    subscription = await db.get_subscription(current_user["username"])
    
    # Check if subscription is expired
    if subscription and subscription.is_active:
        end_date = datetime.fromisoformat(subscription.end_date)
        if end_date < datetime.utcnow():
            await db.deactivate_subscription(current_user["username"])
            subscription.is_active = False
    
    # Enrich subscription with tier data
    subscription_dict = None
    if subscription:
        tier = await db.get_subscription_tier(subscription.tier_id)
        subscription_dict = subscription.model_dump()
        if tier:
            subscription_dict['daily_airdrop_amount'] = tier.daily_airdrop_amount
            subscription_dict['points_boost_percentage'] = tier.points_boost_percentage
    
    return {"subscription": subscription_dict}

@router.get("/admin/user/{username}/subscription")
async def get_user_subscription_admin(
    username: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get subscription for any user (admin/moderator only)"""
    db = RedisDB(request.app.state.redis)
    subscription = await db.get_subscription(username)
    
    # Check if subscription is expired
    if subscription and subscription.is_active:
        end_date = datetime.fromisoformat(subscription.end_date)
        if end_date < datetime.utcnow():
            await db.deactivate_subscription(username)
            subscription.is_active = False
    
    return {"subscription": subscription}

@router.get("/my-invoices")
async def get_my_invoices(
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Get current user's invoices"""
    db = RedisDB(request.app.state.redis)
    invoices = await db.get_user_invoices(current_user["username"])
    return {"invoices": invoices}

@router.post("/create-invoice")
async def create_invoice(
    invoice_data: InvoiceCreate,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Create a cryptocurrency payment invoice via NowPayments"""
    db = RedisDB(request.app.state.redis)
    
    # Get tier
    tier = await db.get_subscription_tier(invoice_data.tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Subscription tier not found")
    
    if not tier.is_active:
        raise HTTPException(status_code=400, detail="Subscription tier is not active")
    
    # Create invoice in database
    invoice_id = str(uuid.uuid4())
    
    # Store wallet_address for managed node auto-registration (if provided)
    if invoice_data.wallet_address:
        await request.app.state.redis.set(
            f"invoice_wallet:{invoice_id}",
            invoice_data.wallet_address,
            ex=86400 * 30  # 30 days expiry
        )
    invoice = Invoice(
        id=invoice_id,
        username=current_user["username"],
        tier_id=tier.id,
        tier_name=tier.name,
        amount_usd=tier.price_usd,
        currency=invoice_data.currency,
        payment_status="pending",
        created_at=datetime.utcnow().isoformat()
    )
    
    # Create NowPayments invoice (with proper error handling and fallback)
    try:
        nowpayments_data = await create_nowpayments_invoice(
            invoice_id=invoice_id,
            tier_name=tier.name,
            tier_price=tier.price_usd,
            tier_days=tier.duration_days,
            currency=invoice_data.currency
        )
        
        invoice.nowpayments_invoice_id = nowpayments_data.get("id")
        invoice.nowpayments_invoice_url = nowpayments_data.get("invoice_url")
        invoice.pay_address = nowpayments_data.get("pay_address")
        invoice.pay_amount = nowpayments_data.get("pay_amount")
        
        # Store the actual currency used (may be different due to fallback)
        if nowpayments_data.get("used_currency"):
            invoice.currency = nowpayments_data["used_currency"]
        
    except HTTPException as e:
        # Return error to user if NowPayments fails
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create payment invoice: {str(e)}")
    
    await db.create_invoice(invoice)
    return {"message": "Invoice created successfully", "invoice": invoice}

@router.post("/claim-airdrop")
async def claim_daily_airdrop(
    claim_request: AirdropClaimRequest,
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Claim daily airdrop with wallet address and 2FA verification (subscribers only)"""
    db = RedisDB(request.app.state.redis)
    
    # Get user to check 2FA status
    user = await db.get_user(current_user["username"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Require 2FA to be enabled
    if not user.two_factor_enabled:
        raise HTTPException(status_code=403, detail="2FA must be enabled before claiming airdrops. Please enable 2FA in your settings.")
    
    # Verify 2FA code
    import pyotp
    totp = pyotp.TOTP(user.two_factor_secret)
    if not totp.verify(claim_request.totp_code, valid_window=1):
        raise HTTPException(status_code=400, detail="Invalid 2FA code")
    
    # Check if user has active subscription
    subscription = await db.get_subscription(current_user["username"])
    if not subscription or not subscription.is_active:
        raise HTTPException(status_code=403, detail="Active subscription required")
    
    # Check if subscription is expired
    end_date = datetime.fromisoformat(subscription.end_date)
    if end_date < datetime.utcnow():
        await db.deactivate_subscription(current_user["username"])
        raise HTTPException(status_code=403, detail="Subscription expired")
    
    # Get tier to check airdrop amount
    tier = await db.get_subscription_tier(subscription.tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Subscription tier not found")
    
    # Check if already claimed today
    today = datetime.utcnow().date().isoformat()
    existing_claim = await db.get_daily_airdrop(current_user["username"], today)
    if existing_claim:
        raise HTTPException(status_code=400, detail="Already claimed today")
    
    # Create airdrop claim
    airdrop = DailyAirdrop(
        username=current_user["username"],
        claim_date=today,
        amount=tier.daily_airdrop_amount,
        claimed_at=datetime.utcnow().isoformat(),
        wallet_address=claim_request.wallet_address,
        tier_name=tier.name
    )
    
    await db.create_daily_airdrop(airdrop)
    
    # Add airdrop amount to user's IGP (we'll add this to their operator IGP)
    # For now, we'll add it to all their nodes proportionally
    nodes = await db.get_operator_nodes(current_user["username"])
    if nodes:
        points_per_node = tier.daily_airdrop_amount / len(nodes)
        for node in nodes:
            await db.add_cycle_points(
                node.id,
                current_user["username"],
                points_per_node,
                0.0,
                0.0
            )
    
    return {
        "message": "Daily airdrop claimed successfully",
        "amount": tier.daily_airdrop_amount,
        "airdrop": airdrop
    }

@router.get("/admin/airdrops")
async def get_all_airdrops(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all pending airdrops (admin/moderator)"""
    db = RedisDB(request.app.state.redis)
    airdrops = await db.get_all_daily_airdrops()
    return {"airdrops": airdrops}

@router.get("/admin/airdrops/export")
async def export_airdrops(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Export all airdrops to CSV (admin only)"""
    from fastapi.responses import StreamingResponse
    import io
    import csv
    
    db = RedisDB(request.app.state.redis)
    airdrops = await db.get_all_daily_airdrops()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Username",
        "Wallet Address",
        "Tier",
        "Amount",
        "Claim Date",
        "Claimed At"
    ])
    
    for airdrop in airdrops:
        writer.writerow([
            airdrop.username,
            airdrop.wallet_address,
            airdrop.tier_name,
            round(airdrop.amount, 8),
            airdrop.claim_date,
            airdrop.claimed_at
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=airdrops_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
        }
    )

@router.post("/admin/airdrops/clear")
async def clear_paid_airdrops(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Clear all airdrop claims after payment distribution (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    airdrops = await db.get_all_daily_airdrops()
    count = len(airdrops)
    
    await db.clear_all_daily_airdrops()
    
    return {
        "message": f"Cleared {count} airdrop claims",
        "cleared_count": count
    }

@router.post("/admin/airdrops/generate-psbt")
async def generate_airdrop_psbt(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Generate PSBT transaction for all pending airdrops (admin only)"""
    try:
        # Verify 2FA code
        body = await request.json()
        totp_code = body.get("totp_code")
        
        if not totp_code:
            raise HTTPException(status_code=400, detail="2FA code is required")
        
        # Verify 2FA
        from auth import verify_2fa_code
        db = RedisDB(request.app.state.redis)
        user_data = await db.get_user(current_user["username"])
        
        if not user_data or not user_data.two_factor_secret:
            raise HTTPException(status_code=400, detail="2FA is not enabled for this account")
        
        if not verify_2fa_code(user_data.two_factor_secret, totp_code, user_data.recovery_codes):
            raise HTTPException(status_code=401, detail="Invalid 2FA code")
        
        airdrops = await db.get_all_daily_airdrops()
        
        if not airdrops:
            raise HTTPException(status_code=400, detail="No pending airdrops to process")
        
        # Format airdrops as payout list for PSBT builder
        payouts = []
        for airdrop in airdrops:
            if airdrop.wallet_address and airdrop.amount > 0:
                payouts.append({
                    "username": airdrop.username,
                    "wallet_address": airdrop.wallet_address,
                    "amount": float(airdrop.amount)
                })
        
        if not payouts:
            raise HTTPException(status_code=400, detail="No valid airdrops found with wallet addresses")
        
        # Get wallet balance
        from utils.itc_rpc import itc_rpc
        wallet_balance = await itc_rpc.get_balance()
        
        # Create the transaction using wallet-funded PSBT (lightning-fast, NO RBF)
        from utils.simple_psbt_builder import simple_psbt_builder
        tx_hex, tx_info = await simple_psbt_builder.create_payout_transaction(payouts)
        
        return {
            "success": True,
            "transaction_hex": tx_hex,
            "transaction_info": tx_info,
            "payouts": payouts,
            "wallet_balance": wallet_balance
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate airdrop PSBT: {str(e)}")

@router.post("/admin/airdrops/broadcast")
async def broadcast_airdrop_transaction(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Broadcast airdrop transaction and clear paid airdrops (admin only)"""
    try:
        body = await request.json()
        transaction_hex = body.get("transaction_hex")
        
        if not transaction_hex:
            raise HTTPException(status_code=400, detail="transaction_hex is required")
        
        # Broadcast the transaction
        from utils.simple_psbt_builder import simple_psbt_builder
        txid = await simple_psbt_builder.broadcast_transaction(transaction_hex)
        
        # Get all airdrops before clearing
        db = RedisDB(request.app.state.redis)
        airdrops = await db.get_all_daily_airdrops()
        count = len(airdrops)
        
        # Calculate total ITC paid out and add to historical total
        total_itc_paid = sum(airdrop.amount for airdrop in airdrops)
        if total_itc_paid > 0:
            await db.increment_historical_itc(total_itc_paid)
        
        # Clear all airdrops after successful broadcast
        await db.clear_all_daily_airdrops()
        
        return {
            "success": True,
            "transaction_id": txid,
            "message": f"Airdrop transaction broadcasted successfully. TXID: {txid}. Cleared {count} airdrop claims. {total_itc_paid:.2f} ITC added to historical total.",
            "cleared_count": count,
            "total_itc_paid": total_itc_paid
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to broadcast airdrop transaction: {str(e)}")

@router.post("/admin/invoices/{invoice_id}/check-payment")
async def check_payment_status(
    invoice_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Check payment status with NowPayments and auto-sync invoice status"""
    db = RedisDB(request.app.state.redis)
    
    if not NOWPAYMENTS_API_KEY:
        raise HTTPException(status_code=500, detail="NowPayments API key not configured")
    
    # Get invoice
    invoice = await db.get_invoice(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if not invoice.nowpayments_invoice_id:
        raise HTTPException(status_code=400, detail="No NowPayments invoice ID found")
    
    try:
        print(f"🔐 Starting NowPayments authentication...")
        print(f"🔑 API Key: {NOWPAYMENTS_API_KEY[:15]}..." if NOWPAYMENTS_API_KEY else "❌ No API key")
        print(f"📧 Email: {NOWPAYMENTS_EMAIL}")
        print(f"🔒 Password configured: {'Yes' if NOWPAYMENTS_PASSWORD else 'No'}")
        
        # Step 1: Get JWT token from NowPayments
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Authenticate to get JWT token with email and password
            if not NOWPAYMENTS_PASSWORD:
                raise HTTPException(
                    status_code=500,
                    detail="NowPayments password not configured. Please set NOWPAYMENTS_PASSWORD environment variable."
                )
            
            print(f"📤 Sending auth request to {NOWPAYMENTS_API_URL}/auth...")
            auth_response = await client.post(
                f"{NOWPAYMENTS_API_URL}/auth",
                headers={
                    "x-api-key": NOWPAYMENTS_API_KEY,
                    "Content-Type": "application/json"
                },
                json={
                    "email": NOWPAYMENTS_EMAIL,
                    "password": NOWPAYMENTS_PASSWORD
                }
            )
            
            print(f"📥 Auth response status: {auth_response.status_code}")
            print(f"📥 Auth response: {auth_response.text[:500]}")
            
            if auth_response.status_code != 200:
                error_detail = auth_response.text
                print(f"❌ NowPayments Auth Failed!")
                raise HTTPException(
                    status_code=auth_response.status_code,
                    detail=f"NowPayments auth failed: {error_detail}"
                )
            
            auth_data = auth_response.json()
            jwt_token = auth_data.get("token")
            
            if not jwt_token:
                raise HTTPException(
                    status_code=401,
                    detail="No JWT token received from NowPayments authentication"
                )
            
            # Step 2: Query payments using JWT token with date range
            # Search for payments from yesterday + 7 days forward
            date_from = (datetime.utcnow() - timedelta(days=1)).strftime('%Y-%m-%d')
            date_to = (datetime.utcnow() + timedelta(days=7)).strftime('%Y-%m-%d')
            
            print(f"🔍 Querying payments for invoice...")
            print(f"🔍 Our invoice ID (order_id): {invoice_id}")
            print(f"🔍 NowPayments invoice ID: {invoice.nowpayments_invoice_id}")
            print(f"📅 Date range: {date_from} to {date_to}")
            print(f"🔑 Using JWT token: {jwt_token[:50]}...")
            
            payments = []
            
            # Try 1: Fetch all payments and filter by order_id (primary method)
            print(f"📍 Attempt 1: Fetching all payments and filtering by order_id={invoice_id}")
            response = await client.get(
                f"{NOWPAYMENTS_API_URL}/payment/",
                params={
                    "dateFrom": date_from,
                    "dateTo": date_to,
                    "limit": 100
                },
                headers={
                    "x-api-key": NOWPAYMENTS_API_KEY,
                    "Authorization": f"Bearer {jwt_token}"
                }
            )
            
            print(f"📥 Payment query response status: {response.status_code}")
            
            if response.status_code == 200:
                response_data = response.json()
                all_payments = response_data.get("data", [])
                print(f"📦 Found {len(all_payments)} total payments in date range")
                
                # Filter payments by order_id
                payments = [p for p in all_payments if p.get("order_id") == invoice_id]
                print(f"✓ Found {len(payments)} matching payments with order_id={invoice_id}")
                
                # Try 2: If no payments found by order_id, fallback to invoiceId query
                if not payments and invoice.nowpayments_invoice_id:
                    print(f"📍 Attempt 2: No payments found by order_id, trying invoiceId={invoice.nowpayments_invoice_id}")
                    response2 = await client.get(
                        f"{NOWPAYMENTS_API_URL}/payment/",
                        params={
                            "invoiceId": invoice.nowpayments_invoice_id,
                            "dateFrom": date_from,
                            "dateTo": date_to,
                            "limit": 100
                        },
                        headers={
                            "x-api-key": NOWPAYMENTS_API_KEY,
                            "Authorization": f"Bearer {jwt_token}"
                        }
                    )
                    
                    if response2.status_code == 200:
                        payments = response2.json().get("data", [])
                        print(f"✓ Found {len(payments)} payments by invoiceId")
                
                # Try 3: Check invoice status directly (without date filters)
                if not payments and invoice.nowpayments_invoice_id:
                    print(f"📍 Attempt 3: Checking invoice status directly via GET /invoice/{invoice.nowpayments_invoice_id}")
                    response3 = await client.get(
                        f"{NOWPAYMENTS_API_URL}/invoice/{invoice.nowpayments_invoice_id}",
                        headers={
                            "x-api-key": NOWPAYMENTS_API_KEY
                        }
                    )
                    
                    print(f"📥 Invoice status response: {response3.status_code}")
                    if response3.status_code == 200:
                        invoice_data = response3.json()
                        print(f"📦 Invoice data: {invoice_data}")
                        
                        # Extract payment info from invoice data
                        payment_status = invoice_data.get("payment_status") or invoice_data.get("invoice_status")
                        if payment_status:
                            # Create a synthetic payment object from invoice data
                            payments = [{
                                "payment_status": payment_status,
                                "payment_id": invoice_data.get("id"),
                                "order_id": invoice_data.get("order_id"),
                                "pay_amount": invoice_data.get("pay_amount"),
                                "pay_currency": invoice_data.get("pay_currency")
                            }]
                            print(f"✓ Created payment from invoice data with status: {payment_status}")
                
                if not payments:
                    raise HTTPException(
                        status_code=404,
                        detail="No payments found for this invoice. Payment may not have been initiated yet."
                    )
                
                # Get the most recent payment
                payment_data = payments[0] if isinstance(payments, list) else response_data
                payment_status = payment_data.get("payment_status")
                
                # Update invoice with latest status
                invoice.payment_status = payment_status
                invoice.nowpayments_payment_id = payment_data.get("payment_id")
                
                # If payment is confirmed, activate subscription
                if payment_status in ["finished", "confirmed", "sending", "sent"]:
                    # Mark invoice as paid
                    invoice.status = "paid"
                    if not invoice.paid_at:
                        invoice.paid_at = datetime.utcnow().isoformat()
                    await db.update_invoice(invoice)
                    
                    # Get tier and activate subscription
                    tier = await db.get_subscription_tier(invoice.tier_id)
                    if tier:
                        existing_subscription = await db.get_subscription(invoice.username)
                        
                        if existing_subscription and existing_subscription.is_active:
                            # Extend subscription
                            current_expiry = datetime.fromisoformat(existing_subscription.end_date)
                            if current_expiry > datetime.utcnow():
                                new_expiry = current_expiry + timedelta(days=tier.duration_days)
                            else:
                                new_expiry = datetime.utcnow() + timedelta(days=tier.duration_days)
                            
                            # Retrieve and decode wallet_address if provided during invoice creation
                            wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice_id}")
                            if wallet_address_bytes:
                                wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
                                if wallet_address:
                                    existing_subscription.wallet_address = wallet_address
                                # Clear the Redis key after use
                                await request.app.state.redis.delete(f"invoice_wallet:{invoice_id}")
                            
                            existing_subscription.end_date = new_expiry.isoformat()
                            existing_subscription.tier_name = tier.name
                            existing_subscription.tier_id = tier.id
                            await db.update_subscription(existing_subscription)
                        else:
                            # Create new subscription
                            # Retrieve and decode wallet_address if provided during invoice creation
                            wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice_id}")
                            wallet_address = None
                            if wallet_address_bytes:
                                wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
                                # Clear the Redis key after use
                                await request.app.state.redis.delete(f"invoice_wallet:{invoice_id}")
                            
                            new_subscription = Subscription(
                                id=str(uuid.uuid4()),
                                username=invoice.username,
                                tier_id=tier.id,
                                tier_name=tier.name,
                                start_date=datetime.utcnow().isoformat(),
                                end_date=(datetime.utcnow() + timedelta(days=tier.duration_days)).isoformat(),
                                is_active=True,
                                invoice_id=invoice_id,
                                wallet_address=wallet_address,
                                created_at=datetime.utcnow().isoformat()
                            )
                            await db.create_subscription(new_subscription)
                        
                        return {
                            "payment_status": payment_status,
                            "invoice_status": "paid",
                            "subscription_activated": True,
                            "message": f"Payment confirmed! Subscription activated for {tier.duration_days} days"
                        }
                
                elif payment_status in ["failed", "expired", "refunded", "cancelled"]:
                    # Payment failed
                    invoice.status = "failed"
                    await db.update_invoice(invoice)
                    
                    return {
                        "payment_status": payment_status,
                        "invoice_status": "failed",
                        "subscription_activated": False,
                        "message": f"Payment {payment_status}"
                    }
                
                else:
                    # Still pending
                    await db.update_invoice(invoice)
                    
                    return {
                        "payment_status": payment_status,
                        "invoice_status": invoice.status,
                        "subscription_activated": False,
                        "message": f"Payment status: {payment_status}"
                    }
            
            elif response.status_code == 401:
                # Log the actual error from NowPayments
                error_detail = response.text
                print(f"❌ NowPayments 401 Error: {error_detail}")
                raise HTTPException(
                    status_code=401,
                    detail=f"NowPayments authentication failed. Please check API key permissions: {error_detail}"
                )
            elif response.status_code == 404:
                error_detail = response.text
                print(f"❌ NowPayments 404 Error: {error_detail}")
                print(f"❌ Searched invoice ID: {invoice.nowpayments_invoice_id}")
                raise HTTPException(
                    status_code=404,
                    detail=f"No payments found for this invoice. User may not have completed payment yet, or invoice ID is incorrect. Response: {error_detail}"
                )
            else:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"NowPayments API error: {response.text}"
                )
    
    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"Failed to connect to NowPayments: {str(e)}")

@router.post("/admin/invoices/{invoice_id}/activate")
async def manually_activate_subscription(
    invoice_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Manually activate a subscription from a paid invoice (for webhook failures)"""
    db = RedisDB(request.app.state.redis)
    
    # Get invoice
    invoice = await db.get_invoice(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Get tier info
    tier = await db.get_subscription_tier(invoice.tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Tier not found")
    
    # Mark invoice as paid
    invoice.status = "paid"
    if not invoice.paid_at:
        invoice.paid_at = datetime.utcnow().isoformat()
    await db.update_invoice(invoice)
    
    # Create or update subscription
    existing_subscription = await db.get_subscription(invoice.username)
    
    if existing_subscription and existing_subscription.is_active:
        # Extend existing subscription
        current_expiry = datetime.fromisoformat(existing_subscription.end_date)
        if current_expiry > datetime.utcnow():
            new_expiry = current_expiry + timedelta(days=tier.duration_days)
        else:
            new_expiry = datetime.utcnow() + timedelta(days=tier.duration_days)
        
        # Retrieve and decode wallet_address if provided during invoice creation
        wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice.id}")
        if wallet_address_bytes:
            wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
            if wallet_address:
                existing_subscription.wallet_address = wallet_address
            # Clear the Redis key after use
            await request.app.state.redis.delete(f"invoice_wallet:{invoice.id}")
        
        existing_subscription.end_date = new_expiry.isoformat()
        existing_subscription.tier_name = tier.name
        existing_subscription.tier_id = tier.id
        await db.update_subscription(existing_subscription)
    else:
        # Create new subscription
        # Retrieve and decode wallet_address if provided during invoice creation
        wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice.id}")
        wallet_address = None
        if wallet_address_bytes:
            wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
            # Clear the Redis key after use
            await request.app.state.redis.delete(f"invoice_wallet:{invoice.id}")
        
        new_subscription = Subscription(
            id=str(uuid.uuid4()),
            username=invoice.username,
            tier_id=tier.id,
            tier_name=tier.name,
            start_date=datetime.utcnow().isoformat(),
            end_date=(datetime.utcnow() + timedelta(days=tier.duration_days)).isoformat(),
            is_active=True,
            invoice_id=invoice.id,
            wallet_address=wallet_address,
            created_at=datetime.utcnow().isoformat()
        )
        await db.create_subscription(new_subscription)
    
    return {
        "message": "Subscription activated successfully",
        "username": invoice.username,
        "tier": tier.name,
        "duration_days": tier.duration_days
    }

@router.post("/webhook/nowpayments")
async def nowpayments_webhook(request: Request):
    """
    Webhook endpoint to receive payment notifications from NowPayments
    This activates subscriptions after successful payment
    """
    db = RedisDB(request.app.state.redis)
    
    try:
        # Get webhook payload
        payload = await request.json()
        print(f"🔔 NowPayments webhook received: {payload}")
        
        # Extract payment info
        payment_status = payload.get("payment_status")
        order_id = payload.get("order_id")
        payment_id = payload.get("payment_id")
        
        if not order_id:
            print("❌ Webhook missing order_id")
            return {"status": "error", "message": "Missing order_id"}
        
        # Find the invoice
        invoice = await db.get_invoice(order_id)
        if not invoice:
            print(f"❌ Invoice not found: {order_id}")
            return {"status": "error", "message": "Invoice not found"}
        
        print(f"📄 Found invoice for user: {invoice.username}, status: {payment_status}")
        
        # Update invoice with payment info
        invoice.nowpayments_payment_id = payment_id
        invoice.payment_status = payment_status
        
        # If payment is confirmed, activate subscription
        if payment_status in ["finished", "confirmed", "sending", "sent"]:
            print(f"✅ Payment confirmed! Activating subscription for {invoice.username}")
            
            # Mark invoice as paid
            invoice.status = "paid"
            invoice.paid_at = datetime.utcnow().isoformat()
            await db.update_invoice(invoice)
            
            # Get tier info
            tier = await db.get_subscription_tier(invoice.tier_id)
            if not tier:
                print(f"❌ Tier not found: {invoice.tier_id}")
                return {"status": "error", "message": "Tier not found"}
            
            # Create or update subscription
            existing_subscription = await db.get_subscription(invoice.username)
            
            if existing_subscription and existing_subscription.is_active:
                # Extend existing subscription
                current_expiry = datetime.fromisoformat(existing_subscription.end_date)
                if current_expiry > datetime.utcnow():
                    new_expiry = current_expiry + timedelta(days=tier.duration_days)
                else:
                    new_expiry = datetime.utcnow() + timedelta(days=tier.duration_days)
                
                # Retrieve and decode wallet_address if provided during invoice creation
                wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice.id}")
                if wallet_address_bytes:
                    wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
                    if wallet_address:
                        existing_subscription.wallet_address = wallet_address
                    # Clear the Redis key after use
                    await request.app.state.redis.delete(f"invoice_wallet:{invoice.id}")
                
                existing_subscription.end_date = new_expiry.isoformat()
                existing_subscription.tier_name = tier.name
                existing_subscription.tier_id = tier.id
                await db.update_subscription(existing_subscription)
                print(f"✅ Extended subscription until {new_expiry}")
            else:
                # Create new subscription
                # Retrieve and decode wallet_address if provided during invoice creation
                wallet_address_bytes = await request.app.state.redis.get(f"invoice_wallet:{invoice.id}")
                wallet_address = None
                if wallet_address_bytes:
                    wallet_address = wallet_address_bytes.decode('utf-8') if isinstance(wallet_address_bytes, bytes) else wallet_address_bytes
                    # Clear the Redis key after use
                    await request.app.state.redis.delete(f"invoice_wallet:{invoice.id}")
                
                new_subscription = Subscription(
                    id=str(uuid.uuid4()),
                    username=invoice.username,
                    tier_id=tier.id,
                    tier_name=tier.name,
                    start_date=datetime.utcnow().isoformat(),
                    end_date=(datetime.utcnow() + timedelta(days=tier.duration_days)).isoformat(),
                    is_active=True,
                    invoice_id=invoice.id,
                    wallet_address=wallet_address,
                    created_at=datetime.utcnow().isoformat()
                )
                await db.create_subscription(new_subscription)
                print(f"✅ Created new subscription for {tier.duration_days} days")
            
            # Send beautiful confirmation email
            try:
                # Get user's email
                user = await db.get_user(invoice.username)
                if user and user.email:
                    # Extract payment details from payload
                    amount_paid = payload.get("price_amount", "N/A")
                    currency = payload.get("price_currency", "USD")
                    invoice_id = payload.get("invoice_id", "")
                    
                    # Determine node limit display
                    node_limit = "Unlimited" if tier.max_nodes == 0 else str(tier.max_nodes)
                    
                    # Get dashboard and logo URLs
                    dashboard_url = f"https://{REPLIT_DEV_DOMAIN}/dashboard"
                    logo_url = f"https://{REPLIT_DEV_DOMAIN}/images/interchained-logo.png"
                    
                    # Send email asynchronously (don't block webhook response)
                    await email_sender.send_subscription_confirmation(
                        to_email=user.email,
                        tier_name=tier.name,
                        duration_days=tier.duration_days,
                        boost_percentage=tier.boost_percentage,
                        node_limit=node_limit,
                        airdrop_amount=tier.airdrop_amount,
                        order_id=order_id,
                        payment_id=payment_id,
                        amount_paid=str(amount_paid),
                        currency=currency.upper(),
                        invoice_id=invoice_id if invoice_id else None,
                        dashboard_url=dashboard_url,
                        logo_url=logo_url
                    )
                    print(f"📧 Confirmation email sent to {user.email}")
                else:
                    print(f"⚠️ User email not found for {invoice.username}")
            except Exception as email_error:
                # Don't fail the webhook if email sending fails
                print(f"❌ Failed to send confirmation email: {str(email_error)}")
            
            return {
                "status": "success",
                "message": "Subscription activated",
                "username": invoice.username
            }
        
        elif payment_status in ["failed", "expired", "refunded"]:
            # Payment failed or expired
            invoice.status = "failed"
            await db.update_invoice(invoice)
            print(f"❌ Payment failed/expired for {invoice.username}: {payment_status}")
            
            return {
                "status": "acknowledged",
                "message": f"Payment {payment_status}",
                "username": invoice.username
            }
        
        else:
            # Payment still pending or other status
            await db.update_invoice(invoice)
            print(f"⏳ Payment status: {payment_status} for {invoice.username}")
            
            return {
                "status": "acknowledged",
                "message": f"Payment status: {payment_status}",
                "username": invoice.username
            }
    
    except Exception as e:
        print(f"❌ Webhook error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"status": "error", "message": str(e)}

@router.post("/admin/send-welcome-email/{username}")
async def send_welcome_email_to_user(
    username: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """
    Super admin endpoint to manually send welcome/activation email to a specific subscriber
    """
    db = RedisDB(request.app.state.redis)
    
    # Get user
    user = await db.get_user(username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.email:
        raise HTTPException(status_code=400, detail="User has no email address")
    
    # Get user's subscription
    subscription = await db.get_subscription(username)
    if not subscription or not subscription.is_active:
        raise HTTPException(status_code=400, detail="User has no active subscription")
    
    # Get tier details
    tier = await db.get_subscription_tier(subscription.tier_id)
    if not tier:
        raise HTTPException(status_code=404, detail="Subscription tier not found")
    
    # Send activation email
    try:
        from datetime import datetime
        expiry_date = datetime.fromisoformat(subscription.end_date)
        
        from utils.email_sender import email_sender
        success = await email_sender.send_subscription_activated(
            to_email=user.email,
            username=user.username,
            tier_name=tier.name,
            duration_days=tier.duration_days,
            boost_percentage=tier.points_boost_percentage,
            node_limit=str(tier.max_nodes) if tier.max_nodes > 0 else "Unlimited",
            airdrop_amount=tier.daily_airdrop_amount,
            expires_at=expiry_date.strftime('%B %d, %Y'),
            dashboard_url=f"https://{REPLIT_DEV_DOMAIN}/dashboard"
        )
        
        if success:
            return {
                "success": True,
                "message": f"Welcome email sent to {user.email}"
            }
        else:
            raise HTTPException(status_code=500, detail="Failed to send email")
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")

class BroadcastEmailRequest(BaseModel):
    subject: str
    html_message: str

@router.post("/admin/broadcast-email")
async def broadcast_email_to_subscribers(
    broadcast_data: BroadcastEmailRequest,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """
    Super admin endpoint to send custom HTML email broadcast to all active subscribers
    """
    db = RedisDB(request.app.state.redis)
    
    subject = broadcast_data.subject
    html_message = broadcast_data.html_message
    
    # Get all users with active subscriptions
    all_users = await db.get_all_users()
    
    subscribers = []
    for user in all_users:
        subscription = await db.get_subscription(user.username)
        if subscription and subscription.is_active and user.email:
            subscribers.append({
                "username": user.username,
                "email": user.email,
                "tier_name": subscription.tier_name
            })
    
    if not subscribers:
        raise HTTPException(status_code=400, detail="No active subscribers found")
    
    # Send emails to all subscribers
    from utils.email_sender import email_sender
    sent_count = 0
    failed_count = 0
    
    for subscriber in subscribers:
        try:
            success = await email_sender.send_custom_html_broadcast(
                to_email=subscriber["email"],
                subject=subject,
                html_content=html_message,
                text_content=f"This email requires HTML support to display properly."
            )
            
            if success:
                sent_count += 1
            else:
                failed_count += 1
        except Exception as e:
            print(f"Failed to send to {subscriber['email']}: {str(e)}")
            failed_count += 1
    
    return {
        "success": True,
        "total_subscribers": len(subscribers),
        "sent": sent_count,
        "failed": failed_count,
        "message": f"Broadcast sent to {sent_count} of {len(subscribers)} subscribers"
    }
