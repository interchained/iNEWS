"""
Crash Game API Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, Annotated, Any
import json

from auth import get_current_user, require_role
from crash_game.game_engine import CrashGameEngine
from crash_game.game_state import CrashGameState
from crash_game.provably_fair import ProvablyFairCrash
from utils.atomic_balance import (
    AtomicBalanceManager, 
    InsufficientBalance, 
    BalanceLockTimeout, 
    BalanceOperationFailed
)

router = APIRouter(prefix="/crash", tags=["crash"])

# Global game engine instance (will be initialized in main.py)
game_engine: Optional[CrashGameEngine] = None


async def get_game_engine() -> CrashGameEngine:
    """Return the global CrashGameEngine instance"""
    if game_engine is None:
        raise HTTPException(status_code=503, detail="Game engine not initialized")
    return game_engine


async def get_redis_connection(request: Request) -> Any:
    """Helper dependency to get Redis connection"""
    return request.app.state.redis


# ========================================
# DEPRECATED: Old vulnerable functions (DO NOT USE)
# Kept for reference - replaced by AtomicBalanceManager
# ========================================

# async def get_user_igp_balance(redis: Any, username: str) -> float:
#     """DEPRECATED: Use AtomicBalanceManager.get_balance() instead"""
#     pass

# async def deduct_igp_from_nodes(redis: Any, username: str, amount: float) -> bool:
#     """DEPRECATED: Use AtomicBalanceManager.deduct_igp() instead"""
#     pass

# async def add_igp_to_nodes(redis: Any, username: str, amount: float) -> None:
#     """DEPRECATED: Use AtomicBalanceManager.add_igp() instead"""
#     pass


class PlaceBetRequest(BaseModel):
    amount: int
    auto_cashout: Optional[float] = None


class CashoutRequest(BaseModel):
    pass  # Username from JWT, multiplier from current game state


class UpdateSettingsRequest(BaseModel):
    house_edge: Optional[float] = None
    min_bet: Optional[int] = None
    max_bet: Optional[int] = None
    min_players: Optional[int] = None
    round_duration: Optional[int] = None
    bankroll: Optional[float] = None
    daily_bankroll_allocation: Optional[float] = None
    is_paused: Optional[bool] = None


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time game updates
    """
    if game_engine is None:
        await websocket.close(code=1011, reason="Game engine not initialized")
        return
    
    await websocket.accept()
    
    # Initialize username as None until authenticated
    websocket.username = None
    game_engine.add_connection(websocket)
    
    try:
        # Send current game state on connection
        current_round = await game_engine.state.get_current_round()
        if current_round:
            # Include active bets so user sees all players
            active_bets = await game_engine.state.get_active_bets()
            current_round['active_bets'] = active_bets
            
            await websocket.send_json({
                "type": "initial_state",
                "data": current_round
            })
        
        # Keep connection alive and listen for messages
        while True:
            try:
                data = await websocket.receive_text()
                # Handle any client messages if needed (like heartbeat or auth)
                message = json.loads(data)
                
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                elif message.get("type") == "auth":
                    # Store username for this connection
                    websocket.username = message.get("username")
                    print(f"🔐 WebSocket authenticated: {websocket.username}")
                    
                    # CRITICAL FIX: Check if user has an active bet in current round
                    current_round = await game_engine.state.get_current_round()
                    if current_round and current_round.get("status") in ["betting", "running"]:
                        active_bets = await game_engine.state.get_active_bets()
                        user_bet = next((bet for bet in active_bets if bet["username"] == websocket.username), None)
                        
                        if user_bet:
                            # User has active bet! Send it so they can cashout
                            await websocket.send_json({
                                "type": "restore_bet",
                                "data": {
                                    "bet": user_bet,
                                    "round": current_round
                                }
                            })
                            print(f"🔄 Restored active bet for {websocket.username}: {user_bet['amount']} IGP")
            except WebSocketDisconnect:
                break
            except Exception as e:
                print(f"WebSocket error: {e}")
                break
    
    finally:
        game_engine.remove_connection(websocket)


