"""
iNEWS LaunchPad API
Kickstarter for Crypto - Full fundraising platform
"""

from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from pydantic import BaseModel, validator
from typing import Optional, List, Dict
from collections import defaultdict
import json
import redis.asyncio as redis
from api.exchange_explorer import get_redis
from datetime import datetime, timedelta
import uuid
import httpx
import os
import time

from config import settings
from api.inews_auth import get_current_inews_user
from launchpad.nowpayments_service import NowPaymentsService
from launchpad.redis_helpers import LaunchPadRedis

router = APIRouter(prefix="/api/launchpad", tags=["launchpad"])

# ========================
# PYDANTIC MODELS
# ========================


class DepositRequest(BaseModel):
    amount: float
    chain: str  # "ETH", "BNB", or "BTC"

    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Amount must be positive')
        if v < 20:
            raise ValueError('Minimum deposit is $20')
        return v

    @validator('chain')
    def validate_chain(cls, v):
        if v.upper() not in ["ETH", "BNB", "BTC"]:
            raise ValueError('Chain must be ETH, BNB, or BTC')
        return v.upper()


class USDTDepositRequest(BaseModel):
    amount: float
    chain: str  # "TRC20", "ERC20", "BEP20", "POLYGON", "ARBITRUM", "OPTIMISM", "AVALANCHE", "SOLANA"

    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Amount must be positive')
        if v < 20:
            raise ValueError('Minimum deposit is $20')
        return v

    @validator('chain')
    def validate_chain(cls, v):
        valid_chains = ["TRC20", "ERC20", "BEP20", "POLYGON", "ARBITRUM", "OPTIMISM", "AVALANCHE", "SOLANA"]
        if v.upper() not in valid_chains:
            raise ValueError(f'Chain must be one of: {", ".join(valid_chains)}')
        return v.upper()


class ClaimUSDvRequest(BaseModel):
    payment_id: str


