"""
WebSocket Live Feed System for iNEWS
Real-time price streaming with Redis pub/sub backend
"""
import asyncio
import json
import os
import redis.asyncio as aioredis
from typing import Set, Dict, Optional
from datetime import datetime
import logging
from fastapi import WebSocket, WebSocketDisconnect

from news.aggregator import MultiExchangeAggregator, PRIORITY_EXCHANGES

logger = logging.getLogger(__name__)

# Redis configuration
REDIS_HOST = "localhost"
REDIS_PORT = 6379
REDIS_DB = int(os.getenv("REDIS_DB", "8"))

# Channels
CHANNEL_PRICE_UPDATE = "iNEWS:live:price"
CHANNEL_ORDERBOOK_UPDATE = "iNEWS:live:orderbook"
CHANNEL_ARBITRAGE_UPDATE = "iNEWS:live:arbitrage"

# Polling intervals - CONSERVATIVE until we benchmark 67 exchanges
PRICE_POLL_INTERVAL = 66  # 66 seconds for prices (conservative while testing)
ORDERBOOK_POLL_INTERVAL = 66  # 66 seconds for order books (conservative while testing)
ARBITRAGE_POLL_INTERVAL = 66  # 66 seconds for arbitrage opportunities (conservative while testing)

# Tracked coins - ALL 50 PAIRS
TRACKED_COINS = [
    'BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT', 'XRP/USDT',
    'ADA/USDT', 'DOGE/USDT', 'TRX/USDT', 'LINK/USDT', 'MATIC/USDT',
    'AVAX/USDT', 'DOT/USDT', 'SHIB/USDT', 'LTC/USDT', 'UNI/USDT',
    'ATOM/USDT', 'XLM/USDT', 'ETC/USDT', 'FIL/USDT', 'NEAR/USDT',
    'APT/USDT', 'ARB/USDT', 'OP/USDT', 'HBAR/USDT', 'VET/USDT',
    'GRT/USDT', 'ALGO/USDT', 'SAND/USDT', 'MANA/USDT', 'AXS/USDT',
    'AAVE/USDT', 'XTZ/USDT', 'EGLD/USDT', 'EOS/USDT', 'ICP/USDT',
    'FTM/USDT', 'THETA/USDT', 'XMR/USDT', 'FLOW/USDT', 'ZEC/USDT',
    'CAKE/USDT', 'ENJ/USDT', 'CHZ/USDT', 'RUNE/USDT', 'ZIL/USDT',
    'BAT/USDT', 'COMP/USDT', 'SNX/USDT', 'MKR/USDT', 'CRV/USDT',
    'ITC/USDT', 'WITC/USDT'
]

