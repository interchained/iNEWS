"""
Phase 14: Bank-Grade iUSD Financial Management API
Enterprise-level audit trails, reconciliation, freeze/unfreeze controls, 
mint/burn operations, and comprehensive financial reporting.
Designed for $100M+ fundraising scale.
"""

from fastapi import APIRouter, HTTPException, Depends, Response
from pydantic import BaseModel, validator
from typing import Optional, List, Dict
import redis.asyncio as redis
from datetime import datetime, timedelta
import time
import csv
import io

from api.exchange_explorer import get_redis
from api.inews_auth import get_current_inews_user
from launchpad.lua_loader import lua_loader

router = APIRouter(prefix="/api/launchpad/admin/iusd", tags=["launchpad-admin-iusd"])


# ========================
# PYDANTIC MODELS
# ========================

class MintRequest(BaseModel):
    target_username: str
    amount: float
    reason: str
    reference_id: Optional[str] = ""
    
    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Mint amount must be positive')
        if v > 10000000:  # $10M limit per operation
            raise ValueError('Single mint operation cannot exceed $10,000,000')
        return v


class BurnRequest(BaseModel):
    target_username: str
    amount: float
    reason: str
    reference_id: Optional[str] = ""
    
    @validator('amount')
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Burn amount must be positive')
        if v > 10000000:  # $10M limit per operation
            raise ValueError('Single burn operation cannot exceed $10,000,000')
        return v


class FreezeRequest(BaseModel):
    target_username: str
    reason: str
    
    @validator('reason')
    def validate_reason(cls, v):
        if not v or len(v.strip()) < 10:
            raise ValueError('Freeze reason must be at least 10 characters')
        return v.strip()


class UnfreezeRequest(BaseModel):
    target_username: str
    reason: str
    
    @validator('reason')
    def validate_reason(cls, v):
        if not v or len(v.strip()) < 10:
            raise ValueError('Unfreeze reason must be at least 10 characters')
        return v.strip()


class AdjustmentRequest(BaseModel):
    target_username: str
    amount: float  # Can be positive (credit) or negative (debit)
    reason: str
    reference_id: Optional[str] = ""
    
    @validator('amount')
    def validate_amount(cls, v):
        if v == 0:
            raise ValueError('Adjustment amount cannot be zero')
        if abs(v) > 1000000:  # $1M limit per adjustment
            raise ValueError('Single adjustment cannot exceed $1,000,000')
        return v


# ========================
# HELPER FUNCTIONS
# ========================

def require_super_admin(current_user: dict):
    """Verify super_admin role"""
    if current_user.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")


def require_moderator_or_above(current_user: dict):
    """Verify moderator or super_admin role"""
    if current_user.get("role") not in ["super_admin", "moderator"]:
        raise HTTPException(status_code=403, detail="Moderator or super admin access required")


# ========================
# USER LOOKUP ENDPOINTS (Task 8)
# ========================

@router.get("/users")
async def list_all_users(
    current_user: dict = Depends(get_current_inews_user)
):
    """List all users with iUSD balances (moderator+) - sorted by balance desc
    
    Optimized for speed: Uses KEYS (single round-trip) instead of SCAN,
    and pipelines all balance/status fetches in a single batch.
    Target: <100ms for 500 users.
    """
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        start_time = time.time()
        
        # Use KEYS for small dataset (< 1000 users) - single round-trip O(N)
        # Much faster than SCAN which iterates entire keyspace
        all_keys = await redis_client.keys("inews:launchpad:usdv:balance:*")
        
        if not all_keys:
            return {"success": True, "users": [], "total": 0}
        
        # Extract usernames from keys
        usernames = [key.replace("inews:launchpad:usdv:balance:", "") for key in all_keys]
        
        # Single pipeline: batch ALL operations together
        pipe = redis_client.pipeline()
        
        # First batch: all balance fetches
        for key in all_keys:
            pipe.get(key)
        
        # Second batch: all status fetches  
        for username in usernames:
            pipe.hget(f"inews:launchpad:usdv:account:{username}", "status")
        
        results = await pipe.execute()
        
        # Parse: first N results are balances, next N are statuses
        n = len(usernames)
        users = []
        for i in range(n):
            balance = float(results[i] or "0")
            status = results[n + i] or "active"
            users.append({
                "username": usernames[i],
                "balance": balance,
                "status": status
            })
        
        # Sort by balance descending
        users.sort(key=lambda x: x["balance"], reverse=True)
        
        elapsed_ms = (time.time() - start_time) * 1000
        print(f"[iUSD] Loaded {len(users)} users in {elapsed_ms:.1f}ms")
        
        return {
            "success": True,
            "users": users,
            "total": len(users)
        }
    finally:
        await redis_client.aclose()


