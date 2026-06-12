"""
Exchange Explorer API - Bloomberg-style exchange intelligence
Shows all available pairs per exchange with real-time pricing
"""
from fastapi import APIRouter, HTTPException
from typing import Dict, List, Optional
import redis.asyncio as aioredis
import json
import os
import logging

router = APIRouter(prefix="/api/exchange", tags=["exchange_explorer"])
logger = logging.getLogger(__name__)

# Redis connection
REDIS_HOST = "localhost"
REDIS_PORT = 6379
REDIS_DB = int(os.getenv("REDIS_DB", "8"))

# All 52 tracked coins (matches aggregation_worker.py)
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
    'ITC/USDT', 'WITC/USDT'  # Interchained native tokens
]

# All 65 working exchanges (matches aggregator.py)
ALL_EXCHANGES = [
    'arkham', 'ascendex', 'bequant', 'bigone', 'binanceus', 'bingx',
    'bitfinex', 'bitflyer', 'bitget', 'bithumb', 'bitmart',
    'bitmex', 'bitopro', 'bitrue', 'bitso', 'bitstamp',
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

# ITC/WITC Partner Exchanges (7 specialized exchanges)
ITC_WITC_EXCHANGES = [
    'bitstorage',      # ITC native
    'dex-trade',       # ITC native
    'vindax',          # ITC native
    'gamexchange',     # ITC native
    'exbitron',        # WITC wrapped
    'indoex',          # WITC wrapped
    'bitgoget'         # WITC wrapped
]

# Combined list of all exchanges (65 + 7 = 72 total)
ALL_EXCHANGES_COMBINED = ALL_EXCHANGES + ITC_WITC_EXCHANGES


async def get_redis():
    """Get Redis connection"""
    return aioredis.from_url(
        f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}",
        decode_responses=True
    )


@router.get("/{exchange_id}/pairs")
async def get_exchange_pairs(exchange_id: str):
    """
    Get all available trading pairs for a specific exchange with live pricing
    Returns pairs that exist in our tracked coins and have data for this exchange
    """
    # Validate exchange
    if exchange_id not in ALL_EXCHANGES_COMBINED:
        raise HTTPException(status_code=404, detail=f"Exchange '{exchange_id}' not found")
    
    redis = await get_redis()
    pairs_data = []
    ticker = None
    timestamp = None
    
    try:
        for symbol in TRACKED_COINS:
            # Fetch ticker data from Redis
            # Use correct iNEWS key format (matches aggregation_worker.py)
            coin_key = symbol.replace('/', '_').lower()  # BTC/USDT -> btc_usdt
            ticker_key = f"iNEWS:ticker:{coin_key}"
            ticker_data = await redis.get(ticker_key)
            
            if ticker_data:
                try:
                    ticker = json.loads(ticker_data)
                    exchange_data = ticker.get('exchange_data', [])
                    
                    # Look for this exchange in the exchange_data array
                    for ex_data in exchange_data:
                        if ex_data.get('exchange') == exchange_id:
                            price = ex_data.get('last', 0)
                            
                            # Only include if price is valid
                            if price and price > 0:
                                # Calculate spread from bid/ask
                                spread = 0
                                bid = ex_data.get('bid')
                                ask = ex_data.get('ask')
                                if bid and ask and ask > 0:
                                    spread = ((ask - bid) / ask) * 100
                                
                                pairs_data.append({
                                    'symbol': symbol,
                                    'coin': symbol.split('/')[0],
                                    'quote': symbol.split('/')[1],
                                    'price': price,
                                    'spread': round(spread, 4),
                                    'exchange': exchange_id
                                })
                                break  # Found the exchange, move to next coin
                
                except json.JSONDecodeError:
                    logger.warning(f"Failed to parse ticker data for {symbol}")
                    continue
        
        # Sort by price descending (BTC first, etc.)
        pairs_data.sort(key=lambda x: x['price'], reverse=True)
        
        return {
            'exchange_id': exchange_id,
            'total_pairs': len(pairs_data),
            'pairs': pairs_data,
            'timestamp': ticker.get('timestamp') if ticker else None
        }
    
    finally:
        await redis.close()


