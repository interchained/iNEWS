#!/usr/bin/env python3
"""
iNEWS Aggregation Worker - Standalone Background Process
Runs independently from main app to prevent OOM crashes
Polls exchanges and populates Redis cache every 66 seconds
"""
import asyncio
import json
import os
import redis.asyncio as aioredis
import logging
from datetime import datetime
from news.aggregator import MultiExchangeAggregator, WORKING_EXCHANGES
from news.itc_aggregator import ITCAggregator
from news.custom_exchange_aggregator import CustomExchangeAggregator

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Configuration
REDIS_HOST = "localhost"
REDIS_PORT = 6379
REDIS_DB = int(os.getenv("REDIS_DB", "8"))

# Polling intervals (conservative to avoid OOM)
PRICE_POLL_INTERVAL = 66  # 66 seconds
ORDERBOOK_POLL_INTERVAL = 66  # 66 seconds
ARBITRAGE_POLL_INTERVAL = 66  # 66 seconds

# Tracked coins (Top 50 by market cap & liquidity)
TRACKED_COINS = [
    # Top 10
    'BTC/USDT',   # Bitcoin
    'ETH/USDT',   # Ethereum
    'BNB/USDT',   # BNB
    'SOL/USDT',   # Solana
    'XRP/USDT',   # Ripple
    'ADA/USDT',   # Cardano
    'DOGE/USDT',  # Dogecoin
    'TRX/USDT',   # TRON
    'LINK/USDT',  # Chainlink
    'MATIC/USDT', # Polygon
    # 11-20
    'AVAX/USDT',  # Avalanche
    'DOT/USDT',   # Polkadot
    'SHIB/USDT',  # Shiba Inu
    'LTC/USDT',   # Litecoin
    'UNI/USDT',   # Uniswap
    'ATOM/USDT',  # Cosmos
    'XLM/USDT',   # Stellar
    'ETC/USDT',   # Ethereum Classic
    'FIL/USDT',   # Filecoin
    'NEAR/USDT',  # NEAR Protocol
    # 21-30
    'APT/USDT',   # Aptos
    'ARB/USDT',   # Arbitrum
    'OP/USDT',    # Optimism
    'HBAR/USDT',  # Hedera
    'VET/USDT',   # VeChain
    'GRT/USDT',   # The Graph
    'ALGO/USDT',  # Algorand
    'SAND/USDT',  # The Sandbox
    'MANA/USDT',  # Decentraland
    'AXS/USDT',   # Axie Infinity
    # 31-40
    'AAVE/USDT',  # Aave
    'XTZ/USDT',   # Tezos
    'EGLD/USDT',  # MultiversX
    'EOS/USDT',   # EOS
    'ICP/USDT',   # Internet Computer
    'FTM/USDT',   # Fantom
    'THETA/USDT', # Theta Network
    'XMR/USDT',   # Monero
    'FLOW/USDT',  # Flow
    'ZEC/USDT',   # Zcash
    # 41-50
    'CAKE/USDT',  # PancakeSwap
    'ENJ/USDT',   # Enjin Coin
    'CHZ/USDT',   # Chiliz
    'RUNE/USDT',  # THORChain
    'ZIL/USDT',   # Zilliqa
    'BAT/USDT',   # Basic Attention Token
    'COMP/USDT',  # Compound
    'SNX/USDT',   # Synthetix
    'MKR/USDT',   # Maker
    'CRV/USDT',   # Curve DAO Token
    # Interchained Ecosystem (51)
    'ITC/USDT',   # Interchained
]

# Redis pub/sub channels
CHANNEL_PRICE_UPDATE = "iNEWS:live:price"
CHANNEL_ORDERBOOK_UPDATE = "iNEWS:live:orderbook"
CHANNEL_ARBITRAGE_UPDATE = "iNEWS:live:arbitrage"


