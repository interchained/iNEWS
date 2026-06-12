"""
Crash Game State Management using Redis
"""
import json
import hashlib
import hmac
import secrets
from typing import Optional, List, Dict, Any
from datetime import datetime
from redis import asyncio as aioredis

class CrashGameState:
    """Manages crash game state in Redis"""
    
    def __init__(self, redis_client: aioredis.Redis):
        self.redis = redis_client
        
        # Redis key prefixes
        self.CURRENT_ROUND_KEY = "crash:current_round"
        self.ROUND_HISTORY_KEY = "crash:round_history"
        self.ACTIVE_BETS_KEY = "crash:active_bets"
        self.GAME_SETTINGS_KEY = "crash:settings"
        self.BANKROLL_KEY = "crash:bankroll"
        self.USER_STATS_PREFIX = "crash:user_stats:"
        self.LEADERBOARD_PREFIX = "crash:leaderboard:"
        
    async def initialize_settings(self):
        """Initialize default game settings if not exists"""
        settings_exist = await self.redis.exists(self.GAME_SETTINGS_KEY)
        if not settings_exist:
            default_settings = {
                "house_edge": 0.02,  # 2%
                "min_bet": 1,
                "max_bet": 12000,
                "min_players": 0,  # No minimum - rounds start after 30s betting phase
                "round_duration": 60,  # seconds
                "is_paused": False,
                "bankroll": 10000000,  # Starting bankroll
                "daily_bankroll_allocation": 5000000  # Allocate for daily rounds
            }
            await self.redis.set(
                self.GAME_SETTINGS_KEY,
                json.dumps(default_settings)
            )
    
    async def get_settings(self) -> Dict[str, Any]:
        """Get current game settings"""
        settings_data = await self.redis.get(self.GAME_SETTINGS_KEY)
        if settings_data:
            return json.loads(settings_data)
        return {}
    
    async def update_settings(self, settings: Dict[str, Any]):
        """Update game settings"""
        current = await self.get_settings()
        current.update(settings)
        await self.redis.set(
            self.GAME_SETTINGS_KEY,
            json.dumps(current)
        )
    
    async def get_current_round(self) -> Optional[Dict[str, Any]]:
        """Get current active round"""
        round_data = await self.redis.get(self.CURRENT_ROUND_KEY)
        if round_data:
            return json.loads(round_data)
        return None
    
    async def set_current_round(self, round_data: Dict[str, Any]):
        """Set current round data"""
        await self.redis.set(
            self.CURRENT_ROUND_KEY,
            json.dumps(round_data)
        )
    
    async def get_active_bets(self) -> List[Dict[str, Any]]:
        """Get all active bets for current round"""
        bets_data = await self.redis.hgetall(self.ACTIVE_BETS_KEY)
        bets = []
        if bets_data:
            for username, bet_json in bets_data.items():
                bet = json.loads(bet_json)
                bet['username'] = username.decode('utf-8') if isinstance(username, bytes) else username
                bets.append(bet)
        return bets
    
    async def place_bet(self, username: str, bet_data: Dict[str, Any]):
        """Place a bet for current round"""
        await self.redis.hset(
            self.ACTIVE_BETS_KEY,
            username,
            json.dumps(bet_data)
        )
    
    async def cashout_bet(self, username: str, cashout_multiplier: float) -> Optional[Dict[str, Any]]:
        """Process a cashout for a user"""
        bet_json = await self.redis.hget(self.ACTIVE_BETS_KEY, username)
        if not bet_json:
            print(f"❌ CASHOUT DEBUG: No bet found for {username}")
            return None
        
        bet = json.loads(bet_json)
        print(f"📊 CASHOUT DEBUG: Original bet={bet}")
        
        bet['cashed_out'] = True
        bet['cashout_multiplier'] = cashout_multiplier
        bet['payout'] = bet['amount'] * cashout_multiplier
        bet['profit'] = bet['payout'] - bet['amount']
        bet['cashout_time'] = datetime.utcnow().isoformat()
        
        print(f"✅ CASHOUT DEBUG: Updated bet - amount={bet['amount']}, multiplier={cashout_multiplier}, payout={bet['payout']}")
        
        await self.redis.hset(
            self.ACTIVE_BETS_KEY,
            username,
            json.dumps(bet)
        )
        
        return bet
    
    async def clear_active_bets(self):
        """Clear all active bets (called at round end)"""
        await self.redis.delete(self.ACTIVE_BETS_KEY)
    
    async def save_round_history(self, round_data: Dict[str, Any]):
        """Save completed round to history (last 100 rounds)"""
        await self.redis.lpush(
            self.ROUND_HISTORY_KEY,
            json.dumps(round_data)
        )
        # Keep only last 100 rounds
        await self.redis.ltrim(self.ROUND_HISTORY_KEY, 0, 99)
    
    async def get_round_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        """Get recent round history"""
        history_data = await self.redis.lrange(
            self.ROUND_HISTORY_KEY,
            0,
            limit - 1
        )
        return [json.loads(r) for r in history_data]
    
    async def update_user_stats(self, username: str, bet_result: Dict[str, Any]):
        """Update user statistics"""
        stats_key = f"{self.USER_STATS_PREFIX}{username}"
        stats_data = await self.redis.get(stats_key)
        
        if stats_data:
            stats = json.loads(stats_data)
        else:
            stats = {
                "total_wagered": 0,
                "total_won": 0,
                "total_lost": 0,
                "biggest_win": 0,
                "biggest_multiplier": 0,
                "rounds_played": 0,
                "rounds_won": 0
            }
        
        stats["total_wagered"] += bet_result["amount"]
        stats["rounds_played"] += 1
        
        if bet_result.get("cashed_out"):
            profit = bet_result["profit"]
            stats["total_won"] += profit
            stats["rounds_won"] += 1
            if profit > stats["biggest_win"]:
                stats["biggest_win"] = profit
            if bet_result["cashout_multiplier"] > stats["biggest_multiplier"]:
                stats["biggest_multiplier"] = bet_result["cashout_multiplier"]
        else:
            stats["total_lost"] += bet_result["amount"]
        
        await self.redis.set(stats_key, json.dumps(stats))
    
    async def get_user_stats(self, username: str) -> Dict[str, Any]:
        """Get user statistics"""
        stats_key = f"{self.USER_STATS_PREFIX}{username}"
        stats_data = await self.redis.get(stats_key)
        
        if stats_data:
            return json.loads(stats_data)
        return {
            "total_wagered": 0,
            "total_won": 0,
            "total_lost": 0,
            "biggest_win": 0,
            "biggest_multiplier": 0,
            "rounds_played": 0,
            "rounds_won": 0
        }
    
    async def update_leaderboard(self, username: str, win_amount: float, multiplier: float):
        """Update leaderboards"""
        # Biggest wins leaderboard
        await self.redis.zadd(
            f"{self.LEADERBOARD_PREFIX}biggest_wins",
            {username: win_amount}
        )
        
        # Highest multipliers leaderboard
        await self.redis.zadd(
            f"{self.LEADERBOARD_PREFIX}highest_multipliers",
            {username: multiplier}
        )
    
    async def get_leaderboard(self, leaderboard_type: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get leaderboard data"""
        key = f"{self.LEADERBOARD_PREFIX}{leaderboard_type}"
        data = await self.redis.zrevrange(key, 0, limit - 1, withscores=True)
        
        leaderboard = []
        for i, (username, score) in enumerate(data, 1):
            entry = {
                "rank": i,
                "username": username.decode('utf-8') if isinstance(username, bytes) else username,
            }
            
            # Add appropriate field based on leaderboard type
            if leaderboard_type == "biggest_wins":
                entry["payout"] = score
            elif leaderboard_type == "highest_multipliers":
                entry["cashout_multiplier"] = score
            else:
                entry["score"] = score
                
            leaderboard.append(entry)
        
        return leaderboard
    
    async def get_bankroll_info(self) -> Dict[str, Any]:
        """Get bankroll information"""
        settings = await self.get_settings()
        return {
            "total_bankroll": settings.get("bankroll", 0),
            "daily_allocation": settings.get("daily_bankroll_allocation", 0)
        }
