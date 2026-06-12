"""
iNEWS Crash Game API Endpoints
Using USDx currency and iNEWS authentication
"""
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, Annotated, Any
import json

from news.auth import get_current_inews_user
from inews_crash_game.game_engine import CrashGameEngine
from inews_crash_game.game_state import CrashGameState
from inews_crash_game.provably_fair import ProvablyFairCrash
from news.atomic_balance import USDxCreatorBalanceManager

router = APIRouter(prefix="/crash", tags=["inews_crash"])

inews_game_engine: Optional[CrashGameEngine] = None


async def get_game_engine() -> CrashGameEngine:
    """Return the global iNEWS CrashGameEngine instance"""
    if inews_game_engine is None:
        raise HTTPException(status_code=503, detail="Game engine not initialized")
    return inews_game_engine


async def get_redis_connection(request: Request) -> Any:
    """Helper dependency to get Redis connection"""
    return request.app.state.redis


class PlaceBetRequest(BaseModel):
    amount: float
    auto_cashout: Optional[float] = None


class CashoutRequest(BaseModel):
    pass


class UpdateSettingsRequest(BaseModel):
    house_edge: Optional[float] = None
    min_bet: Optional[float] = None
    max_bet: Optional[float] = None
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
    if inews_game_engine is None:
        await websocket.close(code=1011, reason="Game engine not initialized")
        return
    
    await websocket.accept()
    
    websocket.username = None
    inews_game_engine.add_connection(websocket)
    
    try:
        current_round = await inews_game_engine.state.get_current_round()
        if current_round:
            active_bets = await inews_game_engine.state.get_active_bets()
            current_round['active_bets'] = active_bets
            
            await websocket.send_json({
                "type": "initial_state",
                "data": current_round
            })
        
        while True:
            try:
                data = await websocket.receive_text()
                message = json.loads(data)
                
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                elif message.get("type") == "auth":
                    websocket.username = message.get("username")
                    print(f"🔐 [iNEWS Crash] WebSocket authenticated: {websocket.username}")
                    
                    current_round = await inews_game_engine.state.get_current_round()
                    if current_round and current_round.get("status") in ["betting", "running"]:
                        active_bets = await inews_game_engine.state.get_active_bets()
                        user_bet = next((bet for bet in active_bets if bet["username"] == websocket.username), None)
                        
                        if user_bet:
                            await websocket.send_json({
                                "type": "restore_bet",
                                "data": {
                                    "bet": user_bet,
                                    "round": current_round
                                }
                            })
                            print(f"🔄 [iNEWS] Restored active bet for {websocket.username}: ${user_bet['amount']} USDx")
            except WebSocketDisconnect:
                break
            except Exception as e:
                print(f"[iNEWS Crash] WebSocket error: {e}")
                break
    
    finally:
        inews_game_engine.remove_connection(websocket)


