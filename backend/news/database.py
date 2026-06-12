"""
Redis database schema and utilities for iNEWS
Namespace: iNEWS:*
"""
import redis.asyncio as aioredis
import json
import os
from typing import Optional, Dict, List
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

# Redis configuration
REDIS_HOST = "localhost"
REDIS_PORT = 6379
REDIS_DB = int(os.getenv("REDIS_DB", "8"))

class NewsRedis:
    """Redis client for iNEWS with namespace isolation"""
    
    def __init__(self):
        self.redis: Optional[aioredis.Redis] = None
        self.namespace = "iNEWS"
    
    async def connect(self):
        """Connect to Redis"""
        self.redis = await aioredis.from_url(
            f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
            decode_responses=True
        )
        logger.info("NewsRedis connected")
    
    async def disconnect(self):
        """Disconnect from Redis"""
        if self.redis:
            await self.redis.close()
    
    def _key(self, key: str) -> str:
        """Add namespace prefix to key"""
        return f"{self.namespace}:{key}"
    
    # Ticker data
    async def set_ticker(self, symbol: str, data: Dict, ttl: int = 60):
        """Store ticker data with TTL"""
        key = self._key(f"ticker:{symbol.replace('/', '_').lower()}")
        await self.redis.setex(key, ttl, json.dumps(data))
    
    async def get_ticker(self, symbol: str) -> Optional[Dict]:
        """Get ticker data"""
        key = self._key(f"ticker:{symbol.replace('/', '_').lower()}")
        data = await self.redis.get(key)
        return json.loads(data) if data else None
    
    # Order book data
    async def set_orderbook(self, symbol: str, data: Dict, ttl: int = 90):
        """Store order book data with TTL"""
        key = self._key(f"orderbook:{symbol.replace('/', '_').lower()}")
        await self.redis.setex(key, ttl, json.dumps(data))
    
    async def get_orderbook(self, symbol: str) -> Optional[Dict]:
        """Get order book data"""
        key = self._key(f"orderbook:{symbol.replace('/', '_').lower()}")
        data = await self.redis.get(key)
        return json.loads(data) if data else None
    
    # VWAP data
    async def set_vwap(self, symbol: str, vwap: float, ttl: int = 60):
        """Store VWAP with TTL"""
        key = self._key(f"vwap:{symbol.replace('/', '_').lower()}")
        await self.redis.setex(key, ttl, str(vwap))
    
    async def get_vwap(self, symbol: str) -> Optional[float]:
        """Get VWAP"""
        key = self._key(f"vwap:{symbol.replace('/', '_').lower()}")
        data = await self.redis.get(key)
        return float(data) if data else None
    
    # Exchange status
    async def set_exchange_status(self, exchange_id: str, online: bool, ttl: int = 300):
        """Store exchange online status"""
        key = self._key(f"exchange:status:{exchange_id}")
        await self.redis.setex(key, ttl, "1" if online else "0")
    
    async def get_exchange_status(self, exchange_id: str) -> bool:
        """Get exchange online status"""
        key = self._key(f"exchange:status:{exchange_id}")
        data = await self.redis.get(key)
        return data == "1" if data else False
    
    # User data (for future auth integration)
    async def set_user(self, user_id: str, data: Dict):
        """Store user data"""
        key = self._key(f"user:{user_id}")
        await self.redis.hset(key, mapping={k: json.dumps(v) for k, v in data.items()})
    
    async def get_user(self, user_id: str) -> Optional[Dict]:
        """Get user data"""
        key = self._key(f"user:{user_id}")
        data = await self.redis.hgetall(key)
        return {k: json.loads(v) for k, v in data.items()} if data else None
    
    # Balance data (for future wallet integration)
    async def get_balance(self, user_id: str) -> float:
        """Get user USDx balance"""
        key = self._key(f"balance:{user_id}")
        balance = await self.redis.get(key)
        return float(balance) if balance else 0.0
    
    async def set_balance(self, user_id: str, amount: float):
        """Set user USDx balance"""
        key = self._key(f"balance:{user_id}")
        await self.redis.set(key, str(amount))
    
    # Arbitrage opportunities
    async def set_arbitrage(self, symbol: str, opportunities: List[Dict], ttl: int = 120):
        """Store arbitrage opportunities with TTL"""
        key = self._key(f"arbitrage:{symbol.replace('/', '_').lower()}")
        await self.redis.setex(key, ttl, json.dumps(opportunities))
    
    async def get_arbitrage(self, symbol: str) -> List[Dict]:
        """Get arbitrage opportunities"""
        key = self._key(f"arbitrage:{symbol.replace('/', '_').lower()}")
        data = await self.redis.get(key)
        return json.loads(data) if data else []
    
    async def get_all_arbitrage(self) -> Dict[str, List[Dict]]:
        """Get all arbitrage opportunities for all symbols"""
        result = {}
        for symbol in ['BTC/USDT', 'ETH/USDT', 'BNB/USDT']:
            opportunities = await self.get_arbitrage(symbol)
            if opportunities:
                result[symbol] = opportunities
        return result
    
    # Statistics
    async def increment_stat(self, stat_name: str, amount: int = 1):
        """Increment a statistics counter"""
        key = self._key(f"stats:{stat_name}")
        await self.redis.incrby(key, amount)
    
    async def get_stat(self, stat_name: str) -> int:
        """Get statistics counter"""
        key = self._key(f"stats:{stat_name}")
        data = await self.redis.get(key)
        return int(data) if data else 0

