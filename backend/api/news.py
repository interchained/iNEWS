"""
iNEWS FastAPI Routes
Public and Private APIs with rate limiting
CACHE-FIRST ARCHITECTURE: Read from Redis, fallback to live aggregation
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import JSONResponse
from typing import Optional, Dict, List
import time
import logging
import json
from datetime import datetime
import redis.asyncio as aioredis

from news.aggregator import MultiExchangeAggregator, get_top_3_coins
from news.database import NewsRedis
from config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/news", tags=["iNEWS"])

redis_client: Optional[aioredis.Redis] = None

async def get_redis():
    """Get Redis client for cache reads"""
    global redis_client
    if not redis_client:
        redis_url = f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/{settings.REDIS_DB}"
        redis_client = await aioredis.from_url(
            redis_url,
            decode_responses=True
        )
    return redis_client

# Rate limiting storage (in-memory for now, can move to Redis)
rate_limit_store = {}

# Rate limits (requests per minute)
RATE_LIMITS = {
    "free": 10,        # 10 requests/minute for free users
    "premium": 100,    # 100 requests/minute for premium users
    "unlimited": None  # No limit for admins
}

class RateLimiter:
    """Simple rate limiter"""
    
    @staticmethod
    def check_rate_limit(client_id: str, tier: str = "free") -> bool:
        """Check if request is within rate limit"""
        limit = RATE_LIMITS.get(tier)
        
        if limit is None:  # Unlimited
            return True
        
        now = time.time()
        window = 60  # 1 minute window
        
        if client_id not in rate_limit_store:
            rate_limit_store[client_id] = []
        
        # Remove old requests outside window
        rate_limit_store[client_id] = [
            ts for ts in rate_limit_store[client_id] 
            if now - ts < window
        ]
        
        # Check limit
        if len(rate_limit_store[client_id]) >= limit:
            return False
        
        # Add current request
        rate_limit_store[client_id].append(now)
        return True
    
    @staticmethod
    def get_rate_info(client_id: str, tier: str = "free") -> Dict:
        """Get rate limit info"""
        limit = RATE_LIMITS.get(tier)
        
        if limit is None:
            return {
                "tier": tier,
                "limit": "unlimited",
                "remaining": "unlimited",
                "reset_in": 0
            }
        
        now = time.time()
        window = 60
        
        if client_id not in rate_limit_store:
            rate_limit_store[client_id] = []
        
        # Count recent requests
        recent = [
            ts for ts in rate_limit_store[client_id] 
            if now - ts < window
        ]
        
        remaining = max(0, limit - len(recent))
        reset_in = int(window - (now - recent[0])) if recent else 0
        
        return {
            "tier": tier,
            "limit": limit,
            "remaining": remaining,
            "reset_in": reset_in
        }

async def get_user_tier(request: Request) -> str:
    """
    Get user tier from auth token or API key
    For now, return 'free' - will integrate with auth system later
    """
    # TODO: Extract from JWT token or API key
    api_key = request.headers.get("X-API-Key")
    
    if api_key == "premium_key":  # Placeholder
        return "premium"
    elif api_key == "admin_key":  # Placeholder
        return "unlimited"
    
    return "free"

async def rate_limit_check(request: Request):
    """Dependency for rate limiting"""
    client_ip = request.client.host if request.client else "unknown"
    tier = await get_user_tier(request)
    
    if not RateLimiter.check_rate_limit(client_ip, tier):
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "error": "Rate limit exceeded",
                "tier": tier,
                "limit": rate_info["limit"],
                "retry_after": rate_info["reset_in"]
            }
        )
    
    return tier

# Public API endpoints

@router.get("/")
async def news_root():
    """iNEWS API root"""
    return {
        "service": "iNEWS",
        "version": "1.0.0",
        "description": "Live crypto market intelligence from 67+ exchanges",
        "endpoints": {
            "public": [
                "/api/news/ticker/{symbol}",
                "/api/news/tickers",
                "/api/news/orderbook/{symbol}",
                "/api/news/arbitrage",
                "/api/news/exchanges"
            ],
            "private": [
                "/api/news/premium/combined-orderbook/{symbol}",
                "/api/news/premium/vwap/{symbol}",
                "/api/news/premium/depth-chart/{symbol}",
                "/api/news/premium/arbitrage-full"
            ]
        },
        "rate_limits": {
            "free": "10 req/min",
            "premium": "100 req/min",
            "unlimited": "No limit"
        }
    }

@router.get("/ticker/{symbol}")
async def get_ticker(
    symbol: str,
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get aggregated ticker for a symbol (BTC, ETH, BNB)
    PUBLIC API - Rate limited
    CACHE-FIRST: Reads from Redis, instant response!
    """
    try:
        # Validate symbol
        trading_pair = f"{symbol.upper()}/USDT"
        if trading_pair not in ['BTC/USDT', 'ETH/USDT', 'BNB/USDT']:
            raise HTTPException(400, f"Unsupported symbol: {symbol}")
        
        # CACHE-FIRST: Check Redis for cached data
        redis = await get_redis()
        coin_key = trading_pair.replace('/', '_').lower()
        cached_data = await redis.get(f"iNEWS:ticker:{coin_key}")
        
        if cached_data:
            # HIT! Return cached data instantly
            ticker = json.loads(cached_data)
            ticker['cached'] = True
            logger.debug(f"✅ Cache HIT for {trading_pair}")
        else:
            # MISS - Fallback to live aggregation
            logger.warning(f"⚠️ Cache MISS for {trading_pair} - fetching live data")
            aggregator = MultiExchangeAggregator()
            ticker = await aggregator.get_combined_ticker(trading_pair)
            ticker['cached'] = False
        
        # Add rate limit info
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": ticker,
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching ticker: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/tickers")
async def get_all_tickers(
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get aggregated tickers for BTC, ETH, BNB
    PUBLIC API - Rate limited
    """
    try:
        data = await get_top_3_coins()
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": data,
            "rate_limit": rate_info
        }
    
    except Exception as e:
        logger.error(f"Error fetching tickers: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/orderbook/{symbol}")
async def get_orderbook(
    symbol: str,
    request: Request,
    limit: int = 10,
    tier: str = Depends(rate_limit_check)
):
    """
    Get combined order book for a symbol
    PUBLIC API - Rate limited
    CACHE-FIRST: Reads from Redis, instant response!
    """
    try:
        trading_pair = f"{symbol.upper()}/USDT"
        if trading_pair not in ['BTC/USDT', 'ETH/USDT', 'BNB/USDT']:
            raise HTTPException(400, f"Unsupported symbol: {symbol}")
        
        # CACHE-FIRST: Check Redis for cached data
        redis = await get_redis()
        coin_key = trading_pair.replace('/', '_').lower()
        cached_data = await redis.get(f"iNEWS:orderbook:{coin_key}")
        
        if cached_data:
            # HIT! Return cached data instantly
            book_dict = json.loads(cached_data)
            book_dict['cached'] = True
            logger.debug(f"✅ Cache HIT for {trading_pair} orderbook")
        else:
            # MISS - Fallback to live aggregation
            logger.warning(f"⚠️ Cache MISS for {trading_pair} orderbook - fetching live data")
            aggregator = MultiExchangeAggregator()
            combined_book = await aggregator.get_combined_order_book(trading_pair, limit)
            book_dict = combined_book.to_dict()
            book_dict['cached'] = False
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": book_dict,
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching orderbook: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/arbitrage")
async def get_arbitrage(
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get all arbitrage opportunities
    PUBLIC API - Rate limited
    CACHE-FIRST: Reads from Redis, instant response!
    """
    try:
        redis = await get_redis()
        
        # Try to get cached arbitrage data
        btc_cached = await redis.get("iNEWS:arbitrage:btc_usdt")
        eth_cached = await redis.get("iNEWS:arbitrage:eth_usdt")
        bnb_cached = await redis.get("iNEWS:arbitrage:bnb_usdt")
        
        if btc_cached and eth_cached and bnb_cached:
            # HIT! Return cached data
            btc_arb = json.loads(btc_cached)
            eth_arb = json.loads(eth_cached)
            bnb_arb = json.loads(bnb_cached)
            cached = True
            logger.debug("✅ Cache HIT for arbitrage data")
        else:
            # MISS - Fallback to live aggregation
            logger.warning("⚠️ Cache MISS for arbitrage - fetching live data")
            aggregator = MultiExchangeAggregator()
            btc_arb = await aggregator.get_arbitrage_opportunities('BTC/USDT')
            eth_arb = await aggregator.get_arbitrage_opportunities('ETH/USDT')
            bnb_arb = await aggregator.get_arbitrage_opportunities('BNB/USDT')
            cached = False
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "BTC": btc_arb[:5],  # Top 5 for free tier
                "ETH": eth_arb[:5],
                "BNB": bnb_arb[:5]
            },
            "cached": cached,
            "rate_limit": rate_info
        }
    
    except Exception as e:
        logger.error(f"Error fetching arbitrage: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/exchanges")