@router.post("/bet", response_model=None)
async def place_bet(
    bet_request: PlaceBetRequest,
    current_user: dict = Depends(get_current_inews_user),
    redis: Any = Depends(get_redis_connection)
):
    """
    Place a bet on the current round (ATOMIC & THREAD-SAFE)
    Uses USDx balance from iNEWS creator economy
    ADMIN/SUPER_ADMIN ONLY - Unlimited plays
    """
    if inews_game_engine is None:
        raise HTTPException(status_code=503, detail="Game engine not initialized")
    
    username = current_user["username"]
    user_role = current_user.get("role", "user")
    
    # Restrict access to super_admin and admin only
    if user_role not in ["super_admin", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Access denied. Crash Game is restricted to administrators only."
        )
    
    # Admins have unlimited plays (no daily restrictions)
    from datetime import datetime, timezone, timedelta
    today_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    plays_key = f"inews:crash:daily_plays:{username}:{today_key}"
    
    plays_today = await redis.get(plays_key)
    plays_count = int(plays_today) if plays_today else 0
    
    # Check if user is admin (unlimited plays)
    is_admin = user_role in ["super_admin", "admin"]
    
    if not is_admin:
        # Check if user has premium subscription
        sub_key = f"inews:subscription:{username}"
        subscription = await redis.hgetall(sub_key)
        has_premium = subscription and subscription.get("is_active") == "true"
        
        # Set daily limit based on subscription tier
        daily_limit = 10 if has_premium else 1
        tier_name = "Premium" if has_premium else "Free"
        
        if plays_count >= daily_limit:
            raise HTTPException(
                status_code=429,
                detail=f"Daily play limit reached ({tier_name}: {daily_limit} play{'s' if daily_limit > 1 else ''} per day). CRASH is for entertainment, not excessive USDx circulation. Upgrade to Premium for 10 plays/day or reset at midnight UTC."
            )
    
    balance_mgr = USDxCreatorBalanceManager(redis)
    
    success, new_balance, tx_id = await balance_mgr.deduct_bet(
        user_id=username,
        amount=bet_request.amount,
        description=f"Crash game bet: ${bet_request.amount}",
        reference_id=f"crash_bet_{username}"
    )
    
    if not success:
        current_balance = await balance_mgr.get_balance(username)
        raise HTTPException(
            status_code=400, 
            detail=f"Insufficient balance: ${current_balance:.2f} USDx < ${bet_request.amount:.2f} USDx required"
        )
    
    result = await inews_game_engine.place_bet(
        username,
        bet_request.amount,
        bet_request.auto_cashout
    )
    
    if not result["success"]:
        success, refund_balance, refund_tx = await balance_mgr.add_winnings(
            user_id=username,
            amount=bet_request.amount,
            description=f"Crash bet refund: ${bet_request.amount}",
            reference_id=f"crash_refund_{username}"
        )
        
        if success:
            print(f"🔄 [iNEWS] Refunded ${bet_request.amount} USDx to {username} (bet placement failed)")
        else:
            print(f"❌ CRITICAL: Failed to refund ${bet_request.amount} USDx to {username}")
        
        raise HTTPException(status_code=400, detail=result["error"])
    
    # Increment play counter ONLY after successful bet placement (not for admins)
    if not is_admin:
        await redis.incr(plays_key)
        # Set TTL to expire at next midnight UTC (24 hours + time until midnight)
        now = datetime.now(timezone.utc)
        midnight_tomorrow = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        ttl_seconds = int((midnight_tomorrow - now).total_seconds())
        await redis.expire(plays_key, ttl_seconds)
        
        remaining_plays = daily_limit - (plays_count + 1)
        print(f"🎮 [iNEWS CRASH] {username} played ({plays_count + 1}/{daily_limit}). {remaining_plays} play{'s' if remaining_plays != 1 else ''} remaining today.")
    
    await inews_game_engine.send_balance_update(username, new_balance)
    
    return {
        "success": True,
        "bet": result["bet"],
        "new_balance": new_balance,
        "plays_remaining": None if is_admin else (daily_limit - (plays_count + 1))
    }


@router.post("/cashout", response_model=None)
async def cashout(
    current_user: dict = Depends(get_current_inews_user),
    redis: Any = Depends(get_redis_connection),
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """Cash out current bet (ATOMIC & THREAD-SAFE) - ADMIN/SUPER_ADMIN ONLY"""
    username = current_user["username"]
    user_role = current_user.get("role", "user")
    
    # Restrict access to super_admin and admin only
    if user_role not in ["super_admin", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Access denied. Crash Game is restricted to administrators only."
        )
    
    balance_mgr = USDxCreatorBalanceManager(redis)
    
    current_round = await engine.state.get_current_round()
    if not current_round or current_round["status"] != "running":
        raise HTTPException(status_code=400, detail="Cannot cashout now")
    
    current_multiplier = current_round.get("multiplier", 1.0)
    print(f"🎯 [iNEWS Crash] CASHOUT: User={username}, Multiplier={current_multiplier}")
    
    result = await engine.cashout(username, current_multiplier)
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["error"])
    
    cashout_data = result["cashout"]
    payout = cashout_data["payout"]
    
    print(f"💰 [iNEWS Crash] CASHOUT: Payout=${payout} USDx, Bet=${cashout_data.get('amount')}, Multiplier={cashout_data.get('cashout_multiplier')}")
    
    success, new_balance, tx_id = await balance_mgr.add_winnings(
        user_id=username,
        amount=payout,
        description=f"Crash win: ${payout} @ {cashout_data.get('cashout_multiplier')}x",
        reference_id=f"crash_win_{username}"
    )
    
    if not success:
        print(f"❌ CRITICAL: Cashout succeeded but payout failed for {username}")
        print(f"   User {username} should receive ${payout} USDx manually")
        raise HTTPException(status_code=500, detail="Cashout succeeded but payout failed. Contact support.")
    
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
    current_user: dict = Depends(get_current_inews_user),
    engine: CrashGameEngine = Depends(get_game_engine)
):
    """Get user's crash game statistics - ADMIN/SUPER_ADMIN ONLY"""
    username = current_user["username"]
    user_role = current_user.get("role", "user")
    
    # Restrict access to super_admin and admin only
    if user_role not in ["super_admin", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Access denied. Crash Game is restricted to administrators only."
        )
    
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


