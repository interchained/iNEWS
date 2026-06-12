from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from models import PoolBalance, PendingReward, PayoutHistory, Testimonial, TestimonialCreate, TestimonialUpdate, MaintenanceModeRequest
from auth import require_role, verify_2fa_code
from database import RedisDB
from datetime import datetime, timedelta
from config import settings
from utils.provider_factory import get_available_providers, test_provider_credentials
from pydantic import BaseModel
from typing import Literal
import csv
import io
import secrets

router = APIRouter()

@router.post("/pool-balance")
async def update_pool_balance(
    total_pool: float,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    all_points = await db.get_all_node_points()
    all_nodes = await db.get_all_nodes()
    
    # Filter out flagged nodes
    flagged_node_ids = {node.id for node in all_nodes if node.flagged}
    total_node_points = sum(p.total_points for p in all_points if p.node_id not in flagged_node_ids)
    
    pool = PoolBalance(
        total_pool=total_pool,
        total_node_points=total_node_points,
        last_updated=datetime.utcnow().isoformat(),
        updated_by=current_user["username"]
    )
    
    await db.set_pool_balance(pool)
    
    return pool

@router.get("/pool-balance")
async def get_pool_balance(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    db = RedisDB(request.app.state.redis)
    pool = await db.get_pool_balance()
    
    if not pool:
        return {"message": "No pool balance set yet"}
    
    return pool

@router.get("/pending-rewards")
async def get_pending_rewards(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    db = RedisDB(request.app.state.redis)
    
    pool = await db.get_pool_balance()
    if not pool or pool.total_pool == 0:
        return []
    
    all_points = await db.get_all_node_points()
    all_nodes = await db.get_all_nodes()
    
    # Filter out flagged nodes
    flagged_node_ids = {node.id for node in all_nodes if node.flagged}
    
    # Recalculate current total_node_points to ensure accuracy
    current_total_node_points = sum(
        p.total_points for p in all_points 
        if p.node_id not in flagged_node_ids
    )
    
    operator_data = {}
    for IGP in all_points:
        # Skip flagged nodes
        if IGP.node_id in flagged_node_ids:
            continue
            
        if IGP.operator_username not in operator_data:
            operator_data[IGP.operator_username] = {
                "total_points": 0,
                "nodes": []
            }
        operator_data[IGP.operator_username]["total_points"] += IGP.total_points
        operator_data[IGP.operator_username]["nodes"].append(IGP.node_id)
    
    pending_rewards = []
    total_rewards_sum = 0.0
    
    for operator_username, data in operator_data.items():
        operator_nodes = [n for n in all_nodes if n.operator_username == operator_username]
        wallet_address = operator_nodes[0].wallet_address if operator_nodes else "N/A"
        
        if current_total_node_points > 0:
            pending_reward = (pool.total_pool / current_total_node_points) * data["total_points"]
        else:
            pending_reward = 0
        
        total_rewards_sum += pending_reward
        
        pending_rewards.append(PendingReward(
            operator_username=operator_username,
            wallet_address=wallet_address,
            node_points=data["total_points"],
            pending_reward=pending_reward,
            nodes=data["nodes"]
        ))
    
    # Validation: ensure total rewards never exceed pool balance
    if total_rewards_sum > pool.total_pool + 0.01:  # Allow tiny floating point error
        raise HTTPException(
            status_code=500, 
            detail=f"Critical error: Total rewards ({total_rewards_sum:.8f}) exceed pool balance ({pool.total_pool:.8f})"
        )
    
    return pending_rewards

@router.get("/export-payouts")
async def export_payouts(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    db = RedisDB(request.app.state.redis)
    
    pool = await db.get_pool_balance()
    if not pool:
        raise HTTPException(status_code=400, detail="No pool balance set")
    
    all_points = await db.get_all_node_points()
    all_nodes = await db.get_all_nodes()
    
    # Filter out flagged nodes
    flagged_node_ids = {node.id for node in all_nodes if node.flagged}
    
    # Recalculate current total_node_points to ensure accuracy
    current_total_node_points = sum(
        p.total_points for p in all_points 
        if p.node_id not in flagged_node_ids
    )
    
    operator_data = {}
    for IGP in all_points:
        # Skip flagged nodes
        if IGP.node_id in flagged_node_ids:
            continue
            
        if IGP.operator_username not in operator_data:
            operator_data[IGP.operator_username] = {
                "total_points": 0,
                "nodes": []
            }
        operator_data[IGP.operator_username]["total_points"] += IGP.total_points
        operator_data[IGP.operator_username]["nodes"].append(IGP.node_id)
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Operator Username",
        "Wallet Address",
        "Total Node IGP",
        "Pending Reward",
        "Number of Nodes",
        "Node IDs"
    ])
    
    for operator_username, data in operator_data.items():
        operator_nodes = [n for n in all_nodes if n.operator_username == operator_username]
        wallet_address = operator_nodes[0].wallet_address if operator_nodes else "N/A"
        
        if current_total_node_points > 0:
            pending_reward = (pool.total_pool / current_total_node_points) * data["total_points"]
        else:
            pending_reward = 0
        
        writer.writerow([
            operator_username,
            wallet_address,
            round(data["total_points"], 4),
            round(pending_reward, 8),
            len(data["nodes"]),
            ", ".join(data["nodes"])
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=payouts_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
        }
    )

@router.get("/payout-cycle")
async def get_payout_cycle_info(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    db = RedisDB(request.app.state.redis)
    
    cycle_start_str = await db.get_payout_cycle_start()
    if not cycle_start_str:
        return {
            "cycle_active": False,
            "message": "No active payout cycle"
        }
    
    cycle_start = datetime.fromisoformat(cycle_start_str)
    cycle_end = cycle_start + timedelta(hours=settings.PAYOUT_CYCLE_HOURS)
    now = datetime.utcnow()
    
    time_remaining = cycle_end - now
    hours_remaining = time_remaining.total_seconds() / 3600
    
    return {
        "cycle_active": True,
        "cycle_start": cycle_start.isoformat(),
        "cycle_end": cycle_end.isoformat(),
        "hours_remaining": round(hours_remaining, 2),
        "auto_payout_ready": hours_remaining <= 0
    }

@router.post("/execute-payout")
async def execute_payout(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Execute payout and reset cycle"""
    db = RedisDB(request.app.state.redis)
    
    # Get all nodes and reset their IGP
    all_nodes = await db.get_all_nodes()
    for node in all_nodes:
        await db.reset_cycle_points(node.id)
    
    # Reset payout cycle
    await db.set_payout_cycle_start(datetime.utcnow().isoformat())
    
    return {
        "success": True,
        "message": "Payout executed and new cycle started",
        "cycle_start": datetime.utcnow().isoformat()
    }

@router.post("/reset-points")
async def reset_all_points(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Reset all IGP to 0 for new payout cycle, mark payouts as paid, and extend payout time by 24 hours"""
    db = RedisDB(request.app.state.redis)
    
    # Calculate total ITC to be paid out based on current IGP (same logic as get_pending_rewards)
    pool = await db.get_pool_balance()
    total_itc_paid = 0.0
    
    if pool and pool.total_pool > 0:
        all_points = await db.get_all_node_points()
        all_nodes = await db.get_all_nodes()
        
        # Filter out flagged nodes
        flagged_node_ids = {node.id for node in all_nodes if node.flagged}
        
        # Calculate current total points (excluding flagged nodes)
        current_total_node_points = sum(
            p.total_points for p in all_points 
            if p.node_id not in flagged_node_ids
        )
        
        # Calculate payout for each operator
        operator_data = {}
        for IGP in all_points:
            # Skip flagged nodes
            if IGP.node_id in flagged_node_ids:
                continue
                
            if IGP.operator_username not in operator_data:
                operator_data[IGP.operator_username] = 0.0
            
            # Calculate reward based on IGP share
            if current_total_node_points > 0:
                reward = (IGP.total_points / current_total_node_points) * pool.total_pool
                operator_data[IGP.operator_username] += reward
        
        # Sum up all operator rewards
        total_itc_paid = sum(operator_data.values())
        
        # Log payout history for each operator
        cycle_end = datetime.utcnow()
        cycle_start_str = await db.get_payout_cycle_start()
        cycle_start_time = datetime.fromisoformat(cycle_start_str) if cycle_start_str else (cycle_end - timedelta(hours=24))
        
        for operator_username, payout_amount in operator_data.items():
            if payout_amount > 0:
                # Count nodes for this operator
                operator_nodes = [node for node in all_nodes if node.operator_username == operator_username and node.id not in flagged_node_ids]
                
                # Create payout history record
                payout_record = PayoutHistory(
                    id=f"{operator_username}_{int(cycle_end.timestamp())}",
                    operator_username=operator_username,
                    amount=payout_amount,
                    nodes_count=len(operator_nodes),
                    cycle_start=cycle_start_time.isoformat(),
                    cycle_end=cycle_end.isoformat(),
                    created_at=cycle_end.isoformat(),
                    created_by=current_user["username"]
                )
                await db.create_payout_history(payout_record)
    
    # Add calculated payouts to historical ITC total
    if total_itc_paid > 0:
        await db.increment_historical_itc(total_itc_paid)
    
    # Clear any existing pending payouts (if PSBT system was used)
    pending_payouts_keys = await request.app.state.redis.keys("pending_payout:*")
    for key in pending_payouts_keys:
        await request.app.state.redis.delete(key)
    
    # Get all nodes and reset their IGP to 0
    # NOTE: Historical IGP total is automatically incremented every 30 seconds by the monitoring loop
    all_nodes = await db.get_all_nodes()
    nodes_reset = 0
    
    for node in all_nodes:
        # Reset the node's IGP to 0
        await db.reset_cycle_points(node.id)
        nodes_reset += 1
    
    # Extend payout cycle by 24 hours from now
    new_cycle_start = datetime.utcnow()
    await db.set_payout_cycle_start(new_cycle_start.isoformat())
    
    return {
        "success": True,
        "message": f"All IGP reset to 0 for {nodes_reset} nodes. {total_itc_paid:.8f} ITC marked as paid and added to historical total. Next payout in 24 hours.",
        "nodes_reset": nodes_reset,
        "itc_paid": total_itc_paid,
        "payouts_cleared": len(pending_payouts_keys),
        "reset_at": new_cycle_start.isoformat(),
        "next_payout": (new_cycle_start + timedelta(hours=24)).isoformat()
    }

@router.post("/nodes/{node_id}/flag")
async def flag_node(
    node_id: str,
    request: Request,
    reason: str = None,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    """Flag a node to exclude it from payouts"""
    db = RedisDB(request.app.state.redis)
    
    node = await db.get_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    await db.flag_node(node_id, True, reason)
    
    return {
        "success": True,
        "message": f"Node {node.node_name} has been flagged",
        "node_id": node_id,
        "flagged": True,
        "reason": reason
    }

@router.post("/nodes/{node_id}/unflag")
async def unflag_node(
    node_id: str,
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    """Unflag a node to include it in payouts again"""
    db = RedisDB(request.app.state.redis)
    
    node = await db.get_node(node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    await db.flag_node(node_id, False, None)
    
    return {
        "success": True,
        "message": f"Node {node.node_name} has been unflagged",
        "node_id": node_id,
        "flagged": False
    }

@router.post("/funding-time")
async def set_funding_time(
    hours: float,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Set the next funding time"""
    db = RedisDB(request.app.state.redis)
    
    funding_time = datetime.utcnow() + timedelta(hours=hours)
    await request.app.state.redis.set("funding:time", funding_time.isoformat())
    
    return {
        "success": True,
        "funding_time": funding_time.isoformat(),
        "hours_from_now": hours
    }

@router.get("/funding-time")
async def get_funding_time(request: Request):
    """Get the next funding time (public endpoint)"""
    funding_time_str = await request.app.state.redis.get("funding:time")
    
    if not funding_time_str:
        # Default to 12 hours from now
        default_time = datetime.utcnow() + timedelta(hours=12)
        await request.app.state.redis.set("funding:time", default_time.isoformat())
        funding_time_str = default_time.isoformat()
    
    funding_time = datetime.fromisoformat(funding_time_str)
    now = datetime.utcnow()
    
    time_remaining = funding_time - now
    seconds_remaining = max(0, time_remaining.total_seconds())
    
    return {
        "funding_time": funding_time.isoformat(),
        "seconds_remaining": seconds_remaining,
        "hours_remaining": round(seconds_remaining / 3600, 2),
        "minutes_remaining": round(seconds_remaining / 60, 1)
    }

@router.get("/users")
async def list_users(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """List all users with their roles"""
    db = RedisDB(request.app.state.redis)
    users = await db.get_all_users()
    
    user_list = []
    for user in users:
        user_list.append({
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "created_at": user.created_at,
            "referred_by": user.referred_by if hasattr(user, 'referred_by') else None
        })
    
    return sorted(user_list, key=lambda x: x["username"])

@router.get("/users/{username}")
async def get_user_details(
    username: str,
    request: Request,
    current_user: dict = Depends(require_role("moderator", "super_admin"))
):
    """Get specific user details including node count and subscription"""
    db = RedisDB(request.app.state.redis)
    
    # Check if user exists
    user = await db.get_user(username)
    if not user:
        raise HTTPException(status_code=404, detail=f"User '{username}' not found")
    
    # Get user's nodes
    nodes = await db.get_operator_nodes(username)
    node_count = len(nodes)
    
    # Get subscription details
    subscription = await db.get_subscription(username)
    subscription_data = None
    
    if subscription and subscription.is_active:
        end_date = datetime.fromisoformat(subscription.end_date)
        if end_date >= datetime.utcnow():
            tier = await db.get_subscription_tier(subscription.tier_id)
            if tier:
                subscription_data = {
                    "is_active": True,
                    "tier_name": tier.name,
                    "max_nodes": tier.max_nodes,
                    "end_date": subscription.end_date
                }
    
    if not subscription_data:
        subscription_data = {
            "is_active": False,
            "tier_name": "Free",
            "max_nodes": 1,
            "end_date": None
        }
    
    return {
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "node_count": node_count,
        "subscription": subscription_data
    }

@router.post("/users/{username}/role")
async def update_user_role(
    username: str,
    new_role: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Update a user's role"""
    db = RedisDB(request.app.state.redis)
    
    # Validate role
    valid_roles = ["operator", "moderator", "super_admin"]
    if new_role not in valid_roles:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid role. Must be one of: {', '.join(valid_roles)}"
        )
    
    # Check if user exists
    user = await db.get_user(username)
    if not user:
        raise HTTPException(status_code=404, detail=f"User '{username}' not found")
    
    # Prevent changing own role
    if username == current_user["username"]:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own role"
        )
    
    # Update the role
    await db.update_user_role(username, new_role)
    
    return {
        "success": True,
        "message": f"User '{username}' role updated to '{new_role}'",
        "username": username,
        "new_role": new_role
    }

# Testimonial Management Endpoints

@router.post("/testimonials")
async def create_testimonial(
    testimonial_data: TestimonialCreate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Create a new testimonial"""
    db = RedisDB(request.app.state.redis)
    
    testimonial = Testimonial(
        id=secrets.token_urlsafe(8),
        author_name=testimonial_data.author_name,
        author_handle=testimonial_data.author_handle,
        author_avatar_color=testimonial_data.author_avatar_color,
        profile_photo=testimonial_data.profile_photo,
        content=testimonial_data.content,
        created_at=datetime.utcnow().isoformat(),
        is_active=True,
        order=testimonial_data.order
    )
    
    await db.create_testimonial(testimonial)
    
    return testimonial

@router.get("/testimonials")
async def get_all_testimonials(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all testimonials"""
    db = RedisDB(request.app.state.redis)
    testimonials = await db.get_all_testimonials()
    return testimonials

@router.get("/testimonials/{testimonial_id}")
async def get_testimonial(
    testimonial_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get a specific testimonial"""
    db = RedisDB(request.app.state.redis)
    testimonial = await db.get_testimonial(testimonial_id)
    
    if not testimonial:
        raise HTTPException(status_code=404, detail="Testimonial not found")
    
    return testimonial

@router.put("/testimonials/{testimonial_id}")
async def update_testimonial(
    testimonial_id: str,
    update_data: TestimonialUpdate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Update a testimonial"""
    db = RedisDB(request.app.state.redis)
    
    testimonial = await db.get_testimonial(testimonial_id)
    if not testimonial:
        raise HTTPException(status_code=404, detail="Testimonial not found")
    
    # Update fields
    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(testimonial, field, value)
    
    await db.update_testimonial(testimonial)
    
    return testimonial

@router.delete("/testimonials/{testimonial_id}")
async def delete_testimonial(
    testimonial_id: str,
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Delete a testimonial"""
    db = RedisDB(request.app.state.redis)
    
    testimonial = await db.get_testimonial(testimonial_id)
    if not testimonial:
        raise HTTPException(status_code=404, detail="Testimonial not found")
    
    await db.delete_testimonial(testimonial_id)
    
    return {"success": True, "message": "Testimonial deleted successfully"}

@router.post("/maintenance-mode")
async def set_maintenance_mode(
    maintenance_request: MaintenanceModeRequest,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Toggle maintenance mode (2FA protected)"""
    db = RedisDB(request.app.state.redis)
    
    # Get user to verify 2FA
    user = await db.get_user(current_user["username"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Verify 2FA code
    if not user.two_factor_enabled:
        raise HTTPException(status_code=403, detail="2FA must be enabled to toggle maintenance mode")
    
    if not verify_2fa_code(user.two_factor_secret, maintenance_request.two_factor_code, user.recovery_codes):
        raise HTTPException(status_code=401, detail="Invalid 2FA code")
    
    # Set maintenance mode
    await db.set_maintenance_mode(
        enabled=maintenance_request.enabled,
        message=maintenance_request.message,
        estimated_end=maintenance_request.estimated_end
    )
    
    mode_status = await db.get_maintenance_mode()
    
    # Return the status directly (frontend expects top-level fields)
    return mode_status

@router.get("/maintenance-mode")
async def get_maintenance_mode_admin(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get maintenance mode status (admin view)"""
    db = RedisDB(request.app.state.redis)
    mode_status = await db.get_maintenance_mode()
    return mode_status

# Provider Management Endpoints

class DefaultProviderUpdate(BaseModel):
    """Request model for updating default provider"""
    provider: Literal["contabo", "cloudblast", "digitalocean", "ovhcloud"]

@router.get("/providers")
async def get_providers(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get list of all available VPS providers with configuration status"""
    providers = get_available_providers()
    
    # Get current default provider
    db = RedisDB(request.app.state.redis)
    default_provider = await db.redis.get("admin:default_provider")
    
    return {
        "providers": providers,
        "default_provider": default_provider or "contabo"
    }

@router.get("/providers/default")
async def get_default_provider(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get the current default VPS provider"""
    db = RedisDB(request.app.state.redis)
    default_provider = await db.redis.get("admin:default_provider")
    
    return {
        "default_provider": default_provider or "contabo",
        "message": "Default provider retrieved successfully"
    }

@router.put("/providers/default")
async def set_default_provider(
    provider_update: DefaultProviderUpdate,
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Set the default VPS provider for new managed node subscriptions"""
    db = RedisDB(request.app.state.redis)
    
    # Validate provider is configured
    providers = get_available_providers()
    provider_info = next((p for p in providers if p["id"] == provider_update.provider), None)
    
    if not provider_info:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid provider: {provider_update.provider}"
        )
    
    if not provider_info["configured"]:
        raise HTTPException(
            status_code=400,
            detail=f"Provider '{provider_update.provider}' is not configured. Please add API credentials first."
        )
    
    # Set default provider
    await db.redis.set("admin:default_provider", provider_update.provider)
    
    return {
        "success": True,
        "default_provider": provider_update.provider,
        "message": f"Default provider set to {provider_info['name']}"
    }

@router.post("/providers/{provider_name}/test")
async def test_provider(
    provider_name: Literal["contabo", "cloudblast", "digitalocean", "ovhcloud"],
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """Test VPS provider API credentials and connectivity"""
    result = await test_provider_credentials(provider_name)
    
    if not result["success"]:
        raise HTTPException(
            status_code=400,
            detail=result["message"]
        )
    
    return {
        "success": True,
        "provider": provider_name,
        "message": "Connection successful! API credentials are valid."
    }
