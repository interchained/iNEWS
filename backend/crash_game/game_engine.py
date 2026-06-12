"""
Crash Game Engine - Main game loop and round management
"""
import asyncio
import time
from typing import Optional, List, Dict, Any
from datetime import datetime
from redis import asyncio as aioredis

from .game_state import CrashGameState
from .provably_fair import ProvablyFairCrash
from .bankroll_manager import BankrollManager


class CrashGameEngine:
    """
    Main game engine that runs continuous crash rounds
    """
    
    def __init__(self, redis_client: aioredis.Redis):
        self.redis = redis_client
        self.state = CrashGameState(redis_client)
        self.bankroll_mgr = BankrollManager()
        self.provably_fair = ProvablyFairCrash()
        
        # Game state
        self.is_running = False
        self.current_round_number = 0
        self.server_seed = None
        self.server_seed_hash = None
        
        # WebSocket connections for broadcasting
        self.active_connections: List[Any] = []
    
    async def initialize(self):
        """Initialize game engine"""
        await self.state.initialize_settings()
        
        # Generate server seed for the session
        self.server_seed = self.provably_fair.generate_server_seed()
        self.server_seed_hash = self.provably_fair.create_hash_commitment(self.server_seed)
        
        print(f"🎮 Crash Game Engine initialized")
        print(f"📜 Server seed hash: {self.server_seed_hash[:16]}...")
    
    async def start(self):
        """Start the game loop"""
        if self.is_running:
            print("⚠️  Game already running")
            return
        
        self.is_running = True
        print("🚀 Starting crash game loop...")
        
        while self.is_running:
            try:
                settings = await self.state.get_settings()
                
                # Check if game is paused
                if settings.get("is_paused", False):
                    await asyncio.sleep(5)
                    continue
                
                # Run a round
                await self.run_round(settings)
                
                # Small delay between rounds
                await asyncio.sleep(3)
            
            except Exception as e:
                # Log the error but DON'T crash the entire game loop
                print(f"❌ Round error (recovering): {e}")
                import traceback
                traceback.print_exc()
                
                # Clean up any stuck state and REFUND USERS
                refunded_count = 0
                try:
                    # Get all active bets before clearing
                    active_bets = await self.state.get_active_bets()
                    
                    if active_bets:
                        print(f"💰 Refunding {len(active_bets)} stuck bets...")
                        
                        # Import atomic balance manager for secure refunds
                        from utils.atomic_balance import AtomicBalanceManager
                        balance_mgr = AtomicBalanceManager(self.redis)
                        
                        # Refund each user atomically
                        for bet in active_bets:
                            try:
                                username = bet['username']
                                amount = bet['amount']
                                await balance_mgr.add_igp(username, amount)
                                print(f"  ✅ Refunded {amount} IGP to {username}")
                                refunded_count += 1
                            except Exception as refund_error:
                                print(f"  ⚠️  Failed to refund {username}: {refund_error}")
                    
                    # Broadcast round cancellation to all users
                    await self.broadcast_game_state("round_cancelled", {
                        "message": "Round cancelled due to technical error",
                        "refunded_players": refunded_count,
                        "next_round_in": 5
                    })
                    
                    # Now clear the bets
                    await self.state.clear_active_bets()
                    print("🔄 Cleared stuck bets, continuing to next round...")
                    
                except Exception as cleanup_error:
                    print(f"⚠️  Cleanup error: {cleanup_error}")
                
                # Wait a bit before next round to avoid rapid error loops
                await asyncio.sleep(5)
    
    async def stop(self):
        """Stop the game loop"""
        self.is_running = False
        print("⏹️  Crash game stopped")
    
    async def run_round(self, settings: Dict[str, Any]):
        """
        Execute a single crash game round
        
        Phases:
        1. Betting phase (10 seconds)
        2. Game running phase (multiplier climbing)
        3. Crash and payout phase
        """
        self.current_round_number += 1
        round_number = self.current_round_number
        
        # Generate crash point
        client_seed = self.provably_fair.generate_client_seed()
        crash_point, game_hash = self.provably_fair.generate_crash_point(
            self.server_seed,
            client_seed,
            round_number
        )
        
        print(f"\n🎲 Round #{round_number} starting (crash: {crash_point}x)")
        
        # Phase 1: Betting Phase (30 seconds to build suspense!)
        round_data = {
            "round_number": round_number,
            "status": "betting",
            "crash_point": crash_point,  # Server knows, not revealed
            "crash_point_revealed": False,
            "server_seed_hash": self.server_seed_hash,
            "client_seed": client_seed,
            "game_hash": game_hash,
            "start_time": datetime.utcnow().isoformat(),
            "betting_end_time": None,
            "crash_time": None
        }
        
        await self.state.set_current_round(round_data)
        await self.broadcast_game_state("betting", {
            "round_number": round_number,
            "status": "betting",
            "time_remaining": 30
        })
        
        # Wait for betting phase (30 seconds)
        for i in range(30, 0, -1):
            await asyncio.sleep(1)
            await self.broadcast_game_state("betting", {
                "round_number": round_number,
                "status": "betting",
                "time_remaining": i
            })
        
        # Get all bets placed
        active_bets = await self.state.get_active_bets()
        total_wagered = sum(bet['amount'] for bet in active_bets)
        
        print(f"💰 Bets placed: {len(active_bets)} players, {total_wagered} IGP wagered")
        
        # No minimum player requirement - start immediately after betting phase
        if len(active_bets) == 0:
            print(f"⚠️  No bets placed this round, skipping to next round...")
            await asyncio.sleep(3)  # Short pause before next round
            return
        
        print(f"✅ Starting round with {len(active_bets)} player(s)...")
        
        # Phase 2: Game Running (multiplier climbing)
        round_data["status"] = "running"
        round_data["betting_end_time"] = datetime.utcnow().isoformat()
        await self.state.set_current_round(round_data)
        
        start_time = time.time()
        current_multiplier = 1.00
        
        # Calculate climb duration based on crash point
        # Higher crash = longer climb
        climb_duration = min(10 + (crash_point * 0.5), 30)  # 10-30 seconds
        
        while current_multiplier < crash_point:
            elapsed = time.time() - start_time
            
            # Exponential growth curve
            progress = min(elapsed / climb_duration, 1.0)
            current_multiplier = 1.00 + (crash_point - 1.00) * progress
            current_multiplier = min(current_multiplier, crash_point)
            
            # Update round data with current multiplier
            round_data["multiplier"] = round(current_multiplier, 2)
            await self.state.set_current_round(round_data)
            
            # 🤖 AUTO CASHOUT CHECK - Process auto cashouts at current multiplier
            active_bets_check = await self.state.get_active_bets()
            for bet in active_bets_check:
                # Check if bet has auto_cashout set and hasn't cashed out yet
                if (bet.get('auto_cashout') and 
                    not bet.get('cashed_out') and 
                    current_multiplier >= bet['auto_cashout']):
                    
                    # Trigger auto cashout
                    username = bet['username']
                    print(f"🤖 Auto cashout triggered for {username} @ {round(current_multiplier, 2)}x")
                    
                    # Execute cashout
                    await self.cashout(username, current_multiplier)
                    
                    # Broadcast auto cashout event
                    await self.broadcast_game_state("auto_cashout", {
                        "username": username,
                        "multiplier": round(current_multiplier, 2),
                        "round_number": round_number
                    })
            
            # Broadcast current multiplier
            await self.broadcast_game_state("running", {
                "round_number": round_number,
                "status": "running",
                "multiplier": round(current_multiplier, 2),
                "active_bets": len(active_bets_check)
            })
            
            # Update every 50ms for ultra-smooth animation (20 updates/sec)
            await asyncio.sleep(0.05)
        
        # Phase 3: Crash!
        print(f"💥 CRASH at {crash_point}x!")
        
        round_data["status"] = "crashed"
        round_data["crash_point_revealed"] = True
        round_data["crash_time"] = datetime.utcnow().isoformat()
        await self.state.set_current_round(round_data)
        
        # Re-fetch active bets to get updated cashout statuses
        active_bets = await self.state.get_active_bets()
        print(f"🔄 DEBUG: Re-fetched {len(active_bets)} bets for final processing")
        
        # Process all bets
        winners = []
        losers = []
        total_payout = 0
        
        for bet in active_bets:
            username = bet['username']
            
            if bet.get('cashed_out'):
                # Winner - already cashed out
                winners.append(bet)
                total_payout += bet['payout']
                
                # Update user stats
                await self.state.update_user_stats(username, bet)
                
                # Update leaderboard
                await self.state.update_leaderboard(
                    username,
                    bet['profit'],
                    bet['cashout_multiplier']
                )
            else:
                # Loser - didn't cash out before crash
                bet['cashed_out'] = False
                bet['profit'] = -bet['amount']
                losers.append(bet)
                
                # Update user stats
                await self.state.update_user_stats(username, bet)
        
        house_profit = total_wagered - total_payout
        
        print(f"✅ Winners: {len(winners)} | ❌ Losers: {len(losers)}")
        print(f"💵 House profit: {house_profit:+,.0f} IGP")
        
        # Save round to history
        round_summary = {
            "round_number": round_number,
            "crash_point": crash_point,
            "server_seed_hash": self.server_seed_hash,
            "client_seed": client_seed,
            "game_hash": game_hash,
            "total_bets": len(active_bets),
            "total_wagered": total_wagered,
            "total_payout": total_payout,
            "house_profit": house_profit,
            "winners": len(winners),
            "losers": len(losers),
            "start_time": round_data["start_time"],
            "crash_time": round_data["crash_time"]
        }
        
        await self.state.save_round_history(round_summary)
        
        # Broadcast crash event
        await self.broadcast_game_state("crashed", {
            "round_number": round_number,
            "status": "crashed",
            "crash_point": crash_point,
            "winners": len(winners),
            "losers": len(losers),
            "total_payout": total_payout
        })
        
        # Clear active bets for next round
        await self.state.clear_active_bets()
        
        # Show crash screen for 5 seconds
        await asyncio.sleep(5)
    
    async def place_bet(
        self,
        username: str,
        amount: int,
        auto_cashout: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Place a bet for current round
        
        Args:
            username: Player username
            amount: Bet amount in IGP
            auto_cashout: Optional auto-cashout multiplier
        
        Returns:
            Bet confirmation or error
        """
        # 🚫 PREVENT DOUBLE BETTING - Check if user already has a bet this round
        existing_bet = await self.state.redis.hget(self.state.ACTIVE_BETS_KEY, username)
        if existing_bet:
            return {"success": False, "error": "You already have a bet in this round"}
        
        current_round = await self.state.get_current_round()
        
        if not current_round:
            return {"success": False, "error": "No active round"}
        
        if current_round["status"] not in ["betting", "waiting"]:
            return {"success": False, "error": "Betting closed"}
        
        settings = await self.state.get_settings()
        
        # Validate bet amount
        min_bet = settings.get("min_bet", 1)
        max_bet = settings.get("max_bet", 12000)
        
        if amount < min_bet:
            return {"success": False, "error": f"Minimum bet is {min_bet} IGP"}
        
        if amount > max_bet:
            return {"success": False, "error": f"Maximum bet is {max_bet} IGP"}
        
        # Check bankroll risk
        active_bets = await self.state.get_active_bets()
        current_total = sum(bet['amount'] for bet in active_bets)
        
        max_risk = self.bankroll_mgr.calculate_max_risk_per_round(
            settings.get("bankroll", 1000000),
            settings.get("daily_bankroll_allocation", 500000)
        )
        
        can_accept, reason = self.bankroll_mgr.can_accept_bet(
            current_total,
            amount,
            max_risk
        )
        
        if not can_accept:
            return {"success": False, "error": reason}
        
        # Create bet
        bet_data = {
            "username": username,
            "amount": amount,
            "auto_cashout": auto_cashout,
            "cashed_out": False,
            "bet_time": datetime.utcnow().isoformat(),
            "round_number": current_round["round_number"]
        }
        
        await self.state.place_bet(username, bet_data)
        
        # Broadcast new bet
        await self.broadcast_game_state("new_bet", {
            "username": username,
            "amount": amount,
            "auto_cashout": auto_cashout
        })
        
        return {
            "success": True,
            "bet": bet_data
        }
    
    async def cashout(self, username: str, current_multiplier: float) -> Dict[str, Any]:
        """
        Process a cashout for a player
        
        Args:
            username: Player username
            current_multiplier: Current game multiplier
        
        Returns:
            Cashout result
        """
        current_round = await self.state.get_current_round()
        
        if not current_round or current_round["status"] != "running":
            return {"success": False, "error": "Cannot cashout now"}
        
        # Process cashout
        bet = await self.state.cashout_bet(username, current_multiplier)
        
        if not bet:
            return {"success": False, "error": "No active bet found"}
        
        if bet.get("cashed_out"):
            # 💰 CREDIT WINNINGS TO USER BALANCE
            from utils.atomic_balance import AtomicBalanceManager
            balance_mgr = AtomicBalanceManager(self.redis)
            
            payout = bet['payout']
            await balance_mgr.add_igp(username, payout)
            
            # Get updated balance and send to user
            new_balance = await balance_mgr.get_balance(username)
            await self.send_balance_update(username, new_balance)
            
            print(f"💰 Cashout success: {username} won {payout} IGP (profit: {bet['profit']} IGP)")
            
            # Broadcast cashout
            await self.broadcast_game_state("cashout", {
                "username": username,
                "amount": bet['amount'],
                "multiplier": current_multiplier,
                "payout": bet['payout'],
                "profit": bet['profit']
            })
            
            return {
                "success": True,
                "cashout": bet
            }
        
        return {"success": False, "error": "Cashout failed"}
    
    async def broadcast_game_state(self, event_type: str, data: Dict[str, Any]):
        """Broadcast game state to all connected WebSocket clients"""
        message = {
            "type": event_type,
            "data": data,
            "timestamp": datetime.utcnow().isoformat()
        }
        
        # Remove disconnected connections
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        
        for conn in disconnected:
            self.active_connections.remove(conn)
    
    async def send_balance_update(self, username: str, new_balance: float):
        """Send balance update to a specific user"""
        print(f"💰 Sending balance update to {username}: {new_balance} IGP")
        
        message = {
            "type": "balance_update",
            "data": {
                "balance": new_balance
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        
        # Send to all connections for this user
        sent_count = 0
        disconnected = []
        for connection in self.active_connections:
            try:
                # Store username on connection for targeted messages
                if hasattr(connection, 'username') and connection.username == username:
                    await connection.send_json(message)
                    sent_count += 1
                    print(f"  ✅ Sent balance update to connection for {username}")
            except Exception as e:
                print(f"  ⚠️  Failed to send balance update: {e}")
                disconnected.append(connection)
        
        if sent_count == 0:
            print(f"  ⚠️  No active WebSocket connections found for {username}")
        
        for conn in disconnected:
            self.active_connections.remove(conn)
    
    def add_connection(self, websocket):
        """Add a WebSocket connection"""
        self.active_connections.append(websocket)
    
    def remove_connection(self, websocket):
        """Remove a WebSocket connection"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