@router.get("/current", response_model=None)
async def get_current_round(engine: CrashGameEngine = Depends(get_game_engine)):
    """Get current active round state"""
    current_round = await engine.state.get_current_round()
    active_bets = await engine.state.get_active_bets()
    
    if not current_round:
        return {"round": None, "active_bets": []}
    
    if not current_round.get("crash_point_revealed"):
        current_round_safe = {k: v for k, v in current_round.items() if k != "crash_point"}
    else:
        current_round_safe = current_round
    
    return {
        "round": current_round_safe,
        "active_bets": active_bets,
        "total_wagered": sum(bet['amount'] for bet in active_bets)
    }


@router.get("/balance", response_model=None)
async def get_balance(
    current_user: dict = Depends(get_current_inews_user),
    redis: Any = Depends(get_redis_connection)
):
    """Get user's current USDx balance - ADMIN/SUPER_ADMIN ONLY"""
    username = current_user["username"]
    user_role = current_user.get("role", "user")
    
    # Restrict access to super_admin and admin only
    if user_role not in ["super_admin", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Access denied. Crash Game is restricted to administrators only."
        )
    
    balance_mgr = USDxCreatorBalanceManager(redis)
    balance = await balance_mgr.get_balance(username)
    
    return {
        "username": username,
        "balance": balance,
        "currency": "USDx"
    }


@router.get("/plays-remaining", response_model=None)
async def get_plays_remaining(
    current_user: dict = Depends(get_current_inews_user),
    redis: Any = Depends(get_redis_connection)
):
    """Get user's remaining CRASH plays for today - ADMIN/SUPER_ADMIN ONLY"""
    username = current_user["username"]
    user_role = current_user.get("role", "user")
    
    # Restrict access to super_admin and admin only
    if user_role not in ["super_admin", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Access denied. Crash Game is restricted to administrators only."
        )
    
    # Admins have unlimited plays
    is_admin = user_role in ["super_admin", "admin"]
    
    if is_admin:
        return {
            "username": username,
            "plays_remaining": None,
            "daily_limit": None,
            "tier": "Admin (Unlimited)",
            "resets_at": None
        }
    
    from datetime import datetime, timezone, timedelta
    today_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    plays_key = f"inews:crash:daily_plays:{username}:{today_key}"
    
    plays_today = await redis.get(plays_key)
    plays_count = int(plays_today) if plays_today else 0
    
    # Check premium status
    sub_key = f"inews:subscription:{username}"
    subscription = await redis.hgetall(sub_key)
    has_premium = subscription and subscription.get("is_active") == "true"
    
    daily_limit = 3 if has_premium else 1
    tier_name = "Premium" if has_premium else "Free"
    plays_remaining = max(0, daily_limit - plays_count)
    
    # Calculate next reset time (midnight UTC)
    now = datetime.now(timezone.utc)
    midnight_tomorrow = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    
    return {
        "username": username,
        "plays_remaining": plays_remaining,
        "plays_used": plays_count,
        "daily_limit": daily_limit,
        "tier": tier_name,
        "resets_at": midnight_tomorrow.isoformat()
    }


@router.get("/health", response_model=None)
async def crash_health():
    """Health check for iNEWS crash game engine"""
    return {
        "status": "ok",
        "engine_ready": inews_game_engine is not None,
        "message": "iNEWS Crash game engine is running" if inews_game_engine else "Engine not initialized"
    }