async def get_exchanges(
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get list of working exchanges
    PUBLIC API - Rate limited
    """
    from news.aggregator import WORKING_EXCHANGES, PRIORITY_EXCHANGES
    
    client_ip = request.client.host if request.client else "unknown"
    rate_info = RateLimiter.get_rate_info(client_ip, tier)
    
    return {
        "success": True,
        "data": {
            "total": len(WORKING_EXCHANGES),
            "priority": PRIORITY_EXCHANGES,
            "all": WORKING_EXCHANGES
        },
        "rate_limit": rate_info
    }

# Premium API endpoints

@router.get("/premium/combined-orderbook/{symbol}")
async def get_premium_orderbook(
    symbol: str,
    request: Request,
    limit: int = 100,
    tier: str = Depends(rate_limit_check)
):
    """
    Get FULL combined order book (up to 100 levels)
    PREMIUM API - Requires premium tier
    """
    if tier == "free":
        raise HTTPException(
            403,
            "Premium endpoint - Upgrade to access full order books"
        )
    
    try:
        trading_pair = f"{symbol.upper()}/USDT"
        aggregator = MultiExchangeAggregator()
        combined_book = await aggregator.get_combined_order_book(trading_pair, limit)
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": combined_book.to_dict(),
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching premium orderbook: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/premium/vwap/{symbol}")
async def get_premium_vwap(
    symbol: str,
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get TRUE VWAP calculation across all exchanges
    PREMIUM API - Requires premium tier
    """
    if tier == "free":
        raise HTTPException(
            403,
            "Premium endpoint - Upgrade for true VWAP data"
        )
    
    try:
        trading_pair = f"{symbol.upper()}/USDT"
        aggregator = MultiExchangeAggregator()
        ticker = await aggregator.get_combined_ticker(trading_pair)
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "vwap": ticker.get('vwap'),
                "exchanges_count": ticker.get('exchanges_count'),
                "total_volume": ticker.get('total_volume'),
                "calculation_time": ticker.get('timestamp')
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching VWAP: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/premium/depth-chart/{symbol}")
async def get_depth_chart(
    symbol: str,
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get depth chart data for charting
    PREMIUM API - Requires premium tier
    """
    if tier == "free":
        raise HTTPException(
            403,
            "Premium endpoint - Upgrade for depth chart data"
        )
    
    try:
        trading_pair = f"{symbol.upper()}/USDT"
        aggregator = MultiExchangeAggregator()
        combined_book = await aggregator.get_combined_order_book(trading_pair, 50)
        
        book_dict = combined_book.to_dict()
        
        # Calculate cumulative depth for charting
        cumulative_bids = []
        cumulative_asks = []
        
        bid_depth = 0
        for bid in book_dict['bids_top_10']:
            bid_depth += bid['amount']
            cumulative_bids.append({
                'price': bid['price'],
                'depth': bid_depth
            })
        
        ask_depth = 0
        for ask in book_dict['asks_top_10']:
            ask_depth += ask['amount']
            cumulative_asks.append({
                'price': ask['price'],
                'depth': ask_depth
            })
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "bids": cumulative_bids,
                "asks": cumulative_asks,
                "spread": book_dict['spread'],
                "mid_price": book_dict['mid_price']
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching depth chart: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/premium/arbitrage-full")
async def get_premium_arbitrage(
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get ALL arbitrage opportunities across all exchanges
    PREMIUM API - Requires premium tier
    Shows every profitable spread detected (not just top 5)
    """
    if tier == "free":
        raise HTTPException(
            403,
            "Premium endpoint - Upgrade for full arbitrage data"
        )
    
    try:
        aggregator = MultiExchangeAggregator()
        
        # Get ALL opportunities (no limit)
        btc_arb = await aggregator.get_arbitrage_opportunities('BTC/USDT')
        eth_arb = await aggregator.get_arbitrage_opportunities('ETH/USDT')
        bnb_arb = await aggregator.get_arbitrage_opportunities('BNB/USDT')
        
        # Calculate statistics
        total_opportunities = len(btc_arb) + len(eth_arb) + len(bnb_arb)
        best_profit = max(
            btc_arb[0]['profit_pct'] if btc_arb else 0,
            eth_arb[0]['profit_pct'] if eth_arb else 0,
            bnb_arb[0]['profit_pct'] if bnb_arb else 0
        )
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "BTC": btc_arb,  # ALL opportunities
                "ETH": eth_arb,
                "BNB": bnb_arb,
                "statistics": {
                    "total_opportunities": total_opportunities,
                    "best_profit_pct": best_profit,
                    "btc_count": len(btc_arb),
                    "eth_count": len(eth_arb),
                    "bnb_count": len(bnb_arb)
                }
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching premium arbitrage: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/trade-stream/{symbol}")
async def get_trade_stream_endpoint(
    symbol: str,
    request: Request,
    window: int = 300,
    tier: str = Depends(rate_limit_check)
):
    """
    Get LEGENDARY unified trade stream showing real trading activity from all exchanges
    Volume-weighted aggregation across 67 exchanges
    PUBLIC API - Rate limited
    """
    try:
        from news.trade_stream import trade_aggregator
        
        trading_pair = f"{symbol.upper()}/USDT"
        if trading_pair not in ['BTC/USDT', 'ETH/USDT', 'BNB/USDT']:
            raise HTTPException(400, f"Unsupported symbol: {symbol}")
        
        # Get unified chart data
        chart_data = await trade_aggregator.get_unified_chart_data(trading_pair, window)
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": chart_data,
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching trade stream: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

TRACKED_COINS = [
    'BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'ADA', 'DOGE', 'TRX', 'LINK', 'MATIC',
    'AVAX', 'DOT', 'SHIB', 'LTC', 'UNI', 'ATOM', 'XLM', 'ETC', 'FIL', 'NEAR',
    'APT', 'ARB', 'OP', 'HBAR', 'VET', 'GRT', 'ALGO', 'SAND', 'MANA', 'AXS',
    'AAVE', 'XTZ', 'EGLD', 'EOS', 'ICP', 'FTM', 'THETA', 'XMR', 'FLOW', 'ZEC',
    'CAKE', 'ENJ', 'CHZ', 'RUNE', 'ZIL', 'BAT', 'COMP', 'SNX', 'MKR', 'CRV',
    'ITC', 'WITC'
]

async def get_all_coin_data():
    """Fetch all coin data from Redis cache"""
    redis = await get_redis()
    coins_data = []
    
    for symbol in TRACKED_COINS:
        coin_key = f"{symbol.lower()}_usdt"
        cached_data = await redis.get(f"iNEWS:ticker:{coin_key}")
        
        if cached_data:
            try:
                data = json.loads(cached_data)
                coins_data.append({
                    'symbol': symbol,
                    'pair': f"{symbol}/USDT",
                    'vwap': data.get('vwap', 0),
                    'change_24h': data.get('change_24h', 0),
                    'volume_24h': data.get('volume_24h', 0),
                    'total_volume': data.get('total_volume', 0),
                    'exchanges_count': data.get('exchanges_count', 0),
                    'high_24h': data.get('high_24h', 0),
                    'low_24h': data.get('low_24h', 0),
                    'price_std_dev': data.get('price_std_dev', 0),
                    'timestamp': data.get('timestamp')
                })
            except:
                continue
    
    return coins_data

@router.get("/top-movers")
async def get_top_movers(
    request: Request,
    limit: int = 10,
    tier: str = Depends(rate_limit_check)
):
    """
    Get top gaining and losing coins by 24h price change
    PUBLIC API - Rate limited
    Returns top gainers and losers across all 50+ tracked coins
    """
    try:
        coins_data = await get_all_coin_data()
        
        if not coins_data:
            raise HTTPException(500, "No market data available")
        
        valid_coins = [c for c in coins_data if c['change_24h'] is not None and c['vwap'] > 0]
        sorted_by_change = sorted(valid_coins, key=lambda x: x['change_24h'], reverse=True)
        
        gainers = sorted_by_change[:limit]
        losers = sorted_by_change[-limit:][::-1]
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "gainers": [{
                    "symbol": c['symbol'],
                    "pair": c['pair'],
                    "price": c['vwap'],
                    "change_24h": round(c['change_24h'], 2),
                    "volume_24h": c['volume_24h'],
                    "exchanges": c['exchanges_count']
                } for c in gainers],
                "losers": [{
                    "symbol": c['symbol'],
                    "pair": c['pair'],
                    "price": c['vwap'],
                    "change_24h": round(c['change_24h'], 2),
                    "volume_24h": c['volume_24h'],
                    "exchanges": c['exchanges_count']
                } for c in losers],
                "total_coins_tracked": len(valid_coins),
                "timestamp": datetime.now().isoformat()
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching top movers: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/market-summary")
async def get_market_summary(
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get comprehensive market overview with global statistics
    PUBLIC API - Rate limited
    Aggregates data across all 50+ tracked coins and 65+ exchanges
    """
    try:
        coins_data = await get_all_coin_data()
        
        if not coins_data:
            raise HTTPException(500, "No market data available")
        
        valid_coins = [c for c in coins_data if c['vwap'] > 0]
        
        total_volume_24h = sum(c.get('volume_24h', 0) or 0 for c in valid_coins)
        changes = [c['change_24h'] for c in valid_coins if c['change_24h'] is not None]
        avg_change = sum(changes) / len(changes) if changes else 0
        
        gainers_count = len([c for c in valid_coins if c.get('change_24h', 0) and c['change_24h'] > 0])
        losers_count = len([c for c in valid_coins if c.get('change_24h', 0) and c['change_24h'] < 0])
        unchanged_count = len(valid_coins) - gainers_count - losers_count
        
        total_exchanges = max(c.get('exchanges_count', 0) for c in valid_coins) if valid_coins else 0
        
        sorted_by_volume = sorted(valid_coins, key=lambda x: x.get('volume_24h', 0) or 0, reverse=True)
        top_volume = sorted_by_volume[:5]
        
        sorted_by_volatility = sorted(valid_coins, key=lambda x: x.get('price_std_dev', 0) or 0, reverse=True)
        most_volatile = sorted_by_volatility[:5]
        
        if avg_change > 2:
            sentiment = "very_bullish"
        elif avg_change > 0.5:
            sentiment = "bullish"
        elif avg_change > -0.5:
            sentiment = "neutral"
        elif avg_change > -2:
            sentiment = "bearish"
        else:
            sentiment = "very_bearish"
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "overview": {
                    "total_coins": len(valid_coins),
                    "total_exchanges": total_exchanges,
                    "total_volume_24h": round(total_volume_24h, 2),
                    "avg_change_24h": round(avg_change, 2),
                    "market_sentiment": sentiment,
                    "gainers": gainers_count,
                    "losers": losers_count,
                    "unchanged": unchanged_count,
                    "bullish_ratio": round(gainers_count / len(valid_coins) * 100, 1) if valid_coins else 0
                },
                "top_by_volume": [{
                    "symbol": c['symbol'],
                    "volume_24h": c.get('volume_24h', 0),
                    "price": c['vwap'],
                    "change_24h": round(c.get('change_24h', 0) or 0, 2)
                } for c in top_volume],
                "most_volatile": [{
                    "symbol": c['symbol'],
                    "volatility": round(c.get('price_std_dev', 0) or 0, 2),
                    "price": c['vwap'],
                    "change_24h": round(c.get('change_24h', 0) or 0, 2)
                } for c in most_volatile],
                "timestamp": datetime.now().isoformat()
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching market summary: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/coins")
async def get_all_coins(
    request: Request,
    sort_by: str = "volume",
    order: str = "desc",
    limit: int = 50,
    tier: str = Depends(rate_limit_check)
):
    """
    Get all tracked coins with key metrics
    PUBLIC API - Rate limited
    
    Sort options: volume, change, price, exchanges, volatility
    Order: asc or desc
    """
    try:
        coins_data = await get_all_coin_data()
        
        if not coins_data:
            raise HTTPException(500, "No market data available")
        
        valid_coins = [c for c in coins_data if c['vwap'] > 0]
        
        sort_keys = {
            "volume": lambda x: x.get('volume_24h', 0) or 0,
            "change": lambda x: x.get('change_24h', 0) or 0,
            "price": lambda x: x.get('vwap', 0) or 0,
            "exchanges": lambda x: x.get('exchanges_count', 0) or 0,
            "volatility": lambda x: x.get('price_std_dev', 0) or 0
        }
        
        sort_key = sort_keys.get(sort_by, sort_keys["volume"])
        reverse = order.lower() == "desc"
        
        sorted_coins = sorted(valid_coins, key=sort_key, reverse=reverse)[:limit]
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "coins": [{
                    "symbol": c['symbol'],
                    "pair": c['pair'],
                    "price": round(c['vwap'], 8),
                    "change_24h": round(c.get('change_24h', 0) or 0, 2),
                    "volume_24h": round(c.get('volume_24h', 0) or 0, 2),
                    "high_24h": c.get('high_24h', 0),
                    "low_24h": c.get('low_24h', 0),
                    "exchanges": c.get('exchanges_count', 0),
                    "volatility": round(c.get('price_std_dev', 0) or 0, 4)
                } for c in sorted_coins],
                "total": len(valid_coins),
                "sort_by": sort_by,
                "order": order,
                "timestamp": datetime.now().isoformat()
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching coins: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/coin/{symbol}")
async def get_coin_details(
    symbol: str,
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get detailed data for a specific coin including full exchange breakdown
    PUBLIC API - Rate limited
    Works for all 50+ tracked coins (not just BTC/ETH/BNB)
    """
    try:
        redis = await get_redis()
        coin_key = f"{symbol.lower()}_usdt"
        cached_data = await redis.get(f"iNEWS:ticker:{coin_key}")
        
        if not cached_data:
            raise HTTPException(404, f"No data found for {symbol.upper()}")
        
        data = json.loads(cached_data)
        
        orderbook_data = await redis.get(f"iNEWS:orderbook:{coin_key}")
        orderbook = json.loads(orderbook_data) if orderbook_data else None
        
        arbitrage_data = await redis.get(f"iNEWS:arbitrage:{coin_key}")
        arbitrage = json.loads(arbitrage_data) if arbitrage_data else []
        
        exchange_data = data.get('exchange_data', [])
        valid_exchanges = [e for e in exchange_data if e.get('last') and e['last'] > 0]
        sorted_by_price = sorted(valid_exchanges, key=lambda x: x['last'], reverse=True)
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "symbol": symbol.upper(),
                "pair": f"{symbol.upper()}/USDT",
                "price": {
                    "vwap": data.get('vwap'),
                    "median": data.get('median_price'),
                    "mean": data.get('mean_price'),
                    "min": data.get('min_price'),
                    "max": data.get('max_price'),
                    "std_dev": data.get('price_std_dev')
                },
                "changes": {
                    "change_24h": data.get('change_24h'),
                    "high_24h": data.get('high_24h'),
                    "low_24h": data.get('low_24h')
                },
                "volume": {
                    "total_volume": data.get('total_volume'),
                    "volume_24h": data.get('volume_24h'),
                    "quote_volume": data.get('total_quote_volume')
                },
                "coverage": {
                    "exchanges_count": data.get('exchanges_count'),
                    "source_count": data.get('source_count')
                },
                "exchanges": [{
                    "exchange": e.get('exchange'),
                    "price": e.get('last'),
                    "bid": e.get('bid'),
                    "ask": e.get('ask'),
                    "volume": e.get('volume'),
                    "spread": round(((e.get('ask', 0) - e.get('bid', 0)) / e.get('ask', 1)) * 100, 4) if e.get('ask') and e.get('bid') else None
                } for e in sorted_by_price[:20]],
                "orderbook": {
                    "best_bid": orderbook.get('best_bid') if orderbook else None,
                    "best_ask": orderbook.get('best_ask') if orderbook else None,
                    "spread": orderbook.get('spread') if orderbook else None,
                    "mid_price": orderbook.get('mid_price') if orderbook else None
                } if orderbook else None,
                "arbitrage": {
                    "opportunities_count": len(arbitrage),
                    "top_opportunities": arbitrage[:5] if tier != "free" else arbitrage[:2]
                },
                "timestamp": data.get('timestamp')
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching coin details: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/market-heatmap")
async def get_market_heatmap(
    request: Request,
    tier: str = Depends(rate_limit_check)
):
    """
    Get all coins formatted for heatmap visualization
    PUBLIC API - Rate limited
    Returns price changes for all tracked coins for treemap/heatmap rendering
    """
    try:
        coins_data = await get_all_coin_data()
        
        if not coins_data:
            raise HTTPException(500, "No market data available")
        
        valid_coins = [c for c in coins_data if c['vwap'] > 0]
        
        heatmap_data = []
        for c in valid_coins:
            change = c.get('change_24h', 0) or 0
            volume = c.get('volume_24h', 0) or 0
            
            if change > 5:
                color = "#00C853"
            elif change > 2:
                color = "#4CAF50"
            elif change > 0:
                color = "#81C784"
            elif change > -2:
                color = "#EF5350"
            elif change > -5:
                color = "#F44336"
            else:
                color = "#B71C1C"
            
            heatmap_data.append({
                "symbol": c['symbol'],
                "price": round(c['vwap'], 8),
                "change_24h": round(change, 2),
                "volume_24h": volume,
                "size": volume,
                "color": color
            })
        
        heatmap_data.sort(key=lambda x: x['volume_24h'], reverse=True)
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "coins": heatmap_data,
                "total": len(heatmap_data),
                "timestamp": datetime.now().isoformat()
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching heatmap: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/volatility")
async def get_volatility_rankings(
    request: Request,
    limit: int = 20,
    tier: str = Depends(rate_limit_check)
):
    """
    Get coins ranked by price volatility (standard deviation)
    PUBLIC API - Rate limited
    Useful for finding high-risk/high-reward trading opportunities
    """
    try:
        coins_data = await get_all_coin_data()
        
        if not coins_data:
            raise HTTPException(500, "No market data available")
        
        valid_coins = [c for c in coins_data if c['vwap'] > 0 and c.get('price_std_dev', 0) > 0]
        
        for c in valid_coins:
            c['volatility_pct'] = (c.get('price_std_dev', 0) / c['vwap']) * 100 if c['vwap'] > 0 else 0
        
        sorted_by_volatility = sorted(valid_coins, key=lambda x: x['volatility_pct'], reverse=True)[:limit]
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "coins": [{
                    "symbol": c['symbol'],
                    "pair": c['pair'],
                    "price": round(c['vwap'], 8),
                    "volatility_pct": round(c['volatility_pct'], 2),
                    "std_dev": round(c.get('price_std_dev', 0), 4),
                    "change_24h": round(c.get('change_24h', 0) or 0, 2),
                    "volume_24h": c.get('volume_24h', 0),
                    "exchanges": c.get('exchanges_count', 0)
                } for c in sorted_by_volatility],
                "total_analyzed": len(valid_coins),
                "timestamp": datetime.now().isoformat()
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching volatility: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/liquidity")
async def get_liquidity_rankings(
    request: Request,
    limit: int = 20,
    tier: str = Depends(rate_limit_check)
):
    """
    Get coins ranked by liquidity (volume and exchange coverage)
    PUBLIC API - Rate limited
    Combines 24h volume and number of exchanges for liquidity score
    """
    try:
        coins_data = await get_all_coin_data()
        
        if not coins_data:
            raise HTTPException(500, "No market data available")
        
        valid_coins = [c for c in coins_data if c['vwap'] > 0]
        
        if not valid_coins:
            return {"success": True, "data": {"coins": [], "total": 0}}
        
        max_volume = max(c.get('volume_24h', 0) or 0 for c in valid_coins)
        max_exchanges = max(c.get('exchanges_count', 0) or 0 for c in valid_coins)
        
        for c in valid_coins:
            volume_score = ((c.get('volume_24h', 0) or 0) / max_volume * 70) if max_volume > 0 else 0
            exchange_score = ((c.get('exchanges_count', 0) or 0) / max_exchanges * 30) if max_exchanges > 0 else 0
            c['liquidity_score'] = volume_score + exchange_score
        
        sorted_by_liquidity = sorted(valid_coins, key=lambda x: x['liquidity_score'], reverse=True)[:limit]
        
        client_ip = request.client.host if request.client else "unknown"
        rate_info = RateLimiter.get_rate_info(client_ip, tier)
        
        return {
            "success": True,
            "data": {
                "coins": [{
                    "symbol": c['symbol'],
                    "pair": c['pair'],
                    "price": round(c['vwap'], 8),
                    "liquidity_score": round(c['liquidity_score'], 1),
                    "volume_24h": c.get('volume_24h', 0),
                    "exchanges": c.get('exchanges_count', 0),
                    "change_24h": round(c.get('change_24h', 0) or 0, 2)
                } for c in sorted_by_liquidity],
                "total_analyzed": len(valid_coins),
                "timestamp": datetime.now().isoformat()
            },
            "rate_limit": rate_info
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching liquidity: {e}")
        raise HTTPException(500, f"Internal error: {str(e)}")

@router.get("/stats")
async def get_stats():
    """
    Get iNEWS platform statistics
    PUBLIC - No rate limit
    """
    from news.aggregator import WORKING_EXCHANGES
    
    return {
        "success": True,
        "data": {
            "exchanges": len(WORKING_EXCHANGES),
            "tracked_coins": len(TRACKED_COINS),
            "symbols": [f"{c}/USDT" for c in TRACKED_COINS[:10]] + ["...and more"],
            "update_intervals": {
                "prices": "15s",
                "orderbooks": "30s",
                "arbitrage": "30s",
                "trade_stream": "real-time"
            },
            "features": [
                "Real-time VWAP calculation",
                "Combined order books",
                "Arbitrage detection",
                "WebSocket streaming",
                "65+ exchange aggregation",
                "50+ coin tracking",
                "Market heatmaps",
                "Volatility rankings",
                "Liquidity scores"
            ]
        }
    }