class CreateProjectRequest(BaseModel):
    title: str
    slug: str
    description: str
    image_url: Optional[str] = ""
    category: str = "General"  # Project category (custom text input)
    soft_cap: float
    hard_cap: float
    duration_days: int
    funding_wallet_address: str
    distribution_wallet_type: str  # Blockchain for token/reward distribution
    referral_enabled: bool = True
    referral_type: Optional[str] = "percentage"  # "percentage" or "fixed"
    referral_amount: Optional[float] = 0.0
    founder_name: Optional[str] = ""
    website: Optional[str] = ""
    github: Optional[str] = ""
    twitter: Optional[str] = ""
    telegram: Optional[str] = ""
    discord: Optional[str] = ""
    
    # PHASE 9: Project Lifecycle & No-Refund System
    status: str = "upcoming"  # "upcoming" | "active" | "distributing" | "distributed" | "cancelled"
    distribution_deadline_type: str = "hard_cap"  # "hard_cap" | "scheduled" | "both"
    distribution_deadline: Optional[str] = None  # ISO timestamp for scheduled deadlines
    whitelist_enabled: bool = True  # Enable whitelist for upcoming projects
    
    # TASK 19: Dynamic Tokenomics Pie Chart
    tokenomics: Optional[List[Dict]] = []  # [{"label": "Liquidity", "percentage": 50}, ...]
    
    # TASK 18: Fixed Token Price (Phase 9) / PHASE 10: Batched Pricing
    token_price: float = 1.0  # Price per token in iUSD (default $1 per token)
    token_symbol: str = "TOKEN"  # Token ticker symbol (e.g., BTC, ETH, INOP)
    
    # PHASE 10: Batched Token Pricing (ORDER MATTERS: batched_pricing_enabled must come BEFORE token_batches for validator)
    batched_pricing_enabled: bool = False  # Enable multi-tier pricing (early bird/regular/late)
    token_batches: Optional[List[Dict]] = []  # [{"id": "batch_1", "price": 0.50, "max_tokens": 10000, "tokens_sold": 0}]
    
    # PHASE 10: Token Supply Cap
    max_supply: int = -1  # Maximum tokens available (-1 = unlimited, >0 = fixed cap)
    
    # LISTING DEPOSIT: Currency preference
    listing_deposit_currency: str = "iusd"  # "iusd" or "usdx" - user's choice
    
    # PHASE 13: Investor Pitch Media System
    video_url: Optional[str] = ""  # YouTube/Vimeo URL
    whitepaper_url: Optional[str] = ""  # PDF or external document URL
    pitch_problem: Optional[str] = ""  # What pain exists in the market
    pitch_solution: Optional[str] = ""  # How you solve it
    pitch_why_now: Optional[str] = ""  # Market timing / opportunity
    pitch_why_us: Optional[str] = ""  # Team credentials / track record
    pitch_features: Optional[str] = ""  # Newline-separated bullet points
    pitch_vision: Optional[str] = ""  # Long-term outcome (5-10 year)
    
    @validator('video_url')
    def validate_video_url(cls, v):
        """Validate YouTube/Vimeo URL format"""
        if not v or v.strip() == "":
            return ""
        v = v.strip()
        import re
        youtube_pattern = r'^(https?://)?(www\.)?(youtube\.com/watch\?v=|youtu\.be/)[a-zA-Z0-9_-]{11}.*$'
        vimeo_pattern = r'^(https?://)?(www\.)?vimeo\.com/\d+.*$'
        if not (re.match(youtube_pattern, v) or re.match(vimeo_pattern, v)):
            raise ValueError('Video URL must be a valid YouTube or Vimeo link')
        return v
    
    @validator('whitepaper_url')
    def validate_whitepaper_url(cls, v):
        """Validate whitepaper URL format"""
        if not v or v.strip() == "":
            return ""
        v = v.strip()
        if not v.startswith(('http://', 'https://')):
            raise ValueError('Whitepaper URL must start with http:// or https://')
        return v
    
    @validator('pitch_problem', 'pitch_solution', 'pitch_why_now', 'pitch_why_us', 'pitch_features', 'pitch_vision')
    def validate_pitch_field(cls, v):
        """Validate pitch text fields (max 2000 chars)"""
        if not v:
            return ""
        v = v.strip()
        if len(v) > 2000:
            raise ValueError('Pitch field cannot exceed 2000 characters')
        return v
    
    @validator('listing_deposit_currency')
    def validate_listing_deposit_currency(cls, v):
        """Validate listing deposit currency is valid"""
        if v not in ["iusd", "usdx"]:
            raise ValueError('listing_deposit_currency must be "iusd" or "usdx"')
        return v.lower()
    
    @validator('max_supply')
    def validate_max_supply(cls, v):
        """Validate max_supply is either -1 (unlimited) or positive"""
        if v == -1:
            return v  # Unlimited
        if v <= 0:
            raise ValueError('max_supply must be -1 (unlimited) or a positive number')
        return v

    @validator('token_batches')
    def validate_token_batches(cls, v, values):
        """
        Validate batched pricing configuration
        - Always validate and store batches if provided (even if disabled)
        - Allows creators to configure batches before enabling the feature
        - Enables future "toggle batched pricing" functionality
        - Contribution logic checks batched_pricing_enabled flag at runtime
        - Max 10 batches
        - Prices must be non-decreasing (early bird <= regular <= late)
        - Each batch must have: price, max_tokens (nullable), tokens_sold
        - Auto-generate batch IDs if missing
        """
        batched_enabled = values.get('batched_pricing_enabled', False)
        
        # Check if batches are empty
        if not v or len(v) == 0:
            # If batched pricing is enabled, empty batches are an error
            if batched_enabled:
                raise ValueError('At least one batch required when batched_pricing_enabled is true')
            # If batched pricing is disabled, empty batches are fine (store empty array)
            return []
        
        # Batches are provided - validate them regardless of flag
        # This allows creators to configure batches before enabling the feature
        if len(v) > 10:
            raise ValueError('Maximum 10 token pricing batches allowed')
        
        previous_price = 0.0
        
        # Validate each batch
        for i, batch in enumerate(v):
            if not isinstance(batch, dict):
                raise ValueError(f'Batch {i+1}: must be an object')
            
            # Auto-generate batch ID if missing
            if 'id' not in batch or not batch['id']:
                batch['id'] = f'batch_{i+1}'
            
            # Validate required fields
            if 'price' not in batch:
                raise ValueError(f'Batch {batch["id"]}: price is required')
            
            try:
                price = float(batch['price'])
            except (ValueError, TypeError):
                raise ValueError(f'Batch {batch["id"]}: price must be a number')
            
            # Validate price range
            if price <= 0:
                raise ValueError(f'Batch {batch["id"]}: price must be greater than 0')
            if price > 1000:
                raise ValueError(f'Batch {batch["id"]}: price cannot exceed $1000 per token')
            
            # Validate non-decreasing prices (early bird <= regular <= late)
            if price < previous_price:
                raise ValueError(f'Batch {batch["id"]}: price ${price} cannot be less than previous batch ${previous_price}. Prices must be non-decreasing.')
            previous_price = price
            
            # Store price with gwei-level precision (9 decimals for billion+ supply tokens)
            batch['price'] = round(price, 9)
            
            # Validate max_tokens (nullable or positive integer)
            if 'max_tokens' in batch and batch['max_tokens'] is not None:
                try:
                    max_tokens = int(batch['max_tokens'])
                except (ValueError, TypeError):
                    raise ValueError(f'Batch {batch["id"]}: max_tokens must be a number or null')
                
                if max_tokens <= 0:
                    raise ValueError(f'Batch {batch["id"]}: max_tokens must be positive')
                
                batch['max_tokens'] = max_tokens
            else:
                batch['max_tokens'] = None  # Unlimited batch
            
            # Initialize tokens_sold if missing
            if 'tokens_sold' not in batch:
                batch['tokens_sold'] = 0
            else:
                try:
                    tokens_sold = int(batch['tokens_sold'])
                except (ValueError, TypeError):
                    raise ValueError(f'Batch {batch["id"]}: tokens_sold must be a number')
                
                if tokens_sold < 0:
                    raise ValueError(f'Batch {batch["id"]}: tokens_sold cannot be negative')
                
                batch['tokens_sold'] = tokens_sold
        
        return v

    @validator('token_price')
    def validate_token_price(cls, v):
        if v <= 0:
            raise ValueError('Token price must be greater than 0')
        if v > 1000:
            raise ValueError('Token price cannot exceed $1000 per token')
        return round(v, 9)  # Gwei-level precision for billion+ supply tokens

    @validator('tokenomics')
    def validate_tokenomics(cls, v):
        if not v or len(v) == 0:
            return []  # Tokenomics is optional
        
        if len(v) > 10:
            raise ValueError('Maximum 10 tokenomics allocations allowed')
        
        # Validate each allocation
        for allocation in v:
            if not isinstance(allocation, dict):
                raise ValueError('Each allocation must be an object with label and percentage')
            
            if 'label' not in allocation or 'percentage' not in allocation:
                raise ValueError('Each allocation must have label and percentage fields')
            
            label = str(allocation['label']).strip()
            if not label or len(label) < 1 or len(label) > 50:
                raise ValueError('Allocation label must be 1-50 characters')
            
            try:
                percentage = float(allocation['percentage'])
            except (ValueError, TypeError):
                raise ValueError('Allocation percentage must be a number')
            
            if percentage <= 0 or percentage > 100:
                raise ValueError('Allocation percentage must be greater than 0 and max 100%')
        
        # Validate sum equals 100%
        total_percentage = sum(float(allocation['percentage']) for allocation in v)
        if abs(total_percentage - 100.0) > 0.01:  # Allow 0.01% tolerance for floating point
            raise ValueError(f'Tokenomics percentages must sum to 100% (current: {total_percentage}%)')
        
        return v

    @validator('slug')
    def validate_slug(cls, v):
        import re
        if not v:
            raise ValueError('Slug is required')
        if len(v) < 3 or len(v) > 50:
            raise ValueError('Slug must be 3-50 characters')
        if not re.match(r'^[a-z0-9-]+$', v):
            raise ValueError('Slug can only contain lowercase letters, numbers, and hyphens')
        if v.startswith('-') or v.endswith('-'):
            raise ValueError('Slug cannot start or end with a hyphen')
        return v.lower()

    @validator('soft_cap', 'hard_cap')
    def validate_caps(cls, v):
        if v <= 0:
            raise ValueError('Funding cap must be positive')
        return v

    @validator('hard_cap')
    def validate_hard_cap(cls, v, values):
        if 'soft_cap' in values and v < values['soft_cap']:
            raise ValueError('Hard cap must be >= soft cap')
        return v

    @validator('duration_days')
    def validate_duration(cls, v):
        if v < 7 or v > 90:
            raise ValueError('Duration must be between 7 and 90 days')
        return v
    
    @validator('funding_wallet_address')
    def validate_wallet_address(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('Funding wallet address is required')
        # Basic USDT address validation (starts with T for TRC20 or 0x for ERC20/BEP20)
        v = v.strip()
        if not (v.startswith('T') or v.startswith('0x')):
            raise ValueError('Invalid wallet address format (must be TRC20 or ERC20/BEP20)')
        return v
    
    @validator('distribution_wallet_type')
    def validate_distribution_wallet_type(cls, v):
        valid_chains = ["ITC", "BTC", "ETH", "BSC", "POLYGON", "ARBITRUM", "OPTIMISM", "AVALANCHE", "SOLANA", "TRC20"]
        v = v.upper().strip()
        if v not in valid_chains:
            raise ValueError(f'Distribution wallet type must be one of: {", ".join(valid_chains)}')
        return v
    
    @validator('status')
    def validate_status(cls, v):
        valid_statuses = ["upcoming", "active", "distributing", "distributed", "cancelled"]
        if v.lower() not in valid_statuses:
            raise ValueError(f'Status must be one of: {", ".join(valid_statuses)}')
        return v.lower()
    
    @validator('distribution_deadline_type')
    def validate_deadline_type(cls, v):
        valid_types = ["hard_cap", "scheduled", "both"]
        if v.lower() not in valid_types:
            raise ValueError(f'Deadline type must be one of: {", ".join(valid_types)}')
        return v.lower()
    
    @validator('distribution_deadline')
    def validate_distribution_deadline(cls, v, values):
        if not v:
            # If scheduled or both, deadline is required
            if 'distribution_deadline_type' in values and values['distribution_deadline_type'] in ['scheduled', 'both']:
                raise ValueError('Distribution deadline is required for scheduled deadlines')
            return None
        
        # Validate ISO timestamp format
        try:
            from datetime import datetime, timezone
            deadline_dt = datetime.fromisoformat(v.replace('Z', '+00:00'))
            # Normalize to UTC-aware for comparison
            if deadline_dt.tzinfo is None:
                # Assume UTC if no timezone
                deadline_dt = deadline_dt.replace(tzinfo=timezone.utc)
            else:
                # Convert to UTC
                deadline_dt = deadline_dt.astimezone(timezone.utc)
            
            # Compare against UTC-aware now
            now_utc = datetime.now(timezone.utc)
            if deadline_dt <= now_utc:
                raise ValueError('Distribution deadline must be in the future')
            return v
        except ValueError:
            raise ValueError('Invalid ISO timestamp format for distribution deadline')


class ContributorContact(BaseModel):
    """Contributor contact information for token/reward distribution"""
    receiver_address: str
    email: str
    social_media: Optional[str] = ""
    
    @validator('receiver_address')
    def validate_receiver_address(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('Receiver wallet address is required')
        return v.strip()
    
    @validator('email')
    def validate_email(cls, v):
        import re
        if not v or len(v.strip()) == 0:
            raise ValueError('Email address is required')
        v = v.strip()
        # Basic email validation
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email address format')
        return v.lower()
    
    @validator('social_media')
    def validate_social_media(cls, v):
        if v:
            return v.strip()
        return ""


class ContributeRequest(BaseModel):
    project_id: str
    amount: float
    referral_code: Optional[str] = ""
    receiver_address: str  # Validated wallet address for distribution
    email: str  # Required for communication
    social_media: Optional[str] = ""  # Optional: Twitter/Telegram handle

    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Amount must be positive')
        return v
    
    @validator('receiver_address')
    def validate_receiver_address(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('Receiver wallet address is required for token distribution')
        return v.strip()


class TransitionProjectRequest(BaseModel):
    """Request to transition project status (PHASE 9)"""
    new_status: str
    
    @validator('new_status')
    def validate_new_status(cls, v):
        valid_statuses = ["upcoming", "active", "distributing", "distributed", "cancelled"]
        if v.lower() not in valid_statuses:
            raise ValueError(f'Status must be one of: {", ".join(valid_statuses)}')
        return v.lower()


class AddToWhitelistRequest(BaseModel):
    """Request to add username to project whitelist (PHASE 9)"""
    username: str
    
    @validator('username')
    def validate_username(cls, v):
        if not v or len(v.strip()) == 0:
            raise ValueError('Username is required')
        v = v.strip()
        if len(v) < 3 or len(v) > 50:
            raise ValueError('Username must be 3-50 characters')
        return v.lower()  # Normalize to lowercase


class RedemptionRequest(BaseModel):
    amount: float
    destination_chain: str
    destination_address: str

    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Amount must be positive')
        return v

    @validator('destination_chain')
    def validate_chain(cls, v):
        valid_chains = ["TRC20", "ERC20", "BEP20", "POLYGON", "ARBITRUM", "OPTIMISM", "AVALANCHE", "SOLANA"]
        if v.upper() not in valid_chains:
            raise ValueError(f'Chain must be one of: {", ".join(valid_chains)}')
        return v.upper()


class ProcessRedemptionRequest(BaseModel):
    redemption_id: str
    action: str  # "approve" or "reject"
    admin_notes: Optional[str] = ""
    tx_id: Optional[str] = ""  # Transaction ID for on-chain verification
    explorer_link: Optional[str] = ""  # Direct link to block explorer

    @validator('action')
    def validate_action(cls, v):
        if v not in ["approve", "reject"]:
            raise ValueError('Action must be approve or reject')
        return v


class ProcessKYCRequest(BaseModel):
    username: str
    approved: bool
    admin_notes: Optional[str] = ""


class KYCSubmission(BaseModel):
    full_name: str
    email: str
    country: str
    id_document_url: str
    selfie_url: str
    address_proof_url: Optional[str] = ""
    tax_id: Optional[str] = ""


class ReviewProjectRequest(BaseModel):
    action: str  # "approve" or "reject"
    admin_notes: Optional[str] = ""

    @validator('action')
    def validate_action(cls, v):
        if v not in ["approve", "reject"]:
            raise ValueError('Action must be approve or reject')
        return v


class ReferralCodeCreate(BaseModel):
    referral_code: str
    rate_type: str  # 'percentage' or 'fixed'
    rate_amount: float
    payout_address: str  # USDT address (TRC20, ERC20, BEP20, etc)


# ========================
# REDIS HELPERS
# ========================


async def get_redis() -> redis.Redis:
    """Get Redis connection"""
    return await redis.from_url(settings.REDIS_URL, decode_responses=True)


async def get_usdv_balance(redis_client: redis.Redis, username: str) -> float:
    """Get user's USDv balance"""
    balance = await redis_client.get(f"inews:launchpad:usdv:balance:{username}"
                                     )
    return float(balance) if balance else 0.0


# ========================
# DEPOSIT & CLAIM ENDPOINTS
# ========================


@router.post("/deposit/create")
async def create_deposit_invoice(
    request: DepositRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """
    Create NowPayments invoice for native crypto deposits (ETH, BNB, BTC)
    Returns payment_url and payment_id for user to complete payment
    """
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    # Map chain to NowPayments currency (all lowercase per API spec)
    currency_map = {
        "BTC": "btc",
        "LTC": "ltc",
        "ETH": "eth",
        "ETC": "etc",
        "TRX": "trx",
        "BNB": "bnbbsc",       # BNB on BSC network
        "AAVE": "aave",
        "AVAX": "avax",
        "XRP": "xrp",
        "DOGE": "doge",
        "RVN": "rvn",
        "CRO": "cro",          # Cronos (formerly MCO)
        "LINK": "link",
        "SHIB": "shib",
        "XTZ": "xtz",
        "DAI": "dai",
        "USDC": "usdc",
        "BUSD": "busd",
        "CUSD": "cusd",        # Celo Dollar
        "PYUSD": "pyusd",      # PayPal USD
        "FDUSD": "fdusd"       # First Digital USD
    }
    currency = currency_map.get(request.chain)
    
    if not currency:
        raise HTTPException(status_code=400, detail=f"Unsupported chain: {request.chain}")

    # Create invoice
    invoice_result = await nowpayments.create_deposit_invoice(
        username=current_user["username"],
        usd_amount=request.amount,
        currency=currency,
        chain=request.chain)

    await redis_client.aclose()

    if not invoice_result.get("success"):
        raise HTTPException(status_code=500,
                            detail=invoice_result.get(
                                "error", "Failed to create payment invoice"))

    return {
        "success": True,
        "token_id": invoice_result.get("token_id"),
        "invoice_id": invoice_result["invoice_id"],
        "payment_url": invoice_result["payment_url"],
        "pay_address": invoice_result.get("pay_address"),
        "pay_amount": invoice_result.get("pay_amount"),
        "pay_currency": invoice_result["pay_currency"],
        "amount": request.amount,
        "chain": request.chain,
        "instructions": "Complete payment via the link. After blockchain confirmation, you'll receive a payment_id to claim your iUSD."
    }


@router.post("/deposit/create-usdt")
async def create_usdt_deposit_invoice(
    request: USDTDepositRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """
    Create NowPayments invoice for USDT deposits on multiple chains
    Supports TRC20, ERC20, BEP20, Polygon, Arbitrum, Optimism, Avalanche, Solana
    """
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    # Map chain to NowPayments USDT currency codes
    usdt_currency_map = {
        "TRC20": "usdttrc20",      # Tron
        "ERC20": "usdterc20",      # Ethereum
        "BEP20": "usdtbsc",        # BSC (Binance Smart Chain)
        "POLYGON": "usdtmatic",    # Polygon
        "ARBITRUM": "usdtarbitrum",# Arbitrum
        "OPTIMISM": "usdtoptimism",# Optimism
        "AVALANCHE": "usdtavaxc",  # Avalanche C-Chain
        "SOLANA": "usdtsol"        # Solana
    }
    currency = usdt_currency_map.get(request.chain)
    
    if not currency:
        raise HTTPException(status_code=400, detail=f"Unsupported USDT chain: {request.chain}")

    # Create invoice
    invoice_result = await nowpayments.create_deposit_invoice(
        username=current_user["username"],
        usd_amount=request.amount,
        currency=currency,
        chain=request.chain)

    await redis_client.aclose()

    if not invoice_result.get("success"):
        raise HTTPException(status_code=500,
                            detail=invoice_result.get(
                                "error", "Failed to create payment invoice"))

    return {
        "success":
        True,
        "token_id":
        invoice_result.get("token_id"),
        "invoice_id":
        invoice_result["invoice_id"],
        "payment_url":
        invoice_result["payment_url"],
        "pay_address":
        invoice_result.get("pay_address"),
        "pay_amount":
        invoice_result.get("pay_amount"),
        "pay_currency":
        invoice_result["pay_currency"],
        "amount":
        request.amount,
        "chain":
        request.chain,
        "created_at":
        invoice_result.get("created_at"),
        "instructions":
        f"Send USDT ({request.chain}) to the payment URL. Your deposit will be credited automatically after confirmation."
    }


@router.post("/deposit/create-usdc")
async def create_usdc_deposit_invoice(
    request: USDTDepositRequest,  # Reuse same request model (amount + chain)
    current_user: dict = Depends(get_current_inews_user)):
    """
    Create NowPayments invoice for USDC deposits on multiple chains
    Supports TRC20, ERC20, BEP20, Polygon, Arbitrum, Optimism, Avalanche, Solana
    """
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    # Map chain to NowPayments USDC currency codes
    usdc_currency_map = {
        "TRC20": "usdctrc20",      # Tron
        "ERC20": "usdc",           # Ethereum (native USDC)
        "BEP20": "usdcbsc",        # BSC (Binance Smart Chain)
        "POLYGON": "usdcmatic",    # Polygon
        "ARBITRUM": "usdcarbitrum",# Arbitrum
        "OPTIMISM": "usdcoptimism",# Optimism
        "AVALANCHE": "usdcavaxc",  # Avalanche C-Chain
        "SOLANA": "usdcsol"        # Solana
    }
    currency = usdc_currency_map.get(request.chain)
    
    if not currency:
        raise HTTPException(status_code=400, detail=f"Unsupported USDC chain: {request.chain}")

    # Create invoice
    invoice_result = await nowpayments.create_deposit_invoice(
        username=current_user["username"],
        usd_amount=request.amount,
        currency=currency,
        chain=request.chain)

    await redis_client.aclose()

    if not invoice_result.get("success"):
        raise HTTPException(status_code=500,
                            detail=invoice_result.get(
                                "error", "Failed to create payment invoice"))

    return {
        "success": True,
        "token_id": invoice_result.get("token_id"),
        "invoice_id": invoice_result["invoice_id"],
        "payment_url": invoice_result["payment_url"],
        "pay_address": invoice_result.get("pay_address"),
        "pay_amount": invoice_result.get("pay_amount"),
        "pay_currency": invoice_result["pay_currency"],
        "amount": request.amount,
        "chain": request.chain,
        "created_at": invoice_result.get("created_at"),
        "instructions": f"Send USDC ({request.chain}) to the payment URL. Your deposit will be credited automatically after confirmation."
    }


@router.post("/deposit/claim")
async def claim_usdv(request: ClaimUSDvRequest,
                     current_user: dict = Depends(get_current_inews_user)):
    """
    Claim USDv after completing NowPayments invoice
    User provides payment_id, we verify and mint USDv
    """
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    # Load Lua scripts
    from launchpad.lua_loader import lua_loader
    if not lua_loader.scripts:
        lua_loader.load_all_scripts()
        await lua_loader.register_scripts(redis_client)

    # Process payment with NowPayments verification
    result = await nowpayments.process_completed_payment(
        payment_id=request.payment_id,
        lua_script_runner=lambda script_name, keys, args: lua_loader.execute(
            redis_client, script_name, keys=keys, args=args))

    await redis_client.aclose()

    if not result.get("success"):
        if result.get("already_processed"):
            raise HTTPException(status_code=400,
                                detail="Payment already claimed")
        raise HTTPException(status_code=400,
                            detail=result.get("error", "Claim failed"))

    iusd_amount = result.get("iusd_minted", result.get("usdv_minted", 0))
    return {
        "success": True,
        "iusd_minted": iusd_amount,
        "username": result["username"],
        "payment_id": result["payment_id"],
        "message": f"Successfully minted ${iusd_amount:.2f} iUSD!"
    }


@router.get("/config")
async def get_platform_config():
    """Get LaunchPad platform configuration (public endpoint)"""
    return {
        "success": True,
        "config": {
            "contribution_fee": float(os.getenv("LAUNCHPAD_CONTRIBUTION_FEE", "0.03")),
            "redemption_fee": float(os.getenv("LAUNCHPAD_REDEMPTION_FEE", "0.15")),
            "min_deposit": 20.0,
            "supported_chains": ["TRC20", "ERC20", "BEP20", "POLYGON", "ARBITRUM", "OPTIMISM", "AVALANCHE", "SOLANA"],
        }
    }


@router.get("/balance")
async def get_balance(current_user: dict = Depends(get_current_inews_user)):
    """Get user's USDv balance"""
    redis_client = await get_redis()
    balance = await get_usdv_balance(redis_client, current_user["username"])
    await redis_client.aclose()

    return {"success": True, "balance": balance, "username": current_user["username"]}


# ========================
# WALLET VALIDATION ENDPOINT
# ========================

class WalletValidateRequest(BaseModel):
    """Request model for wallet validation"""
    address: str
    chain: str


@router.post("/wallet/validate")
async def validate_wallet(
    request: WalletValidateRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Validate wallet address for specified blockchain
    
    Body:
        address: Wallet address to validate
        chain: Blockchain type (BTC, ETH, BSC, POLYGON, ARBITRUM, OPTIMISM, AVALANCHE, SOLANA, TRC20)
    
    Returns:
        {
            "success": bool,
            "valid": bool,
            "chain": str (display name),
            "address": str (trimmed),
            "message": Optional[str] (error if invalid)
        }
    """
    from utils.wallet_validation import validate_wallet_address
    
    # Validate address
    result = validate_wallet_address(request.address, request.chain)
    
    return {
        "success": True,
        **result
    }


@router.get("/deposits")
async def get_user_deposits(current_user: dict = Depends(get_current_inews_user)):
    """Get all deposits for the current user (pending, completed, failed, etc)"""
    redis_client = await get_redis()
    username = current_user["username"]
    
    # Get all invoice IDs for this user (sorted by timestamp, most recent first)
    user_invoices_key = f"inews:launchpad:user:{username}:invoices"
    invoice_ids = await redis_client.zrevrange(user_invoices_key, 0, -1)
    
    deposits = []
    for invoice_id_bytes in invoice_ids:
        invoice_id = invoice_id_bytes.decode() if isinstance(invoice_id_bytes, bytes) else str(invoice_id_bytes)
        invoice_key = f"inews:launchpad:invoice:{invoice_id}"
        invoice_data = await redis_client.hgetall(invoice_key)
        
        if invoice_data:
            # Handle both byte and string keys from Redis
            def get_field(data, key):
                # Try byte key first, then string key
                val = data.get(key.encode() if isinstance(key, str) else key)
                if val is None:
                    val = data.get(key.decode() if isinstance(key, bytes) else key)
                if val is None:
                    return ""
                return val.decode() if isinstance(val, bytes) else str(val)
            
            usd_amt = float(get_field(invoice_data, "usd_amount") or "0")
            deposit = {
                "invoice_id": invoice_id,
                "payment_id": get_field(invoice_data, "payment_id") or None,
                "token_id": get_field(invoice_data, "token_id") or None,
                "usd_amount": usd_amt,
                "chain": get_field(invoice_data, "chain"),
                "status": get_field(invoice_data, "status") or "pending",
                "payment_url": get_field(invoice_data, "payment_url"),
                "pay_currency": get_field(invoice_data, "currency"),
                "pay_amount": get_field(invoice_data, "pay_amount") or None,
                "created_at": get_field(invoice_data, "created_at"),
                "processed": get_field(invoice_data, "processed") == "true"
            }
            deposits.append(deposit)
    
    await redis_client.aclose()
    
    return {"deposits": deposits, "count": len(deposits)}


@router.post("/deposit/ipn")
async def nowpayments_ipn_webhook(ipn_data: dict):
    """
    IPN (Instant Payment Notification) webhook from NowPayments
    Automatically processes payments when they complete
    """
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    # Handle IPN notification
    result = await nowpayments.handle_ipn_callback(ipn_data)

    await redis_client.aclose()

    # Always return 200 to NowPayments to acknowledge receipt
    return {"status": "ok", "received": True}


@router.get("/deposit/currencies")
async def get_available_currencies():
    """Get list of available cryptocurrencies for deposits"""
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    result = await nowpayments.get_available_currencies()

    await redis_client.aclose()

    if not result.get("success"):
        raise HTTPException(status_code=500,
                            detail="Failed to fetch currencies")

    return {"success": True, "currencies": result["currencies"]}


@router.get("/deposit/history")
async def get_deposit_history(
        current_user: dict = Depends(get_current_inews_user)):
    """Get user's deposit invoice history"""
    redis_client = await get_redis()
    nowpayments = NowPaymentsService(redis_client)

    invoices = await nowpayments.get_user_invoices(current_user["username"])

    await redis_client.aclose()

    return {"success": True, "invoices": invoices}


# ========================
# PROJECT ENDPOINTS
# ========================


@router.post("/project/create")
async def create_project(request: CreateProjectRequest,
                         current_user: dict = Depends(get_current_inews_user)):
    """
    Create a new project (draft status)
    Only KYC-verified PREMIUM creators can create projects
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Check KYC status using helper
    kyc_data = await lp_redis.get_kyc_status(current_user['username'])
    if not kyc_data or kyc_data.get("status") != "approved":
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail=
            "KYC verification required to create projects. Please submit KYC documents first."
        )

    # Check premium subscription status (matching iNEWS subscription endpoint logic)
    subscription_data = await redis_client.hgetall(f"inews:subscription:{current_user['username']}")
    
    is_premium = False
    if subscription_data and subscription_data.get("is_active") == "true":
        end_date_str = subscription_data.get("end_date")
        if end_date_str:
            from datetime import datetime
            try:
                end_date = datetime.fromisoformat(end_date_str)
                if end_date > datetime.utcnow():
                    is_premium = True
            except (ValueError, KeyError):
                pass
    
    if not is_premium:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Premium subscription required to create projects. Upgrade to Premium to unlock project creation."
        )

    # LISTING DEPOSIT: Require $100 commitment (anti-spam/scam)
    # Refunded automatically on successful finalization (soft cap reached)
    # User chooses which currency to pay with (iUSD or USDx)
    LISTING_DEPOSIT_AMOUNT = float(os.getenv("LAUNCHPAD_LISTING_DEPOSIT", "100.0"))
    deposit_currency = request.listing_deposit_currency  # "iusd" or "usdx"
    deposit_source = None
    
    from news.atomic_balance import USDxCreatorBalanceManager
    usdx_manager = USDxCreatorBalanceManager(redis_client)
    
    if deposit_currency == "iusd":
        # User chose to pay with iUSD (LaunchPad balance)
        iusd_result = await lp_redis.deduct_iusd(
            username=current_user['username'],
            amount=LISTING_DEPOSIT_AMOUNT,
            description=f"Listing deposit for project creation",
            reference_id="listing_deposit"
        )
        
        if iusd_result.get("success"):
            deposit_source = "iusd"
        else:
            iusd_balance = await lp_redis.get_usdv_balance(current_user['username'])
            await redis_client.aclose()
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient iUSD balance for listing deposit. You need ${LISTING_DEPOSIT_AMOUNT:.2f} iUSD. Your balance: ${iusd_balance:.2f} iUSD. This deposit is refunded when your project successfully reaches soft cap and finalizes."
            )
    else:
        # User chose to pay with USDx (main iNEWS wallet)
        usdx_success, new_balance, tx_id = await usdx_manager.deduct_tip(
            user_id=current_user['username'],
            amount=LISTING_DEPOSIT_AMOUNT,
            description=f"LaunchPad listing deposit",
            reference_id="listing_deposit"
        )
        
        if usdx_success:
            deposit_source = "usdx"
        else:
            usdx_balance = await usdx_manager.get_balance(current_user['username'])
            await redis_client.aclose()
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient USDx balance for listing deposit. You need ${LISTING_DEPOSIT_AMOUNT:.2f} USDx. Your balance: ${usdx_balance:.2f} USDx. This deposit is refunded when your project successfully reaches soft cap and finalizes."
            )

    # Check slug uniqueness
    slug_exists = await redis_client.exists(f"inews:launchpad:slug:{request.slug}")
    if slug_exists:
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail="This slug is already taken")

    # Create project using helper function
    project_id = await lp_redis.create_project(
        creator=current_user["username"],
        title=request.title,
        slug=request.slug,
        description=request.description,
        category=request.category,
        soft_cap=request.soft_cap,
        hard_cap=request.hard_cap,
        duration_days=request.duration_days,
        image_url=request.image_url or "",
        funding_wallet_address=request.funding_wallet_address,
        distribution_wallet_type=request.distribution_wallet_type,
        referral_enabled=request.referral_enabled,
        referral_type=request.referral_type or "percentage",
        referral_amount=request.referral_amount or 0.0,
        founder_name=request.founder_name or "",
        website=request.website or "",
        github=request.github or "",
        twitter=request.twitter or "",
        telegram=request.telegram or "",
        discord=request.discord or "",
        # PHASE 9: Lifecycle parameters
        status=request.status,
        distribution_deadline_type=request.distribution_deadline_type,
        distribution_deadline=request.distribution_deadline,
        whitelist_enabled=request.whitelist_enabled,
        # TASK 19: Tokenomics
        tokenomics=request.tokenomics or [],
        # TASK 18: Fixed Token Price
        token_price=request.token_price,
        token_symbol=request.token_symbol,
        # PHASE 10: Batched Token Pricing
        token_batches=request.token_batches or [],
        batched_pricing_enabled=request.batched_pricing_enabled,
        # PHASE 10: Token Supply Cap
        max_supply=request.max_supply,
        # LISTING DEPOSIT (anti-spam)
        listing_deposit=LISTING_DEPOSIT_AMOUNT,
        listing_deposit_source=deposit_source,  # "iusd" or "usdx"
        listing_deposit_refunded=False,
        # PHASE 13: Investor Pitch Media System
        video_url=request.video_url or "",
        whitepaper_url=request.whitepaper_url or "",
        pitch_problem=request.pitch_problem or "",
        pitch_solution=request.pitch_solution or "",
        pitch_why_now=request.pitch_why_now or "",
        pitch_why_us=request.pitch_why_us or "",
        pitch_features=request.pitch_features or "",
        pitch_vision=request.pitch_vision or ""
    )

    # Update platform stats
    await lp_redis.update_stats_on_project_creation()

    await redis_client.aclose()

    currency_display = "iUSD" if deposit_source == "iusd" else "USDx"
    return {
        "success": True,
        "project_id": project_id,
        "status": request.status,
        "listing_deposit": LISTING_DEPOSIT_AMOUNT,
        "listing_deposit_currency": currency_display,
        "message": f"Project created successfully! ${LISTING_DEPOSIT_AMOUNT:.2f} {currency_display} listing deposit deducted. This will be refunded when your project reaches soft cap and finalizes."
    }


@router.post("/projects/{project_id}/transition")
async def transition_project_status(
    project_id: str,
    request: TransitionProjectRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Transition project status (PHASE 9: Lifecycle Management)
    
    Creator-only endpoint for manual status transitions:
    - upcoming → active (publish project)
    - active → cancelled (enable refunds)
    - distributing → distributed (mark tokens sent)
    
    Auto-transitions (hard cap/deadline) happen automatically.
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project to check creator ownership
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify creator ownership
    if project.get("creator") != current_user["username"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator can change project status"
        )
    
    current_status = project.get("status", "")
    
    # CRITICAL FIX: Calculate raised from actual contributions for accurate state transitions
    # This ensures soft cap checks and fund releases use the correct amount
    contributions_key = f"inews:launchpad:project:{project_id}:contributions"
    contribution_ids = await redis_client.zrange(contributions_key, 0, -1)
    calculated_raised = 0.0
    for contrib_id in contribution_ids:
        contrib_key = f"inews:launchpad:contribution:{contrib_id}"
        contrib_data = await redis_client.hgetall(contrib_key)
        if contrib_data:
            amount = float(contrib_data.get("net_amount") or contrib_data.get("amount") or 0)
            calculated_raised += amount
    
    # Update stored raised if different (ensures list endpoints show correct value)
    stored_raised = float(project.get("raised", "0"))
    if abs(calculated_raised - stored_raised) > 0.01:
        await redis_client.hset(
            f"inews:launchpad:project:{project_id}",
            "raised", str(round(calculated_raised, 2))
        )
    
    # Use calculated raised for all checks
    raised = calculated_raised
    
    # GUARD: active→distributing requires soft cap to be met
    # This allows creators to "Finalize Early" when supply runs out or they want to end the sale
    if current_status == "active" and request.new_status == "distributing":
        soft_cap = float(project.get("soft_cap", "0"))
        
        if soft_cap > 0 and raised < soft_cap:
            await redis_client.aclose()
            raise HTTPException(
                status_code=400,
                detail=f"Cannot finalize early - soft cap not reached. Raised: ${raised:.2f} / Soft Cap: ${soft_cap:.2f}. You can cancel the project to refund backers."
            )
        # If soft cap is 0 or reached, allow the transition
    
    # GUARD: Only allow these manual transitions:
    # - upcoming → active (publish)
    # - active → cancelled (refund backers)
    # - active → distributing (finalize early - ONLY if soft cap reached)
    # - distributing → distributed (mark tokens sent)
    allowed_manual_transitions = {
        "upcoming": ["active", "cancelled"],
        "active": ["cancelled", "distributing"],  # distributing allowed if soft cap met (checked above)
        "distributing": ["distributed"]
    }
    
    if current_status in allowed_manual_transitions:
        if request.new_status not in allowed_manual_transitions[current_status]:
            await redis_client.aclose()
            raise HTTPException(
                status_code=400,
                detail=f"Manual transition {current_status}→{request.new_status} not allowed. Allowed: {', '.join(allowed_manual_transitions[current_status])}"
            )
    
    # Perform transition using helper function
    result = await lp_redis.transition_project_status(
        project_id=project_id,
        new_status=request.new_status,
        trigger="manual"
    )
    
    if not result["success"]:
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail=result["error"])
    
    # CRITICAL: Release funds to creator when transitioning to "distributed"
    funds_released = 0.0
    deposit_refunded = 0.0
    deposit_refund_currency = None
    
    if request.new_status == "distributed" and current_status == "distributing":
        # Use the already-calculated raised from contributions (not stored value)
        soft_cap = float(project.get("soft_cap", "0"))
        creator = project.get("creator")
        
        if raised > 0 and creator:
            creator_balance_key = f"inews:launchpad:usdv:balance:{creator}"
            current_balance = float(await redis_client.get(creator_balance_key) or "0")
            new_balance = current_balance + raised
            await redis_client.set(creator_balance_key, str(new_balance))
            funds_released = raised
            
            # CRITICAL: Zero out project.raised to prevent double-counting in treasury
            # Funds have moved from project escrow to creator balance
            import time
            await redis_client.hset(
                f"inews:launchpad:project:{project_id}",
                mapping={
                    "raised": "0",
                    "funds_released": str(raised),
                    "funds_released_at": str(int(time.time()))
                }
            )
        
        # LISTING DEPOSIT REFUND: Refund $100 if soft cap was reached
        listing_deposit = float(project.get("listing_deposit", "100.0"))
        listing_deposit_source = project.get("listing_deposit_source", "iusd")
        listing_deposit_refunded = project.get("listing_deposit_refunded", "false") == "true"
        
        if raised >= soft_cap and not listing_deposit_refunded and creator:
            # Refund to the same wallet they paid from
            if listing_deposit_source == "iusd":
                # Refund to iUSD (LaunchPad balance) using atomic method
                # NOTE: mint=False because deposit was held in escrow, not burned
                refund_result = await lp_redis.add_iusd(
                    username=creator,
                    amount=listing_deposit,
                    description=f"Listing deposit refund - project {project_id[:8]} successful",
                    reference_id=f"listing_refund_{project_id}",
                    mint=False
                )
                if refund_result.get("success"):
                    deposit_refunded = listing_deposit
                    deposit_refund_currency = "iUSD"
            else:
                # Refund to USDx (main iNEWS wallet) using atomic method
                from news.atomic_balance import USDxCreatorBalanceManager
                usdx_manager = USDxCreatorBalanceManager(redis_client)
                
                refund_success, new_bal, tx_id = await usdx_manager.add_tip(
                    user_id=creator,
                    amount=listing_deposit,
                    description=f"LaunchPad listing deposit refund - project successful",
                    reference_id=f"listing_refund_{project_id}"
                )
                if refund_success:
                    deposit_refunded = listing_deposit
                    deposit_refund_currency = "USDx"
            
            # Mark deposit as refunded in project record
            if deposit_refunded > 0:
                await redis_client.hset(
                    f"inews:launchpad:project:{project_id}",
                    "listing_deposit_refunded", "true"
                )
    
    await redis_client.aclose()
    
    message = f"Project transitioned from {result['old_status']} to {result['new_status']}"
    if funds_released > 0:
        message += f". ${funds_released:.2f} iUSD released to your creator balance!"
    if deposit_refunded > 0:
        message += f" Your ${deposit_refunded:.2f} listing deposit has been refunded to your {deposit_refund_currency} wallet!"
    
    return {
        "success": True,
        "project_id": project_id,
        "old_status": result["old_status"],
        "new_status": result["new_status"],
        "funds_released": funds_released,
        "deposit_refunded": deposit_refunded,
        "deposit_refund_currency": deposit_refund_currency,
        "message": message
    }


@router.post("/projects/{project_id}/cancel")
async def cancel_project(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Cancel project and refund all backers (TASK 17: Cancellation System)
    
    Creator-only endpoint for cancelling projects.
    - Transitions project status to 'cancelled'
    - Automatically refunds all backers (original amount minus 3% platform fee)
    - Only works for 'upcoming' or 'active' projects
    - NO REFUNDS for 'distributing' or 'distributed' projects (final states)
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project to check creator ownership and status
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify creator ownership
    if project.get("creator") != current_user["username"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator can cancel the project"
        )
    
    current_status = project.get("status", "")
    
    # Only allow cancellation for 'upcoming' or 'active' projects
    if current_status not in ["upcoming", "active"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel project in '{current_status}' status. Only 'upcoming' or 'active' projects can be cancelled."
        )
    
    # Step 1: Transition project status to 'cancelled'
    transition_result = await lp_redis.transition_project_status(
        project_id=project_id,
        new_status="cancelled",
        trigger="manual_cancel"
    )
    
    if not transition_result["success"]:
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail=transition_result["error"])
    
    # Step 2: Execute cancel_project.lua to refund all backers
    from launchpad.lua_loader import lua_loader
    from datetime import datetime
    import os
    
    # Get platform fee from environment (default: 3%)
    platform_fee_pct = float(os.getenv("LAUNCHPAD_CONTRIBUTION_FEE", "0.03"))
    timestamp = datetime.utcnow().isoformat()
    
    refund_result = await lua_loader.execute(
        redis_client=redis_client,
        script_name="cancel_project",
        keys=[],
        args=[project_id, platform_fee_pct, timestamp]
    )
    
    await redis_client.aclose()
    
    # Parse Lua result
    if refund_result.get("success"):
        return {
            "success": True,
            "project_id": project_id,
            "old_status": transition_result["old_status"],
            "new_status": "cancelled",
            "refund_count": refund_result.get("refund_count", 0),
            "total_refunded": refund_result.get("total_refunded", 0),
            "total_fees_kept": refund_result.get("total_fees_kept", 0),
            "platform_fee_pct": platform_fee_pct,
            "message": refund_result.get("message", "Project cancelled and backers refunded")
        }
    else:
        # Refund failed (shouldn't happen with proper status checks)
        raise HTTPException(
            status_code=500,
            detail=f"Project cancelled but refund failed: {refund_result.get('error', 'Unknown error')}"
        )


@router.post("/projects/{project_id}/whitelist")
async def add_to_whitelist(
    project_id: str,
    request: AddToWhitelistRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Add username to project whitelist (PHASE 9: Upcoming Projects)
    
    Creator-only endpoint for whitelisting contributors before project goes live.
    Only works for 'upcoming' projects. Whitelists by USERNAME not wallet address.
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project to check creator ownership and status
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify creator ownership
    if project.get("creator") != current_user["username"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator can manage the whitelist"
        )
    
    # Only allow whitelist for upcoming projects
    if project.get("status") != "upcoming":
        await redis_client.aclose()
        raise HTTPException(
            status_code=400,
            detail="Whitelist can only be modified for 'upcoming' projects"
        )
    
    # Add to whitelist (using current timestamp as score for ordering)
    from datetime import datetime
    timestamp = datetime.utcnow().timestamp()
    whitelist_key = f"inews:launchpad:project:{project_id}:whitelist"
    await redis_client.zadd(whitelist_key, {request.username: timestamp})
    
    await redis_client.aclose()
    
    return {
        "success": True,
        "project_id": project_id,
        "username": request.username,
        "message": "Username added to whitelist"
    }


@router.get("/projects/{project_id}/whitelist")
async def get_whitelist(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get project whitelist (PHASE 9: Creator-Only Access)
    
    Returns list of whitelisted usernames for upcoming projects.
    Only the project creator can view the whitelist.
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project to check creator ownership
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify creator ownership
    if project.get("creator") != current_user["username"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator can view the whitelist"
        )
    
    # Get whitelist usernames (most recent first)
    whitelist_key = f"inews:launchpad:project:{project_id}:whitelist"
    usernames = await redis_client.zrevrange(whitelist_key, 0, -1, withscores=True)
    
    # Format response
    whitelist = []
    for username_score in usernames:
        if isinstance(username_score, tuple):
            username, timestamp = username_score
            whitelist.append({
                "username": username,
                "added_at": datetime.fromtimestamp(timestamp).isoformat()
            })
        else:
            # Fallback if no scores
            whitelist.append({
                "username": username_score,
                "added_at": ""
            })
    
    await redis_client.aclose()
    
    return {
        "success": True,
        "project_id": project_id,
        "whitelist": whitelist,
        "total": len(whitelist)
    }


@router.get("/projects/live")
async def get_live_projects(limit: int = 20, offset: int = 0):
    """Get active projects (PHASE 9: returns 'active' status)"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    projects = await lp_redis.get_projects_by_status("active", limit, offset)

    for project in projects:
        project["backers_count"] = await lp_redis.get_project_backers_count(
            project["project_id"])
        project["contributions_count"] = await lp_redis.get_project_contributions_count(
                project["project_id"])

    await redis_client.aclose()

    return {
        "projects": projects,
        "total": len(projects),
        "offset": offset,
        "limit": limit
    }


@router.get("/projects/all")
async def get_all_projects_explore(limit: int = 100, offset: int = 0):
    """Get all projects across all statuses for explore page"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    all_projects = []
    
    # Fetch from all relevant statuses
    for status in ["active", "distributing", "distributed"]:
        projects = await lp_redis.get_projects_by_status(status, limit, offset)
        all_projects.extend(projects)

    # Enrich with backer/contribution counts
    for project in all_projects:
        project["backers_count"] = await lp_redis.get_project_backers_count(
            project["project_id"])
        project["contributions_count"] = await lp_redis.get_project_contributions_count(
                project["project_id"])

    await redis_client.aclose()

    return {
        "projects": all_projects,
        "total": len(all_projects),
        "offset": offset,
        "limit": limit
    }


@router.get("/projects")
async def get_projects(status: Optional[str] = "active",
                       limit: int = 20,
                       offset: int = 0):
    """
    Get projects by status with pagination (PHASE 9: Lifecycle)
    
    Returns projects with full lifecycle metadata:
    - status, distribution_deadline_type, distribution_deadline
    - refund_policy, distributed_at, cancelled_at
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # PHASE 9: Lifecycle statuses only
    valid_statuses = ["upcoming", "active", "distributing", "distributed", "cancelled"]
    if status not in valid_statuses:
        await redis_client.aclose()
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}")

    # Get projects (returns all Redis fields including lifecycle metadata)
    projects = await lp_redis.get_projects_by_status(status, limit, offset)

    # Enrich with backer/contribution counts
    for project in projects:
        project["backers_count"] = await lp_redis.get_project_backers_count(
            project["project_id"])
        project["contributions_count"] = await lp_redis.get_project_contributions_count(
                project["project_id"])

    await redis_client.aclose()

    return {
        "projects": projects,
        "total": len(projects),
        "offset": offset,
        "limit": limit,
        "status": status
    }


@router.get("/my-projects")
async def get_my_projects(limit: int = 100, offset: int = 0, current_user: dict = Depends(get_current_inews_user)):
    """Get all projects created by the current user"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get creator's projects
    projects = await lp_redis.get_projects_by_creator(
        creator=current_user["username"],
        limit=limit,
        offset=offset
    )
    
    # Enrich projects with backer/contribution counts
    for project in projects:
        project["backers_count"] = await lp_redis.get_project_backers_count(
            project["project_id"])
        project["contributions_count"] = await lp_redis.get_project_contributions_count(
            project["project_id"])
    
    await redis_client.aclose()
    
    return {
        "success": True,
        "projects": projects,
        "total": len(projects),
        "offset": offset,
        "limit": limit
    }


@router.get("/project/{project_id}")
async def get_project(project_id: str):
    """Get detailed project information"""
    redis_client = await get_redis()

    project_key = f"inews:launchpad:project:{project_id}"
    project = await redis_client.hgetall(project_key)

    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Get backers count
    backers_key = f"inews:launchpad:project:{project_id}:backers"
    backers_count = await redis_client.scard(backers_key)

    # Get contributions count
    contributions_key = f"inews:launchpad:project:{project_id}:contributions"
    contributions_count = await redis_client.zcard(contributions_key)

    # CRITICAL FIX: Calculate raised from actual contributions (not stored value)
    # This ensures the UI always shows correct raised amount even if stored value is wrong
    contribution_ids = await redis_client.zrange(contributions_key, 0, -1)
    calculated_raised = 0.0
    for contrib_id in contribution_ids:
        contrib_key = f"inews:launchpad:contribution:{contrib_id}"
        contrib_data = await redis_client.hgetall(contrib_key)
        if contrib_data:
            # Use net_amount (what goes to project) for consistency
            amount = float(contrib_data.get("net_amount") or contrib_data.get("amount") or 0)
            calculated_raised += amount
    
    # Override stored raised with calculated value
    project["raised"] = str(round(calculated_raised, 2))

    await redis_client.aclose()

    project["project_id"] = project_id
    project["backers_count"] = backers_count
    project["contributions_count"] = contributions_count
    
    # TASK 19: Parse tokenomics JSON to array
    tokenomics_json = project.get("tokenomics", "[]")
    try:
        project["tokenomics"] = json.loads(tokenomics_json) if tokenomics_json else []
    except (json.JSONDecodeError, TypeError):
        project["tokenomics"] = []

    # PHASE 10: Parse token_batches JSON to array
    token_batches_json = project.get("token_batches", "[]")
    try:
        project["token_batches"] = json.loads(token_batches_json) if token_batches_json else []
    except (json.JSONDecodeError, TypeError):
        project["token_batches"] = []
    
    # PHASE 10: Convert batched_pricing_enabled string to boolean
    project["batched_pricing_enabled"] = project.get("batched_pricing_enabled", "false") == "true"

    # PHASE 10 FIX: Calculate current batch price dynamically based on which batch has available tokens
    # This ensures the UI always shows the correct current tranche price
    if project["batched_pricing_enabled"] and project["token_batches"]:
        current_batch_price = None
        current_batch_id = None
        current_batch_remaining = None
        
        for batch in project["token_batches"]:
            batch_max = batch.get("max_tokens")
            batch_sold = float(batch.get("tokens_sold", 0) or 0)
            
            # If max_tokens is None/null, this batch is unlimited
            if batch_max is None:
                current_batch_price = float(batch.get("price", 1.0))
                current_batch_id = batch.get("id")
                current_batch_remaining = None  # Unlimited
                break
            
            batch_max = float(batch_max)
            available = batch_max - batch_sold
            
            # Found a batch with available tokens
            if available > 0:
                current_batch_price = float(batch.get("price", 1.0))
                current_batch_id = batch.get("id")
                current_batch_remaining = available
                break
        
        # If all batches sold out, use the last batch price (or indicate sold out)
        if current_batch_price is None and project["token_batches"]:
            last_batch = project["token_batches"][-1]
            current_batch_price = float(last_batch.get("price", 1.0))
            current_batch_id = last_batch.get("id")
            current_batch_remaining = 0
        
        project["current_batch_price"] = current_batch_price
        project["current_batch_id"] = current_batch_id
        project["current_batch_remaining"] = current_batch_remaining

    # Add platform fees from environment (for frontend calculations)
    project["platform_contribution_fee"] = float(os.getenv("LAUNCHPAD_CONTRIBUTION_FEE", "0.03"))
    project["platform_redemption_fee"] = float(os.getenv("LAUNCHPAD_REDEMPTION_FEE", "0.15"))

    return project


@router.get("/project/{project_id}/contributors")
async def get_project_contributors(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Get contributor contact information for a project (creator-only)
    Returns: username, email, receiver_address, social_media, total_contributed
    
    **PII Security**: Rate limited, creator-only access
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project using LaunchPadRedis helper
    project = await lp_redis.get_project(project_id)
    
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # CRITICAL SECURITY CHECK: Deny access if creator field is missing (fail-safe for legacy projects)
    creator = project.get("creator")
    if not creator:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Project creator information unavailable - access denied for security"
        )
    
    # CRITICAL SECURITY CHECK: Verify user is the project creator OR super_admin BEFORE exposing PII
    is_super_admin = current_user.get("role") == "super_admin"
    is_creator = creator == current_user["username"]
    
    if not is_creator and not is_super_admin:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator or admin can access contributor information"
        )
    
    # Get token price for calculating tokens allocated
    token_price = float(project.get("token_price", "1") or "1")
    if token_price <= 0:
        token_price = 1.0
    
    # Get all contributions for this project
    contributions_key = f"inews:launchpad:project:{project_id}:contributions"
    contribution_ids = await redis_client.zrange(contributions_key, 0, -1)
    
    # Build individual contributions list (NOT consolidated)
    # Each contribution is a separate row with its own email/address
    contributions_list = []
    unique_backers = set()
    
    for contribution_id in contribution_ids:
        contrib_key = f"inews:launchpad:contribution:{contribution_id}"
        contrib = await redis_client.hgetall(contrib_key)
        
        if not contrib:
            continue
        
        backer = contrib.get("backer", "")
        # Use net_amount (actual funds to project) instead of amount (may include fee calc issues)
        net_amount = float(contrib.get("net_amount", 0))
        if net_amount == 0:
            # Fallback to amount if net_amount not available
            net_amount = float(contrib.get("amount", 0))
        email = contrib.get("email", "")
        receiver_address = contrib.get("receiver_address", "")
        social_media = contrib.get("social_media", "")
        timestamp = contrib.get("timestamp", "")
        # Use stored tokens_allocated instead of recalculating
        tokens_allocated = float(contrib.get("tokens_allocated", 0))
        if tokens_allocated == 0 and net_amount > 0:
            tokens_allocated = net_amount / token_price
        
        if backer:
            unique_backers.add(backer)
            
            # PRIVACY: For creators (non-admin), hide usernames
            # Admins get full access for support/auditing
            display_username = backer if is_super_admin else f"Backer #{len(contributions_list) + 1}"
            
            contributions_list.append({
                "contribution_id": contribution_id,
                "username": display_username,
                "email": email,
                "receiver_address": receiver_address,
                "social_media": social_media,
                "amount": net_amount,  # Show net amount (what went to project)
                "tokens_allocated": tokens_allocated,
                "timestamp": timestamp
            })
    
    await redis_client.aclose()
    
    # Sort by timestamp (most recent first)
    contributions_list.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    
    return {
        "success": True,
        "project_id": project_id,
        "project_title": project.get("title", ""),
        "token_symbol": project.get("token_symbol", "TOKEN"),
        "token_price": token_price,
        "total_contributions": len(contributions_list),
        "unique_backers": len(unique_backers),
        "contributors": contributions_list
    }


# ========================
# CONTRIBUTION ENDPOINTS
# ========================


@router.post("/contribute")
async def contribute_to_project(
    request: ContributeRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """
    Contribute USDv to a project (PHASE 9: Status gating + auto-transitions)
    
    Atomically deducts from user balance and adds to project.
    Includes: Wallet validation, contributor contact storage, lifecycle checks.
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project to verify distribution_wallet_type and status
    project = await lp_redis.get_project(request.project_id)
    
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # PHASE 9 TASK 8: Status gating (reject invalid states)
    project_status = project.get("status", "active")
    
    # Only 'active' projects accept contributions
    # Block ALL other statuses including 'upcoming'
    if project_status != "active":
        await redis_client.aclose()
        status_messages = {
            "upcoming": "This project is not yet live. Contributions will open once the fundraiser launches.",
            "distributing": "This project has ended and is now distributing tokens.",
            "distributed": "This project has completed token distribution.",
            "cancelled": "This project has been cancelled."
        }
        detail = status_messages.get(project_status, f"Cannot contribute to {project_status} project.")
        raise HTTPException(status_code=400, detail=detail)
    
    # Validate receiver_address against project's distribution_wallet_type
    distribution_chain = project.get("distribution_wallet_type", "ETH")
    from utils.wallet_validation import validate_wallet_address
    
    validation_result = validate_wallet_address(request.receiver_address, distribution_chain)
    if not validation_result.get("valid", False):
        await redis_client.aclose()
        raise HTTPException(
            status_code=400,
            detail=validation_result.get("message", f"Invalid {distribution_chain} wallet address")
        )

    # Load Lua scripts
    from launchpad.lua_loader import lua_loader
    if not lua_loader.scripts:
        lua_loader.load_all_scripts()
        await lua_loader.register_scripts(redis_client)

    # Generate contribution ID
    contribution_id = str(uuid.uuid4())

    # Platform fee in basis points (300 bps = 3%, configurable via env var)
    # Convert percentage to basis points: 0.03 → 300 bps
    platform_fee_pct = float(os.getenv("LAUNCHPAD_CONTRIBUTION_FEE", "0.03"))
    platform_fee_bps = int(platform_fee_pct * 10000)  # 0.03 * 10000 = 300 bps

    # PHASE 10: Execute atomic contribution + token allocation script
    # This script handles: balance deduction, token allocation (batched/fixed), max_supply enforcement
    # Everything is atomic - either all succeeds or all rolls back
    result = await lua_loader.execute(redis_client,
                                      "contribute_with_token_allocation",
                                      keys=[],
                                      args=[
                                          request.project_id,
                                          current_user["username"],
                                          str(request.amount),
                                          request.referral_code or "",
                                          str(platform_fee_bps),  # Pass as basis points for precision
                                          contribution_id,
                                          str(int(datetime.utcnow().timestamp()))  # Unix timestamp for Lua ZADD sorting
                                      ])

    # CRITICAL: Convert string booleans to Python bool
    if isinstance(result.get("success"), str):
        result["success"] = result["success"].lower() == "true"
    
    if not result.get("success"):
        await redis_client.aclose()
        error_msg = result.get("error", "Contribution failed")
        
        # Provide helpful error messages for common scenarios
        if error_msg == "max_supply_exceeded":
            max_supply = result.get("max_supply", 0)
            tokens_issued = result.get("tokens_issued", 0)
            available = result.get("available_tokens", 0)
            detail = f"Token supply exhausted! Max supply: {max_supply:,.2f}, already issued: {tokens_issued:,.2f}, available: {available:,.2f} tokens"
        elif error_msg == "hard_cap_exceeded":
            hard_cap = result.get("hard_cap", 0)
            current_raised = result.get("current_raised", 0)
            available = result.get("available", 0)
            detail = f"Hard cap exceeded! Target: ${hard_cap:,.2f}, raised: ${current_raised:,.2f}, available: ${available:,.2f}"
        elif error_msg == "insufficient_balance":
            balance = result.get("balance", 0)
            required = result.get("required", 0)
            detail = f"Insufficient balance! You have ${balance:,.2f} but need ${required:,.2f}"
        elif error_msg == "insufficient_batch_liquidity":
            requested = result.get("requested_amount", 0)
            allocated = result.get("allocated_amount", 0)
            tokens = result.get("tokens_allocated", 0)
            remaining = result.get("remaining_iusd", 0)
            detail = f"Insufficient tokens available! Requested: ${requested:,.2f}, could allocate: ${allocated:,.2f} ({tokens:,.2f} tokens), unfilled: ${remaining:,.2f}. All batches sold out."
        else:
            detail = error_msg
        
        raise HTTPException(status_code=400, detail=detail)
    
    # Extract token allocation details from atomic result
    tokens_allocated = float(result.get("tokens_allocated", 0))
    
    # Parse batch_breakdown from JSON string (Lua returns it as JSON to avoid Redis conversion issues)
    batch_breakdown_json = result.get("batch_breakdown_json", "null")
    batch_breakdown = None
    if batch_breakdown_json and batch_breakdown_json != "null":
        import json
        try:
            batch_breakdown = json.loads(batch_breakdown_json)
        except:
            batch_breakdown = None
    
    # Get average price and batch count from Lua result (calculated atomically)
    average_price = float(result.get("average_price", 0))
    num_batches_used = int(result.get("num_batches_used", 0))
    
    # Store contributor contact information (after atomic operation succeeds)
    contrib_key = f"inews:launchpad:contribution:{contribution_id}"
    await redis_client.hset(contrib_key, mapping={
        "receiver_address": request.receiver_address,
        "email": request.email.lower(),
        "social_media": request.social_media or "",
        "validation_status": "validated"
    })
    
    # Store contributor contact in project-specific hash for CSV export
    contributor_key = f"inews:launchpad:project:{request.project_id}:contributor:{current_user['username']}"
    await redis_client.hset(contributor_key, mapping={
        "username": current_user["username"],
        "receiver_address": request.receiver_address,
        "email": request.email.lower(),
        "social_media": request.social_media or "",
        "last_contribution": datetime.utcnow().isoformat()
    })
    
    # Add to contributors sorted set (for tracking)
    contributors_key = f"inews:launchpad:project:{request.project_id}:contributors"
    await redis_client.zadd(contributors_key, {current_user["username"]: datetime.utcnow().timestamp()})

    # PHASE 9 TASK 9: Auto-transition check after contribution
    # Check if project should transition to 'distributing' (hard_cap or deadline reached)
    transition_result = await lp_redis.check_auto_transition_to_distributing(request.project_id)
    
    auto_transition_message = ""
    if transition_result and transition_result.get("success"):
        auto_transition_message = f" 🎉 PROJECT FUNDED! This project has reached its funding goal and is now in distribution phase."

    await redis_client.aclose()

    # Build response with token allocation details
    response = {
        "success": True,
        "contribution_id": result["contribution_id"],
        "amount": result["amount"],  # Net token value (goes to project)
        "net_amount": result["net_amount"],  # Same as amount
        "platform_fee": result["platform_fee"],  # Fee charged on top (dynamic from env)
        "total_charge": result.get("total_charge", result["amount"] + result["platform_fee"]),  # Total deducted from user
        "new_balance": result["new_balance"],
        "project_raised": result["project_raised"],
        "receiver_address_validated": validation_result["chain"],
        "auto_transitioned": transition_result is not None and transition_result.get("success", False),
        # PHASE 10: Token allocation details (from atomic Lua calculation)
        "tokens_allocated": tokens_allocated,
        "average_price": average_price,  # Calculated atomically in Lua
        "batched_pricing": project.get("batched_pricing_enabled", False),
        # PHASE 10.1: Partial fill support
        "requested_amount": result.get("requested_amount", result["amount"]),  # Token value user originally requested
        "partial_fill": result.get("partial_fill", False),  # True if allocation was clamped
        "message": f"Successfully contributed {result['total_charge']:.2f} iUSD (${result['amount']:.2f} tokens + ${result['platform_fee']:.2f} fee)! Your {validation_result['chain']} address has been recorded for token distribution.{auto_transition_message}"
    }
    
    # Add batch breakdown if batched pricing was used
    if batch_breakdown:
        response["batch_breakdown"] = batch_breakdown
        response["num_batches_used"] = num_batches_used  # From Lua result
    
    return response


@router.get("/my-contributions")
async def get_my_contributions(
        current_user: dict = Depends(get_current_inews_user)):
    """Get all contributions made by current user with full project details"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get contributions using helper
    contributions = await lp_redis.get_user_contributions(
        current_user['username'])

    # Enrich with full project data for each contribution
    enriched_contributions = []
    for contrib in contributions:
        project_id = contrib.get("project_id")
        if project_id:
            project = await lp_redis.get_project(project_id)
            if project:
                # Build enriched contribution with all fields frontend needs
                enriched = {
                    # Contribution data
                    "contribution_id": contrib.get("contribution_id"),
                    "project_id": project_id,
                    "amount": contrib.get("amount", "0"),
                    "tokens_allocated": contrib.get("tokens_allocated", "0"),
                    "average_price": contrib.get("average_price", "0"),
                    "receiver_address": contrib.get("receiver_address", ""),
                    "receiver_chain": contrib.get("receiver_chain", ""),
                    "contributed_at": contrib.get("contributed_at", contrib.get("timestamp", "")),
                    "referral_code": contrib.get("referral_code"),
                    
                    # Project data (using field names frontend expects)
                    "title": project.get("title", "Unknown Project"),
                    "creator": project.get("creator", "Unknown"),
                    "status": project.get("status", "unknown"),
                    "raised": project.get("raised", "0"),
                    "hard_cap": project.get("hard_cap", "0"),
                    "soft_cap": project.get("soft_cap", "0"),
                    "token_symbol": project.get("token_symbol", "TOKEN"),
                    "distribution_chain": project.get("distribution_chain", ""),
                    "category": project.get("category", ""),
                    "image_url": project.get("image_url", ""),
                }
                enriched_contributions.append(enriched)
            else:
                # Project not found, still include contribution with basic info
                enriched_contributions.append({
                    "contribution_id": contrib.get("contribution_id"),
                    "project_id": project_id,
                    "amount": contrib.get("amount", "0"),
                    "tokens_allocated": contrib.get("tokens_allocated", "0"),
                    "contributed_at": contrib.get("contributed_at", contrib.get("timestamp", "")),
                    "title": "Project Not Found",
                    "creator": "Unknown",
                    "status": "unknown",
                    "raised": "0",
                    "hard_cap": "0",
                })

    await redis_client.aclose()

    return {"contributions": enriched_contributions, "total": len(enriched_contributions)}


# ========================
# REFERRAL CODE ENDPOINTS
# ========================


@router.post("/project/{project_id}/referral/create")
async def create_referral_code(
    project_id: str,
    request: ReferralCodeCreate,
    current_user: dict = Depends(get_current_inews_user)):
    """
    Create a custom referral code for a project with specific rate
    Only the project creator can generate referral codes
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Verify project exists and user is the creator
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    if project.get("creator") != current_user["username"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator can generate referral codes")

    # Validate rate type
    if request.rate_type not in ['percentage', 'fixed']:
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail="Rate type must be 'percentage' or 'fixed'")

    # Validate rate amount
    if request.rate_amount <= 0:
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail="Rate amount must be positive")

    # Check if referral code already exists globally
    referral_code_upper = request.referral_code.upper()
    referral_key = f"inews:launchpad:referral:{referral_code_upper}"
    existing = await redis_client.exists(referral_key)
    
    if existing:
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail="Referral code already exists")

    # Store referral code with all details
    referral_data = {
        "project_id": project_id,
        "referral_code": referral_code_upper,
        "rate_type": request.rate_type,
        "rate_amount": str(request.rate_amount),
        "payout_address": request.payout_address,
        "creator": current_user["username"],
        "created_at": time.time()
    }
    await redis_client.hset(referral_key, mapping=referral_data)

    # Add to project's referral codes list
    project_refs_key = f"inews:launchpad:project:{project_id}:referrals"
    await redis_client.sadd(project_refs_key, referral_code_upper)

    await redis_client.aclose()

    return {
        "success": True,
        "referral_code": referral_code_upper,
        "project_id": project_id,
        "rate_type": request.rate_type,
        "rate_amount": request.rate_amount,
        "message": f"Referral code created: {referral_code_upper}"
    }


@router.get("/project/{project_id}/backers")
async def get_project_backers(project_id: str):
    """Get all backers/contributors for a project"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Verify project exists
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Get all contributions for this project
    contributions = await lp_redis.get_project_contributions(project_id)

    # Group contributions by backer and calculate totals
    # NOTE: Contributions may use "backer", "username", or "contributor" field
    backers_dict = {}
    for contrib in contributions:
        backer = contrib.get("backer") or contrib.get("username") or contrib.get("contributor") or "Anonymous"
        amount = float(contrib.get("amount", 0))
        
        if backer in backers_dict:
            backers_dict[backer]["total_contributed"] += amount
            backers_dict[backer]["contribution_count"] += 1
        else:
            backers_dict[backer] = {
                "username": backer,
                "total_contributed": amount,
                "contribution_count": 1,
                "first_contribution": contrib.get("created_at", contrib.get("timestamp", ""))
            }

    # Convert to list and sort by total contribution
    backers_list = sorted(
        backers_dict.values(),
        key=lambda x: x["total_contributed"],
        reverse=True
    )

    await redis_client.aclose()

    return {
        "success": True,
        "backers": backers_list,
        "total_backers": len(backers_list),
        "project_id": project_id
    }


@router.get("/project/{project_id}/funding-chart")
async def get_project_funding_chart(project_id: str):
    """
    Get funding chart data for TradingView-style visualization
    Returns chronological contributions with cumulative totals
    IMPORTANT: Handles duplicate timestamps by incrementing to ensure ascending order
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Verify project exists
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Get all contributions for this project
    contributions = await lp_redis.get_project_contributions(project_id)

    # Sort by timestamp (ascending - oldest first for chart)
    sorted_contributions = sorted(
        contributions,
        key=lambda x: x.get("created_at", x.get("timestamp", "1970-01-01T00:00:00"))
    )

    # Build cumulative chart data with duplicate timestamp handling
    chart_data = []
    cumulative_amount = 0.0
    last_timestamp = 0  # Track last used timestamp to ensure ascending order
    
    for contrib in sorted_contributions:
        # Use net_amount (what goes to project) for consistency with project.raised
        # Falls back to amount for legacy contributions
        amount = float(contrib.get("net_amount", contrib.get("amount", 0)))
        cumulative_amount += amount
        
        # Get timestamp - try multiple fields
        timestamp_str = contrib.get("created_at") or contrib.get("timestamp")
        if timestamp_str:
            try:
                # Parse ISO timestamp to unix timestamp (seconds)
                dt = datetime.fromisoformat(timestamp_str.replace("Z", "+00:00"))
                unix_time = int(dt.timestamp())
            except:
                unix_time = int(datetime.utcnow().timestamp())
        else:
            unix_time = int(datetime.utcnow().timestamp())
        
        # CRITICAL: Handle duplicate timestamps - lightweight-charts requires ascending order
        # If timestamp is same or earlier than last, increment by 1 second
        if unix_time <= last_timestamp:
            unix_time = last_timestamp + 1
        
        last_timestamp = unix_time
        
        chart_data.append({
            "time": unix_time,
            "value": round(cumulative_amount, 2)
        })
    
    # Add project creation as first data point (0 raised)
    project_created = project.get("created_at")
    if project_created and chart_data:
        try:
            dt = datetime.fromisoformat(project_created.replace("Z", "+00:00"))
            start_time = int(dt.timestamp())
            # Only add if before first contribution (with margin)
            if start_time < chart_data[0]["time"] - 1:
                chart_data.insert(0, {"time": start_time, "value": 0})
        except:
            pass
    elif project_created and not chart_data:
        # No contributions yet - just show starting point
        try:
            dt = datetime.fromisoformat(project_created.replace("Z", "+00:00"))
            start_time = int(dt.timestamp())
            chart_data.append({"time": start_time, "value": 0})
        except:
            pass

    await redis_client.aclose()

    return {
        "success": True,
        "chart_data": chart_data,
        "total_raised": cumulative_amount,
        "data_points": len(chart_data),
        "project_id": project_id
    }


@router.get("/project/{project_id}/referrals")
async def get_project_referrals(
    project_id: str, current_user: dict = Depends(get_current_inews_user)):
    """
    Get all referral codes for a project
    Only the project creator can view referral codes
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Verify project exists and user is the creator
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    if project.get("creator") != current_user["username"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator can view referral codes")

    # Get all referral codes
    referrals = await lp_redis.get_project_referrals(project_id)

    await redis_client.aclose()

    return {
        "referrals": referrals,
        "total": len(referrals),
        "project_id": project_id
    }


# ========================
# KYC ENDPOINTS
# ========================


class ImageUploadRequest(BaseModel):
    image: str  # Base64 encoded image
    filename: str


@router.post("/kyc/upload-image")
async def upload_kyc_image(
    request: ImageUploadRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """
    Securely upload KYC image to ImgBB using server-side API key
    Accepts base64 encoded images (proxy-friendly, no FormData issues)
    This protects the IMGBB_API_KEY from being exposed to the client
    """
    import logging
    logger = logging.getLogger(__name__)

    try:
        logger.info(
            f"[KYC Upload] Starting upload for user {current_user['username']}"
        )
        logger.info(f"[KYC Upload] Filename: {request.filename}")

        # Get ImgBB API key from environment
        imgbb_api_key = os.getenv("IMGBB_API_KEY")
        if not imgbb_api_key:
            logger.error("[KYC Upload] IMGBB_API_KEY not configured")
            raise HTTPException(status_code=500,
                                detail="Image upload service not configured")

        # Upload to ImgBB using base64 (Method 2 from test - works perfectly)
        logger.info("[KYC Upload] Uploading to ImgBB via base64...")
        async with httpx.AsyncClient(
                timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            try:
                response = await client.post(
                    f'https://api.imgbb.com/1/upload?key={imgbb_api_key}',
                    data={'image': request.image})
                logger.info(
                    f"[KYC Upload] ImgBB response status: {response.status_code}"
                )
            except httpx.TimeoutException:
                logger.error("[KYC Upload] ImgBB upload timed out")
                raise HTTPException(
                    status_code=504,
                    detail=
                    "Image upload timed out. Please try a smaller file or try again."
                )
            except httpx.RequestError as e:
                logger.error(f"[KYC Upload] Request error: {str(e)}")
                raise HTTPException(
                    status_code=502,
                    detail=f"Image upload service error: {str(e)}")

        if response.status_code != 200:
            logger.error(f"[KYC Upload] ImgBB error response: {response.text}")
            raise HTTPException(
                status_code=500,
                detail=f"Image upload failed with status {response.status_code}"
            )

        data = response.json()

        if not data.get('success'):
            logger.error(f"[KYC Upload] ImgBB returned success=false: {data}")
            raise HTTPException(status_code=500, detail="Image upload failed")

        image_url = data['data']['url']
        logger.info(f"[KYC Upload] Success! URL: {image_url}")

        return {"success": True, "url": image_url}

    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"[KYC Upload] Unexpected error: {str(e)}")
        raise HTTPException(status_code=500,
                            detail=f"Image upload error: {str(e)}")


@router.post("/kyc/submit")
async def submit_kyc(request: KYCSubmission,
                     current_user: dict = Depends(get_current_inews_user)):
    """Submit KYC documents for creator verification"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Check if already approved
    existing_kyc = await lp_redis.get_kyc_status(current_user['username'])
    if existing_kyc and existing_kyc.get("status") == "approved":
        await redis_client.aclose()
        raise HTTPException(status_code=400, detail="KYC already approved")

    # Submit KYC using helper function
    success = await lp_redis.submit_kyc(
        username=current_user['username'],
        full_name=request.full_name,
        email=request.email,
        country=request.country,
        id_document_url=request.id_document_url,
        selfie_url=request.selfie_url,
        address_proof_url=request.address_proof_url or "",
        tax_id=request.tax_id or "")

    await redis_client.aclose()

    return {
        "success": success,
        "status": "pending",
        "message": "KYC submitted successfully. Awaiting admin approval."
    }


@router.get("/kyc/status")
async def get_kyc_status(current_user: dict = Depends(get_current_inews_user)):
    """Get current user's KYC status"""
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    kyc_data = await lp_redis.get_kyc_status(current_user['username'])

    await redis_client.aclose()

    if not kyc_data:
        return {
            "success": True,
            "kyc": {
                "status": "not_submitted",
                "message": "KYC not yet submitted"
            }
        }

    return {
        "success": True,
        "kyc": kyc_data
    }


# ========================
# REDEMPTION ENDPOINTS
# ========================


@router.post("/redemption/request")
async def request_redemption(
    request: RedemptionRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """
    Request USDT redemption (creator withdrawal)
    Atomically deducts from creator balance
    """
    redis_client = await get_redis()

    # Load Lua scripts
    from launchpad.lua_loader import lua_loader
    if not lua_loader.scripts:
        lua_loader.load_all_scripts()
        await lua_loader.register_scripts(redis_client)

    # Generate redemption ID
    redemption_id = str(uuid.uuid4())

    # Platform redemption fee (configurable via env var, default 15%)
    redemption_fee_pct = float(os.getenv("LAUNCHPAD_REDEMPTION_FEE", "0.15"))

    # Execute request_redemption.lua script
    # Use numeric timestamp for ZADD score, and ISO string for display
    numeric_timestamp = time.time()
    iso_timestamp = datetime.utcnow().isoformat()
    
    result = await lua_loader.execute(redis_client,
                                      "request_redemption",
                                      keys=[],
                                      args=[
                                          current_user["username"],
                                          str(request.amount),
                                          request.destination_chain,
                                          request.destination_address,
                                          redemption_id,
                                          str(numeric_timestamp),  # For ZADD scores
                                          str(redemption_fee_pct),
                                          iso_timestamp  # For display
                                      ])

    await redis_client.aclose()

    # lua_loader now handles JSON parsing from cjson.encode() in Lua scripts
    print(f"[DEBUG] Redemption Lua result: {result}")

    if not isinstance(result, dict) or not result.get("success"):
        error_msg = "Redemption request failed"
        if isinstance(result, dict):
            error_msg = result.get("error", error_msg)
            print(f"[DEBUG] Redemption error: {error_msg}, full result: {result}")
        raise HTTPException(status_code=400, detail=error_msg)

    return {
        "success": True,
        "redemption_id": result["redemption_id"],
        "amount_requested": result["amount_requested"],
        "platform_fee": result["platform_fee"],
        "payout_amount": result["payout_amount"],
        "fee_percentage": result["fee_percentage"],
        "new_balance": result["new_balance"],
        "status": result["status"],
        "message": f"Redemption request submitted. You will receive {result['payout_amount']} USDv (after {result['fee_percentage']}% platform fee). Awaiting admin approval."
    }


@router.get("/redemptions/my")
async def get_my_redemptions(
        current_user: dict = Depends(get_current_inews_user)):
    """Get all redemption requests by current user"""
    redis_client = await get_redis()

    creator_redemptions_key = f"inews:launchpad:creator:{current_user['username']}:redemptions"
    redemption_ids = await redis_client.zrevrange(creator_redemptions_key, 0,
                                                  -1)

    redemptions = []
    for redemption_id in redemption_ids:
        redemption_key = f"inews:launchpad:redemption:{redemption_id}"
        redemption = await redis_client.hgetall(redemption_key)
        if redemption:
            redemption["redemption_id"] = redemption_id
            redemptions.append(redemption)

    await redis_client.aclose()

    return {"success": True, "redemptions": redemptions, "total": len(redemptions)}


# ========================
# ADMIN ENDPOINTS
# ========================


@router.get("/admin/kyc/pending")
async def get_pending_kyc(
        current_user: dict = Depends(get_current_inews_user)):
    """Get all pending KYC submissions (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    kyc_submissions = await lp_redis.get_pending_kyc()

    await redis_client.aclose()

    return {"success": True, "submissions": kyc_submissions, "total": len(kyc_submissions)}


@router.post("/admin/kyc/process")
async def process_kyc(
    request: ProcessKYCRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """Process KYC submission (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Convert approved boolean to action string
    action = "approve" if request.approved else "reject"

    # Process KYC using helper function
    if request.approved:
        success = await lp_redis.approve_kyc(request.username, request.admin_notes)
    else:
        success = await lp_redis.reject_kyc(request.username, request.admin_notes)

    await redis_client.aclose()

    return {
        "success": success,
        "username": request.username,
        "action": action,
        "message": f"KYC {action}d for {request.username}"
    }


@router.get("/admin/redemptions/pending")
async def get_pending_redemptions(
        current_user: dict = Depends(get_current_inews_user)):
    """Get all pending redemption requests (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()

    pending_redemptions_key = "inews:launchpad:redemptions:pending"
    redemption_ids = await redis_client.zrange(pending_redemptions_key, 0, -1)

    redemptions = []
    for redemption_id in redemption_ids:
        # Decode redemption_id if it's bytes
        if isinstance(redemption_id, bytes):
            redemption_id = redemption_id.decode('utf-8')
            
        redemption_key = f"inews:launchpad:redemption:{redemption_id}"
        raw_redemption = await redis_client.hgetall(redemption_key)
        
        if raw_redemption:
            # Decode bytes and transform field names for frontend
            redemption = {}
            for key, value in raw_redemption.items():
                # Decode bytes
                k = key.decode('utf-8') if isinstance(key, bytes) else key
                v = value.decode('utf-8') if isinstance(value, bytes) else value
                redemption[k] = v
            
            # Map Lua field names to frontend expected names
            transformed = {
                "redemption_id": redemption_id,
                "username": redemption.get("creator", ""),
                "amount": float(redemption.get("amount_requested", 0)),
                "platform_fee": float(redemption.get("platform_fee", 0)),
                "payout_amount": float(redemption.get("payout_amount", 0)),
                "destination_chain": redemption.get("destination_chain", ""),
                "destination_address": redemption.get("destination_address", ""),
                "status": redemption.get("status", "pending"),
                "requested_at": redemption.get("requested_at", "")
            }
            redemptions.append(transformed)

    await redis_client.aclose()

    return {"success": True, "redemptions": redemptions, "total": len(redemptions)}


@router.post("/admin/redemption/process")
async def process_redemption(
    request: ProcessRedemptionRequest,
    current_user: dict = Depends(get_current_inews_user)):
    """Process redemption request (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()

    # Load Lua scripts
    from launchpad.lua_loader import lua_loader
    if not lua_loader.scripts:
        lua_loader.load_all_scripts()
        await lua_loader.register_scripts(redis_client)

    # Execute process_redemption.lua script
    result = await lua_loader.execute(redis_client,
                                      "process_redemption",
                                      keys=[],
                                      args=[
                                          request.redemption_id,
                                          request.action, 
                                          request.admin_notes or "",
                                          datetime.utcnow().isoformat(),
                                          request.tx_id or "",
                                          request.explorer_link or ""
                                      ])

    await redis_client.aclose()

    if not result.get("success"):
        raise HTTPException(status_code=400,
                            detail=result.get("error", "Processing failed"))

    return {
        "success": True,
        "action": result["action"],
        "message": f"Redemption {result['action']}"
    }


@router.get("/admin/projects/pending")
async def get_pending_projects(
        current_user: dict = Depends(get_current_inews_user)):
    """Get all projects pending admin review (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get upcoming, pending, and draft projects for admin review
    upcoming_projects = await lp_redis.get_projects_by_status("upcoming",
                                                              limit=100,
                                                              offset=0)
    pending_projects = await lp_redis.get_projects_by_status("pending",
                                                             limit=100,
                                                             offset=0)
    draft_projects = await lp_redis.get_projects_by_status("draft",
                                                           limit=100,
                                                           offset=0)

    # Combine and enrich with creator KYC status
    all_projects = upcoming_projects + pending_projects + draft_projects
    for project in all_projects:
        creator = project.get("creator")
        if creator:
            kyc_data = await lp_redis.get_kyc_status(creator)
            project["creator_kyc_status"] = kyc_data.get(
                "status") if kyc_data else "none"

    await redis_client.aclose()

    return {"success": True, "projects": all_projects, "total": len(all_projects)}


@router.post("/admin/project/review/{project_id}")
async def review_project(project_id: str,
                         request: ReviewProjectRequest,
                         current_user: dict = Depends(get_current_inews_user)):
    """Approve or reject a project (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get project to verify it exists
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    current_status = project.get("status")

    # Validate current status - allow review of upcoming/pending/draft projects
    if current_status not in ["draft", "pending", "upcoming"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=400,
            detail=f"Cannot review project with status: {current_status}")

    # Determine new status based on action
    # Map to lifecycle engine statuses: pending/draft/upcoming → active (published/live)
    if request.action == "approve":
        new_status = "active"  # Maps to lifecycle engine's "active" status (accepting contributions)
        message = f"Project '{project.get('title')}' approved and is now live!"
    else:  # reject
        new_status = "cancelled"  # Maps to lifecycle engine's "cancelled" status
        message = f"Project '{project.get('title')}' rejected."

    # Update project status using lifecycle engine
    success = await lp_redis.update_project_status(project_id, new_status)

    # Store admin review notes
    if request.admin_notes:
        review_key = f"inews:launchpad:project:{project_id}:review"
        review_data = {
            "reviewed_by": current_user["username"],
            "action": request.action,
            "notes": request.admin_notes,
            "reviewed_at": datetime.utcnow().isoformat()
        }
        await redis_client.hset(review_key, mapping=review_data)

    await redis_client.aclose()

    return {
        "success": success,
        "project_id": project_id,
        "action": request.action,
        "new_status": new_status,
        "message": message
    }


class AdminFundUserRequest(BaseModel):
    username: str
    amount: float
    reason: str = "stress_test_funding"


class AdminCreateUserRequest(BaseModel):
    username: str
    email: str
    password: str
    display_name: str = "Stress Test User"
    role: str = "super_admin"


@router.post("/admin/create-user")
async def admin_create_user(request: AdminCreateUserRequest,
                            current_user: dict = Depends(get_current_inews_user)):
    """
    Create a user account directly (admin only) - bypasses 2FA requirement
    Used for stress testing and creating test accounts
    Returns the JWT token for immediate use
    """
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    from news.auth import get_password_hash
    from jose import jwt
    from config import settings
    
    redis_client = await get_redis()
    
    try:
        username_lower = request.username.lower()
        user_key = f"inews:user:{username_lower}"
        
        # Check if user exists
        exists = await redis_client.exists(user_key)
        if exists:
            # User exists - just generate token
            user_data = await redis_client.hgetall(user_key)
            token = jwt.encode(
                {"sub": username_lower, "role": user_data.get("role", "operator")},
                settings.SECRET_KEY,
                algorithm="HS256"
            )
            return {
                "success": True,
                "username": username_lower,
                "existed": True,
                "token": token,
                "message": f"User {username_lower} already exists - token generated"
            }
        
        # Hash password using SHA256 (same as existing auth system)
        hashed_password = get_password_hash(request.password)
        
        # Create user directly in Redis
        user_data = {
            "username": username_lower,
            "display_name": request.display_name,
            "email": request.email.lower(),
            "password": hashed_password,
            "role": request.role,
            "two_factor_enabled": "false",
            "two_factor_secret": "",
            "recovery_codes": "[]",
            "created_at": datetime.utcnow().isoformat(),
            "is_premium": "false",
            "points": "0",
            "total_points": "0",
            "usdx_balance": "0",
            "bio": "Stress test account",
        }
        
        await redis_client.hset(user_key, mapping=user_data)
        
        # Create email lookup
        await redis_client.set(f"inews:email:{request.email.lower()}", username_lower)
        
        # Generate JWT token
        token = jwt.encode(
            {"sub": username_lower, "role": request.role},
            settings.SECRET_KEY,
            algorithm="HS256"
        )
        
        return {
            "success": True,
            "username": username_lower,
            "existed": False,
            "token": token,
            "message": f"User {username_lower} created with role {request.role}"
        }
    finally:
        await redis_client.aclose()


@router.post("/admin/fund-user")
async def admin_fund_user(request: AdminFundUserRequest,
                          current_user: dict = Depends(get_current_inews_user)):
    """
    Credit iUSD to a user's LaunchPad balance (admin only)
    Used for testing, stress testing, and manual balance adjustments
    """
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    if request.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    
    redis_client = await get_redis()
    
    # Load Lua scripts
    from launchpad.lua_loader import lua_loader
    if not lua_loader.scripts:
        lua_loader.load_all_scripts()
        await lua_loader.register_scripts(redis_client)
    
    # Execute admin_credit_iusd.lua script
    result = await lua_loader.execute(
        redis_client,
        "admin_credit_iusd",
        keys=[],
        args=[
            request.username,
            str(request.amount),
            current_user["username"],
            request.reason,
            str(int(datetime.utcnow().timestamp()))
        ]
    )
    
    await redis_client.aclose()
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Credit failed"))
    
    return {
        "success": True,
        "username": request.username,
        "amount_credited": result["amount_credited"],
        "new_balance": result["new_balance"],
        "previous_balance": result["previous_balance"],
        "credit_id": result.get("credit_id"),
        "message": f"Successfully credited ${request.amount:.2f} iUSD to {request.username}"
    }


@router.post("/admin/project/{project_id}/activate")
async def admin_activate_project(project_id: str,
                                 current_user: dict = Depends(get_current_inews_user)):
    """
    Activate a project (set status to 'active') - Admin only
    Used to start accepting contributions
    """
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    current_status = project.get("status", "upcoming")
    
    if current_status == "active":
        await redis_client.aclose()
        return {"success": True, "message": "Project already active", "project_id": project_id}
    
    # Update status to active
    success = await lp_redis.update_project_status(project_id, "active")
    
    await redis_client.aclose()
    
    return {
        "success": success,
        "project_id": project_id,
        "previous_status": current_status,
        "new_status": "active",
        "message": f"Project activated successfully"
    }


@router.post("/admin/project/finalize/{project_id}")
async def finalize_project(project_id: str,
                           current_user: dict = Depends(get_current_inews_user)):
    """
    Finalize a live project (complete or fail based on soft cap)
    Pays referrers their commissions based on custom rates
    Admin only
    """
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get project to verify it exists
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    current_status = project.get("status")

    # Validate project is live or active (backward compatibility for existing projects)
    if current_status not in ["live", "active"]:
        await redis_client.aclose()
        raise HTTPException(
            status_code=400,
            detail=f"Can only finalize 'live' or 'active' projects. Current status: {current_status}")

    # Load Lua scripts
    from launchpad.lua_loader import lua_loader
    if not lua_loader.scripts:
        lua_loader.load_all_scripts()
        await lua_loader.register_scripts(redis_client)

    # Execute finalize_project_with_referrals.lua script
    result = await lua_loader.execute(redis_client,
                                      "finalize_project_with_referrals",
                                      keys=[],
                                      args=[
                                          project_id,
                                          datetime.utcnow().isoformat()
                                      ])

    await redis_client.aclose()

    if not result.get("success"):
        raise HTTPException(status_code=400,
                            detail=result.get("error", "Finalization failed"))

    # Build response message
    project_status = result["project_status"]
    if project_status == "completed":
        message = f"✅ Project finalized successfully! Creator paid ${result['creator_payout']:.2f} iUSD"
        if result.get("total_referral_paid", 0) > 0:
            message += f" | Referral commissions: ${result['total_referral_paid']:.2f} ({result['referral_payouts_count']} codes)"
    else:
        message = f"❌ Project failed (soft cap not reached). {result['refund_count']} backers refunded."

    return {
        "success": True,
        "project_id": project_id,
        "project_status": project_status,
        "raised": result["raised"],
        "creator_payout": result.get("creator_payout"),
        "total_referral_paid": result.get("total_referral_paid"),
        "referral_payouts_count": result.get("referral_payouts_count"),
        "refund_count": result.get("refund_count"),
        "message": message
    }


@router.get("/export/my-project-backers/{project_id}")
async def export_my_project_backers(
    project_id: str, current_user: dict = Depends(get_current_inews_user)):
    """
    Export COMPREHENSIVE CSV of all backers for YOUR project (creator only)
    Includes: Username, Email, Distribution Wallet, Social Media, Amount, 
    Tokens Allocated, Timestamp (human-readable), Referral Code, Contribution ID
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get project
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Check authorization - creator OR super_admin
    is_super_admin = current_user.get("role") == "super_admin"
    is_creator = project.get("creator") == current_user["username"]
    
    if not is_creator and not is_super_admin:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator or admin can export backer data")

    # Get all contributions for the project
    contributions = await lp_redis.get_project_contributions(project_id)

    # Get contributor contact info for each backer
    # NOTE: Contributions store username in "backer" field, not "username"
    contributor_contacts = {}
    for contrib in contributions:
        backer = contrib.get("backer", "") or contrib.get("username", "")
        if backer and backer not in contributor_contacts:
            contributor_key = f"inews:launchpad:project:{project_id}:contributor:{backer}"
            contact_data = await redis_client.hgetall(contributor_key)
            if contact_data:
                contributor_contacts[backer] = contact_data

    # Build CSV data
    import io
    import csv
    from datetime import datetime as dt

    output = io.StringIO()
    writer = csv.writer(output)

    # COMPREHENSIVE Header - all requested metadata
    # PRIVACY: For creators (non-admin), use "Backer ID" instead of "Backer Username"
    if is_super_admin:
        writer.writerow([
            "Backer Username",
            "Email Address",
            "Distribution Wallet",
            "Social Media",
            "Contribution Amount (iUSD)",
            "Tokens Allocated",
            "Timestamp (UTC)",
            "Timestamp (Human Readable)",
            "Referral Code Used",
            "Contribution ID"
        ])
    else:
        writer.writerow([
            "Backer ID",
            "Email Address",
            "Distribution Wallet",
            "Social Media",
            "Contribution Amount (iUSD)",
            "Tokens Allocated",
            "Timestamp (UTC)",
            "Timestamp (Human Readable)",
            "Referral Code Used",
            "Contribution ID"
        ])

    # Data rows with enriched data
    backer_counter = 0
    for contrib in contributions:
        backer_counter += 1
        # NOTE: Contributions store username in "backer" field, not "username"
        backer = contrib.get("backer", "") or contrib.get("username", "")
        contact = contributor_contacts.get(backer, {})
        
        # PRIVACY: For creators (non-admin), hide usernames - show "Backer #X" instead
        # Admins get full access for support/auditing
        display_backer = backer if is_super_admin else f"Backer #{backer_counter}"
        
        # Parse timestamp for human-readable format
        raw_timestamp = contrib.get("timestamp", "")
        hr_timestamp = ""
        if raw_timestamp:
            try:
                parsed_dt = dt.fromisoformat(raw_timestamp.replace("Z", "+00:00"))
                hr_timestamp = parsed_dt.strftime("%Y-%m-%d %H:%M:%S UTC")
            except:
                hr_timestamp = raw_timestamp
        
        # Calculate tokens allocated (amount / token_price)
        try:
            amount = float(contrib.get("amount", "0"))
            token_price = float(project.get("token_price", "1"))
            tokens_allocated = amount / token_price if token_price > 0 else 0
        except:
            tokens_allocated = 0
        
        writer.writerow([
            display_backer,
            contact.get("email", contrib.get("email", "")),
            contact.get("receiver_address", contrib.get("receiver_address", "")),
            contact.get("social_media", contrib.get("social_media", "")),
            contrib.get("amount", "0"),
            f"{tokens_allocated:.6f}",
            raw_timestamp,
            hr_timestamp,
            contrib.get("referral_code", "") or "N/A",
            contrib.get("contribution_id", "")
        ])

    await redis_client.aclose()

    csv_content = output.getvalue()

    # Include export metadata in response
    export_timestamp = dt.utcnow().isoformat()
    
    return {
        "success": True,
        "project_id": project_id,
        "project_title": project.get("title", "Unknown"),
        "token_symbol": project.get("token_symbol", "TOKEN"),
        "distribution_chain": project.get("distribution_wallet_type", "ETH"),
        "total_backers": len(contributions),
        "export_timestamp": export_timestamp,
        "csv_data": csv_content,
        "filename": f"backers_{project.get('title', project_id)}_{export_timestamp[:10]}.csv"
    }


@router.get("/export/my-project-referrals/{project_id}")
async def export_my_project_referrals(
    project_id: str, current_user: dict = Depends(get_current_inews_user)):
    """
    Export CSV of all referral codes with COMMISSION CALCULATIONS (creator only)
    Shows exactly what you owe each referrer for manual payout
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get project
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Check authorization - creator OR super_admin
    is_super_admin = current_user.get("role") == "super_admin"
    is_creator = project.get("creator") == current_user["username"]
    
    if not is_creator and not is_super_admin:
        await redis_client.aclose()
        raise HTTPException(
            status_code=403,
            detail="Only the project creator or admin can export referral payout data")

    # Get all referral codes
    referrals = await lp_redis.get_project_referrals(project_id)
    
    # Get all contributions to calculate commissions
    contributions = await lp_redis.get_project_contributions(project_id)

    # Build CSV data
    import io
    import csv

    output = io.StringIO()
    writer = csv.writer(output)

    # Header - INCLUDES COMMISSION CALCULATIONS
    writer.writerow([
        "Referral Code", "Referrer Name", "Referrer Email",
        "Total Contributions Brought In (iUSD)", "Rate Type", "Rate Amount",
        "Commission Owed (iUSD)", "USDT Payout Address", "Created Date"
    ])

    # Calculate commissions for each referral code
    total_commissions = 0
    for ref in referrals:
        code = ref.get("code", "")
        rate_type = ref.get("rate_type", "percentage")
        rate_amount = float(ref.get("rate_amount", 0))
        
        # Sum all contributions using this code
        total_brought_in = sum(
            float(c.get("amount", 0)) 
            for c in contributions 
            if c.get("referral_code") == code
        )
        
        # Calculate commission owed
        if rate_type == "percentage":
            commission_owed = total_brought_in * (rate_amount / 100)
            rate_display = f"{rate_amount}%"
        else:  # fixed
            # Fixed rate = $ per contribution
            uses = sum(1 for c in contributions if c.get("referral_code") == code)
            commission_owed = rate_amount * uses
            rate_display = f"${rate_amount} per contribution"
        
        total_commissions += commission_owed
        
        writer.writerow([
            code,
            ref.get("referrer_name", ""),
            ref.get("referrer_email", ""),
            f"{total_brought_in:.2f}",
            rate_type,
            rate_display,
            f"{commission_owed:.2f}",
            ref.get("payout_address", ""),
            ref.get("created_at", "")
        ])

    await redis_client.aclose()

    csv_content = output.getvalue()

    return {
        "success": True,
        "project_id": project_id,
        "project_title": project.get("title", "Unknown"),
        "total_referrals": len(referrals),
        "total_commissions_owed": round(total_commissions, 2),
        "csv_data": csv_content,
        "filename": f"referral_commissions_{project.get('title', project_id)}.csv"
    }


@router.get("/export/my-redemptions")
async def export_my_redemptions(
        current_user: dict = Depends(get_current_inews_user)):
    """
    Export CSV of YOUR redemption requests (creator withdrawal history)
    For tax reporting and accounting
    """
    redis_client = await get_redis()

    # Get user's redemptions
    creator_redemptions_key = f"inews:launchpad:creator:{current_user['username']}:redemptions"
    redemption_ids = await redis_client.zrevrange(creator_redemptions_key, 0,
                                                  -1)

    redemptions = []
    for redemption_id in redemption_ids:
        redemption_key = f"inews:launchpad:redemption:{redemption_id}"
        redemption = await redis_client.hgetall(redemption_key)
        if redemption:
            redemption["redemption_id"] = redemption_id
            redemptions.append(redemption)

    # Build CSV data
    import io
    import csv

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "Redemption ID", "Amount (USDv)", "Destination Chain",
        "Destination Address", "Status", "Requested Date", "Processed Date",
        "Admin Notes"
    ])

    # Data rows
    for redemption in redemptions:
        writer.writerow([
            redemption.get("redemption_id", ""),
            redemption.get("amount", "0"),
            redemption.get("destination_chain", ""),
            redemption.get("destination_address", ""),
            redemption.get("status", "pending"),
            redemption.get("requested_at", ""),
            redemption.get("processed_at", "N/A"),
            redemption.get("admin_notes", "")
        ])

    await redis_client.aclose()

    csv_content = output.getvalue()

    return {
        "success": True,
        "total_redemptions": len(redemptions),
        "csv_data": csv_content,
        "filename": f"my_redemptions_{current_user['username']}.csv"
    }


# ========================
# ADMIN CSV EXPORTS
# ========================


@router.get("/admin/export/backers/{project_id}")
async def admin_export_project_backers(
    project_id: str, current_user: dict = Depends(get_current_inews_user)):
    """
    Export COMPREHENSIVE CSV of all backers for a project (super_admin only)
    Includes: Username, Email, Distribution Wallet, Social Media, Amount, 
    Tokens Allocated, Timestamp (human-readable), Referral Code, Contribution ID
    """
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get project
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Get all contributions for the project
    contributions = await lp_redis.get_project_contributions(project_id)

    # Get contributor contact info for each backer
    # NOTE: Contributions store username in "backer" field, not "username"
    contributor_contacts = {}
    for contrib in contributions:
        backer = contrib.get("backer", "") or contrib.get("username", "")
        if backer and backer not in contributor_contacts:
            contributor_key = f"inews:launchpad:project:{project_id}:contributor:{backer}"
            contact_data = await redis_client.hgetall(contributor_key)
            if contact_data:
                contributor_contacts[backer] = contact_data

    # Build CSV data
    import io
    import csv
    from datetime import datetime as dt

    output = io.StringIO()
    writer = csv.writer(output)

    # COMPREHENSIVE Header - all requested metadata
    writer.writerow([
        "Backer Username",
        "Email Address",
        "Distribution Wallet",
        "Social Media",
        "Contribution Amount (iUSD)",
        "Tokens Allocated",
        "Timestamp (UTC)",
        "Timestamp (Human Readable)",
        "Referral Code Used",
        "Contribution ID"
    ])

    # Data rows with enriched data
    for contrib in contributions:
        # NOTE: Contributions store username in "backer" field, not "username"
        backer = contrib.get("backer", "") or contrib.get("username", "")
        contact = contributor_contacts.get(backer, {})
        
        # Parse timestamp for human-readable format
        raw_timestamp = contrib.get("timestamp", "")
        hr_timestamp = ""
        if raw_timestamp:
            try:
                parsed_dt = dt.fromisoformat(raw_timestamp.replace("Z", "+00:00"))
                hr_timestamp = parsed_dt.strftime("%Y-%m-%d %H:%M:%S UTC")
            except:
                hr_timestamp = raw_timestamp
        
        # Calculate tokens allocated (amount / token_price)
        try:
            amount = float(contrib.get("amount", "0"))
            token_price = float(project.get("token_price", "1"))
            tokens_allocated = amount / token_price if token_price > 0 else 0
        except:
            tokens_allocated = 0
        
        writer.writerow([
            backer,
            contact.get("email", contrib.get("email", "")),
            contact.get("receiver_address", contrib.get("receiver_address", "")),
            contact.get("social_media", contrib.get("social_media", "")),
            contrib.get("amount", "0"),
            f"{tokens_allocated:.6f}",
            raw_timestamp,
            hr_timestamp,
            contrib.get("referral_code", "") or "N/A",
            contrib.get("contribution_id", "")
        ])

    await redis_client.aclose()

    csv_content = output.getvalue()
    
    # Include export metadata in response
    export_timestamp = dt.utcnow().isoformat()

    return {
        "success": True,
        "project_id": project_id,
        "project_title": project.get("title", "Unknown"),
        "token_symbol": project.get("token_symbol", "TOKEN"),
        "distribution_chain": project.get("distribution_wallet_type", "ETH"),
        "total_backers": len(contributions),
        "export_timestamp": export_timestamp,
        "csv_data": csv_content,
        "filename": f"admin_backers_{project_id}_{export_timestamp[:10]}.csv"
    }


@router.get("/admin/export/referrals/{project_id}")
async def admin_export_project_referrals(
    project_id: str, current_user: dict = Depends(get_current_inews_user)):
    """Export CSV of all referral codes for a project (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)

    # Get project
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")

    # Get all referral codes
    referrals = await lp_redis.get_project_referrals(project_id)

    # Build CSV data
    import io
    import csv

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "Referral Code", "Referrer Name", "Referrer Email", "USDT Payout Address",
        "Uses", "Created At"
    ])

    # Data rows
    for ref in referrals:
        writer.writerow([
            ref.get("code", ""),
            ref.get("referrer_name", ""),
            ref.get("referrer_email", ""),
            ref.get("payout_address", ""),
            ref.get("uses", "0"),
            ref.get("created_at", "")
        ])

    await redis_client.aclose()

    csv_content = output.getvalue()

    return {
        "success": True,
        "project_id": project_id,
        "project_title": project.get("title", "Unknown"),
        "total_referrals": len(referrals),
        "csv_data": csv_content,
        "filename": f"admin_referrals_{project_id}.csv"
    }


@router.get("/admin/export/redemptions")
async def export_all_redemptions(
        current_user: dict = Depends(get_current_inews_user)):
    """Export CSV of all redemption requests (super_admin only)"""
    # Check super_admin role
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403,
                            detail="Super admin access required")

    redis_client = await get_redis()

    # Get all redemption IDs from pending queue
    pending_key = "inews:launchpad:redemptions:pending"
    redemption_ids = await redis_client.zrange(pending_key, 0, -1)

    redemptions = []
    for redemption_id in redemption_ids:
        redemption_key = f"inews:launchpad:redemption:{redemption_id}"
        redemption = await redis_client.hgetall(redemption_key)
        if redemption:
            redemption["redemption_id"] = redemption_id
            redemptions.append(redemption)

    # Build CSV data
    import io
    import csv

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "Redemption ID", "Username", "Amount (USDv)", "Destination Chain",
        "Destination Address", "Status", "Requested At", "Processed At",
        "Admin Notes"
    ])

    # Data rows
    for redemption in redemptions:
        writer.writerow([
            redemption.get("redemption_id", ""),
            redemption.get("username", ""),
            redemption.get("amount", "0"),
            redemption.get("destination_chain", ""),
            redemption.get("destination_address", ""),
            redemption.get("status", "pending"),
            redemption.get("requested_at", ""),
            redemption.get("processed_at", ""),
            redemption.get("admin_notes", "")
        ])

    await redis_client.aclose()

    csv_content = output.getvalue()

    return {
        "success": True,
        "total_redemptions": len(redemptions),
        "csv_data": csv_content,
        "filename": "redemptions_all.csv"
    }


@router.post("/admin/recalculate/project/{project_id}")
async def recalculate_project_stats(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Recalculate project stats from actual contribution data (super_admin only)
    Fixes: raised, referral uses/deposits/commission for historical projects
    """
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all contributions
    contributions = await lp_redis.get_project_contributions(project_id)
    
    # Recalculate raised from contributions
    total_raised = 0.0
    referral_stats = {}  # code -> {uses, total_deposits, total_commission}
    
    for contrib in contributions:
        amount = float(contrib.get("amount", 0) or contrib.get("net_amount", 0))
        total_raised += amount
        
        # Track referral usage
        ref_code = contrib.get("referral_code", "")
        if ref_code and ref_code != "":
            if ref_code not in referral_stats:
                referral_stats[ref_code] = {"uses": 0, "total_deposits": 0.0, "total_commission": 0.0}
            referral_stats[ref_code]["uses"] += 1
            referral_stats[ref_code]["total_deposits"] += amount
    
    # Get referral details and calculate commissions
    for ref_code, stats in referral_stats.items():
        referral_key = f"inews:launchpad:referral:{ref_code}"
        ref_data = await redis_client.hgetall(referral_key)
        
        if ref_data:
            rate_type = ref_data.get("rate_type", "fixed")
            rate_amount = float(ref_data.get("rate_amount", 0))
            
            if rate_type == "percent":
                stats["total_commission"] = round(stats["total_deposits"] * rate_amount / 100, 2)
            else:
                stats["total_commission"] = round(rate_amount * stats["uses"], 2)
            
            # Update referral hash with recalculated stats
            await redis_client.hset(referral_key, mapping={
                "uses": str(stats["uses"]),
                "total_deposits": str(round(stats["total_deposits"], 2)),
                "total_commission": str(stats["total_commission"])
            })
    
    # Update project raised amount
    project_key = f"inews:launchpad:project:{project_id}"
    old_raised = float(project.get("raised", 0))
    await redis_client.hset(project_key, "raised", str(round(total_raised, 2)))
    
    await redis_client.aclose()
    
    return {
        "success": True,
        "project_id": project_id,
        "project_title": project.get("title"),
        "old_raised": round(old_raised, 2),
        "new_raised": round(total_raised, 2),
        "contributions_count": len(contributions),
        "referrals_updated": len(referral_stats),
        "referral_stats": {k: v for k, v in referral_stats.items()},
        "message": f"Recalculated: ${old_raised:.2f} → ${total_raised:.2f} from {len(contributions)} contributions"
    }


@router.get("/slug/check")
async def check_slug_availability(slug: str):
    """Check if a project slug is available"""
    redis_client = await get_redis()
    slug_exists = await redis_client.exists(f"inews:launchpad:slug:{slug}")
    await redis_client.aclose()
    
    return {
        "available": not slug_exists,
        "slug": slug
    }


@router.get("/slug/resolve/{slug}")
async def resolve_slug_to_id(slug: str):
    """Resolve a project slug to its project ID"""
    redis_client = await get_redis()
    project_id = await redis_client.get(f"inews:launchpad:slug:{slug}")
    await redis_client.aclose()
    
    if not project_id:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return {
        "success": True,
        "slug": slug,
        "project_id": project_id
    }


@router.get("/stats")
async def get_platform_stats():
    """Get platform-wide statistics - calculated in real-time from actual data"""
    redis_client = await get_redis()

    # Calculate real stats from actual project data
    project_pattern = "inews:launchpad:project:*"
    total_raised = 0.0
    total_project_backers = 0
    active_projects = 0
    total_projects = 0
    
    async for key in redis_client.scan_iter(match=project_pattern, count=100):
        # Skip non-project keys (like project:*:contributions, etc)
        if key.count(":") > 3:
            continue
        
        project = await redis_client.hgetall(key)
        if project:
            total_projects += 1
            status = project.get("status", "")
            raised = float(project.get("raised", "0"))
            backers = int(project.get("backers_count", "0"))
            
            total_raised += raised
            total_project_backers += backers
            
            if status in ["live", "active"]:
                active_projects += 1
    
    # Get total iNEWS users (entire user base for explore page display)
    total_inews_users = await redis_client.scard("inews:users")
    
    # Get iUSD stats from the stats hash
    stats_key = "inews:launchpad:stats"
    stats = await redis_client.hgetall(stats_key)
    
    await redis_client.aclose()

    return {
        "success": True,
        "stats": {
            "total_projects": total_projects,
            "total_raised": round(total_raised, 2),
            "total_backers": total_project_backers,
            "total_users": total_inews_users,
            "active_projects": active_projects,
            "total_usdv_minted": round(float(stats.get("total_usdv_minted", "0")), 2),
            "total_usdv_redeemed": round(float(stats.get("total_usdv_redeemed", "0")), 2)
        }
    }


@router.get("/admin/financials")
async def get_launchpad_financials(current_user: dict = Depends(get_current_inews_user)):
    """
    Get real-time iUSD (USDv) financial tracking - Bloomberg Terminal style
    Super admin only - for accounting and creator payouts
    """
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    redis_client = await get_redis()
    
    # Get platform stats
    stats_key = "inews:launchpad:stats"
    stats = await redis_client.hgetall(stats_key)
    
    # Calculate real-time iUSD circulating supply (sum all user balances)
    balance_pattern = "inews:launchpad:usdv:balance:*"
    balance_keys = []
    async for key in redis_client.scan_iter(match=balance_pattern, count=100):
        balance_keys.append(key)
    
    total_supply = 0.0
    user_count = 0
    for key in balance_keys:
        balance = await redis_client.get(key)
        if balance:
            total_supply += float(balance)
            user_count += 1
    
    # Get platform fee collections (from contributions)
    fees_key = "inews:launchpad:platform:fees:collected"
    contribution_fees = float(await redis_client.get(fees_key) or "0")
    
    # Calculate redemption fees from all redemption records (15% platform fee)
    redemption_fees = 0.0
    total_redemptions_count = 0
    total_redeemed_amount = 0.0
    redemption_pattern = "inews:launchpad:redemption:*"
    async for key in redis_client.scan_iter(match=redemption_pattern, count=100):
        redemption = await redis_client.hgetall(key)
        if redemption:
            total_redemptions_count += 1
            platform_fee = float(redemption.get("platform_fee", "0"))
            amount_requested = float(redemption.get("amount_requested", "0"))
            redemption_fees += platform_fee
            total_redeemed_amount += amount_requested
    
    # Total fees = contribution fees + redemption fees
    total_fees = contribution_fees + redemption_fees
    
    # Get all active projects to calculate total raised
    project_pattern = "inews:launchpad:project:*"
    total_raised = 0.0
    active_projects = 0
    completed_projects = 0
    
    async for key in redis_client.scan_iter(match=project_pattern, count=100):
        # Skip non-project keys (like project:*:contributions, etc)
        if key.count(":") > 3:
            continue
        
        project = await redis_client.hgetall(key)
        if project:
            status = project.get("status", "")
            raised = float(project.get("raised", "0"))
            total_raised += raised
            
            if status == "active":
                active_projects += 1
            elif status in ["distributing", "distributed"]:
                completed_projects += 1
    
    await redis_client.aclose()
    
    # Financial metrics
    total_minted = float(stats.get("total_usdv_minted", "0"))
    total_deposits = int(stats.get("total_deposits", "0"))
    
    # Creator payouts (97% of total raised goes to creators)
    creator_payouts = total_raised * 0.97
    contribution_platform_fees = total_raised * 0.03
    
    return {
        "success": True,
        "timestamp": datetime.utcnow().isoformat(),
        "supply": {
            "circulating": round(total_supply, 2),
            "total_minted": round(total_minted, 2),
            "total_redeemed": round(total_redeemed_amount, 2),
            "holder_count": user_count
        },
        "activity": {
            "total_deposits": total_deposits,
            "total_redemptions": total_redemptions_count
        },
        "fundraising": {
            "total_raised": round(total_raised, 2),
            "active_projects": active_projects,
            "completed_projects": completed_projects,
            "creator_payouts": round(creator_payouts, 2)
        },
        "platform_revenue": {
            "contribution_fees": round(contribution_platform_fees, 2),
            "total_fees_collected": round(total_fees, 2),
            "expected_fees": round(contribution_platform_fees, 2)
        }
    }


# ═══════════════════════════════════════════════════════════════════════════
# ANALYTICS ENDPOINTS - Creator & Admin Dashboards
# ═══════════════════════════════════════════════════════════════════════════

@router.get("/analytics/project/{project_id}")
async def get_project_analytics(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Comprehensive project analytics for creators
    Includes: contribution timeline, averages, referral performance, batch fill rates
    """
    redis_client = await get_redis()
    lp_redis = LaunchPadRedis(redis_client)
    
    # Get project
    project = await lp_redis.get_project(project_id)
    if not project:
        await redis_client.aclose()
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Security check - creator or super_admin only
    is_super_admin = current_user.get("role") == "super_admin"
    is_creator = project.get("creator") == current_user["username"]
    
    if not is_creator and not is_super_admin:
        await redis_client.aclose()
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get all contributions
    contributions = await lp_redis.get_project_contributions(project_id)
    
    # Calculate analytics
    total_raised = float(project.get("raised", "0"))
    backers_count = int(project.get("backers_count", "0"))
    hard_cap = float(project.get("hard_cap", "0"))
    
    # Contribution timeline (by day)
    from collections import defaultdict
    daily_contributions = defaultdict(lambda: {"count": 0, "amount": 0.0})
    hourly_contributions = defaultdict(lambda: {"count": 0, "amount": 0.0})
    contributor_amounts = defaultdict(float)
    
    for contrib in contributions:
        timestamp = contrib.get("timestamp", "")
        amount = float(contrib.get("amount", "0"))
        backer = contrib.get("backer", "")
        
        if timestamp:
            try:
                # Handle both Unix timestamp and ISO format
                try:
                    # Try Unix timestamp first (from Lua script)
                    unix_ts = float(timestamp)
                    dt = datetime.utcfromtimestamp(unix_ts)
                except (ValueError, TypeError):
                    # Fall back to ISO format
                    dt = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
                
                day_key = dt.strftime("%Y-%m-%d")
                hour_key = dt.strftime("%Y-%m-%d %H:00")
                daily_contributions[day_key]["count"] += 1
                daily_contributions[day_key]["amount"] += amount
                hourly_contributions[hour_key]["count"] += 1
                hourly_contributions[hour_key]["amount"] += amount
            except:
                pass
        
        if backer:
            contributor_amounts[backer] += amount
    
    # Calculate metrics
    contribution_count = len(contributions)
    avg_contribution = total_raised / contribution_count if contribution_count > 0 else 0
    unique_contributors = len(contributor_amounts)
    repeat_contributors = sum(1 for amounts in contributor_amounts.values() if amounts > avg_contribution * 0.5)
    repeat_rate = (repeat_contributors / unique_contributors * 100) if unique_contributors > 0 else 0
    
    # Top contributors
    top_contributors = sorted(
        [{"username": k, "total": v} for k, v in contributor_amounts.items()],
        key=lambda x: x["total"],
        reverse=True
    )[:10]
    
    # Referral analytics
    referrals = await lp_redis.get_project_referrals(project_id)
    referral_stats = {
        "total_codes": len(referrals),
        "total_uses": sum(int(r.get("uses", 0)) for r in referrals),
        "total_deposits": sum(float(r.get("total_deposits", 0)) for r in referrals),
        "total_commission": sum(float(r.get("total_commission", 0)) for r in referrals),
        "top_referrers": sorted(
            [{"code": r.get("code"), "uses": int(r.get("uses", 0)), 
              "deposits": float(r.get("total_deposits", 0))} for r in referrals],
            key=lambda x: x["deposits"],
            reverse=True
        )[:5]
    }
    
    # Batch fill rates (if batched pricing)
    batch_analytics = []
    if project.get("batched_pricing_enabled") == "true":
        try:
            batches = json.loads(project.get("token_batches", "[]"))
            for batch in batches:
                max_tokens = batch.get("max_tokens") or 0
                tokens_sold = batch.get("tokens_sold", 0)
                fill_pct = (tokens_sold / max_tokens * 100) if max_tokens > 0 else 0
                batch_analytics.append({
                    "batch_id": batch.get("id"),
                    "price": batch.get("price"),
                    "max_tokens": max_tokens,
                    "tokens_sold": tokens_sold,
                    "fill_percentage": round(fill_pct, 2),
                    "is_current": batch.get("id") == project.get("current_batch_id")
                })
        except:
            pass
    
    # Progress metrics
    progress_pct = (total_raised / hard_cap * 100) if hard_cap > 0 else 0
    soft_cap = float(project.get("soft_cap", "0"))
    soft_cap_reached = total_raised >= soft_cap if soft_cap > 0 else False
    
    # Time-based projections
    timeline_data = sorted(daily_contributions.items())
    if len(timeline_data) >= 2:
        recent_daily_avg = sum(d["amount"] for _, d in timeline_data[-7:]) / min(7, len(timeline_data))
        remaining = hard_cap - total_raised
        days_to_goal = int(remaining / recent_daily_avg) if recent_daily_avg > 0 else None
    else:
        recent_daily_avg = total_raised
        days_to_goal = None
    
    await redis_client.aclose()
    
    return {
        "success": True,
        "project_id": project_id,
        "title": project.get("title"),
        "status": project.get("status"),
        "overview": {
            "total_raised": round(total_raised, 2),
            "hard_cap": round(hard_cap, 2),
            "soft_cap": round(soft_cap, 2),
            "progress_percentage": round(progress_pct, 2),
            "soft_cap_reached": soft_cap_reached,
            "backers_count": backers_count,
            "contributions_count": contribution_count
        },
        "contribution_metrics": {
            "average_contribution": round(avg_contribution, 2),
            "unique_contributors": unique_contributors,
            "repeat_contributor_rate": round(repeat_rate, 2),
            "daily_average": round(recent_daily_avg, 2),
            "days_to_goal": days_to_goal
        },
        "top_contributors": top_contributors,
        "timeline": {
            "daily": [{"date": k, **v} for k, v in sorted(daily_contributions.items())[-30:]],
            "hourly": [{"hour": k, **v} for k, v in sorted(hourly_contributions.items())[-48:]]
        },
        "referral_stats": referral_stats,
        "batch_analytics": batch_analytics
    }


@router.get("/analytics/admin/platform")
async def get_admin_platform_analytics(
    current_user: dict = Depends(get_current_inews_user)
):
    """
    Platform-wide analytics for super_admin Matrix dashboard
    Includes: revenue, volume, project success rates, leaderboards, KYC pipeline
    """
    # Super admin only
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")
    
    try:
        redis_client = await get_redis()
        lp_redis = LaunchPadRedis(redis_client)
        
        # Get all projects
        all_projects = await lp_redis.get_all_projects()
        
        # Project status breakdown
        status_counts = defaultdict(int)
        category_counts = defaultdict(int)
        creator_stats = defaultdict(lambda: {"projects": 0, "raised": 0.0, "backers": 0})
        total_raised = 0.0
        total_backers = 0
        successful_projects = 0
        
        for project in all_projects:
            status = project.get("status", "unknown")
            category = project.get("category", "other")
            creator = project.get("creator", "unknown")
            raised = float(project.get("raised", "0"))
            backers = int(project.get("backers_count", "0"))
            hard_cap = float(project.get("hard_cap", "0"))
            soft_cap = float(project.get("soft_cap", "0"))
            
            status_counts[status] += 1
            category_counts[category] += 1
            total_raised += raised
            total_backers += backers
            
            creator_stats[creator]["projects"] += 1
            creator_stats[creator]["raised"] += raised
            creator_stats[creator]["backers"] += backers
            
            # Count successful (reached soft cap or completed)
            if status in ["distributing", "distributed"] or (soft_cap > 0 and raised >= soft_cap):
                successful_projects += 1
        
        # Platform revenue (3% fee)
        platform_revenue = total_raised * 0.03
        creator_payouts = total_raised * 0.97
        
        # Top creators leaderboard
        top_creators = sorted(
            [{"creator": k, **v} for k, v in creator_stats.items()],
            key=lambda x: x["raised"],
            reverse=True
        )[:10]
        
        # Top projects leaderboard
        top_projects = sorted(
            [{"title": p.get("title"), "project_id": p.get("project_id"), 
              "raised": float(p.get("raised", 0)), "backers": int(p.get("backers_count", 0)),
              "status": p.get("status")} for p in all_projects],
            key=lambda x: x["raised"],
            reverse=True
        )[:10]
        
        # Success rate calculation
        total_projects = len(all_projects)
        success_rate = (successful_projects / total_projects * 100) if total_projects > 0 else 0
        
        # KYC Pipeline
        kyc_stats = {"pending": 0, "approved": 0, "rejected": 0}
        kyc_pattern = "inews:launchpad:kyc:*"
        async for key in redis_client.scan_iter(match=kyc_pattern, count=100):
            try:
                kyc_data = await redis_client.hgetall(key)
                if kyc_data:
                    status = kyc_data.get("status", "pending")
                    if status in kyc_stats:
                        kyc_stats[status] += 1
            except Exception as key_err:
                # Skip corrupt keys with wrong data type
                print(f"⚠️  Skipping corrupt KYC key {key}: {key_err}")
                continue
        
        # Referral commission liability
        total_commission_liability = 0.0
        for project in all_projects:
            referrals = await lp_redis.get_project_referrals(project.get("project_id", ""))
            for ref in referrals:
                total_commission_liability += float(ref.get("total_commission", 0))
        
        # iUSD supply metrics
        balance_pattern = "inews:launchpad:usdv:balance:*"
        total_iusd_supply = 0.0
        holder_count = 0
        async for key in redis_client.scan_iter(match=balance_pattern, count=100):
            try:
                balance = await redis_client.get(key)
                if balance:
                    total_iusd_supply += float(balance)
                    holder_count += 1
            except Exception as bal_err:
                # Skip corrupt keys with wrong data type
                print(f"⚠️  Skipping corrupt balance key {key}: {bal_err}")
                continue
        
        # Recent activity (last 24h contributions)
        recent_contributions = 0
        recent_volume = 0.0
        # Use naive UTC datetime for comparison (timestamps stored without timezone)
        cutoff_time = datetime.utcnow() - timedelta(hours=24)
        
        for project in all_projects[:50]:  # Sample first 50 for performance
            try:
                contributions = await lp_redis.get_project_contributions(project.get("project_id", ""))
                for contrib in contributions:
                    try:
                        timestamp_str = contrib.get("timestamp", "")
                        if timestamp_str:
                            # Remove timezone suffix if present, parse as naive datetime
                            clean_ts = timestamp_str.replace("Z", "").replace("+00:00", "")
                            # Handle microseconds - fromisoformat may fail on some formats
                            if "." in clean_ts:
                                ts = datetime.fromisoformat(clean_ts)
                            else:
                                ts = datetime.fromisoformat(clean_ts)
                            if ts > cutoff_time:
                                recent_contributions += 1
                                recent_volume += float(contrib.get("amount", 0))
                    except Exception as parse_err:
                        # Debug: print timestamp parsing errors
                        print(f"[DEBUG] Timestamp parse error for '{timestamp_str}': {parse_err}")
                        pass
            except Exception as contrib_err:
                print(f"[DEBUG] Contribution fetch error: {contrib_err}")
                pass
        
        await redis_client.aclose()
        
        return {
            "success": True,
            "timestamp": datetime.utcnow().isoformat(),
            "overview": {
                "total_projects": total_projects,
                "total_raised": round(total_raised, 2),
                "total_backers": total_backers,
                "platform_revenue": round(platform_revenue, 2),
                "creator_payouts": round(creator_payouts, 2),
                "success_rate": round(success_rate, 2)
            },
            "status_breakdown": dict(status_counts),
            "category_breakdown": dict(category_counts),
            "leaderboards": {
                "top_creators": top_creators,
                "top_projects": top_projects
            },
            "kyc_pipeline": kyc_stats,
            "financial": {
                "iusd_circulating": round(total_iusd_supply, 2),
                "iusd_holders": holder_count,
                "referral_commission_liability": round(total_commission_liability, 2)
            },
            "recent_activity": {
                "contributions_24h": recent_contributions,
                "volume_24h": round(recent_volume, 2)
            }
        }
    except Exception as e:
        import traceback
        print(f"❌ Admin analytics error: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Analytics error: {str(e)}")