class ConnectionManager:
    """Manage WebSocket connections and broadcasting"""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.subscriptions: Dict[WebSocket, Set[str]] = {}
    
    async def connect(self, websocket: WebSocket):
        """Accept new WebSocket connection"""
        await websocket.accept()
        self.active_connections.add(websocket)
        self.subscriptions[websocket] = set()
        logger.info(f"WebSocket connected. Total: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        """Remove WebSocket connection"""
        self.active_connections.discard(websocket)
        self.subscriptions.pop(websocket, None)
        logger.info(f"WebSocket disconnected. Total: {len(self.active_connections)}")
    
    def subscribe(self, websocket: WebSocket, channel: str):
        """Subscribe connection to a channel"""
        if websocket in self.subscriptions:
            self.subscriptions[websocket].add(channel)
    
    def unsubscribe(self, websocket: WebSocket, channel: str):
        """Unsubscribe connection from a channel"""
        if websocket in self.subscriptions:
            self.subscriptions[websocket].discard(channel)
    
    async def send_personal(self, message: dict, websocket: WebSocket):
        """Send message to specific WebSocket"""
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.error(f"Error sending to websocket: {e}")
            self.disconnect(websocket)
    
    async def broadcast(self, message: dict, channel: Optional[str] = None):
        """Broadcast message to all or specific channel subscribers"""
        disconnected = set()
        
        for connection in self.active_connections:
            # If channel specified, only send to subscribers
            if channel and channel not in self.subscriptions.get(connection, set()):
                continue
            
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting: {e}")
                disconnected.add(connection)
        
        # Clean up disconnected clients
        for conn in disconnected:
            self.disconnect(conn)

# Global connection manager
manager = ConnectionManager()

class LiveFeedWorker:
    """Background worker for polling exchanges and publishing to Redis"""
    
    def __init__(self):
        self.redis: Optional[aioredis.Redis] = None
        self.aggregator = MultiExchangeAggregator(PRIORITY_EXCHANGES)
        self.running = False
    
    async def connect_redis(self):
        """Connect to Redis"""
        try:
            self.redis = await aioredis.from_url(
                f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
                decode_responses=True
            )
            logger.info("Redis connected for live feed")
        except Exception as e:
            logger.error(f"Redis connection failed: {e}")
            raise
    
    async def disconnect_redis(self):
        """Disconnect from Redis"""
        if self.redis:
            await self.redis.close()
            logger.info("Redis disconnected")
    
    async def poll_prices(self):
        """Poll prices from exchanges every 15 seconds"""
        while self.running:
            try:
                for symbol in TRACKED_COINS:
                    coin_key = symbol.replace('/', '_').lower()
                    
                    # For ITC/WITC, read from Redis (aggregation_worker handles them)
                    if symbol in ['ITC/USDT', 'WITC/USDT']:
                        ticker_json = await self.redis.get(f"iNEWS:ticker:{coin_key}")
                        if ticker_json:
                            ticker = json.loads(ticker_json)
                        else:
                            logger.warning(f"No data in Redis for {symbol}")
                            continue
                    else:
                        # For other coins, use standard aggregator
                        ticker = await self.aggregator.get_combined_ticker(symbol)
                        
                        # Store in Redis
                        await self.redis.setex(
                            f"iNEWS:ticker:{coin_key}",
                            60,  # 60 second TTL
                            json.dumps(ticker)
                        )
                    
                    # Publish to channel (for ALL coins including ITC/WITC)
                    await self.redis.publish(
                        CHANNEL_PRICE_UPDATE,
                        json.dumps({
                            'type': 'price_update',
                            'symbol': symbol,
                            'data': ticker,
                            'timestamp': datetime.utcnow().isoformat()
                        })
                    )
                    
                    logger.debug(f"Published price update for {symbol}: VWAP ${ticker.get('vwap', 0):,.2f}")
                
            except Exception as e:
                logger.error(f"Error polling prices: {e}")
            
            await asyncio.sleep(PRICE_POLL_INTERVAL)
    
    async def poll_orderbooks(self):
        """Poll order books from exchanges every 30 seconds"""
        while self.running:
            try:
                for symbol in TRACKED_COINS:
                    coin_key = symbol.replace('/', '_').lower()
                    
                    # For ITC/WITC, read from Redis (aggregation_worker handles them)
                    if symbol in ['ITC/USDT', 'WITC/USDT']:
                        orderbook_json = await self.redis.get(f"iNEWS:orderbook:{coin_key}")
                        if orderbook_json:
                            book_dict = json.loads(orderbook_json)
                        else:
                            logger.warning(f"No orderbook data in Redis for {symbol}")
                            continue
                    else:
                        # For other coins, use standard aggregator
                        combined_book = await self.aggregator.get_combined_order_book(symbol, limit=100)
                        book_dict = combined_book.to_dict()
                        
                        # Store in Redis
                        await self.redis.setex(
                            f"iNEWS:orderbook:{coin_key}",
                            90,  # 90 second TTL
                            json.dumps(book_dict)
                        )
                    
                    # Publish to channel (for ALL coins including ITC/WITC)
                    await self.redis.publish(
                        CHANNEL_ORDERBOOK_UPDATE,
                        json.dumps({
                            'type': 'orderbook_update',
                            'symbol': symbol,
                            'data': book_dict,
                            'timestamp': datetime.utcnow().isoformat()
                        })
                    )
                    
                    logger.debug(f"Published orderbook for {symbol}: {book_dict['exchanges_count']} exchanges")
                
            except Exception as e:
                logger.error(f"Error polling orderbooks: {e}")
            
            await asyncio.sleep(ORDERBOOK_POLL_INTERVAL)
    
    async def poll_arbitrage(self):
        """Poll arbitrage opportunities every 30 seconds"""
        while self.running:
            try:
                for symbol in TRACKED_COINS:
                    coin_key = symbol.replace('/', '_').lower()
                    
                    # For ITC/WITC, read from Redis (aggregation_worker handles them)
                    if symbol in ['ITC/USDT', 'WITC/USDT']:
                        arbitrage_json = await self.redis.get(f"iNEWS:arbitrage:{coin_key}")
                        if arbitrage_json:
                            opportunities = json.loads(arbitrage_json)
                        else:
                            logger.warning(f"No arbitrage data in Redis for {symbol}")
                            continue
                    else:
                        # For other coins, use standard aggregator
                        opportunities = await self.aggregator.get_arbitrage_opportunities(symbol)
                        
                        # Store in Redis
                        await self.redis.setex(
                            f"iNEWS:arbitrage:{coin_key}",
                            120,  # 120 second TTL
                            json.dumps(opportunities)
                        )
                    
                    # Publish to channel (for ALL coins including ITC/WITC)
                    await self.redis.publish(
                        CHANNEL_ARBITRAGE_UPDATE,
                        json.dumps({
                            'type': 'arbitrage_update',
                            'symbol': symbol,
                            'data': opportunities,
                            'count': len(opportunities),
                            'best_profit': opportunities[0]['profit_percent'] if opportunities else 0,
                            'timestamp': datetime.utcnow().isoformat()
                        })
                    )
                    
                    logger.debug(f"Published {len(opportunities)} arbitrage opportunities for {symbol}")
                
            except Exception as e:
                logger.error(f"Error polling arbitrage: {e}")
            
            await asyncio.sleep(ARBITRAGE_POLL_INTERVAL)
    
    async def start(self):
        """Start background workers"""
        await self.connect_redis()
        self.running = True
        
        # Run all polling tasks concurrently
        await asyncio.gather(
            self.poll_prices(),
            self.poll_orderbooks(),
            self.poll_arbitrage()
        )
    
    async def stop(self):
        """Stop background workers"""
        self.running = False
        await self.disconnect_redis()

class RedisPubSubListener:
    """Listen to Redis pub/sub and broadcast to WebSocket clients"""
    
    def __init__(self):
        self.redis: Optional[aioredis.Redis] = None
        self.pubsub = None
        self.running = False
    
    async def connect(self):
        """Connect to Redis"""
        self.redis = await aioredis.from_url(
            f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
            decode_responses=True
        )
        self.pubsub = self.redis.pubsub()
        
        # Subscribe to channels
        await self.pubsub.subscribe(
            CHANNEL_PRICE_UPDATE, 
            CHANNEL_ORDERBOOK_UPDATE,
            CHANNEL_ARBITRAGE_UPDATE
        )
        logger.info("Subscribed to Redis pub/sub channels")
    
    async def disconnect(self):
        """Disconnect from Redis"""
        if self.pubsub:
            await self.pubsub.unsubscribe()
            await self.pubsub.close()
        if self.redis:
            await self.redis.close()
    
    async def listen(self):
        """Listen for Redis messages and broadcast to WebSocket clients"""
        self.running = True
        
        async for message in self.pubsub.listen():
            if not self.running:
                break
            
            if message['type'] == 'message':
                try:
                    data = json.loads(message['data'])
                    redis_channel = message['channel']
                    
                    # Normalize channel names for client subscriptions
                    # Redis: "iNEWS:live:price" -> Client: "price"
                    # Redis: "iNEWS:live:orderbook" -> Client: "orderbook"
                    # Redis: "iNEWS:live:arbitrage" -> Client: "arbitrage"
                    channel = redis_channel.split(':')[-1]  # Get last part after ':'
                    
                    # Broadcast to appropriate WebSocket subscribers
                    await manager.broadcast(data, channel)
                    
                except Exception as e:
                    logger.error(f"Error processing message: {e}")
    
    async def stop(self):
        """Stop listening"""
        self.running = False
        await self.disconnect()

# Global instances
live_feed_worker = LiveFeedWorker()
redis_listener = RedisPubSubListener()

# WebSocket endpoint handler
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for live data streaming from Redis cache
    Reads from Redis keys populated by the iNEWS worker
    """
    await manager.connect(websocket)
    
    # Connect to Redis
    redis_client = await aioredis.from_url(
        f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
        decode_responses=True
    )
    
    # Track subscriptions
    subscribed_channels = set()
    
    try:
        # Send welcome message
        await manager.send_personal({
            'type': 'welcome',
            'message': 'Connected to iNEWS live feed',
            'channels': ['price', 'orderbook', 'arbitrage'],
            'symbols': TRACKED_COINS,
            'intervals': {
                'price': f'{PRICE_POLL_INTERVAL}s',
                'orderbook': f'{ORDERBOOK_POLL_INTERVAL}s',
                'arbitrage': f'{ARBITRAGE_POLL_INTERVAL}s'
            }
        }, websocket)
        
        # Start background task to send data updates
        async def send_updates():
            while True:
                try:
                    # Send price updates if subscribed (only log summary, not each coin)
                    if 'price' in subscribed_channels:
                        for symbol in TRACKED_COINS:
                            coin_key = symbol.replace('/', '_').lower()
                            data_str = await redis_client.get(f"iNEWS:ticker:{coin_key}")
                            if data_str:
                                ticker_data = json.loads(data_str)
                                await manager.send_personal({
                                    'type': 'price_update',
                                    'symbol': symbol,
                                    'data': ticker_data,
                                    'timestamp': datetime.utcnow().isoformat()
                                }, websocket)
                    
                    # Send orderbook updates if subscribed
                    if 'orderbook' in subscribed_channels:
                        for symbol in TRACKED_COINS:
                            coin_key = symbol.replace('/', '_').lower()
                            data_str = await redis_client.get(f"iNEWS:orderbook:{coin_key}")
                            if data_str:
                                orderbook_data = json.loads(data_str)
                                await manager.send_personal({
                                    'type': 'orderbook_update',
                                    'symbol': symbol,
                                    'data': orderbook_data,
                                    'timestamp': datetime.utcnow().isoformat()
                                }, websocket)
                    
                    # Send arbitrage updates if subscribed
                    if 'arbitrage' in subscribed_channels:
                        arbitrage_data = {}
                        for symbol in TRACKED_COINS:
                            coin_key = symbol.replace('/', '_').lower()
                            data_str = await redis_client.get(f"iNEWS:arbitrage:{coin_key}")
                            if data_str:
                                opportunities = json.loads(data_str)
                                coin = symbol.split('/')[0]
                                arbitrage_data[coin] = opportunities
                        
                        if arbitrage_data:
                            await manager.send_personal({
                                'type': 'arbitrage_update',
                                'data': arbitrage_data,
                                'timestamp': datetime.utcnow().isoformat()
                            }, websocket)
                    
                    # Wait 5 seconds before next update
                    await asyncio.sleep(5)
                    
                except Exception as e:
                    logger.error(f"Error sending updates: {e}")
                    break
        
        # Start update task
        update_task = asyncio.create_task(send_updates())
        
        # Handle client messages
        while True:
            data = await websocket.receive_json()
            action = data.get('action')
            
            if action == 'subscribe':
                channel = data.get('channel')
                if channel in ['price', 'orderbook', 'arbitrage']:
                    subscribed_channels.add(channel)
                    
                    # For price channel: Send ONLY current ticker (no logging spam)
                    if channel == 'price':
                        for symbol in TRACKED_COINS:
                            coin_key = symbol.replace('/', '_').lower()
                            
                            # Send current ticker from cache
                            ticker_str = await redis_client.get(f"iNEWS:ticker:{coin_key}")
                            if ticker_str:
                                ticker_data = json.loads(ticker_str)
                                await manager.send_personal({
                                    'type': 'price_update',
                                    'symbol': symbol,
                                    'data': ticker_data,
                                    'timestamp': datetime.utcnow().isoformat()
                                }, websocket)
                    
                    await manager.send_personal({
                        'type': 'subscribed',
                        'channel': channel
                    }, websocket)
                    logger.info(f"Client subscribed to {channel}")
            
            elif action == 'get_history':
                # Fetch historical VWAP for specific coin
                symbol = data.get('symbol')
                if symbol:
                    coin_key = symbol.replace('/', '_').lower()
                    history_key = f"iNEWS:vwap_history:{coin_key}"
                    
                    # Fetch all VWAP history from sorted set (7 days)
                    history_raw = await redis_client.zrange(
                        history_key,
                        0,
                        -1,
                        withscores=False
                    )
                    
                    # Convert JSON members to array of {time, value} objects
                    history = []
                    for member in history_raw:
                        try:
                            point = json.loads(member)
                            history.append(point)
                        except json.JSONDecodeError:
                            continue
                    
                    # Send historical data
                    await manager.send_personal({
                        'type': 'vwap_history',
                        'symbol': symbol,
                        'data': history,
                        'timestamp': datetime.utcnow().isoformat()
                    }, websocket)
                    logger.info(f"Sent {len(history)} historical VWAP points for {symbol}")
            
            elif action == 'unsubscribe':
                channel = data.get('channel')
                if channel in ['price', 'orderbook', 'arbitrage']:
                    subscribed_channels.discard(channel)
                    await manager.send_personal({
                        'type': 'unsubscribed',
                        'channel': channel
                    }, websocket)
            
            elif action == 'ping':
                await manager.send_personal({'type': 'pong'}, websocket)
    
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)
    finally:
        # Clean up
        if 'update_task' in locals():
            update_task.cancel()
        await redis_client.close()

# Startup/shutdown events
async def start_live_feed():
    """Start live feed system on application startup"""
    logger.info("Starting iNEWS live feed system...")
    
    # Start Redis listener
    await redis_listener.connect()
    asyncio.create_task(redis_listener.listen())
    
    # Start background worker
    asyncio.create_task(live_feed_worker.start())
    
    logger.info("✅ iNEWS live feed system started")

async def stop_live_feed():
    """Stop live feed system on application shutdown"""
    logger.info("Stopping iNEWS live feed system...")
    
    await live_feed_worker.stop()
    await redis_listener.stop()
    
    logger.info("✅ iNEWS live feed system stopped")