@router.get("/user/{username}")
async def get_user_details(
    username: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get iUSD account details for a user (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        # Get balance (USDv is the dev name for iUSD)
        balance_key = f"inews:launchpad:usdv:balance:{username}"
        balance = float(await redis_client.get(balance_key) or "0")
        
        # Get account details
        account_key = f"inews:launchpad:usdv:account:{username}"
        account = await redis_client.hgetall(account_key)
        
        # Get user info
        user_key = f"inews:user:{username}"
        user_data = await redis_client.hgetall(user_key)
        
        # Get contribution count
        contributions_key = f"inews:launchpad:user:{username}:contributions"
        contribution_count = await redis_client.zcard(contributions_key)
        
        # Get deposit count
        deposits_key = f"inews:launchpad:user:{username}:deposits"
        deposit_count = await redis_client.zcard(deposits_key)
        
        return {
            "success": True,
            "username": username,
            "balance": balance,
            "account": {
                "status": account.get("status", "active"),
                "created_at": account.get("created_at", ""),
                "last_activity": account.get("last_activity", ""),
                "total_deposited": float(account.get("total_deposited", "0")),
                "total_contributed": float(account.get("total_contributed", "0")),
                "total_earned": float(account.get("total_earned", "0")),
                "total_withdrawn": float(account.get("total_withdrawn", "0")),
                "frozen_at": account.get("frozen_at"),
                "frozen_by": account.get("frozen_by"),
                "frozen_reason": account.get("frozen_reason")
            },
            "user_info": {
                "email": user_data.get("email", ""),
                "display_name": user_data.get("display_name", username),
                "role": user_data.get("role", "user"),
                "kyc_verified": user_data.get("kyc_verified") == "true"
            },
            "stats": {
                "contribution_count": contribution_count,
                "deposit_count": deposit_count
            }
        }
    finally:
        await redis_client.aclose()


@router.get("/user/{username}/transactions")
async def get_user_transactions(
    username: str,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get paginated transaction history for a user (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        transactions = []
        
        # Get deposits
        deposits_key = f"inews:launchpad:user:{username}:deposits"
        deposit_ids = await redis_client.zrevrange(deposits_key, 0, -1, withscores=True)
        for payment_id, score in deposit_ids:
            deposit_key = f"inews:launchpad:deposit:{payment_id}"
            deposit = await redis_client.hgetall(deposit_key)
            if deposit:
                transactions.append({
                    "type": "deposit",
                    "id": payment_id,
                    "amount": float(deposit.get("amount", "0")),
                    "chain": deposit.get("chain", ""),
                    "status": deposit.get("status", ""),
                    "timestamp": score,
                    "created_at": deposit.get("created_at", "")
                })
        
        # Get contributions
        contributions_key = f"inews:launchpad:user:{username}:contributions"
        contribution_ids = await redis_client.zrevrange(contributions_key, 0, -1, withscores=True)
        for contrib_id, score in contribution_ids:
            contrib_key = f"inews:launchpad:contribution:{contrib_id}"
            contrib = await redis_client.hgetall(contrib_key)
            if contrib:
                transactions.append({
                    "type": "contribution",
                    "id": contrib_id,
                    "amount": float(contrib.get("amount", "0")),
                    "project_id": contrib.get("project_id", ""),
                    "tokens_allocated": float(contrib.get("tokens_allocated", "0")),
                    "timestamp": score,
                    "created_at": contrib.get("created_at", "")
                })
        
        # Sort by timestamp (most recent first)
        transactions.sort(key=lambda x: x.get("timestamp", 0), reverse=True)
        
        # Paginate
        total = len(transactions)
        start = (page - 1) * limit
        end = start + limit
        paginated = transactions[start:end]
        
        return {
            "success": True,
            "username": username,
            "transactions": paginated,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": (total + limit - 1) // limit
            }
        }
    finally:
        await redis_client.aclose()


@router.get("/user/{username}/audit")
async def get_user_audit_log(
    username: str,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get audit log for a specific user (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        audit_key = f"inews:launchpad:audit:user:{username}"
        total = await redis_client.zcard(audit_key)
        
        start = (page - 1) * limit
        audit_ids = await redis_client.zrevrange(audit_key, start, start + limit - 1)
        
        entries = []
        for audit_id in audit_ids:
            entry_key = f"inews:launchpad:audit:{audit_id}"
            entry = await redis_client.hgetall(entry_key)
            if entry:
                entries.append(entry)
        
        return {
            "success": True,
            "username": username,
            "entries": entries,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": (total + limit - 1) // limit if limit else 1
            }
        }
    finally:
        await redis_client.aclose()


# ========================
# FREEZE/UNFREEZE ENDPOINTS (Task 9)
# ========================

@router.post("/freeze")
async def freeze_account(
    request: FreezeRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Freeze a user's iUSD account (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        timestamp = str(int(time.time()))
        
        result = await lua_loader.execute(
            redis_client,
            "iusd_freeze_account",
            keys=[],
            args=[
                request.target_username,
                current_user["username"],
                request.reason,
                timestamp,
                ""  # IP address (optional)
            ]
        )
        
        if not result.get("success"):
            raise HTTPException(
                status_code=400,
                detail=result.get("message", "Freeze operation failed")
            )
        
        return result
    finally:
        await redis_client.aclose()


@router.post("/unfreeze")
async def unfreeze_account(
    request: UnfreezeRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Unfreeze a user's iUSD account (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        timestamp = str(int(time.time()))
        
        result = await lua_loader.execute(
            redis_client,
            "iusd_unfreeze_account",
            keys=[],
            args=[
                request.target_username,
                current_user["username"],
                request.reason,
                timestamp,
                ""  # IP address (optional)
            ]
        )
        
        if not result.get("success"):
            raise HTTPException(
                status_code=400,
                detail=result.get("message", "Unfreeze operation failed")
            )
        
        return result
    finally:
        await redis_client.aclose()


@router.get("/user/{username}/freeze-history")
async def get_freeze_history(
    username: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get freeze/unfreeze history for a user (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        freeze_key = f"inews:launchpad:usdv:account:{username}:freeze_history"
        freeze_ids = await redis_client.zrevrange(freeze_key, 0, -1)
        
        history = []
        for freeze_id in freeze_ids:
            entry_key = f"inews:launchpad:usdv:freeze:{freeze_id}"
            entry = await redis_client.hgetall(entry_key)
            if entry:
                history.append(entry)
        
        return {
            "success": True,
            "username": username,
            "history": history,
            "total": len(history)
        }
    finally:
        await redis_client.aclose()


# ========================
# MINT/BURN/ADJUST ENDPOINTS (Task 10)
# ========================

@router.post("/mint")
async def mint_iusd(
    request: MintRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Mint iUSD to a user's account (super_admin only)"""
    require_super_admin(current_user)
    
    redis_client = await get_redis()
    try:
        timestamp = str(int(time.time()))
        
        result = await lua_loader.execute(
            redis_client,
            "iusd_mint",
            keys=[],
            args=[
                request.target_username,
                str(request.amount),
                current_user["username"],
                request.reason,
                request.reference_id or "",
                timestamp,
                ""  # IP address
            ]
        )
        
        if not result.get("success"):
            raise HTTPException(
                status_code=400,
                detail=result.get("message", "Mint operation failed")
            )
        
        return result
    finally:
        await redis_client.aclose()


@router.post("/burn")
async def burn_iusd(
    request: BurnRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Burn iUSD from a user's account (super_admin only)"""
    require_super_admin(current_user)
    
    redis_client = await get_redis()
    try:
        timestamp = str(int(time.time()))
        
        result = await lua_loader.execute(
            redis_client,
            "iusd_burn",
            keys=[],
            args=[
                request.target_username,
                str(request.amount),
                current_user["username"],
                request.reason,
                request.reference_id or "",
                timestamp,
                ""  # IP address
            ]
        )
        
        if not result.get("success"):
            raise HTTPException(
                status_code=400,
                detail=result.get("message", "Burn operation failed")
            )
        
        return result
    finally:
        await redis_client.aclose()


@router.post("/adjust")
async def adjust_balance(
    request: AdjustmentRequest,
    current_user: dict = Depends(get_current_inews_user)
):
    """Adjust a user's iUSD balance (super_admin only)"""
    require_super_admin(current_user)
    
    redis_client = await get_redis()
    try:
        timestamp = str(int(time.time()))
        
        result = await lua_loader.execute(
            redis_client,
            "iusd_admin_adjustment",
            keys=[],
            args=[
                request.target_username,
                str(request.amount),
                current_user["username"],
                request.reason,
                request.reference_id or "",
                timestamp,
                ""  # IP address
            ]
        )
        
        if not result.get("success"):
            raise HTTPException(
                status_code=400,
                detail=result.get("message", "Adjustment failed")
            )
        
        return result
    finally:
        await redis_client.aclose()


# ========================
# PROJECT FINANCIAL ENDPOINTS (Task 11)
# ========================

@router.get("/project/{project_id}/financials")
async def get_project_financials(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get comprehensive financial summary for a project (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        # Get project data
        project_key = f"inews:launchpad:project:{project_id}"
        project = await redis_client.hgetall(project_key)
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # Get contributor count
        contributors_key = f"inews:launchpad:project:{project_id}:contributors"
        contributor_count = await redis_client.scard(contributors_key)
        
        # Get contribution IDs
        contributions_key = f"inews:launchpad:project:{project_id}:contribution_ids"
        contribution_ids = await redis_client.zrange(contributions_key, 0, -1)
        
        # Calculate total contributions
        total_raised = float(project.get("raised", "0"))
        platform_fee_bps = int(project.get("platform_fee_bps", "300"))  # 3% default
        platform_fee = total_raised * platform_fee_bps / 10000
        creator_net = total_raised - platform_fee
        
        # Get referral totals if applicable
        referral_paid = 0
        for contrib_id in contribution_ids:
            contrib_key = f"inews:launchpad:contribution:{contrib_id}"
            referral_amount = await redis_client.hget(contrib_key, "referral_amount")
            if referral_amount:
                referral_paid += float(referral_amount)
        
        return {
            "success": True,
            "project_id": project_id,
            "title": project.get("title", ""),
            "status": project.get("status", ""),
            "creator": project.get("creator", ""),
            "financials": {
                "total_raised": total_raised,
                "soft_cap": float(project.get("soft_cap", "0")),
                "hard_cap": float(project.get("hard_cap", "0")),
                "platform_fee_bps": platform_fee_bps,
                "platform_fee": platform_fee,
                "referral_paid": referral_paid,
                "creator_net": creator_net - referral_paid,
                "contributor_count": contributor_count,
                "contribution_count": len(contribution_ids)
            },
            "token_info": {
                "symbol": project.get("token_symbol", "TOKEN"),
                "price": float(project.get("token_price", "1.0")),
                "total_allocated": float(project.get("total_tokens_allocated", "0")),
                "max_supply": int(project.get("max_supply", "-1"))
            }
        }
    finally:
        await redis_client.aclose()


@router.get("/project/{project_id}/contributions")
async def get_project_contributions(
    project_id: str,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get contribution ledger for a project (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        contributions_key = f"inews:launchpad:project:{project_id}:contribution_ids"
        total = await redis_client.zcard(contributions_key)
        
        start = (page - 1) * limit
        contribution_ids = await redis_client.zrevrange(contributions_key, start, start + limit - 1)
        
        contributions = []
        for contrib_id in contribution_ids:
            contrib_key = f"inews:launchpad:contribution:{contrib_id}"
            contrib = await redis_client.hgetall(contrib_key)
            if contrib:
                contributions.append({
                    "id": contrib_id,
                    "username": contrib.get("username", ""),
                    "amount": float(contrib.get("amount", "0")),
                    "tokens_allocated": float(contrib.get("tokens_allocated", "0")),
                    "batch_id": contrib.get("batch_id", ""),
                    "referral_code": contrib.get("referral_code", ""),
                    "referral_amount": float(contrib.get("referral_amount", "0")),
                    "created_at": contrib.get("created_at", "")
                })
        
        return {
            "success": True,
            "project_id": project_id,
            "contributions": contributions,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": (total + limit - 1) // limit if limit else 1
            }
        }
    finally:
        await redis_client.aclose()


@router.get("/project/{project_id}/contributors")
async def get_project_contributors(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get list of all contributors for a project (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        contributors_key = f"inews:launchpad:project:{project_id}:contributors"
        contributors = await redis_client.smembers(contributors_key)
        
        contributor_details = []
        for username in contributors:
            # Get contribution total for this user
            contributions_key = f"inews:launchpad:project:{project_id}:contribution_ids"
            all_contribs = await redis_client.zrange(contributions_key, 0, -1)
            
            user_total = 0
            user_tokens = 0
            contribution_count = 0
            
            for contrib_id in all_contribs:
                contrib_key = f"inews:launchpad:contribution:{contrib_id}"
                contrib_user = await redis_client.hget(contrib_key, "username")
                if contrib_user == username:
                    amount = await redis_client.hget(contrib_key, "amount")
                    tokens = await redis_client.hget(contrib_key, "tokens_allocated")
                    user_total += float(amount or "0")
                    user_tokens += float(tokens or "0")
                    contribution_count += 1
            
            contributor_details.append({
                "username": username,
                "total_contributed": user_total,
                "tokens_allocated": user_tokens,
                "contribution_count": contribution_count
            })
        
        # Sort by total contributed
        contributor_details.sort(key=lambda x: x["total_contributed"], reverse=True)
        
        return {
            "success": True,
            "project_id": project_id,
            "contributors": contributor_details,
            "total": len(contributor_details)
        }
    finally:
        await redis_client.aclose()


# ========================
# TREASURY & RECONCILIATION (Task 12)
# ========================

@router.get("/treasury")
async def get_treasury_stats(
    current_user: dict = Depends(get_current_inews_user)
):
    """Get platform treasury statistics (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        treasury_key = "inews:launchpad:treasury"
        treasury = await redis_client.hgetall(treasury_key)
        
        total_minted = float(treasury.get("total_minted", "0"))
        total_burned = float(treasury.get("total_burned", "0"))
        net_supply = total_minted - total_burned
        
        # Get tracked stats
        stats_key = "inews:launchpad:stats"
        stats = await redis_client.hgetall(stats_key)
        
        # Calculate REAL analytics from actual project data
        total_gmv = 0.0
        active_projects = 0
        total_backers_set = set()
        
        # Get all project keys (use KEYS since set may be empty)
        all_project_keys = await redis_client.keys("inews:launchpad:project:*")
        # Filter to only main project hashes (4 parts: inews:launchpad:project:UUID)
        main_project_keys = [k for k in all_project_keys if k.count(':') == 3]
        
        for project_key in main_project_keys:
            project = await redis_client.hgetall(project_key)
            if project and project.get("title"):
                raised = float(project.get("raised", "0"))
                total_gmv += raised
                status = project.get("status", "")
                if status in ("active", "funded", "finalized", "distributed"):
                    active_projects += 1
                    
                # Get backers for this project
                project_id = project_key.split(":")[-1]
                backers_key = f"inews:launchpad:project:{project_id}:backers"
                backers = await redis_client.smembers(backers_key)
                total_backers_set.update(backers)
        
        # Calculate platform revenue (3% of GMV)
        platform_revenue = total_gmv * 0.03
        
        # Count redemptions
        redemption_ids = await redis_client.zrange("inews:launchpad:redemptions:all", 0, -1)
        approved_redemptions = 0
        total_redeemed_amount = 0.0
        for rid in redemption_ids:
            redemption = await redis_client.hgetall(f"inews:launchpad:redemption:{rid}")
            if redemption.get("status") == "approved":
                approved_redemptions += 1
                total_redeemed_amount += float(redemption.get("payout_amount", "0"))
        
        return {
            "success": True,
            "treasury": {
                "total_minted": total_minted,
                "total_burned": total_burned,
                "net_supply": net_supply,
                "total_user_balances": float(treasury.get("total_user_balances", "0")),
                "total_project_funds": float(treasury.get("total_project_funds", "0")),
                "last_reconciled": treasury.get("last_reconciled", ""),
                "reconciliation_status": treasury.get("reconciliation_status", "never_run"),
                "discrepancy_amount": float(treasury.get("discrepancy_amount", "0"))
            },
            "platform_stats": {
                "total_contributions": int(stats.get("total_contributions", "0")),
                "total_gmv": round(total_gmv, 2),
                "active_projects": active_projects,
                "total_backers": len(total_backers_set),
                "platform_revenue": round(platform_revenue, 2),
                "approved_redemptions": approved_redemptions,
                "total_redeemed": round(total_redeemed_amount, 2)
            }
        }
    finally:
        await redis_client.aclose()


@router.post("/reconcile")
async def run_reconciliation(
    current_user: dict = Depends(get_current_inews_user)
):
    """Run platform-wide balance reconciliation (super_admin only)"""
    require_super_admin(current_user)
    
    redis_client = await get_redis()
    try:
        timestamp = str(int(time.time()))
        date_str = datetime.now().strftime("%Y-%m-%d")
        
        result = await lua_loader.execute(
            redis_client,
            "iusd_reconcile",
            keys=[],
            args=[
                current_user["username"],
                timestamp,
                date_str
            ]
        )
        
        # Parse JSON result from Lua script
        import json
        if isinstance(result, str):
            return json.loads(result)
        return result
    finally:
        await redis_client.aclose()


@router.get("/reconciliation-history")
async def get_reconciliation_history(
    limit: int = 30,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get reconciliation history (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        # Get recent reconciliation dates
        pattern = "inews:launchpad:reconciliation:*"
        cursor = "0"
        reconciliations = []
        
        while True:
            cursor, keys = await redis_client.scan(cursor=cursor, match=pattern, count=100)
            for key in keys:
                rec = await redis_client.hgetall(key)
                if rec:
                    reconciliations.append(rec)
            if cursor == "0":
                break
        
        # Sort by date (most recent first)
        reconciliations.sort(key=lambda x: x.get("reconciled_at", "0"), reverse=True)
        
        return {
            "success": True,
            "reconciliations": reconciliations[:limit],
            "total": len(reconciliations)
        }
    finally:
        await redis_client.aclose()


# ========================
# AUDIT LOG ENDPOINTS
# ========================

@router.get("/audit")
async def get_audit_log(
    page: int = 1,
    limit: int = 100,
    operation: Optional[str] = None,
    actor: Optional[str] = None,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get platform-wide audit log (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        audit_key = "inews:launchpad:audit:log"
        
        # Get entries with pagination
        total = await redis_client.zcard(audit_key)
        start = (page - 1) * limit
        audit_ids = await redis_client.zrevrange(audit_key, start, start + limit - 1)
        
        entries = []
        for audit_id in audit_ids:
            entry_key = f"inews:launchpad:audit:{audit_id}"
            entry = await redis_client.hgetall(entry_key)
            if entry:
                # Apply filters
                if operation and entry.get("operation") != operation:
                    continue
                if actor and entry.get("actor") != actor:
                    continue
                entries.append(entry)
        
        return {
            "success": True,
            "entries": entries,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": (total + limit - 1) // limit if limit else 1
            },
            "filters": {
                "operation": operation,
                "actor": actor
            }
        }
    finally:
        await redis_client.aclose()


@router.get("/audit/{audit_id}")
async def get_audit_entry(
    audit_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Get a specific audit entry (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        entry_key = f"inews:launchpad:audit:{audit_id}"
        entry = await redis_client.hgetall(entry_key)
        
        if not entry:
            raise HTTPException(status_code=404, detail="Audit entry not found")
        
        return {
            "success": True,
            "entry": entry
        }
    finally:
        await redis_client.aclose()


# ========================
# CSV EXPORT ENDPOINTS (Tasks 13-15)
# ========================

@router.get("/export/user/{username}/ledger")
async def export_user_ledger(
    username: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_inews_user)
):
    """Export user's iUSD ledger as CSV (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        # Get all transactions for user
        transactions = []
        
        # Get deposits
        deposits_key = f"inews:launchpad:user:{username}:deposits"
        deposit_ids = await redis_client.zrevrange(deposits_key, 0, -1, withscores=True)
        for payment_id, score in deposit_ids:
            deposit_key = f"inews:launchpad:deposit:{payment_id}"
            deposit = await redis_client.hgetall(deposit_key)
            if deposit:
                timestamp = int(score)
                # Date filter
                if start_date:
                    start_ts = int(datetime.fromisoformat(start_date).timestamp())
                    if timestamp < start_ts:
                        continue
                if end_date:
                    end_ts = int(datetime.fromisoformat(end_date).timestamp())
                    if timestamp > end_ts:
                        continue
                        
                transactions.append({
                    "date": datetime.fromtimestamp(timestamp).isoformat(),
                    "type": "deposit",
                    "description": f"Deposit via {deposit.get('chain', 'unknown')}",
                    "debit": "",
                    "credit": deposit.get("amount", "0"),
                    "reference": payment_id
                })
        
        # Get contributions
        contributions_key = f"inews:launchpad:user:{username}:contributions"
        contribution_ids = await redis_client.zrevrange(contributions_key, 0, -1, withscores=True)
        for contrib_id, score in contribution_ids:
            contrib_key = f"inews:launchpad:contribution:{contrib_id}"
            contrib = await redis_client.hgetall(contrib_key)
            if contrib:
                timestamp = int(score)
                if start_date:
                    start_ts = int(datetime.fromisoformat(start_date).timestamp())
                    if timestamp < start_ts:
                        continue
                if end_date:
                    end_ts = int(datetime.fromisoformat(end_date).timestamp())
                    if timestamp > end_ts:
                        continue
                        
                transactions.append({
                    "date": datetime.fromtimestamp(timestamp).isoformat(),
                    "type": "contribution",
                    "description": f"Contribution to {contrib.get('project_id', 'unknown')}",
                    "debit": contrib.get("amount", "0"),
                    "credit": "",
                    "reference": contrib_id
                })
        
        # Get audit entries for admin adjustments
        audit_key = f"inews:launchpad:audit:user:{username}"
        audit_ids = await redis_client.zrange(audit_key, 0, -1)
        for audit_id in audit_ids:
            entry_key = f"inews:launchpad:audit:{audit_id}"
            entry = await redis_client.hgetall(entry_key)
            if entry and entry.get("operation") in ["mint", "burn", "adjustment"]:
                timestamp = int(entry.get("timestamp", "0"))
                if start_date:
                    start_ts = int(datetime.fromisoformat(start_date).timestamp())
                    if timestamp < start_ts:
                        continue
                if end_date:
                    end_ts = int(datetime.fromisoformat(end_date).timestamp())
                    if timestamp > end_ts:
                        continue
                
                amount = float(entry.get("amount", "0"))
                transactions.append({
                    "date": datetime.fromtimestamp(timestamp).isoformat(),
                    "type": entry.get("operation"),
                    "description": f"{entry.get('operation').title()} by {entry.get('actor', 'admin')} - {entry.get('reason', '')}",
                    "debit": str(abs(amount)) if amount < 0 else "",
                    "credit": str(amount) if amount > 0 else "",
                    "reference": audit_id
                })
        
        # Sort by date
        transactions.sort(key=lambda x: x["date"])
        
        # Generate CSV
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=["date", "type", "description", "debit", "credit", "reference"])
        writer.writeheader()
        writer.writerows(transactions)
        
        csv_content = output.getvalue()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=iusd_ledger_{username}_{datetime.now().strftime('%Y%m%d')}.csv"
            }
        )
    finally:
        await redis_client.aclose()


@router.get("/export/project/{project_id}/report")
async def export_project_report(
    project_id: str,
    current_user: dict = Depends(get_current_inews_user)
):
    """Export project financial report as CSV (moderator+)"""
    require_moderator_or_above(current_user)
    
    redis_client = await get_redis()
    try:
        # Get project
        project_key = f"inews:launchpad:project:{project_id}"
        project = await redis_client.hgetall(project_key)
        
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # Get all contributions
        contributions_key = f"inews:launchpad:project:{project_id}:contribution_ids"
        contribution_ids = await redis_client.zrange(contributions_key, 0, -1)
        
        rows = []
        for contrib_id in contribution_ids:
            contrib_key = f"inews:launchpad:contribution:{contrib_id}"
            contrib = await redis_client.hgetall(contrib_key)
            if contrib:
                rows.append({
                    "contribution_id": contrib_id,
                    "username": contrib.get("username", ""),
                    "amount_iusd": contrib.get("amount", "0"),
                    "tokens_allocated": contrib.get("tokens_allocated", "0"),
                    "batch_id": contrib.get("batch_id", ""),
                    "referral_code": contrib.get("referral_code", ""),
                    "referral_amount": contrib.get("referral_amount", "0"),
                    "created_at": contrib.get("created_at", "")
                })
        
        # Generate CSV
        output = io.StringIO()
        fieldnames = ["contribution_id", "username", "amount_iusd", "tokens_allocated", "batch_id", "referral_code", "referral_amount", "created_at"]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
        
        csv_content = output.getvalue()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=project_{project_id}_report_{datetime.now().strftime('%Y%m%d')}.csv"
            }
        )
    finally:
        await redis_client.aclose()


@router.get("/export/platform/summary")
async def export_platform_summary(
    current_user: dict = Depends(get_current_inews_user)
):
    """Export platform-wide financial summary (super_admin only)"""
    require_super_admin(current_user)
    
    redis_client = await get_redis()
    try:
        # Get treasury stats
        treasury_key = "inews:launchpad:treasury"
        treasury = await redis_client.hgetall(treasury_key)
        
        # Get stats
        stats_key = "inews:launchpad:stats"
        stats = await redis_client.hgetall(stats_key)
        
        # Get top users by balance (USDv is the dev name for iUSD)
        balance_pattern = "inews:launchpad:usdv:balance:*"
        cursor = "0"
        user_balances = []
        
        while True:
            cursor, keys = await redis_client.scan(cursor=cursor, match=balance_pattern, count=100)
            for key in keys:
                username = key.split(":")[-1]
                balance = float(await redis_client.get(key) or "0")
                if balance > 0:
                    user_balances.append({"username": username, "balance": balance})
            if cursor == "0":
                break
        
        user_balances.sort(key=lambda x: x["balance"], reverse=True)
        
        # Generate summary CSV
        output = io.StringIO()
        
        # Platform summary section
        output.write("PLATFORM FINANCIAL SUMMARY\n")
        output.write(f"Generated: {datetime.now().isoformat()}\n")
        output.write(f"Generated by: {current_user['username']}\n\n")
        
        output.write("TREASURY METRICS\n")
        output.write(f"Total Minted,{treasury.get('total_minted', '0')}\n")
        output.write(f"Total Burned,{treasury.get('total_burned', '0')}\n")
        output.write(f"Net Supply,{float(treasury.get('total_minted', '0')) - float(treasury.get('total_burned', '0'))}\n")
        output.write(f"User Balances Sum,{treasury.get('total_user_balances', '0')}\n")
        output.write(f"Project Funds Sum,{treasury.get('total_project_funds', '0')}\n")
        output.write(f"Last Reconciled,{treasury.get('last_reconciled', 'Never')}\n")
        output.write(f"Reconciliation Status,{treasury.get('reconciliation_status', 'unknown')}\n\n")
        
        output.write("PLATFORM STATS\n")
        output.write(f"Total Deposits,{stats.get('total_deposits', '0')}\n")
        output.write(f"Total Contributions,{stats.get('total_contributions', '0')}\n")
        output.write(f"Platform Fees Collected,{stats.get('total_platform_fees', '0')}\n")
        output.write(f"Referral Payouts,{stats.get('total_referral_paid', '0')}\n\n")
        
        output.write("TOP 50 USERS BY BALANCE\n")
        output.write("Rank,Username,Balance\n")
        for i, user in enumerate(user_balances[:50], 1):
            output.write(f"{i},{user['username']},{user['balance']}\n")
        
        csv_content = output.getvalue()
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=platform_summary_{datetime.now().strftime('%Y%m%d')}.csv"
            }
        )
    finally:
        await redis_client.aclose()