@router.get("/list")
async def get_all_exchanges():
    """
    Get list of all exchanges (72 total: 65 standard + 7 ITC/WITC partners) with basic stats
    Returns pair counts and status for each exchange
    """
    redis = await get_redis()
    exchanges_data = []
    
    try:
        for exchange_id in ALL_EXCHANGES_COMBINED:
            pair_count = 0
            total_volume = 0
            
            # Count how many pairs this exchange supports
            for symbol in TRACKED_COINS:
                coin_key = symbol.replace('/', '_').lower()
                ticker_key = f"iNEWS:ticker:{coin_key}"
                ticker_data = await redis.get(ticker_key)
                
                if ticker_data:
                    try:
                        ticker = json.loads(ticker_data)
                        exchange_data = ticker.get('exchange_data', [])
                        
                        # Look for this exchange in exchange_data array
                        for ex_data in exchange_data:
                            if ex_data.get('exchange') == exchange_id:
                                price = ex_data.get('last', 0)
                                if price and price > 0:
                                    pair_count += 1
                                    
                                    # Add volume if available
                                    volume = ex_data.get('volume', 0)
                                    if volume:
                                        total_volume += volume
                                break
                    except json.JSONDecodeError:
                        continue
            
            # Only include exchanges with at least 1 pair
            if pair_count > 0:
                exchanges_data.append({
                    'id': exchange_id,
                    'pair_count': pair_count,
                    'volume_24h': total_volume,
                    'status': 'live' if pair_count >= 10 else 'limited'
                })
        
        # Sort by pair count descending
        exchanges_data.sort(key=lambda x: x['pair_count'], reverse=True)
        
        return {
            'total_exchanges': len(exchanges_data),
            'exchanges': exchanges_data
        }
    
    finally:
        await redis.close()


@router.get("/{exchange_id}/stats")
async def get_exchange_stats(exchange_id: str):
    """
    Get detailed stats for a specific exchange
    Returns aggregate metrics across all pairs
    """
    if exchange_id not in ALL_EXCHANGES_COMBINED:
        raise HTTPException(status_code=404, detail=f"Exchange '{exchange_id}' not found")
    
    redis = await get_redis()
    ticker = None
    
    try:
        pair_count = 0
        total_volume = 0
        avg_spread = 0
        spreads = []
        prices = []
        
        for symbol in TRACKED_COINS:
            coin_key = symbol.replace('/', '_').lower()
            ticker_key = f"iNEWS:ticker:{coin_key}"
            ticker_data = await redis.get(ticker_key)
            
            if ticker_data:
                try:
                    ticker = json.loads(ticker_data)
                    exchange_data = ticker.get('exchange_data', [])
                    
                    # Look for this exchange in exchange_data array
                    for ex_data in exchange_data:
                        if ex_data.get('exchange') == exchange_id:
                            price = ex_data.get('last', 0)
                            if price and price > 0:
                                pair_count += 1
                                prices.append(price)
                                
                                # Volume
                                volume = ex_data.get('volume', 0)
                                if volume:
                                    total_volume += volume
                                
                                # Spread calculation from bid/ask
                                bid = ex_data.get('bid')
                                ask = ex_data.get('ask')
                                if bid and ask and ask > 0:
                                    spread = ((ask - bid) / ask) * 100
                                    spreads.append(spread)
                            break
                
                except json.JSONDecodeError:
                    continue
        
        # Calculate averages
        if spreads:
            avg_spread = sum(spreads) / len(spreads)
        
        return {
            'exchange_id': exchange_id,
            'pair_count': pair_count,
            'total_volume_24h': total_volume,
            'avg_spread': round(avg_spread, 4),
            'status': 'live' if pair_count >= 10 else 'limited',
            'timestamp': ticker.get('timestamp') if ticker else None
        }
    
    finally:
        await redis.close()
