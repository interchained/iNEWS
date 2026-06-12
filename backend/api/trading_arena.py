"""
Trading Arena API Endpoints
Multiplayer trading competition with volatile price simulation
"""
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, Any
import json
import os

from news.auth import get_current_inews_user
from trading_arena.game_engine import BotConfig

router = APIRouter(prefix="/trading-arena", tags=["trading-arena"])

ARENA_CREATION_FEE = float(os.getenv("ARENA_CREATION_FEE", "20.0"))


async def get_arena_engine(request: Request):
    """Get the Trading Arena engine from app state"""
    if not hasattr(request.app.state, 'trading_arena') or request.app.state.trading_arena is None:
        raise HTTPException(status_code=503, detail="Trading Arena not initialized")
    return request.app.state.trading_arena


class CreateRoomRequest(BaseModel):
    pass


class JoinRoomRequest(BaseModel):
    room_id: str


class TradeRequest(BaseModel):
    room_id: str
    action: str
    amount: float
    order_type: str = "market"
    limit_price: Optional[float] = None


class CancelOrderRequest(BaseModel):
    room_id: str
    order_id: str


@router.get("/me/active-room")
async def get_my_active_room(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Check if the current user is in an active game room.
    Returns the room ID and state if found, null if not in any room.
    This allows reconnection after page refresh or disconnect.
    """
    from datetime import datetime
    
    username = current_user["username"]
    
    # Scan all rooms for this player (skip finished games)
    for room_id, room in engine.rooms.items():
        # Get phase value for comparison
        phase = room.phase.value if hasattr(room.phase, 'value') else room.phase
        
        # Skip finished games - don't auto-reconnect to completed games
        if phase == "finished":
            continue
            
        if username in room.players:
            # Found the user in an active room - return room info for reconnection
            player_state = room.players.get(username, {})
            
            # Calculate time remaining based on started_at
            time_remaining = room.game_duration_seconds
            if room.phase == "trading" and room.started_at:
                try:
                    started_ts = datetime.fromisoformat(room.started_at).timestamp()
                    elapsed = datetime.utcnow().timestamp() - started_ts
                    time_remaining = max(0, room.game_duration_seconds - elapsed)
                except:
                    pass
            
            # Get player data properly (it's a Player object, not a dict)
            player_obj = room.players.get(username)
            igp_balance = getattr(player_obj, 'igp_balance', 0) if player_obj else 0
            asset_holdings = getattr(player_obj, 'asset_holdings', 0) if player_obj else 0
            
            return {
                "success": True,
                "active_room": {
                    "room_id": room_id,
                    "phase": room.phase.value if hasattr(room.phase, 'value') else room.phase,
                    "arena_slug": getattr(room, 'arena_slug', None),
                    "trading_pair": getattr(room, 'trading_pair', None),
                    "player_count": len(room.players),
                    "current_price": room.current_price,
                    "time_remaining": int(time_remaining),
                    "player_state": {
                        "igp_balance": igp_balance,
                        "asset_holdings": asset_holdings,
                        "portfolio_value": igp_balance + asset_holdings * room.current_price
                    }
                }
            }
    
    # Not in any active room
    return {
        "success": True,
        "active_room": None
    }


@router.post("/rooms/create")
async def create_room(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Create a new trading arena room"""
    username = current_user["username"]
    result = await engine.create_room(username)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to create room"))
    
    return result


@router.post("/rooms/join")
async def join_room(
    request: JoinRoomRequest,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Join a trading arena room
    Deducts 5 USDx entry fee and grants 10k IGP for trading
    """
    username = current_user["username"]
    result = await engine.join_room(request.room_id, username)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to join room"))
    
    return result


@router.post("/rooms/{room_id}/join")
async def join_room_by_id(
    room_id: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Join a trading arena room (path parameter version)
    Deducts 5 USDx entry fee and grants 10k IGP for trading
    """
    username = current_user["username"]
    result = await engine.join_room(room_id, username)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to join room"))
    
    return result


@router.post("/rooms/{room_id}/leave")
async def leave_room(
    room_id: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Leave a room (only in lobby phase, refunds entry fee)"""
    username = current_user["username"]
    result = await engine.leave_room(room_id, username)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to leave room"))
    
    return result


@router.post("/rooms/{room_id}/start")
async def start_game(
    room_id: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Start the game (host only, minimum 2 players)"""
    username = current_user["username"]
    result = await engine.start_game(room_id, username)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to start game"))
    
    return result


@router.post("/trade")
async def execute_trade(
    request: TradeRequest,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Execute a buy or sell trade during trading phase
    action: "buy" or "sell"
    amount: IGP amount for buy, or asset amount for sell
    order_type: "market" or "limit"
    limit_price: Required for limit orders
    """
    username = current_user["username"]
    result = await engine.execute_trade(
        request.room_id, 
        username, 
        request.action, 
        request.amount,
        request.order_type,
        request.limit_price
    )
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Trade failed"))
    
    return result


@router.post("/orders/cancel")
async def cancel_order(
    request: CancelOrderRequest,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Cancel a pending limit order"""
    username = current_user["username"]
    result = await engine.cancel_limit_order(request.room_id, username, request.order_id)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Cancel failed"))
    
    return result


@router.get("/rooms/{room_id}/orders")
async def get_player_orders(
    room_id: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get player's pending limit orders"""
    username = current_user["username"]
    orders = await engine.get_player_orders(room_id, username)
    return {"orders": orders}


@router.get("/rooms")
async def list_rooms(
    engine = Depends(get_arena_engine)
):
    """List all open rooms in lobby phase"""
    rooms = await engine.list_open_rooms()
    return {"rooms": rooms}


@router.get("/live-games")
async def list_live_games(
    engine = Depends(get_arena_engine)
):
    """List all live games (trading phase) for spectators - no auth required"""
    live_games = await engine.list_live_games()
    return {"games": live_games}


@router.get("/spectate/{room_id}")
async def spectate_game(
    room_id: str,
    engine = Depends(get_arena_engine)
):
    """Get spectator view of a live game - no auth required, returns limited data"""
    state = await engine.get_spectator_state(room_id)
    
    if not state:
        raise HTTPException(status_code=404, detail="Game not found or not live")
    
    return state


@router.get("/rooms/{room_id}")
async def get_room(
    room_id: str,
    engine = Depends(get_arena_engine)
):
    """Get current room state including leaderboard"""
    state = await engine.get_room_state(room_id)
    
    if not state:
        raise HTTPException(status_code=404, detail="Room not found")
    
    return state


@router.get("/rooms/{room_id}/player")
async def get_player_state(
    room_id: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get player's current state in a room"""
    username = current_user["username"]
    state = await engine.get_player_state(room_id, username)
    
    if not state:
        raise HTTPException(status_code=404, detail="Player not in room")
    
    return state


@router.get("/rooms/{room_id}/state")
async def get_room_full_state(
    room_id: str,
    engine = Depends(get_arena_engine)
):
    """Get full room state for polling fallback - includes room, leaderboard, and timing"""
    room = await engine.get_room_state(room_id)
    
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    
    leaderboard = await engine.get_leaderboard(room_id)
    
    remaining = None
    countdown = None
    
    if room.get("phase") == "trading" and room.get("game_end_time"):
        import time
        remaining = max(0, int(room["game_end_time"] - time.time()))
    elif room.get("phase") == "lobby" and room.get("countdown_start"):
        import time
        countdown = max(0, 10 - int(time.time() - room["countdown_start"]))
    
    return {
        "room": room,
        "leaderboard": leaderboard or [],
        "remaining": remaining,
        "countdown": countdown
    }


@router.websocket("/ws/{room_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    room_id: str
):
    """
    WebSocket endpoint for real-time game updates
    Receives: price updates, leaderboard, trade notifications, game end
    """
    engine = websocket.app.state.trading_arena
    if engine is None:
        await websocket.close(code=1011, reason="Trading Arena not initialized")
        return
    
    room = await engine.get_room_state(room_id)
    if not room:
        await websocket.close(code=1008, reason="Room not found")
        return
    
    await websocket.accept()
    engine.add_connection(room_id, websocket)
    
    try:
        await websocket.send_json({
            "type": "connected",
            "data": room
        })
        
        while True:
            try:
                data = await websocket.receive_text()
                message = json.loads(data)
                
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                    
            except WebSocketDisconnect:
                break
            except Exception as e:
                print(f"[TradingArena WS] Error: {e}")
                break
    
    finally:
        engine.remove_connection(room_id, websocket)


class BotConfigRequest(BaseModel):
    enabled: bool = True
    min_bots_per_room: int = 3
    max_bots_per_room: int = 8
    win_rate: float = 0.51
    trade_frequency: float = 0.3
    
    MAX_BOTS_ALLOWED: int = 10


@router.get("/admin/bot-config")
async def get_bot_config(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get current bot configuration (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin", "moderator"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    config = await engine.get_bot_config()
    return {
        "success": True,
        "config": config.to_dict()
    }


@router.post("/admin/bot-config")
async def update_bot_config(
    request: BotConfigRequest,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Update bot configuration (admin only) - max 10 bots per room"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    if request.win_rate < 0 or request.win_rate > 1:
        raise HTTPException(status_code=400, detail="Win rate must be between 0 and 1")
    
    if request.min_bots_per_room > request.max_bots_per_room:
        raise HTTPException(status_code=400, detail="Min bots cannot exceed max bots")
    
    if request.max_bots_per_room > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 bots per room allowed so humans can join")
    
    config = BotConfig(
        enabled=request.enabled,
        min_bots_per_room=min(request.min_bots_per_room, 10),
        max_bots_per_room=min(request.max_bots_per_room, 10),
        win_rate=request.win_rate,
        trade_frequency=request.trade_frequency
    )
    
    await engine.save_bot_config(config)
    
    return {
        "success": True,
        "message": "Bot configuration updated",
        "config": config.to_dict()
    }


class CreateArenaRequest(BaseModel):
    slug: str
    description: str = ""


@router.get("/arenas/creation-cost")
async def get_arena_creation_cost():
    """Get the current arena creation cost (public endpoint for frontend display)"""
    return {
        "success": True,
        "cost": ARENA_CREATION_FEE,
        "currency": "USDx",
        "message": f"Creating an arena costs {ARENA_CREATION_FEE} USDx. Arena creators earn 5% of every game's prize pool."
    }


@router.post("/arenas/create")
async def create_arena(
    request_obj: Request,
    request: CreateArenaRequest,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Create a permanent Creator Arena (premium users only)
    
    - Costs 20 USDx (configurable via ARENA_CREATION_FEE env var)
    - Slug must be 3-10 alphanumeric characters
    - Creator earns 5% of every game's prize pool
    - Trading pair displays as IGP/SLUGNAME
    """
    import redis.asyncio as aioredis
    from news.atomic_balance import USDxCreatorBalanceManager
    
    is_premium = current_user.get("premium", False) or current_user.get("is_premium", False)
    is_admin = current_user.get("role") in ["super_admin", "admin", "moderator"]
    
    if not is_premium and not is_admin:
        raise HTTPException(status_code=403, detail="Premium subscription required to create arenas")
    
    username = current_user["username"]
    
    # Check and deduct USDx balance (admins exempt from fee)
    if not is_admin:
        from config import settings
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await aioredis.from_url(redis_url, decode_responses=True)
        
        try:
            balance_manager = USDxCreatorBalanceManager(redis_client)
            
            # Check current balance
            balance_key = f"inews:balance:{username}"
            balance_data = await redis_client.hgetall(balance_key)
            current_balance = float(balance_data.get("balance", "0.0"))
            
            if current_balance < ARENA_CREATION_FEE:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Insufficient balance. Arena creation costs {ARENA_CREATION_FEE} USDx. Your balance: {current_balance:.2f} USDx"
                )
            
            # Deduct the fee
            success, new_balance, tx_id, actual_deducted = await balance_manager.deduct_balance(
                user_id=username,
                amount=ARENA_CREATION_FEE,
                description=f"Arena creation fee for '{request.slug}'",
                transaction_type="arena_creation"
            )
            
            if not success:
                raise HTTPException(status_code=400, detail="Failed to process payment for arena creation")
        
        finally:
            await redis_client.aclose()
    
    # Create the arena
    result = await engine.create_arena(username, request.slug, request.description)
    
    if not result.get("success"):
        # Refund if arena creation failed (for non-admins)
        if not is_admin:
            try:
                redis_client = await aioredis.from_url(redis_url, decode_responses=True)
                balance_manager = USDxCreatorBalanceManager(redis_client)
                await balance_manager.add_balance(
                    user_id=username,
                    amount=ARENA_CREATION_FEE,
                    description=f"Refund - Arena creation failed for '{request.slug}'",
                    transaction_type="refund"
                )
                await redis_client.aclose()
            except:
                pass
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to create arena"))
    
    result["fee_charged"] = ARENA_CREATION_FEE if not is_admin else 0
    result["message"] = f"Arena '{request.slug}' created successfully! You earned the right to receive 5% of all games played here."
    
    return result


@router.get("/arenas")
async def list_arenas(
    engine = Depends(get_arena_engine),
    limit: int = 50
):
    """List all active arenas sorted by total games"""
    arenas = await engine.list_arenas(limit=limit)
    return {
        "success": True,
        "arenas": arenas,
        "count": len(arenas)
    }


@router.get("/arenas/{slug}")
async def get_arena(
    slug: str,
    engine = Depends(get_arena_engine)
):
    """Get arena details by slug"""
    arena = await engine.get_arena(slug)
    if not arena:
        raise HTTPException(status_code=404, detail=f"Arena '{slug}' not found")
    
    return {
        "success": True,
        "arena": arena.to_dict()
    }


@router.get("/arenas/{slug}/history")
async def get_arena_history(
    slug: str,
    engine = Depends(get_arena_engine),
    limit: int = 50
):
    """Get game history for an arena"""
    arena = await engine.get_arena(slug)
    if not arena:
        raise HTTPException(status_code=404, detail=f"Arena '{slug}' not found")
    
    history = await engine.get_arena_history(slug, limit=limit)
    
    return {
        "success": True,
        "arena": arena.to_dict(),
        "history": history,
        "count": len(history)
    }


@router.post("/arenas/{slug}/rooms/create")
async def create_room_in_arena(
    slug: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Create a new trading room within an arena
    
    - Deducts 5 USDx entry fee
    - Trading pair shows as IGP/ARENASLUG
    - Arena creator earns 1.5% of final pot
    """
    username = current_user["username"]
    result = await engine.create_room_in_arena(username, slug)
    
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Failed to create room in arena"))
    
    return result


@router.get("/my-arenas")
async def get_my_arenas(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get arenas created by the current user with earnings summary"""
    username = current_user["username"]
    all_arenas = await engine.list_arenas(limit=500)
    
    my_arenas = [a for a in all_arenas if a.get("creator") == username]
    total_earnings = sum(a.get("creator_earnings", 0) for a in my_arenas)
    total_games = sum(a.get("total_games", 0) for a in my_arenas)
    
    return {
        "success": True,
        "arenas": my_arenas,
        "count": len(my_arenas),
        "total_earnings": round(total_earnings, 2),
        "total_games": total_games
    }


# ==================== ADMIN ENDPOINTS ====================

class UpdateSettingsRequest(BaseModel):
    entry_fee: Optional[float] = None
    creator_fee_percent: Optional[float] = None
    treasury_percent: Optional[float] = None
    max_players: Optional[int] = None
    max_bots: Optional[int] = None
    game_duration: Optional[int] = None
    prize_distribution: Optional[str] = None


@router.get("/admin/stats")
async def get_admin_stats(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get platform-wide statistics (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    stats = await engine.get_platform_stats()
    return {"success": True, "stats": stats}


@router.get("/admin/games")
async def get_admin_games(
    limit: int = 100,
    offset: int = 0,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get all games history (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    games = await engine.get_all_games_history(limit, offset)
    return {"success": True, "games": games, "count": len(games)}


@router.get("/admin/arenas")
async def get_admin_arenas(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get all arenas with full stats (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    arenas = await engine.get_all_arenas_admin()
    return {"success": True, "arenas": arenas, "count": len(arenas)}


@router.post("/admin/arenas/{slug}/toggle")
async def toggle_arena(
    slug: str,
    is_active: bool = True,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Enable or disable an arena (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await engine.toggle_arena_status(slug, is_active)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error"))
    return result


@router.get("/admin/settings")
async def get_admin_settings(
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get platform settings (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    settings = await engine.get_platform_settings()
    return {"success": True, "settings": settings}


@router.post("/admin/settings")
async def update_admin_settings(
    request: UpdateSettingsRequest,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Update platform settings (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    settings = request.model_dump(exclude_none=True)
    result = await engine.update_platform_settings(settings)
    return result


@router.get("/admin/player/{username}")
async def get_player_stats(
    username: str,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """Get detailed stats for a player (admin only)"""
    if current_user.get("role") not in ["super_admin", "admin"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    stats = await engine.get_player_stats(username)
    return {"success": True, "stats": stats}


@router.get("/history")
async def get_game_history(
    page: int = 1,
    limit: int = 20,
    arena_slug: Optional[str] = None,
    engine = Depends(get_arena_engine)
):
    """
    Get paginated game history (public endpoint).
    Games are stored forever with full pagination support.
    
    Query params:
    - page: Page number (1-indexed, default 1)
    - limit: Items per page (max 100, default 20)
    - arena_slug: Optional filter by arena
    """
    if page < 1:
        page = 1
    if limit < 1 or limit > 100:
        limit = 20
    
    history = await engine.get_game_history(page=page, limit=limit, arena_slug=arena_slug)
    return {"success": True, **history}


@router.get("/history/me")
async def get_my_game_history(
    page: int = 1,
    limit: int = 20,
    current_user: dict = Depends(get_current_inews_user),
    engine = Depends(get_arena_engine)
):
    """
    Get paginated game history for the current user.
    Shows games where the user was a winner.
    """
    if page < 1:
        page = 1
    if limit < 1 or limit > 100:
        limit = 20
    
    username = current_user["username"]
    history = await engine.get_user_game_history(username=username, page=page, limit=limit)
    return {"success": True, **history}


@router.get("/history/arena/{slug}")
async def get_arena_game_history(
    slug: str,
    page: int = 1,
    limit: int = 20,
    engine = Depends(get_arena_engine)
):
    """
    Get paginated game history for a specific arena.
    """
    if page < 1:
        page = 1
    if limit < 1 or limit > 100:
        limit = 20
    
    history = await engine.get_game_history(page=page, limit=limit, arena_slug=slug)
    return {"success": True, "arena_slug": slug, **history}
