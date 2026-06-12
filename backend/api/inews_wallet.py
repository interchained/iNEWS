"""
iNEWS Wallet API - USDx Management
Top-up (buy USDx with crypto), withdraw (OTC trade for ITC via PSBT), balance, transactions
"""
from fastapi import APIRouter, HTTPException, Depends, Request, Header
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
import redis.asyncio as redis
import uuid
import os
import hmac
import hashlib

from api.inews_auth import get_current_inews_user, verify_2fa_code
from news.atomic_balance import USDxCreatorBalanceManager
from news.database import NewsCreatorDatabase, NewsTransaction
from hosting.nowpayments import NowPaymentsClient
from api.otc_manager import decrement_itc_reserve, calculate_otc_rate

from utils.simple_psbt_builder import simple_psbt_builder

# ============================================================================
# Helper Functions
# ============================================================================

async def check_withdrawal_permission(redis_client: redis.Redis, user: dict) -> tuple[bool, str]:
    """
    Check if user has permission to withdraw.
    Premium subscribers OR staff (admin/super_admin/moderator) can withdraw.
    Returns (can_withdraw, reason_if_not)
    """
    # Staff roles can always withdraw
    user_role = user.get("role", "")
    if user_role in ["admin", "super_admin", "moderator"]:
        return True, ""
    
    # Check if user has active premium subscription
    sub_key = f"inews:subscription:{user['username']}"
    sub_data = await redis_client.hgetall(sub_key)
    
    if sub_data and sub_data.get("is_active") == "true":
        # Verify subscription hasn't expired
        try:
            end_date = datetime.fromisoformat(sub_data.get("end_date", ""))
            if end_date > datetime.utcnow():
                return True, ""
        except (ValueError, TypeError):
            pass
    
    # User doesn't have premium
    return False, "Withdrawals require Premium subscription. Subscribe to unlock USDx withdrawals!"

router = APIRouter()

def get_redis_url():
    from config import settings
    return f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"

REPLIT_DEV_DOMAIN = os.getenv("REPLIT_DEV_DOMAIN", "localhost:5000")
NOWPAYMENTS_PASSWORD = os.getenv("NOWPAYMENTS_PASSWORD", "")
MIN_TOPUP = 5.00  # Minimum $5 USDx
MAX_TOPUP = 10000.00  # Maximum $10,000 USDx
ITC_USD_RATE = 100.00  # $100.00 per ITC (OTC rate for testing)

# ============================================================================
# Request/Response Models
# ============================================================================

class TopUpRequest(BaseModel):
    amount: float  # USD amount to add
    currency: str = "usdtbsc"  # Payment currency (crypto)

class WithdrawRequest(BaseModel):
    amount: float  # USDx amount to convert to ITC
    itc_address: str  # ITC wallet address to send to
    two_factor_code: Optional[str] = None  # 2FA TOTP code (required if 2FA enabled)

class PaymentVerificationRequest(BaseModel):
    payment_id: str  # NowPayments payment ID

class PaymentWebhookData(BaseModel):
    payment_id: int
    payment_status: str
    pay_address: str
    price_amount: float
    price_currency: str
    pay_amount: float
    pay_currency: str
    order_id: str
    order_description: str
    actually_paid: Optional[float] = None
    outcome_amount: Optional[float] = None

# ============================================================================
# Balance & Transactions
# ============================================================================

