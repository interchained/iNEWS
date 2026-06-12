"""
LEGENDARY Multi-Exchange Aggregator for iNEWS
Real-time order book combining, depth chart aggregation, true VWAP calculation
This is the REAL market intelligence - not fluff!
"""
import ccxt
import asyncio
from typing import Dict, List, Optional, Tuple
from decimal import Decimal
import logging
from datetime import datetime
import statistics

logger = logging.getLogger(__name__)

# All 65 working exchanges (bitbns removed - tainted data, bitteam removed - fake 112k BTC orders)
WORKING_EXCHANGES = [
    'arkham', 'ascendex', 'bequant', 'bigone', 'binanceus', 'bingx', 
    'bitfinex', 'bitflyer', 'bitget', 'bithumb', 'bitmart', 
    'bitmex', 'bitopro', 'bitrue', 'bitso', 'bitstamp', # 'bitteam',  # REMOVED: Fake orders clogging book
    'blockchaincom', 'btcmarkets', 'btcturk', 'cex', 'coinbase', 
    'coinbaseadvanced', 'coinbaseexchange', 'coincatch', 'coinex', 
    'coinmetro', 'coinsph', 'cryptocom', 'cryptomus', 'delta', 
    'deribit', 'digifinex', 'exmo', 'fmfwio', 'foxbit', 'gate', 
    'gateio', 'gemini', 'hashkey', 'hitbtc', 'hollaex', 
    'independentreserve', 'indodax', 'kraken', 'kucoin', 'latoken', 
    'lbank', 'luno', 'mexc', 'myokx', 'ndax', 'novadax', 'oceanex', 
    'okx', 'okxus', 'p2b', 'phemex', 'poloniex', 'probit', 'toobit', 
    'upbit', 'whitebit', 'xt', 'yobit', 'zonda'
]

# Priority exchanges for faster aggregation (top liquidity) - START SMALL TO AVOID OOM
PRIORITY_EXCHANGES = [
    'binanceus', 'coinbase', 'kraken', 'bitfinex', 'bitstamp'
]

class OrderBookLevel:
    """Single price level in order book"""
    def __init__(self, price: float, amount: float, exchange: str):
        self.price = Decimal(str(price))
        self.amount = Decimal(str(amount))
        self.exchange = exchange
        self.total = self.price * self.amount

class CombinedOrderBook:
    """
    Combined order book aggregating bids/asks from multiple exchanges
    This is LEGENDARY - real market depth across all exchanges!
    """
    def __init__(self):
        self.bids: List[OrderBookLevel] = []
        self.asks: List[OrderBookLevel] = []
        self.exchanges_count = 0
        self.total_bid_volume = Decimal('0')
        self.total_ask_volume = Decimal('0')
        self.timestamp = datetime.utcnow()

    def add_order_book(self, exchange: str, bids: List[List], asks: List[List]):
        """Add order book from a single exchange"""
        # Add bids
        for bid in bids:
            if len(bid) >= 2:
                price, amount = float(bid[0]), float(bid[1])
                level = OrderBookLevel(price, amount, exchange)
                self.bids.append(level)
                self.total_bid_volume += level.amount

        # Add asks
        for ask in asks:
            if len(ask) >= 2:
                price, amount = float(ask[0]), float(ask[1])
                level = OrderBookLevel(price, amount, exchange)
                self.asks.append(level)
                self.total_ask_volume += level.amount

        self.exchanges_count += 1

    def sort_and_aggregate(self):
        """Sort bids (high to low) and asks (low to high), aggregate same prices"""
        # Sort bids descending (highest price first)
        self.bids.sort(key=lambda x: x.price, reverse=True)

        # Sort asks ascending (lowest price first)
        self.asks.sort(key=lambda x: x.price)

    def get_best_bid(self) -> Optional[OrderBookLevel]:
        """Get highest bid across all exchanges"""
        return self.bids[0] if self.bids else None

    def get_best_ask(self) -> Optional[OrderBookLevel]:
        """Get lowest ask across all exchanges"""
        return self.asks[0] if self.asks else None

    def get_spread(self) -> Optional[Decimal]:
        """Get spread between best bid and best ask"""
        best_bid = self.get_best_bid()
        best_ask = self.get_best_ask()
        if best_bid and best_ask:
            return best_ask.price - best_bid.price
        return None

    def get_mid_price(self) -> Optional[float]:
        """Get mid price (average of best bid and ask)"""
        best_bid = self.get_best_bid()
        best_ask = self.get_best_ask()
        if best_bid and best_ask:
            return float((best_bid.price + best_ask.price) / 2)
        return None

    def to_dict(self) -> Dict:
        """Convert to dict for JSON serialization"""
        best_bid = self.get_best_bid()
        best_ask = self.get_best_ask()

        return {
            'timestamp': self.timestamp.isoformat(),
            'exchanges_count': self.exchanges_count,
            'total_bid_volume': float(self.total_bid_volume),
            'total_ask_volume': float(self.total_ask_volume),
            'best_bid': {
                'price': float(best_bid.price),
                'amount': float(best_bid.amount),
                'exchange': best_bid.exchange,
                'total': float(best_bid.total)
            } if best_bid else None,
            'best_ask': {
                'price': float(best_ask.price),
                'amount': float(best_ask.amount),
                'exchange': best_ask.exchange,
                'total': float(best_ask.total)
            } if best_ask else None,
            'spread': float(self.get_spread()) if self.get_spread() else None,
            'mid_price': float(self.get_mid_price()) if self.get_mid_price() else None,
            'bids_top_10': [
                {
                    'price': float(b.price),
                    'amount': float(b.amount),
                    'exchange': b.exchange,
                    'total': float(b.total)
                } for b in self.bids[:100]
            ],
            'asks_top_10': [
                {
                    'price': float(a.price),
                    'amount': float(a.amount),
                    'exchange': a.exchange,
                    'total': float(a.total)
                } for a in self.asks[:100]
            ]
        }