@router.post("/bet", response_model=None)
async def place_bet(
    bet_request: PlaceBetRequest,
    current_user: dict = Depends(get_current_user),
    redis: Any = Depends(get_redis_connection)
):
    """
    Place a bet on the current round (ATOMIC & THREAD-SAFE)
    
    Requires:
    - User must have sufficient IGP balance
    - Betting phase must be active
    - Bet amount within limits
    
    SECURITY: Uses atomic balance operations to prevent race conditions
    """
    if game_engine is None:
        raise HTTPException(status_code=503, detail="Game engine not initialized")
    
    username = current_user["username"]
    balance_mgr = AtomicBalanceManager(redis)
    
    # Atomically deduct IGP with distributed locking
    try:
        deduction_result = await balance_mgr.deduct_igp(username, bet_request.amount)
    except InsufficientBalance as e:
        raise HTTPException(status_code=400, detail=str(e))
    except BalanceLockTimeout:
        raise HTTPException(
            status_code=503, 
            detail="System busy, please try again (balance lock timeout)"
        )
    except BalanceOperationFailed as e:
        raise HTTPException(status_code=500, detail=f"Balance operation failed: {str(e)}")
    
    # Place bet in game engine
    result = await game_engine.place_bet(
        username,
        bet_request.amount,
        bet_request.auto_cashout
    )
    
    if not result["success"]:
        # REFUND: Bet placement failed, restore IGP atomically
        try:
            await balance_mgr.add_igp(username, bet_request.amount)
            print(f"🔄 Refunded {bet_request.amount} IGP to {username} (bet placement failed)")
        except Exception as refund_error:
            print(f"❌ CRITICAL: Failed to refund {bet_request.amount} IGP to {username}: {refund_error}")
        
        raise HTTPException(status_code=400, detail=result["error"])
    
    # Get new balance
    new_balance = deduction_result['new_balance']
    
    # Send balance update via WebSocket
    await game_engine.send_balance_update(username, new_balance)
    
    return {
        "success": True,
        "bet": result["bet"],
        "new_balance": new_balance
    }


@router.post("/cashout", response_model=None)
async def cashout(
    current_user: dict = Depends(get_current_user),
    redis: Any = Depends(get_redis_connection),
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """Cash out current bet (ATOMIC & THREAD-SAFE)
    
    SECURITY: Uses atomic balance operations to prevent race conditions
    """
    username = current_user["username"]
    balance_mgr = AtomicBalanceManager(redis)
    
    current_round = await engine.state.get_current_round()
    if not current_round or current_round["status"] != "running":
        raise HTTPException(status_code=400, detail="Cannot cashout now")
    
    current_multiplier = current_round.get("multiplier", 1.0)
    print(f"🎯 CASHOUT: User={username}, Multiplier={current_multiplier}")
    
    result = await engine.cashout(username, current_multiplier)
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["error"])
    
    cashout_data = result["cashout"]
    payout = cashout_data["payout"]
    
    print(f"💰 CASHOUT: Payout={payout} IGP, Bet={cashout_data.get('amount')}, Multiplier={cashout_data.get('cashout_multiplier')}")
    
    # Atomically add winnings to nodes with distributed locking
    try:
        addition_result = await balance_mgr.add_igp(username, payout)
        new_balance = addition_result['new_balance']
    except BalanceLockTimeout:
        raise HTTPException(
            status_code=503, 
            detail="System busy, please try again (balance lock timeout)"
        )
    except BalanceOperationFailed as e:
        # CRITICAL: Cashout succeeded but payout failed - log for manual resolution
        print(f"❌ CRITICAL: Cashout succeeded but payout failed for {username}: {e}")
        print(f"   User {username} should receive {payout} IGP manually")
        raise HTTPException(status_code=500, detail="Cashout succeeded but payout failed. Contact support.")
    
    # Send balance update via WebSocket
    await engine.send_balance_update(username, new_balance)
    
    return {
        "success": True,
        "cashout": cashout_data,
        "new_balance": new_balance
    }