# Global instance
news_redis = NewsRedis()


# ==============================================================================
# Creator Economy Models & Database
# ==============================================================================

from dataclasses import dataclass
from typing import Optional


@dataclass
class NewsTransaction:
    """iNEWS USDx transaction record for creator economy"""
    id: str
    user_id: str
    type: str  # earnings, tip_received, tip_sent, transfer_in, transfer_out, payout, refund
    amount: float
    balance_after: float
    description: str
    reference_id: Optional[str]
    created_at: datetime
    
    # Earnings-specific fields
    post_id: Optional[str] = None
    comment_id: Optional[str] = None
    engagement_type: Optional[str] = None  # view, like, dislike, comment, reply


@dataclass
class NewsBalance:
    """iNEWS USDx balance for a creator"""
    user_id: str
    balance: float
    total_earned: float  # GROSS earnings (only positive amounts)
    total_penalized: float  # Penalties (dislike penalties, only abs of negative amounts)
    total_received: float  # tips + transfers received
    total_sent: float  # tips + transfers sent
    total_paid_out: float
    pending_earnings: float
    last_payout_at: Optional[datetime]
    last_updated: datetime


class NewsCreatorDatabase:
    """Database operations for iNEWS creator economy"""
    
    def __init__(self, redis_client):
        self.redis = redis_client
    
    async def create_transaction(self, transaction: NewsTransaction):
        """Save transaction to Redis with comprehensive error handling"""
        tx_key = f"inews:transaction:{transaction.id}"
        tx_data = {
            "id": transaction.id,
            "user_id": transaction.user_id,
            "type": transaction.type,
            "amount": str(transaction.amount),
            "balance_after": str(transaction.balance_after),
            "description": transaction.description,
            "reference_id": transaction.reference_id or "",
            "created_at": transaction.created_at.isoformat(),
            "post_id": transaction.post_id or "",
            "comment_id": transaction.comment_id or "",
            "engagement_type": transaction.engagement_type or ""
        }
        
        try:
            # Save transaction record
            await self.redis.hset(tx_key, mapping=tx_data)
            
            # Add to user's transaction history (sorted by timestamp)
            user_tx_key = f"inews:user:{transaction.user_id}:transactions"
            items_added = await self.redis.zadd(
                user_tx_key,
                {transaction.id: transaction.created_at.timestamp()}
            )
            
            # Verify indexing succeeded
            if items_added > 0:
                logger.debug(f"✅ Transaction {transaction.id} indexed for user {transaction.user_id}")
            else:
                logger.warning(f"⚠️ Transaction {transaction.id} may already be indexed for user {transaction.user_id}")
                
        except Exception as e:
            logger.error(f"❌ CRITICAL: Failed to create/index transaction {transaction.id} for user {transaction.user_id}: {e}", exc_info=True)
            raise
    
    async def get_user_transactions(
        self, 
        user_id: str, 
        limit: int = 50, 
        offset: int = 0
    ) -> List[NewsTransaction]:
        """Get user's transaction history (newest first)"""
        user_tx_key = f"inews:user:{user_id}:transactions"
        
        # Get transaction IDs (newest first)
        tx_ids = await self.redis.zrevrange(user_tx_key, offset, offset + limit - 1)
        
        transactions = []
        for tx_id in tx_ids:
            tx_key = f"inews:transaction:{tx_id}"
            tx_data = await self.redis.hgetall(tx_key)
            
            if tx_data:
                transactions.append(NewsTransaction(
                    id=tx_data.get("id", ""),
                    user_id=tx_data.get("user_id", ""),
                    type=tx_data.get("type", ""),
                    amount=float(tx_data.get("amount", 0)),
                    balance_after=float(tx_data.get("balance_after", 0)),
                    description=tx_data.get("description", ""),
                    reference_id=tx_data.get("reference_id") or None,
                    created_at=datetime.fromisoformat(tx_data.get("created_at", datetime.utcnow().isoformat())),
                    post_id=tx_data.get("post_id") or None,
                    comment_id=tx_data.get("comment_id") or None,
                    engagement_type=tx_data.get("engagement_type") or None
                ))
        
        return transactions
    
    async def get_balance(self, user_id: str) -> NewsBalance:
        """Get user's balance summary"""
        balance_key = f"inews:balance:{user_id}"
        data = await self.redis.hgetall(balance_key)
        
        return NewsBalance(
            user_id=user_id,
            balance=float(data.get("balance", 0)),
            total_earned=float(data.get("total_earned", 0)),
            total_penalized=float(data.get("total_penalized", 0)),
            total_received=float(data.get("total_received", 0)),
            total_sent=float(data.get("total_sent", 0)),
            total_paid_out=float(data.get("total_paid_out", 0)),
            pending_earnings=float(data.get("pending_earnings", 0)),
            last_payout_at=datetime.fromisoformat(data["last_payout_at"]) if data.get("last_payout_at") else None,
            last_updated=datetime.fromisoformat(data.get("last_updated", datetime.utcnow().isoformat()))
        )