class MultiExchangeAggregator:
    """
    Fetch and aggregate data from multiple exchanges in parallel
    REAL market intelligence!
    """

    def __init__(self, exchanges: Optional[List[str]] = None):
        """
        Initialize aggregator

        Args:
            exchanges: List of exchange IDs to use (default: all working exchanges)
        """
        self.exchanges = exchanges or WORKING_EXCHANGES
        self.exchange_clients = {}
        self.redis = None

    async def get_active_exchanges(self) -> List[str]:
        """
        Get list of active exchanges (filtering out admin-excluded ones)
        Checks Redis for excluded exchanges and returns filtered list
        """
        try:
            if not self.redis:
                import redis.asyncio as aioredis
                from config import settings
                redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
                self.redis = await aioredis.from_url(
                    redis_url,
                    decode_responses=True
                )

            # Get excluded exchanges from Redis
            excluded = await self.redis.smembers("iNEWS:config:excluded_exchanges")
            excluded_set = set(excluded) if excluded else set()

            # Filter out excluded exchanges
            active = [ex for ex in self.exchanges if ex not in excluded_set]
            return active
        except Exception as e:
            logger.warning(f"Failed to check excluded exchanges: {e}, using all configured")
            return self.exchanges

    def _get_exchange_client(self, exchange_id: str):
        """Get or create exchange client"""
        if exchange_id not in self.exchange_clients:
            try:
                exchange_class = getattr(ccxt, exchange_id)
                self.exchange_clients[exchange_id] = exchange_class({
                    'enableRateLimit': True,
                    'timeout': 5000
                })
            except Exception as e:
                logger.error(f"Failed to initialize {exchange_id}: {e}")
                return None
        return self.exchange_clients[exchange_id]

    async def fetch_ticker(self, exchange_id: str, symbol: str) -> Optional[Dict]:
        """Fetch ticker from single exchange"""
        try:
            exchange = self._get_exchange_client(exchange_id)
            if not exchange:
                return None

            # Run in thread pool since CCXT is sync
            ticker = await asyncio.to_thread(exchange.fetch_ticker, symbol)

            return {
                'exchange': exchange_id,
                'symbol': symbol,
                'last': ticker.get('last'),
                'bid': ticker.get('bid'),
                'ask': ticker.get('ask'),
                'volume': ticker.get('baseVolume'),
                'quote_volume': ticker.get('quoteVolume'),
                'timestamp': ticker.get('timestamp')
            }
        except Exception as e:
            logger.debug(f"{exchange_id} ticker error for {symbol}: {str(e)[:50]}")
            return None

    async def fetch_order_book(self, exchange_id: str, symbol: str, limit: int = 20) -> Optional[Dict]:
        """Fetch order book from single exchange"""
        try:
            exchange = self._get_exchange_client(exchange_id)
            if not exchange:
                return None

            # Run in thread pool with 5-second timeout per exchange
            book = await asyncio.wait_for(
                asyncio.to_thread(exchange.fetch_order_book, symbol, limit),
                timeout=5.0
            )

            return {
                'exchange': exchange_id,
                'symbol': symbol,
                'bids': book.get('bids', []),
                'asks': book.get('asks', []),
                'timestamp': book.get('timestamp')
            }
        except asyncio.TimeoutError:
            logger.debug(f"{exchange_id} order book timeout for {symbol}")
            return None
        except Exception as e:
            logger.debug(f"{exchange_id} order book error for {symbol}: {str(e)[:50]}")
            return None

    async def get_combined_ticker(self, symbol: str = 'BTC/USDT', redis_client=None) -> Dict:
        """
        Get aggregated ticker data from all exchanges
        Calculate true VWAP, median, min, max prices, and 24h change
        """
        active_exchanges = await self.get_active_exchanges()
        tasks = [self.fetch_ticker(ex, symbol) for ex in active_exchanges]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Filter successful results
        tickers = [r for r in results if r and isinstance(r, dict)]

        if not tickers:
            return {'error': 'No ticker data available'}

        # Outlier filter: reject exchange prices >10x or <0.1x the median
        # Protects VWAP from garbage values (e.g. DOGE reported as $65k due to stale ccxt parsing)
        if len(tickers) >= 3:
            _raw = [t['last'] for t in tickers if t.get('last') and t['last'] > 0]
            if _raw:
                import statistics as _stats
                _med = _stats.median(_raw)
                if _med > 0:
                    tickers = [t for t in tickers if t.get('last') and 0.1 * _med <= t['last'] <= 10 * _med]

        # Calculate aggregated metrics
        prices = [t['last'] for t in tickers if t.get('last')]
        volumes = [t['volume'] for t in tickers if t.get('volume')]

        # Calculate quote volumes - use quoteVolume if available, otherwise calculate from price * volume
        quote_volumes = []
        for t in tickers:
            if t.get('quote_volume') and t['quote_volume'] > 0:
                quote_volumes.append(t['quote_volume'])
            elif t.get('volume') and t.get('last') and t['volume'] > 0 and t['last'] > 0:
                # Fallback: calculate quote volume from baseVolume * price
                quote_volumes.append(t['volume'] * t['last'])

        # VWAP calculation (Volume Weighted Average Price)
        vwap = None
        if prices and volumes:
            total_volume = sum(volumes)
            if total_volume > 0:
                vwap = sum(p * v for p, v in zip(prices, volumes)) / total_volume

        # Calculate 24h change from historical data (or earliest available)
        change_24h = 0.0
        if redis_client and vwap:
            try:
                coin_key = symbol.replace('/', '_').lower()
                history_key = f"iNEWS:vwap_history:{coin_key}"

                # Get VWAP from 24 hours ago (86400 seconds)
                now = datetime.utcnow().timestamp()
                day_ago = now - 86400

                # Get historical points from ~24 hours ago (within 1 hour window)
                historical = await redis_client.zrangebyscore(
                    history_key,
                    day_ago - 1800,  # 30 min before
                    day_ago + 1800,  # 30 min after
                    withscores=True
                )

                # If no 24h data, fall back to earliest available data
                if not historical:
                    historical = await redis_client.zrange(
                        history_key,
                        0,
                        0,  # Get first (oldest) point
                        withscores=True
                    )

                if historical:
                    # Parse the closest point
                    import json
                    data = json.loads(historical[0][0])
                    old_vwap = data.get('value', 0)
                    if old_vwap > 0:
                        change_24h = ((vwap - old_vwap) / old_vwap) * 100
            except Exception as e:
                logger.debug(f"Could not calculate 24h change for {symbol}: {e}")

        return {
            'symbol': symbol,
            'exchanges_count': len(tickers),
            'vwap': vwap,
            'median_price': statistics.median(prices) if prices else None,
            'mean_price': statistics.mean(prices) if prices else None,
            'min_price': min(prices) if prices else None,
            'max_price': max(prices) if prices else None,
            'price_std_dev': statistics.stdev(prices) if len(prices) > 1 else 0,
            'total_volume': sum(volumes) if volumes else 0,
            'total_quote_volume': sum(quote_volumes) if quote_volumes else 0,
            'exchange_data': tickers,
            'timestamp': datetime.utcnow().isoformat(),
            # Frontend-compatible field names
            'change_24h': change_24h,
            # Calculate volume_24h in USD: base_volume * VWAP (most reliable method)
            'volume_24h': (sum(volumes) * vwap) if (volumes and vwap) else (sum(quote_volumes) if quote_volumes else 0),
            'high_24h': max(prices) if prices else 0,
            'low_24h': min(prices) if prices else 0,
            'source_count': len(tickers)
        }

    async def get_combined_order_book(self, symbol: str = 'BTC/USDT', limit: int = 20) -> CombinedOrderBook:
        """
        LEGENDARY: Get combined order book from all exchanges
        This creates the ultimate market depth view!
        """
        # Use active (non-excluded) exchanges
        active_exchanges = await self.get_active_exchanges()
        tasks = [self.fetch_order_book(ex, symbol, limit) for ex in active_exchanges]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        combined = CombinedOrderBook()

        # Add exchange books
        for result in results:
            if result and isinstance(result, dict):
                combined.add_order_book(
                    result['exchange'],
                    result['bids'],
                    result['asks']
                )

        # Sort and aggregate
        combined.sort_and_aggregate()

        return combined

    async def get_arbitrage_opportunities(self, symbol: str = 'BTC/USDT') -> List[Dict]:
        """
        Find arbitrage opportunities (price differences across exchanges)
        """
        ticker_data = await self.get_combined_ticker(symbol)

        if 'exchange_data' not in ticker_data:
            return []

        exchanges = ticker_data['exchange_data']
        opportunities = []

        # Find buy low, sell high opportunities
        for i, buy_ex in enumerate(exchanges):
            for sell_ex in exchanges[i+1:]:
                buy_price = buy_ex.get('ask')
                sell_price = sell_ex.get('bid')

                if buy_price and sell_price and sell_price > buy_price:
                    profit_percent = ((sell_price - buy_price) / buy_price) * 100

                    if profit_percent > 0.1:  # Only show opportunities > 0.1%
                        opportunities.append({
                            'buy_exchange': buy_ex['exchange'],
                            'sell_exchange': sell_ex['exchange'],
                            'buy_price': buy_price,
                            'sell_price': sell_price,
                            'profit_usd': sell_price - buy_price,
                            'profit_percent': profit_percent
                        })

        # Sort by profit percentage
        opportunities.sort(key=lambda x: x['profit_percent'], reverse=True)

        return opportunities[:10]  # Top 10 opportunities