@router.get("/history", response_model=None)
async def get_history(
    limit: int = 20,
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """Get recent round history"""
    history = await engine.state.get_round_history(limit)
    return {"history": history}


@router.get("/leaderboard/{leaderboard_type}", response_model=None)
async def get_leaderboard(
    leaderboard_type: str,
    limit: int = 10,
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """
    Get leaderboard
    
    Types: biggest_wins, highest_multipliers
    """
    valid_types = ["biggest_wins", "highest_multipliers"]
    if leaderboard_type not in valid_types:
        raise HTTPException(status_code=400, detail=f"Invalid leaderboard type. Use: {valid_types}")
    
    leaderboard = await engine.state.get_leaderboard(leaderboard_type, limit)
    return {"leaderboard": leaderboard}


@router.get("/stats", response_model=None)
async def get_user_stats(
    current_user: dict = Depends(get_current_user),
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """Get user's crash game statistics"""
    username = current_user["username"]
    stats = await engine.state.get_user_stats(username)
    return {"stats": stats}


@router.post("/verify", response_model=None)
async def verify_round(
    round_number: int,
    server_seed: str,
    client_seed: str,
    crash_point: float,
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """
    Verify a past round for provable fairness
    
    Players can verify any round by providing:
    - Round number
    - Server seed (revealed after round)
    - Client seed
    - Claimed crash point
    """
    settings = await engine.state.get_settings()
    house_edge = settings.get("house_edge", 0.02)
    
    is_fair = ProvablyFairCrash.verify_crash_point(
        server_seed,
        client_seed,
        round_number,
        crash_point,
        house_edge
    )
    
    return {
        "is_fair": is_fair,
        "round_number": round_number,
        "crash_point": crash_point,
        "verification": "VERIFIED ✓" if is_fair else "FAILED ✗"
    }


# Admin endpoints

@router.get("/settings", response_model=None, dependencies=[Depends(require_role("super_admin"))])
async def get_settings(engine: CrashGameEngine = Depends(get_game_engine)):
    """Get current game settings (admin only)"""
    settings = await engine.state.get_settings()
    bankroll_info = await engine.state.get_bankroll_info()
    
    return {
        "settings": settings,
        "bankroll": bankroll_info
    }


@router.post("/settings", response_model=None, dependencies=[Depends(require_role("super_admin"))])
async def update_settings(
    request: UpdateSettingsRequest,
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """Update game settings (admin only)"""
    updates = request.dict(exclude_none=True)
    
    # Validate settings
    if "house_edge" in updates:
        if not 0 <= updates["house_edge"] <= 0.10:
            raise HTTPException(status_code=400, detail="House edge must be between 0-10%")
    
    if "min_bet" in updates:
        if updates["min_bet"] < 100:
            raise HTTPException(status_code=400, detail="Minimum bet too low")
    
    if "max_bet" in updates:
        if updates["max_bet"] > 100000:
            raise HTTPException(status_code=400, detail="Maximum bet too high")
    
    await engine.state.update_settings(updates)
    
    return {
        "success": True,
        "message": "Settings updated",
        "updated": updates
    }


@router.post("/pause", response_model=None, dependencies=[Depends(require_role("super_admin"))])
async def pause_game(engine: CrashGameEngine = Depends(get_game_engine)):
    """Pause the crash game (admin only)"""
    await engine.state.update_settings({"is_paused": True})
    return {"success": True, "message": "Game paused"}


@router.post("/resume", response_model=None, dependencies=[Depends(require_role("super_admin"))])
async def resume_game(engine: CrashGameEngine = Depends(get_game_engine)):
    """Resume the crash game (admin only)"""
    await engine.state.update_settings({"is_paused": False})
    return {"success": True, "message": "Game resumed"}


@router.get("/health", response_model=None)
async def crash_health():
    """Health check for crash game engine"""
    return {
        "status": "ok",
        "engine_ready": game_engine is not None,
        "message": "Crash game engine is running" if game_engine else "Engine not initialized"
    }


@router.get("/current", response_model=None)
async def get_current_round(engine: CrashGameEngine = Depends(get_game_engine)):
    """Get current active round state"""
    current_round = await engine.state.get_current_round()
    active_bets = await engine.state.get_active_bets()
    
    if not current_round:
        return {"round": None, "active_bets": []}
    
    # Don't reveal crash point if round is still active
    if not current_round.get("crash_point_revealed"):
        current_round_safe = {k: v for k, v in current_round.items() if k != "crash_point"}
    else:
        current_round_safe = current_round
    
    return {
        "round": current_round_safe,
        "active_bets": active_bets,
        "total_wagered": sum(bet['amount'] for bet in active_bets)
    }