@router.get("/balance")
async def get_wallet_balance(
    current_user: dict = Depends(get_current_inews_user)
):
    """Get current USDx wallet balance"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        balance_key = f"inews:balance:{current_user['username']}"
        balance_data = await redis_client.hgetall(balance_key)
        
        return {
            "success": True,
            "balance": {
                "available": float(balance_data.get("balance", "0.0")),
                "pending_earnings": float(balance_data.get("pending_earnings", "0.0")),
                "total_earned": float(balance_data.get("total_earned", "0.0")),
                "total_spent": float(balance_data.get("total_spent", "0.0")),
                "total_withdrawn": float(balance_data.get("total_withdrawn", "0.0"))
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to get balance: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/withdrawal-settings")
async def get_withdrawal_settings():
    """Get withdrawal settings (minimum amount, processing fee, revenue share) for frontend display"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get withdrawal settings
        withdrawal_settings_key = "inews:config:withdrawal_settings"
        withdrawal_data = await redis_client.hgetall(withdrawal_settings_key)
        minimum_amount = float(withdrawal_data.get("minimum_amount", 10.0))
        processing_fee = float(withdrawal_data.get("processing_fee", 2.0))
        
        # Get platform settings for revenue share
        platform_settings_key = "inews:config:platform_settings"
        platform_data = await redis_client.hgetall(platform_settings_key)
        revenue_share_decimal = float(platform_data.get("revenue_share", 0.10))  # Stored as decimal (0.25 = 25%)
        revenue_share_percent = revenue_share_decimal * 100  # Convert to percentage (25.0%)
        
        return {
            "success": True,
            "settings": {
                "minimum_amount": minimum_amount,  # Minimum withdrawal in USDx (e.g., 10.0)
                "processing_fee": processing_fee,  # Flat fee in USDx (e.g., 2.0)
                "revenue_share_percent": revenue_share_percent  # Percentage for display (e.g., 25.0)
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to get withdrawal settings: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/otc-rate")
async def get_otc_rate():
    """Get current ITC/USDx OTC exchange rate (public endpoint) - NOW USING DYNAMIC OTC SYSTEM"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Fetch live rate from NEW dynamic OTC system (stored in separate keys)
        itc_reserve = await redis_client.get("otc:itc_reserve")
        usdx_supply = await redis_client.get("otc:usdx_supply")
        adjustment_factor = await redis_client.get("otc:adjustment_factor")
        paused = await redis_client.get("otc:paused")
        
        if not itc_reserve or not usdx_supply or not adjustment_factor:
            # Fallback to static rate if OTC system not initialized
            return {
                "success": True,
                "rate": {
                    "itc_per_usdx": 1 / ITC_USD_RATE,
                    "usdx_per_itc": ITC_USD_RATE,
                    "spread_pct": 0.0,
                    "last_updated": datetime.utcnow().isoformat()
                }
            }
        
        # Calculate current rate: (ITC_reserve / USDx_supply) × adjustment_factor
        # This gives ITC per USDx (e.g., 6.48)
        itc_reserve_val = float(itc_reserve)
        usdx_supply_val = float(usdx_supply)
        adjustment_factor_val = float(adjustment_factor)
        
        current_rate = (itc_reserve_val / usdx_supply_val) * adjustment_factor_val if usdx_supply_val > 0 else 0
        
        return {
            "success": True,
            "rate": {
                "itc_per_usdx": current_rate,  # How many ITC per 1 USDx (e.g., 6.48)
                "usdx_per_itc": 1.0 / current_rate if current_rate > 0 else 0,  # How many USDx per 1 ITC (e.g., 0.154)
                "spread_pct": 0.0,  # 0% spread
                "last_updated": datetime.utcnow().isoformat(),
                # Extra transparency fields for users
                "itc_reserve": itc_reserve_val,
                "usdx_supply": usdx_supply_val,
                "paused": paused == "true" if paused else False
            }
        }
    
    except Exception as e:
        # Fallback to static rate on error
        return {
            "success": True,
            "rate": {
                "itc_per_usdx": 1 / ITC_USD_RATE,
                "usdx_per_itc": ITC_USD_RATE,
                "spread_pct": 0.0,
                "last_updated": datetime.utcnow().isoformat()
            }
        }
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.get("/transactions")
async def get_wallet_transactions(
    current_user: dict = Depends(get_current_inews_user),
    limit: int = 50,
    offset: int = 0,
    type: Optional[str] = None
):
    """Get wallet transaction history with pagination and optional type filtering"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        db = NewsCreatorDatabase(redis_client)
        
        user_tx_key = f"inews:user:{current_user['username']}:transactions"
        
        # If type filter is specified, fetch all and filter manually
        if type:
            # Get all transaction IDs
            all_tx_ids = await redis_client.zrange(user_tx_key, 0, -1, desc=True)
            
            # Filter by type
            filtered_tx_list = []
            for tx_id in all_tx_ids:
                tx_key = f"inews:transaction:{tx_id}"
                tx_data = await redis_client.hgetall(tx_key)
                
                if tx_data and tx_data.get("type") == type:
                    tx_dict = {
                        "id": tx_data.get("id", ""),
                        "type": tx_data.get("type", ""),
                        "amount": float(tx_data.get("amount", 0.0)),
                        "description": tx_data.get("description", ""),
                        "created_at": tx_data.get("created_at", ""),
                        "reference_id": tx_data.get("reference_id", "")
                    }
                    
                    # Get invoice_id if it exists
                    invoice_id = tx_data.get("invoice_id")
                    if invoice_id:
                        tx_dict["invoice_id"] = invoice_id
                    
                    # For withdrawal transactions, get blockchain txid
                    if tx_data.get("type") == "withdrawal":
                        # Look up withdrawal by tx_id
                        user_withdrawals_key = f"inews:user_withdrawals:{current_user['username']}"
                        withdrawal_ids = await redis_client.lrange(user_withdrawals_key, 0, -1)
                        for wid in withdrawal_ids:
                            withdrawal_key = f"inews:withdrawal:{wid}"
                            w_data = await redis_client.hgetall(withdrawal_key)
                            if w_data.get("tx_id") == tx_id:
                                tx_dict["blockchain_txid"] = w_data.get("txid", "")
                                tx_dict["itc_address"] = w_data.get("itc_address", "")
                                break
                    
                    filtered_tx_list.append(tx_dict)
            
            # Apply pagination to filtered results
            total_count = len(filtered_tx_list)
            tx_list = filtered_tx_list[offset:offset + limit]
        else:
            # No filter - get all transactions with pagination
            total_count = await redis_client.zcard(user_tx_key)
            transactions = await db.get_user_transactions(current_user["username"], limit=limit, offset=offset)
            
            # Fetch invoice_id for each transaction from Redis
            tx_list = []
            for tx in transactions:
                tx_dict = {
                    "id": tx.id,
                    "type": tx.type,
                    "amount": tx.amount,
                    "description": tx.description,
                    "created_at": tx.created_at,
                    "reference_id": tx.reference_id
                }
                
                # Get invoice_id if it exists (external NowPayments tracking)
                tx_key = f"inews:transaction:{tx.id}"
                invoice_id = await redis_client.hget(tx_key, "invoice_id")
                if invoice_id:
                    tx_dict["invoice_id"] = invoice_id
                
                # For withdrawal transactions, get blockchain txid
                if tx.type == "withdrawal":
                    # Look up withdrawal by tx_id
                    user_withdrawals_key = f"inews:user_withdrawals:{current_user['username']}"
                    withdrawal_ids = await redis_client.lrange(user_withdrawals_key, 0, -1)
                    for wid in withdrawal_ids:
                        withdrawal_key = f"inews:withdrawal:{wid}"
                        w_data = await redis_client.hgetall(withdrawal_key)
                        if w_data.get("tx_id") == tx.id:
                            tx_dict["blockchain_txid"] = w_data.get("txid", "")
                            tx_dict["itc_address"] = w_data.get("itc_address", "")
                            break
                
                tx_list.append(tx_dict)
        
        return {
            "success": True,
            "transactions": tx_list,
            "pagination": {
                "total": total_count,
                "limit": limit,
                "offset": offset,
                "has_more": (offset + limit) < total_count
            }
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to get transactions: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

# ============================================================================
# Top-Up (Buy USDx with Crypto)
# ============================================================================

@router.post("/topup")
async def create_topup_invoice(
    request: TopUpRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Create NowPayments invoice to buy USDx with crypto"""
    redis_client = None
    try:
        # Validate amount
        if request.amount < MIN_TOPUP:
            raise HTTPException(400, f"Minimum top-up is ${MIN_TOPUP:.2f} USDx")
        
        if request.amount > MAX_TOPUP:
            raise HTTPException(400, f"Maximum top-up is ${MAX_TOPUP:.2f} USDx")
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Create pending deposit record
        deposit_id = str(uuid.uuid4())
        order_id = f"inews_topup_{deposit_id}"
        
        deposit_data = {
            "id": deposit_id,
            "user_id": current_user["username"],
            "amount": str(request.amount),
            "currency": request.currency,
            "status": "pending",
            "created_at": datetime.utcnow().isoformat(),
            "order_id": order_id
        }
        
        deposit_key = f"inews:deposit:{deposit_id}"
        await redis_client.hset(deposit_key, mapping=deposit_data)
        
        # Index by user
        user_deposits_key = f"inews:user_deposits:{current_user['username']}"
        await redis_client.lpush(user_deposits_key, deposit_id)
        
        # Create NowPayments invoice
        np_client = NowPaymentsClient()
        
        base_url = f"https://{REPLIT_DEV_DOMAIN}"
        
        invoice = await np_client.create_invoice(
            price_amount=request.amount,
            price_currency="usd",
            pay_currency=request.currency,
            order_id=order_id,
            order_description=f"iNEWS USDx Top-Up: ${request.amount:.2f}",
            ipn_callback_url=f"{base_url}/api/inews/wallet/webhook/nowpayments",
            success_url=f"{base_url}/news/wallet?payment=success",
            cancel_url=f"{base_url}/news/wallet?payment=cancelled"
        )
        
        # Save invoice ID
        await redis_client.hset(deposit_key, "invoice_id", str(invoice["id"]))
        
        print(f"✅ [iNEWS] Created top-up invoice for {current_user['username']}: ${request.amount:.2f} USDx")
        
        return {
            "success": True,
            "invoice": {
                "id": invoice["id"],
                "invoice_url": invoice["invoice_url"],
                "amount": request.amount,
                "currency": request.currency,
                "order_id": order_id
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Failed to create invoice: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.post("/verify-payment")
async def verify_manual_payment(
    request: PaymentVerificationRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    🔒 SECURE MANUAL PAYMENT VERIFICATION
    
    Verifies NowPayments payment_id and credits USDx balance
    Prevents webhook vulnerabilities by requiring manual verification
    Prevents double-crediting with Redis tracking
    """
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        payment_id = request.payment_id.strip()
        
        # Check if this payment has already been processed
        processed_key = f"inews:processed_payment:{payment_id}"
        already_processed = await redis_client.exists(processed_key)
        
        if already_processed:
            raise HTTPException(400, f"Payment ID {payment_id} has already been credited. Each payment can only be verified once.")
        
        # Call NowPayments API to verify payment
        np_client = NowPaymentsClient()
        try:
            payment_info = await np_client.get_payment_status(payment_id)
        except Exception as e:
            raise HTTPException(400, f"Could not verify payment with NowPayments: {str(e)}")
        
        # Verify payment belongs to this user
        order_id = payment_info.get("order_id", "")
        if not order_id.startswith("inews_topup_"):
            raise HTTPException(400, "This payment ID does not belong to an iNEWS top-up order")
        
        deposit_id = order_id.replace("inews_topup_", "")
        deposit_key = f"inews:deposit:{deposit_id}"
        deposit_data = await redis_client.hgetall(deposit_key)
        
        if not deposit_data:
            raise HTTPException(404, f"Top-up order not found. Please create a new top-up order first.")
        
        # Verify user owns this deposit
        if deposit_data.get("user_id") != current_user["username"]:
            raise HTTPException(403, "This payment belongs to a different user")
        
        # Verify payment status is "finished" (completed)
        payment_status = payment_info.get("payment_status", "")
        if payment_status != "finished":
            raise HTTPException(400, f"Payment status is '{payment_status}'. Only 'finished' payments can be credited. Please complete your payment first.")
        
        # Get payment amount
        price_amount = float(payment_info.get("price_amount", 0))
        if price_amount <= 0:
            raise HTTPException(400, "Invalid payment amount")
        
        # Get invoice_id from deposit (external NowPayments tracking)
        invoice_id = deposit_data.get("invoice_id", "")
        
        # Credit user's balance with both invoice_id and payment_id
        success, new_balance, tx_id = await balance_manager.add_balance(
            user_id=current_user["username"],
            amount=price_amount,
            description=f"💰 Crypto top-up verified (Payment ID: {payment_id})",
            transaction_type="deposit",
            reference_id=payment_id  # Internal reference (payment_id after verification)
        )
        
        if not success:
            raise HTTPException(500, "Failed to credit balance")
        
        # Store invoice_id in transaction metadata for external tracking
        if invoice_id:
            tx_key = f"inews:transaction:{tx_id}"
            await redis_client.hset(tx_key, "invoice_id", invoice_id)
        
        # Mark deposit as completed
        await redis_client.hset(deposit_key, "status", "completed")
        await redis_client.hset(deposit_key, "completed_at", datetime.utcnow().isoformat())
        await redis_client.hset(deposit_key, "payment_id", payment_id)
        
        # Mark payment as processed FOREVER (prevent double-credit)
        await redis_client.set(processed_key, "1")  # No expiration - permanent
        
        print(f"✅ [iNEWS] Manual verification successful: {current_user['username']} credited ${price_amount:.2f} USDx (Payment ID: {payment_id})")
        
        return {
            "success": True,
            "message": f"Payment verified! ${price_amount:.2f} USDx has been credited to your account.",
            "amount_credited": price_amount,
            "new_balance": new_balance,
            "payment_id": payment_id,
            "transaction_id": tx_id
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ [iNEWS] Payment verification error: {str(e)}")
        raise HTTPException(500, f"Payment verification failed: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

@router.post("/webhook/nowpayments")
async def nowpayments_webhook(
    data: PaymentWebhookData,
    request: Request,
    x_nowpayments_sig: str = Header(None)
):
    """
    🔒 DISABLED AUTOMATIC CREDITING - REDIRECT ONLY
    
    NowPayments webhook now only updates payment status
    Actual balance crediting happens via MANUAL VERIFICATION at /verify-payment
    This prevents the critical webhook vulnerability identified by security audit
    """
    redis_client = None
    try:
        # Verify webhook signature (still validates to ensure legitimate NowPayments callback)
        body = await request.body()
        expected_sig = hmac.new(
            NOWPAYMENTS_PASSWORD.encode(),
            body,
            hashlib.sha512
        ).hexdigest()
        
        if x_nowpayments_sig != expected_sig:
            raise HTTPException(401, "Invalid webhook signature")
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Find deposit by order_id
        order_id = data.order_id
        deposit_id = order_id.replace("inews_topup_", "")
        
        deposit_key = f"inews:deposit:{deposit_id}"
        deposit_data = await redis_client.hgetall(deposit_key)
        
        if not deposit_data:
            print(f"⚠️ [iNEWS] Webhook: Deposit not found for order {order_id}")
            return {"success": False, "error": "Deposit not found"}
        
        user_id = deposit_data.get("user_id", "")
        amount = float(deposit_data.get("amount", "0.0"))
        
        # ⚠️ AUTOMATIC CREDITING DISABLED FOR SECURITY
        # Process based on payment status - UPDATE STATUS ONLY (no balance credit)
        if data.payment_status == "finished":
            # Payment completed - UPDATE STATUS ONLY (user must verify manually)
            await redis_client.hset(deposit_key, mapping={
                "webhook_status": "finished",
                "webhook_received_at": datetime.utcnow().isoformat(),
                "payment_id": str(data.payment_id)
            })
            
            print(f"📝 [iNEWS] Webhook: Payment finished for {user_id} ${amount:.2f} USDx - USER MUST VERIFY MANUALLY with Payment ID: {data.payment_id}")
        
        elif data.payment_status in ["failed", "expired", "refunded"]:
            # Payment failed - mark as failed
            await redis_client.hset(deposit_key, mapping={
                "status": data.payment_status,
                "failed_at": datetime.utcnow().isoformat()
            })
            
            print(f"⚠️ [iNEWS] Top-up {data.payment_status}: {user_id} ${amount:.2f} USDx")
        
        return {"success": True}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ [iNEWS] Webhook error: {e}")
        raise HTTPException(500, f"Webhook processing failed: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()

# ============================================================================
# Withdraw (OTC Trade - Sell USDx for ITC via PSBT)
# ============================================================================

@router.post("/withdraw")
async def create_withdrawal(
    request: WithdrawRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Withdraw USDx as ITC (OTC trade with PSBT generation)"""
    redis_client = None
    lock_acquired = False
    lock_key = f"inews:withdrawal_lock:{current_user['username']}"  # Initialize outside try block
    
    try:
        # Validate ITC address format (must start with itc1q...)
        if not request.itc_address:
            raise HTTPException(400, "ITC wallet address is required")
        
        if not request.itc_address.startswith("itc1q"):
            raise HTTPException(400, "Invalid ITC address format. Address must start with 'itc1q...'")
        
        # TODO: Future enhancement - Validate address using ITC RPC
        # This will provide cryptographic validation of the address
        # Example implementation:
        # try:
        #     from utils.rpc_client import ITCRPCClient
        #     rpc = ITCRPCClient()
        #     validation_result = rpc.validate_address(request.itc_address)
        #     if not validation_result.get("isvalid", False):
        #         raise HTTPException(400, "Invalid ITC address per node validation")
        # except Exception as e:
        #     print(f"⚠️ RPC validation unavailable: {e}")
        #     # Fall back to prefix validation (already done above)
        
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        # Get withdrawal settings from Redis (including dynamic minimum_amount)
        withdrawal_settings_key = "inews:config:withdrawal_settings"
        withdrawal_data = await redis_client.hgetall(withdrawal_settings_key)
        minimum_withdrawal = float(withdrawal_data.get("minimum_amount", 10.0))
        
        # Validate amount against admin-configured minimum
        if request.amount < minimum_withdrawal:
            raise HTTPException(400, f"Minimum withdrawal is ${minimum_withdrawal:.2f} USDx")
        
        # 💎 Check if user has withdrawal permission (Premium or Staff only)
        can_withdraw, reason = await check_withdrawal_permission(redis_client, current_user)
        if not can_withdraw:
            raise HTTPException(403, reason)
        
        # 🔐 Verify 2FA if enabled
        user_key = f"inews:user:{current_user['username']}"
        user_data = await redis_client.hgetall(user_key)
        two_factor_enabled = user_data.get("two_factor_enabled") == "true"
        
        if two_factor_enabled:
            if not request.two_factor_code:
                raise HTTPException(400, "2FA code required for withdrawal")
            
            two_factor_secret = user_data.get("two_factor_secret", "")
            recovery_codes = user_data.get("recovery_codes", "")
            
            if not verify_2fa_code(two_factor_secret, request.two_factor_code, recovery_codes):
                raise HTTPException(400, "Invalid 2FA code")
            
            print(f"✅ [iNEWS] 2FA verified for withdrawal: {current_user['username']}")
        
        # 🔒 Acquire withdrawal lock to prevent race conditions (30s TTL prevents stuck locks)
        lock_acquired = await redis_client.set(lock_key, "1", ex=30, nx=True)
        
        if not lock_acquired:
            raise HTTPException(429, "Withdrawal already in progress. Please wait for the current withdrawal to complete.")
        balance_manager = USDxCreatorBalanceManager(redis_client)
        
        # Get platform settings for revenue share
        platform_settings_key = "inews:config:platform_settings"
        platform_data = await redis_client.hgetall(platform_settings_key)
        revenue_share_percent = float(platform_data.get("revenue_share", 0.0))
        
        # Get processing fee from already-loaded withdrawal settings
        processing_fee = float(withdrawal_data.get("processing_fee", 0.0))
        
        # Calculate OTC rate dynamically
        otc_rate = await calculate_otc_rate(redis_client)
        
        if otc_rate <= 0:
            raise HTTPException(500, "OTC exchange rate unavailable. Please try again later.")
        
        # Calculate breakdown:
        # 1. Processing fee (deducted from USDx)
        usdx_after_fee = request.amount - processing_fee
        
        if usdx_after_fee <= 0:
            raise HTTPException(400, f"Amount too low. Minimum: ${processing_fee + 0.01:.2f} USDx")
        
        # 2. ITC amount (using OTC rate: ITC per 1 USDx)
        gross_itc_amount = usdx_after_fee * otc_rate
        
        # 3. Revenue share (deducted from ITC, then burned from reserves)
        revenue_share_itc = gross_itc_amount * revenue_share_percent
        final_itc_amount = gross_itc_amount - revenue_share_itc
        
        # Deduct from USDx balance (full amount including processing fee)
        success, new_balance, tx_id, actual_deducted = await balance_manager.deduct_balance(
            user_id=current_user["username"],
            amount=request.amount,
            description=f"Withdrawal to ITC ({final_itc_amount:.8f} ITC)",
            transaction_type="withdrawal"
        )
        
        if not success:
            raise HTTPException(402, f"Insufficient USDx balance. Required: ${request.amount:.2f} USDx")
        
        # Generate PSBT for ITC payout (only the final amount)
        try:
            payout = {
                "wallet_address": request.itc_address,
                "amount": final_itc_amount
            }
            
            tx_hex, tx_info = await simple_psbt_builder.create_payout_transaction([payout])
            
            # Create withdrawal record with detailed breakdown
            withdrawal_id = str(uuid.uuid4())
            withdrawal_data = {
                "id": withdrawal_id,
                "user_id": current_user["username"],
                "usdx_amount": str(request.amount),
                "usdx_after_fee": str(usdx_after_fee),
                "processing_fee": str(processing_fee),
                "gross_itc_amount": str(gross_itc_amount),
                "revenue_share_itc": str(revenue_share_itc),
                "revenue_share_percent": str(revenue_share_percent),
                "final_itc_amount": str(final_itc_amount),
                "otc_rate": str(otc_rate),
                "itc_address": request.itc_address,
                "status": "pending",
                "created_at": datetime.utcnow().isoformat(),
                "tx_id": tx_id,
                "psbt_hex": tx_hex,
                "network_fee": str(tx_info["fee"]),
                "txid": ""
            }
            
            withdrawal_key = f"inews:withdrawal:{withdrawal_id}"
            await redis_client.hset(withdrawal_key, mapping=withdrawal_data)
            
            # Index by user
            user_withdrawals_key = f"inews:user_withdrawals:{current_user['username']}"
            await redis_client.lpush(user_withdrawals_key, withdrawal_id)
            
            # Broadcast transaction
            txid = await simple_psbt_builder.broadcast_transaction(tx_hex)
            
            # Update withdrawal with txid
            await redis_client.hset(withdrawal_key, mapping={
                "status": "completed",
                "txid": txid,
                "completed_at": datetime.utcnow().isoformat()
            })
            
            # Decrement ITC reserve by gross amount (final amount sent + revenue share burned)
            await decrement_itc_reserve(redis_client, gross_itc_amount, "otc_withdrawal")
            
            print(f"✅ [iNEWS] Withdrawal completed: {current_user['username']} ${request.amount:.2f} USDx → {final_itc_amount:.8f} ITC (revenue share burned: {revenue_share_itc:.8f} ITC, txid: {txid})")
            
            return {
                "success": True,
                "withdrawal": {
                    "id": withdrawal_id,
                    "txid": txid,
                    "status": "completed",
                    "itc_address": request.itc_address,
                    "network_fee": tx_info["fee"],
                    "breakdown": {
                        "usdx_requested": round(request.amount, 2),
                        "processing_fee": round(processing_fee, 2),
                        "usdx_after_fee": round(usdx_after_fee, 2),
                        "otc_rate": round(otc_rate, 8),
                        "gross_itc_amount": round(gross_itc_amount, 8),
                        "revenue_share_percent": round(revenue_share_percent * 100, 2),
                        "revenue_share_itc": round(revenue_share_itc, 8),
                        "final_itc_received": round(final_itc_amount, 8)
                    }
                }
            }
        
        except Exception as e:
            # Refund USDx balance if PSBT creation/broadcast fails
            await balance_manager.add_balance(
                user_id=current_user["username"],
                amount=request.amount,
                description=f"Withdrawal refund (failed: {str(e)})",
                transaction_type="refund"
            )
            
            # Provide user-friendly error messages
            error_str = str(e)
            if "500 Internal Server Error" in error_str or "Server error" in error_str:
                raise HTTPException(503, "The ITC blockchain node is temporarily unavailable. Your balance has been refunded. Please try again in a few minutes.")
            elif "connect" in error_str.lower() or "connection" in error_str.lower():
                raise HTTPException(503, "Unable to connect to the ITC blockchain node. Your balance has been refunded. Please try again later.")
            elif "timeout" in error_str.lower():
                raise HTTPException(504, "The ITC blockchain node request timed out. Your balance has been refunded. Please try again.")
            else:
                raise HTTPException(500, f"Withdrawal failed: {error_str}. Your balance has been refunded automatically.")
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Withdrawal failed: {str(e)}")
    
    finally:
        # 🔓 Release withdrawal lock (critical to prevent lock leaks)
        if lock_acquired:
            try:
                # Try to release lock if redis_client is available
                if redis_client:
                    await redis_client.delete(lock_key)
                    print(f"✅ [iNEWS] Withdrawal lock released for {current_user['username']}")
                else:
                    # If redis_client failed to initialize, lock will expire after 30s TTL
                    print(f"⚠️ [iNEWS] Withdrawal lock for {current_user['username']} will auto-expire in 30s (redis_client unavailable)")
            except Exception as e:
                print(f"❌ [iNEWS] Failed to release withdrawal lock for {current_user['username']}: {e} (will auto-expire in 30s)")
        
        if redis_client:
            await redis_client.aclose()

@router.get("/withdrawals")
async def get_withdrawal_history(
    current_user: dict = Depends(get_current_inews_user),
    limit: int = 20
):
    """Get withdrawal history"""
    redis_client = None
    try:
        redis_client = await redis.from_url(get_redis_url(), decode_responses=True)
        
        user_withdrawals_key = f"inews:user_withdrawals:{current_user['username']}"
        withdrawal_ids = await redis_client.lrange(user_withdrawals_key, 0, limit - 1)
        
        withdrawals = []
        for wid in withdrawal_ids:
            withdrawal_key = f"inews:withdrawal:{wid}"
            withdrawal_data = await redis_client.hgetall(withdrawal_key)
            
            if withdrawal_data:
                # Support both old format (itc_amount) and new format (final_itc_amount)
                final_itc = withdrawal_data.get("final_itc_amount") or withdrawal_data.get("itc_amount", "0.0")
                
                withdrawal_obj = {
                    "id": withdrawal_data.get("id", ""),
                    "usdx_amount": float(withdrawal_data.get("usdx_amount", "0.0")),
                    "final_itc_amount": float(final_itc),
                    "itc_address": withdrawal_data.get("itc_address", ""),
                    "status": withdrawal_data.get("status", ""),
                    "txid": withdrawal_data.get("txid", ""),  # Blockchain transaction ID
                    "created_at": withdrawal_data.get("created_at", ""),
                    "completed_at": withdrawal_data.get("completed_at", ""),
                    "tx_id": withdrawal_data.get("tx_id", "")  # Internal transaction ID
                }
                
                # Include breakdown if available (new format)
                if "processing_fee" in withdrawal_data:
                    withdrawal_obj["breakdown"] = {
                        "usdx_requested": float(withdrawal_data.get("usdx_amount", "0.0")),
                        "processing_fee": float(withdrawal_data.get("processing_fee", "0.0")),
                        "usdx_after_fee": float(withdrawal_data.get("usdx_after_fee", "0.0")),
                        "otc_rate": float(withdrawal_data.get("otc_rate", "0.0")),
                        "gross_itc_amount": float(withdrawal_data.get("gross_itc_amount", "0.0")),
                        "revenue_share_percent": float(withdrawal_data.get("revenue_share_percent", "0.0")) * 100,
                        "revenue_share_itc": float(withdrawal_data.get("revenue_share_itc", "0.0")),
                        "final_itc_received": float(final_itc),
                        "network_fee": float(withdrawal_data.get("network_fee", "0.0"))
                    }
                
                withdrawals.append(withdrawal_obj)
        
        return {
            "success": True,
            "withdrawals": withdrawals
        }
    
    except Exception as e:
        raise HTTPException(500, f"Failed to get withdrawal history: {str(e)}")
    
    finally:
        if redis_client:
            await redis_client.aclose()
