from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import List, Dict, Any
from decimal import Decimal, ROUND_DOWN
from auth import require_role
from database import RedisDB
from utils.rpc_client import get_rpc_client

router = APIRouter()

SAT8 = Decimal("0.00000001")

def quant8(x: Decimal) -> Decimal:
    """Round to 8 decimal places"""
    return x.quantize(SAT8, rounding=ROUND_DOWN)

class PayoutInfo(BaseModel):
    username: str
    wallet_address: str
    amount: float

class GeneratePSBTResponse(BaseModel):
    success: bool
    transaction_hex: str
    transaction_info: Dict[str, Any]
    payouts: List[PayoutInfo]
    wallet_balance: float

class BroadcastPSBTRequest(BaseModel):
    transaction_hex: str

class BroadcastPSBTResponse(BaseModel):
    success: bool
    transaction_id: str
    message: str

@router.post("/generate-psbt", response_model=GeneratePSBTResponse)
async def generate_payout_psbt(
    request: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """
    Generate PSBT for pending INOP payouts using simple_psbt_builder (same as iNEWS).
    Requires 2FA verification.
    """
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
        
        # Calculate payouts using same logic as pending-rewards endpoint (DRY)
        pool = await db.get_pool_balance()
        
        if not pool or pool.total_pool <= 0:
            raise HTTPException(status_code=400, detail="No reward pool available for payouts")
        
        all_points = await db.get_all_node_points()
        all_nodes = await db.get_all_nodes()
        
        if not all_points:
            raise HTTPException(status_code=400, detail="No node points found - nothing to pay out")
        
        # Calculate current total IGP
        current_total_node_points = sum(IGP.total_points for IGP in all_points)
        
        if current_total_node_points <= 0:
            raise HTTPException(status_code=400, detail="Total node points is zero - no payouts to generate")
        
        # Group by operator
        operator_data = {}
        for IGP in all_points:
            if IGP.operator_username not in operator_data:
                operator_data[IGP.operator_username] = {
                    "total_points": 0,
                    "nodes": []
                }
            operator_data[IGP.operator_username]["total_points"] += IGP.total_points
            operator_data[IGP.operator_username]["nodes"].append(IGP.node_id)
        
        # Filter out flagged nodes
        flagged_node_ids = {node.id for node in all_nodes if node.flagged}
        
        # Calculate payouts (exclude flagged nodes)
        payouts = []
        for operator_username, data in operator_data.items():
            # Skip if all operator's nodes are flagged
            operator_nodes = [n for n in all_nodes if n.operator_username == operator_username]
            non_flagged_nodes = [n for n in operator_nodes if n.id not in flagged_node_ids]
            
            if not non_flagged_nodes:
                print(f"⏭️  Skipping {operator_username} - all nodes flagged")
                continue
            
            wallet_address = non_flagged_nodes[0].wallet_address if non_flagged_nodes else None
            
            # Skip invalid/placeholder addresses
            if not wallet_address or wallet_address == "managed-node" or not wallet_address.startswith("itc1"):
                print(f"⏭️  Skipping {operator_username} - invalid wallet address: {wallet_address}")
                continue
            
            pending_reward = (pool.total_pool / current_total_node_points) * data["total_points"]
            
            if pending_reward > 0:
                payouts.append({
                    "username": operator_username,
                    "wallet_address": wallet_address,
                    "amount": float(pending_reward)
                })
        
        if not payouts:
            raise HTTPException(status_code=400, detail="No valid payouts found - all nodes either flagged or have invalid wallet addresses")
        
        # Get wallet balance
        from utils.itc_rpc import itc_rpc
        wallet_balance = await itc_rpc.get_balance()
        
        # Use simple_psbt_builder (same as iNEWS) - proven to work!
        from utils.simple_psbt_builder import simple_psbt_builder
        tx_hex, tx_info = await simple_psbt_builder.create_payout_transaction(payouts)
        
        payout_info_list = [
            PayoutInfo(
                username=p["username"],
                wallet_address=p["wallet_address"],
                amount=p["amount"]
            )
            for p in payouts
        ]
        
        return GeneratePSBTResponse(
            success=True,
            transaction_hex=tx_hex,
            transaction_info=tx_info,
            payouts=payout_info_list,
            wallet_balance=wallet_balance
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PSBT: {str(e)}")

@router.post("/broadcast", response_model=BroadcastPSBTResponse)
async def broadcast_payout_transaction(
    payout_request: BroadcastPSBTRequest,
    req: Request,
    current_user: dict = Depends(require_role("super_admin"))
):
    """
    Broadcast signed PSBT transaction and clear pending payouts.
    """
    try:
        # Get all pending payouts before clearing
        db = RedisDB(req.app.state.redis)
        pending_payouts_keys = await req.app.state.redis.keys("pending_payout:*")
        
        # Calculate total ITC paid out
        total_itc_paid = 0.0
        payout_records = []
        
        for key in pending_payouts_keys:
            payout_data = await req.app.state.redis.hgetall(key)
            if payout_data:
                username = payout_data.get('username', '')
                amount = float(payout_data.get('amount', '0'))
                wallet_address = payout_data.get('wallet_address', '')
                
                total_itc_paid += amount
                payout_records.append({
                    "username": username,
                    "amount": amount,
                    "wallet_address": wallet_address
                })
        
        # Broadcast the transaction using simple_psbt_builder (same as iNEWS)
        from utils.simple_psbt_builder import simple_psbt_builder
        txid = await simple_psbt_builder.broadcast_transaction(payout_request.transaction_hex)
        
        # Record payout history for each user
        import time
        timestamp = int(time.time())
        
        for record in payout_records:
            await db.add_payout_record(
                username=record["username"],
                amount=record["amount"],
                txid=txid,
                wallet_address=record["wallet_address"],
                timestamp=timestamp
            )
        
        # Clear pending payouts
        for key in pending_payouts_keys:
            await req.app.state.redis.delete(key)
        
        # Add total ITC paid to historical total
        if total_itc_paid > 0:
            await db.increment_historical_itc(total_itc_paid)
        
        return BroadcastPSBTResponse(
            success=True,
            transaction_id=txid,
            message=f"Transaction broadcasted successfully. TXID: {txid}. {total_itc_paid:.8f} ITC paid to {len(payout_records)} operators."
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to broadcast transaction: {str(e)}")

@router.get("/history")
async def get_payout_history(
    request: Request,
    current_user: dict = Depends(require_role("operator", "moderator", "super_admin"))
):
    """Get payout history for the current user"""
    db = RedisDB(request.app.state.redis)
    
    # Get payout history for this user
    payout_history = await db.get_user_payout_history(current_user["username"], limit=50)
    
    return {
        "success": True,
        "payouts": [payout.model_dump() for payout in payout_history],
        "total_count": len(payout_history)
    }

@router.get("/history/all")
async def get_all_payout_history(
    request: Request,
    current_user: dict = Depends(require_role("super_admin", "moderator"))
):
    """Get all payout history across all users (admin only)"""
    db = RedisDB(request.app.state.redis)
    
    # Get all payout history
    payout_history = await db.get_all_payout_history(limit=100)
    
    return {
        "success": True,
        "payouts": [payout.model_dump() for payout in payout_history],
        "total_count": len(payout_history)
    }