class AggregationWorker:
    """Standalone worker for exchange data aggregation"""
    
    def __init__(self):
        self.redis = None
        self.aggregator = MultiExchangeAggregator(WORKING_EXCHANGES)
        self.itc_aggregator = ITCAggregator()
        self.custom_aggregator = CustomExchangeAggregator()
        self.running = False
        self.cycle_count = 0
    
    async def connect_redis(self):
        """Connect to Redis"""
        try:
            self.redis = await aioredis.from_url(
                f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
                decode_responses=True
            )
            logger.info("✅ Redis connected")
        except Exception as e:
            logger.error(f"❌ Redis connection failed: {e}")
            raise
    
    async def disconnect_redis(self):
        """Disconnect from Redis"""
        if self.redis:
            await self.redis.close()
            logger.info("Redis disconnected")
    
    async def poll_prices(self):
        """Poll prices and store in Redis"""
        logger.info(f"📊 Starting price poll cycle #{self.cycle_count}...")
        start_time = datetime.now()
        
        for symbol in TRACKED_COINS:
            try:
                # Special handling for ITC/USDT (9 custom sources)
                if symbol == 'ITC/USDT':
                    logger.info(f"  Fetching ITC/WITC from 9 custom sources...")
                    itc_data = await self.itc_aggregator.aggregate_itc_vwap()
                    
                    # Map source names to exchange IDs for exchange explorer
                    source_to_exchange = {
                        'bitstorage.finance': 'bitstorage',
                        'Dex-Trade': 'dex-trade',
                        'Vindax': 'vindax',
                        'GameXchange': 'gamexchange',
                        'Exbitron': 'exbitron',
                        'indoex': 'indoex',
                        'BitGoGet': 'bitgoget',
                        'PancakeSwap': 'pancakeswap'
                    }
                    
                    # ITC native source names
                    itc_source_names = {'bitstorage.finance', 'Dex-Trade', 'Vindax', 'GameXchange'}
                    
                    # WITC wrapped source names
                    witc_source_names = {'Exbitron', 'indoex', 'BitGoGet', 'PancakeSwap'}
                    
                    # Build exchange_data arrays from sources
                    itc_exchange_data = []
                    witc_exchange_data = []
                    
                    for source_name, source_data in itc_data.get('sources', {}).items():
                        exchange_id = source_to_exchange.get(source_name, source_name.lower())
                        exchange_entry = {
                            'exchange': exchange_id,
                            'last': source_data['price'],
                            'bid': 0.0,
                            'ask': 0.0,
                            'volume': source_data['volume']
                        }
                        
                        if source_name in itc_source_names:
                            itc_exchange_data.append(exchange_entry)
                        elif source_name in witc_source_names:
                            witc_exchange_data.append(exchange_entry)
                    
                    # Create ITC ticker (native coin) with exchange_data
                    itc_ticker = {
                        'vwap': itc_data['itc']['vwap'],
                        'source_count': itc_data['itc']['source_count'],
                        'exchanges_count': itc_data['itc']['source_count'],
                        'volume_24h': itc_data['itc']['volume_24h'],
                        'total_volume': itc_data['itc']['volume_24h'],
                        'high_24h': itc_data['itc']['high_24h'],
                        'low_24h': itc_data['itc']['low_24h'],
                        'change_24h': itc_data['itc']['change_24h'],
                        'exchange_data': itc_exchange_data  # Add exchange-level data for explorer
                    }
                    
                    # Create WITC ticker (wrapped coin) with exchange_data
                    witc_ticker = {
                        'vwap': itc_data['witc']['vwap'],
                        'source_count': itc_data['witc']['source_count'],
                        'exchanges_count': itc_data['witc']['source_count'],
                        'volume_24h': itc_data['witc']['volume_24h'],
                        'total_volume': itc_data['witc']['volume_24h'],
                        'high_24h': itc_data['witc']['high_24h'],
                        'low_24h': itc_data['witc']['low_24h'],
                        'change_24h': itc_data['witc']['change_24h'],
                        'exchange_data': witc_exchange_data  # Add exchange-level data for explorer
                    }
                    
                    # Store ITC ticker in Redis
                    await self.redis.setex(  # type: ignore
                        f"iNEWS:ticker:itc_usdt",
                        300,
                        json.dumps(itc_ticker)
                    )
                    
                    # Store WITC ticker in Redis
                    await self.redis.setex(  # type: ignore
                        f"iNEWS:ticker:witc_usdt",
                        300,
                        json.dumps(witc_ticker)
                    )
                    
                    # Store COMBINED data for comparison page (full aggregator response)
                    combined_data = {
                        'vwap': itc_data['vwap'],
                        'source_count': itc_data['source_count'],
                        'exchanges_count': itc_data['source_count'],
                        'volume_24h': itc_data['volume_24h'],
                        'high_24h': itc_data['high_24h'],
                        'low_24h': itc_data['low_24h'],
                        'change_24h': itc_data['change_24h'],
                        'sources': itc_data['sources'],
                        'itc': itc_data['itc'],  # Native ITC data
                        'witc': itc_data['witc']  # Wrapped WITC data
                    }
                    await self.redis.setex(  # type: ignore
                        f"iNEWS:ticker:itc_combined",
                        300,
                        json.dumps(combined_data)
                    )
                    
                    # Store ITC historical VWAP
                    timestamp = datetime.utcnow().timestamp()
                    if itc_ticker['vwap'] > 0:
                        member = json.dumps({'time': int(timestamp), 'value': float(itc_ticker['vwap'])})
                        await self.redis.zadd(  # type: ignore
                            "iNEWS:vwap_history:itc_usdt",
                            {member: timestamp}
                        )
                    
                    # Store WITC historical VWAP
                    if witc_ticker['vwap'] > 0:
                        member = json.dumps({'time': int(timestamp), 'value': float(witc_ticker['vwap'])})
                        await self.redis.zadd(  # type: ignore
                            "iNEWS:vwap_history:witc_usdt",
                            {member: timestamp}
                        )
                    
                    # Publish ITC to WebSocket
                    await self.redis.publish(  # type: ignore
                        CHANNEL_PRICE_UPDATE,
                        json.dumps({
                            'type': 'price_update',
                            'symbol': 'ITC/USDT',
                            'data': itc_ticker,
                            'timestamp': datetime.utcnow().isoformat()
                        })
                    )
                    
                    # Publish WITC to WebSocket
                    await self.redis.publish(  # type: ignore
                        CHANNEL_PRICE_UPDATE,
                        json.dumps({
                            'type': 'price_update',
                            'symbol': 'WITC/USDT',
                            'data': witc_ticker,
                            'timestamp': datetime.utcnow().isoformat()
                        })
                    )
                    
                    logger.info(f"  ✅ ITC/USDT: VWAP ${itc_ticker['vwap']:,.2f} from {itc_ticker['source_count']} sources")
                    logger.info(f"  ✅ WITC/USDT: VWAP ${witc_ticker['vwap']:,.2f} from {witc_ticker['source_count']} sources")
                    
                    # Skip the rest of the loop since we handled both coins
                    continue
                    
                else:
                    # Regular exchange aggregation for other coins
                    logger.info(f"  Fetching {symbol} ticker from {len(WORKING_EXCHANGES)} exchanges...")
                    ticker = await self.aggregator.get_combined_ticker(symbol, redis_client=self.redis)
                    
                    # SPECIAL: For BTC/USDT, also fetch from 6 custom exchanges
                    if symbol == 'BTC/USDT':
                        custom_tickers = await self.custom_aggregator.fetch_all_btc_tickers()
                        if custom_tickers:
                            # Add custom exchange data to the ticker's exchange_data array
                            if 'exchange_data' not in ticker:
                                ticker['exchange_data'] = []
                            
                            for custom_ticker in custom_tickers:
                                ticker['exchange_data'].append({
                                    'exchange': custom_ticker['exchange'],
                                    'last': custom_ticker['last'],
                                    'bid': custom_ticker['bid'],
                                    'ask': custom_ticker['ask'],
                                    'volume': custom_ticker['volume']
                                })
                            
                            # Recalculate VWAP with custom exchanges included
                            total_volume = 0
                            weighted_sum = 0
                            all_prices = []
                            
                            for ex_data in ticker['exchange_data']:
                                price = ex_data.get('last', 0) or 0
                                volume = ex_data.get('volume', 0) or 0
                                if price > 0 and volume > 0:
                                    weighted_sum += price * volume
                                    total_volume += volume
                                    all_prices.append(price)
                            
                            if total_volume > 0:
                                ticker['vwap'] = weighted_sum / total_volume
                            
                            # Update exchange count
                            ticker['exchanges_count'] = len(ticker['exchange_data'])
                            ticker['total_volume'] = total_volume
                            
                            logger.info(f"  📈 Added {len(custom_tickers)} custom exchanges to BTC/USDT (now {ticker['exchanges_count']} total)")

                
                # Store in Redis with 300s TTL (5 minutes for safety)
                coin_key = symbol.replace('/', '_').lower()
                await self.redis.setex(  # type: ignore
                    f"iNEWS:ticker:{coin_key}",
                    300,  # 300 second TTL (5 minutes)
                    json.dumps(ticker)
                )
                
                # Store historical VWAP in sorted set (permanent storage for indexing network)
                timestamp = datetime.utcnow().timestamp()
                vwap = ticker.get('vwap', 0)
                if vwap > 0:
                    history_key = f"iNEWS:vwap_history:{coin_key}"
                    # Add new VWAP snapshot (timestamp as score, JSON blob as unique member)
                    member = json.dumps({'time': int(timestamp), 'value': float(vwap)})
                    await self.redis.zadd(  # type: ignore
                        history_key,
                        {member: timestamp}
                    )
                    # PERMANENT STORAGE: No trimming - keep all historical data forever
                    # seven_days_ago = timestamp - 604800
                    # await self.redis.zremrangebyscore(
                    #     history_key,
                    #     '-inf',
                    #     seven_days_ago
                    # )
                
                # Publish to WebSocket channel
                await self.redis.publish(  # type: ignore
                    CHANNEL_PRICE_UPDATE,
                    json.dumps({
                        'type': 'price_update',
                        'symbol': symbol,
                        'data': ticker,
                        'timestamp': datetime.utcnow().isoformat()
                    })
                )
                
                source_info = f"{ticker.get('source_count', 0)} sources" if symbol == 'ITC/USDT' else f"{ticker.get('exchanges_count', 0)} exchanges"
                logger.info(f"  ✅ {symbol}: VWAP ${ticker.get('vwap', 0):,.2f} from {source_info}")
                
            except Exception as e:
                logger.error(f"  ❌ Error fetching {symbol}: {e}")
        
        elapsed = (datetime.now() - start_time).total_seconds()
        logger.info(f"📊 Price poll completed in {elapsed:.2f}s")
    
    async def fetch_orderbook_for_coin(self, symbol: str) -> dict:
        """Fetch orderbook for a single coin from all 65 exchanges (or custom sources for ITC/WITC)"""
        # For ITC and WITC, use the ITCAggregator
        if symbol in ['ITC/USDT', 'WITC/USDT']:
            try:
                result = await self.itc_aggregator.aggregate_itc_orderbook()
                return result  # type: ignore
            except Exception as e:
                logger.error(f"  ❌ ITC orderbook aggregation failed: {e}")
                return None
        
        # For other coins, use all exchanges
        all_exchange_ids = self.aggregator.exchanges
        
        # Fetch orderbooks with timeout (pass exchange IDs, not objects)
        tasks = [self.aggregator.fetch_order_book(ex_id, symbol, limit=20) for ex_id in all_exchange_ids]
        
        try:
            # 60-second timeout for all orderbook fetches (65 exchanges * 5s each)
            results = await asyncio.wait_for(
                asyncio.gather(*tasks, return_exceptions=True),
                timeout=60.0
            )
        except asyncio.TimeoutError:
            logger.warning(f"  ⏱️  {symbol} orderbook fetch timed out after 60s")
            return None  # type: ignore
        
        # Build combined orderbook
        from news.aggregator import CombinedOrderBook
        combined = CombinedOrderBook()
        
        for result in results:
            if result and isinstance(result, dict):
                combined.add_order_book(
                    result['exchange'],
                    result['bids'],
                    result['asks']
                )
        
        combined.sort_and_aggregate()
        return combined.to_dict()
    
    async def poll_orderbooks(self):
        """Poll order books from all 65 exchanges"""
        logger.info(f"📖 Starting orderbook poll cycle #{self.cycle_count} ({len(WORKING_EXCHANGES)} exchanges)...")
        start_time = datetime.now()
        
        for symbol in TRACKED_COINS:
            try:
                book_dict = await self.fetch_orderbook_for_coin(symbol)
                
                if not book_dict:
                    continue
                
                # Store in Redis
                coin_key = symbol.replace('/', '_').lower()
                await self.redis.setex(  # type: ignore
                    f"iNEWS:orderbook:{coin_key}",
                    120,  # 120 second TTL
                    json.dumps(book_dict)
                )
                
                # Publish to WebSocket channel
                await self.redis.publish(  # type: ignore
                    CHANNEL_ORDERBOOK_UPDATE,
                    json.dumps({
                        'type': 'orderbook_update',
                        'symbol': symbol,
                        'data': book_dict,
                        'timestamp': datetime.utcnow().isoformat()
                    })
                )
                
                spread = book_dict.get('spread', 0) or 0  # Handle None
                logger.info(f"  ✅ {symbol}: {book_dict['exchanges_count']} exchanges, spread ${spread:.2f}")
                
            except Exception as e:
                logger.error(f"  ❌ Error fetching {symbol} orderbook: {e}")
        
        elapsed = (datetime.now() - start_time).total_seconds()
        logger.info(f"📖 Orderbook poll completed in {elapsed:.2f}s")
    
    async def poll_arbitrage(self):
        """Poll arbitrage opportunities and store in Redis"""
        logger.info(f"💰 Starting arbitrage poll cycle #{self.cycle_count}...")
        start_time = datetime.now()
        
        for symbol in TRACKED_COINS:
            try:
                logger.info(f"  Analyzing {symbol} arbitrage...")
                opportunities = await self.aggregator.get_arbitrage_opportunities(symbol)
                
                # Store in Redis
                coin_key = symbol.replace('/', '_').lower()
                await self.redis.setex(  # type: ignore
                    f"iNEWS:arbitrage:{coin_key}",
                    120,  # 120 second TTL
                    json.dumps(opportunities)
                )
                
                # Publish to WebSocket channel
                await self.redis.publish(  # type: ignore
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
                
                logger.info(f"  ✅ {symbol}: {len(opportunities)} opportunities, best profit: {opportunities[0]['profit_percent']:.2f}%" if opportunities else "  ✅ No arbitrage opportunities")
                
            except Exception as e:
                logger.error(f"  ❌ Error analyzing {symbol} arbitrage: {e}")
        
        elapsed = (datetime.now() - start_time).total_seconds()
        logger.info(f"💰 Arbitrage poll completed in {elapsed:.2f}s")
    
    async def run_cycle(self):
        """Run one complete aggregation cycle"""
        self.cycle_count += 1
        cycle_start = datetime.now()
        
        logger.info(f"\n{'='*80}")
        logger.info(f"🚀 Starting Aggregation Cycle #{self.cycle_count}")
        logger.info(f"{'='*80}")
        
        try:
            # Run all polls in PARALLEL:
            # - Price: all 65 exchanges
            # - Orderbook: all 65 exchanges (with 5s timeout per exchange)
            # - Arbitrage: all exchanges (uses cached ticker data)
            await asyncio.gather(
                self.poll_prices(),
                self.poll_orderbooks(),
                self.poll_arbitrage()
            )
            
            cycle_elapsed = (datetime.now() - cycle_start).total_seconds()
            logger.info(f"\n✅ Cycle #{self.cycle_count} completed in {cycle_elapsed:.2f}s")
            logger.info(f"{'='*80}\n")
            
        except Exception as e:
            logger.error(f"❌ Error in cycle #{self.cycle_count}: {e}")
    
    async def start(self):
        """Start the aggregation worker"""
        logger.info("🚀 iNEWS Aggregation Worker Starting...")
        logger.info(f"   Exchanges: {len(WORKING_EXCHANGES)}")
        logger.info(f"   Tracked Coins: {TRACKED_COINS}")
        logger.info(f"   Poll Interval: {PRICE_POLL_INTERVAL}s")
        
        await self.connect_redis()
        self.running = True
        
        # Run initial cycle immediately
        await self.run_cycle()
        
        # Then poll every 66 seconds
        while self.running:
            try:
                await asyncio.sleep(PRICE_POLL_INTERVAL)
                await self.run_cycle()
                
            except KeyboardInterrupt:
                logger.info("⚠️  Keyboard interrupt received, shutting down...")
                break
            except Exception as e:
                logger.error(f"❌ Unexpected error in main loop: {e}")
                await asyncio.sleep(5)  # Brief pause before retry
        
        await self.disconnect_redis()
        logger.info("👋 Aggregation worker stopped")


async def main():
    """Main entry point"""
    worker = AggregationWorker()
    try:
        await worker.start()
    except KeyboardInterrupt:
        logger.info("Shutdown requested")
    except Exception as e:
        logger.error(f"Fatal error: {e}")
        raise


if __name__ == "__main__":
    asyncio.run(main())