# Convenience functions

async def get_btc_vwap() -> float:
    """Get BTC/USDT true VWAP across all exchanges"""
    aggregator = MultiExchangeAggregator()
    data = await aggregator.get_combined_ticker('BTC/USDT')
    return data.get('vwap', 0)

async def get_combined_book(symbol: str = 'BTC/USDT') -> Dict:
    """Get combined order book as dict"""
    aggregator = MultiExchangeAggregator()
    book = await aggregator.get_combined_order_book(symbol)
    return book.to_dict()

async def get_top_3_coins() -> Dict[str, Dict]:
    """
    Get aggregated data for BTC, ETH, BNB FROM REDIS CACHE
    THIS IS A CACHE-ONLY FUNCTION - Never hits exchanges directly
    """
    import redis.asyncio as aioredis
    import json
    from config import settings

    redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
    redis = await aioredis.from_url(redis_url, decode_responses=True)

    try:
        # Read from cache (worker populates this)
        btc_cached = await redis.get("iNEWS:ticker:btc_usdt")
        eth_cached = await redis.get("iNEWS:ticker:eth_usdt")
        bnb_cached = await redis.get("iNEWS:ticker:bnb_usdt")

        # Parse cached data
        result = {}

        if btc_cached:
            result['BTC'] = json.loads(btc_cached)
            result['BTC']['cached'] = True

        if eth_cached:
            result['ETH'] = json.loads(eth_cached)
            result['ETH']['cached'] = True

        if bnb_cached:
            result['BNB'] = json.loads(bnb_cached)
            result['BNB']['cached'] = True

        return result

    finally:
        await redis.close()
