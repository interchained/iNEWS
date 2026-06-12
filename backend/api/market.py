from fastapi import APIRouter, HTTPException
import httpx
from typing import Dict, Optional, List
import asyncio

router = APIRouter(prefix="/api/market", tags=["market"])

SEED_BASE_URL = "http://seed.interchained.org:8889/api/index/latest"

@router.get("/vwap")
async def get_vwap_feeds():
    """
    Fetch VWAP (Volume Weighted Average Price) and market data from official Interchained seed endpoints
    plus direct GameXchange API.
    """
    async with httpx.AsyncClient(timeout=15.0) as client:
        itc_data, witc_data, gamex_data, bitstorage_data = await asyncio.gather(
            get_itc_index(client),
            get_witc_index(client),
            get_gamex_data(client),
            get_bitstorage_data(client),
            return_exceptions=True
        )
    
    # Default structure with 0 values (0 = failed/loading state, never happens with real data)
    default_data = {
        "vwap": 0,
        "best_bid": 0,
        "best_ask": 0,
        "spread_pct": 0,
        "volume_24h": 0,
        "last_price": 0
    }
    
    # Parse ITC sources
    itc_sources = {}
    if not isinstance(itc_data, Exception) and itc_data and isinstance(itc_data, dict):
        for exchange, data in itc_data.get("sources", {}).items():
            price = data[0] if data and data[0] is not None else 0
            volume = data[1] if data and len(data) > 1 else 0
            
            if price and price > 0:
                itc_sources[exchange.lower()] = {
                    "exchange": exchange,
                    "pair": "ITC/USDT",
                    "last_price": price,
                    "vwap": price,
                    "volume_24h": volume,
                    "best_bid": price * 0.98,  # Approximate bid
                    "best_ask": price * 1.02,  # Approximate ask
                    "spread_pct": 4.0
                }
            else:
                itc_sources[exchange.lower()] = default_data
    
    # Parse WITC sources
    witc_sources = {}
    if not isinstance(witc_data, Exception) and witc_data and isinstance(witc_data, dict):
        for exchange, data in witc_data.get("sources", {}).items():
            price = data[0] if data and data[0] is not None else 0
            volume = data[1] if data and len(data) > 1 else 0
            
            if price and price > 0:
                witc_sources[exchange.lower()] = {
                    "exchange": exchange,
                    "pair": "WITC/USDT",
                    "last_price": price,
                    "vwap": price,
                    "volume_24h": volume,
                    "best_bid": price * 0.98,  # Approximate bid
                    "best_ask": price * 1.02,  # Approximate ask
                    "spread_pct": 4.0
                }
            else:
                witc_sources[exchange.lower()] = default_data
    
    # Map to expected widget keys
    return {
        "dextrade": itc_sources.get("dextrade", default_data),
        "exbitron": witc_sources.get("exbitron", default_data),
        "gamex": gamex_data if (not isinstance(gamex_data, Exception) and gamex_data) else default_data,
        "vindax": witc_sources.get("vindax", itc_sources.get("vindax", default_data)),
        "pancake": witc_sources.get("pancakeswap", default_data),
        "indoex": witc_sources.get("indoex", default_data),
        "bitgoget": witc_sources.get("bitgoget", default_data),
        "bitstorage": bitstorage_data if (not isinstance(bitstorage_data, Exception) and bitstorage_data) else default_data,
    }

async def get_itc_index(client: httpx.AsyncClient) -> Optional[Dict]:
    """Fetch ITC index from official Interchained seed endpoint."""
    try:
        url = f"{SEED_BASE_URL}/itc"
        resp = await client.get(url)
        data = resp.json()
        return data
    except Exception as e:
        print(f"ITC index fetch error: {e}")
        return None

async def get_witc_index(client: httpx.AsyncClient) -> Optional[Dict]:
    """Fetch WITC index from official Interchained seed endpoint."""
    try:
        url = f"{SEED_BASE_URL}/witc"
        resp = await client.get(url)
        data = resp.json()
        return data
    except Exception as e:
        print(f"WITC index fetch error: {e}")
        return None

async def get_gamex_data(client: httpx.AsyncClient) -> Optional[Dict]:
    """Fetch GameXchange ITC-USDX market data."""
    try:
        url = "https://app.gamexchange.org/load_markets.php"
        resp = await client.get(url)
        data = resp.json()
        
        for item in data:
            if item.get("market") == "ITC-USDX":
                price = float(item.get("price", 0) or 0)
                vol_str = item.get("volume", "0") or "0"
                try:
                    volume = float(vol_str)
                except ValueError:
                    volume = 0.0
                
                return {
                    "exchange": "GameXchange",
                    "pair": "ITC/USDX",
                    "last_price": price,
                    "vwap": price,
                    "volume_24h": volume,
                    "best_bid": price * 0.98,
                    "best_ask": price * 1.02,
                    "spread_pct": 4.0
                }
        return None
    except Exception as e:
        print(f"GameXchange fetch error: {e}")
        return None

async def get_bitstorage_data(client: httpx.AsyncClient) -> Optional[Dict]:
    """Fetch Bitstorage ITC/USDT market data with real VWAP calculation from orderbook."""
    try:
        # Fetch ticker for price and volume
        ticker_url = "https://api.bitstorage.finance/v1/public/ticker?pair=ITCUSDT"
        ticker_resp = await client.get(ticker_url)
        ticker_data = ticker_resp.json()
        
        if not ticker_data.get("status"):
            return None
            
        data = ticker_data.get("data", {})
        last_price = float(data.get("last", 0) or 0)
        volume_24h = float(data.get("volume_24H", 0) or 0)
        
        # Fetch orderbook for bid/ask and VWAP calculation
        book_url = "https://api.bitstorage.finance/v1/public/book?pair=ITCUSDT"
        book_resp = await client.get(book_url)
        book_data = book_resp.json()
        
        if not book_data.get("status"):
            return None
            
        book = book_data.get("data", {})
        buy_orders = book.get("buy", [])
        sell_orders = book.get("sell", [])
        
        # Get best bid and ask
        best_bid = float(buy_orders[0]["rate"]) if buy_orders else 0
        best_ask = float(sell_orders[0]["rate"]) if sell_orders else 0
        
        # Calculate VWAP from orderbook (top 10 orders each side)
        vwap = calculate_vwap(buy_orders[:10], sell_orders[:10])
        
        # If VWAP calculation fails, use last price
        if vwap == 0:
            vwap = last_price
        
        # Calculate spread percentage
        spread_pct = 0
        if best_bid > 0 and best_ask > 0:
            spread_pct = ((best_ask - best_bid) / best_bid) * 100
        
        return {
            "exchange": "Bitstorage",
            "pair": "ITC/USDT",
            "last_price": last_price,
            "vwap": vwap,
            "volume_24h": volume_24h,
            "best_bid": best_bid,
            "best_ask": best_ask,
            "spread_pct": spread_pct
        }
    except Exception as e:
        print(f"Bitstorage fetch error: {e}")
        return None

def calculate_vwap(buy_orders: List[Dict], sell_orders: List[Dict]) -> float:
    """Calculate Volume Weighted Average Price from orderbook."""
    try:
        total_volume = 0
        weighted_sum = 0
        
        # Process buy orders
        for order in buy_orders:
            volume = float(order.get("volume", 0))
            rate = float(order.get("rate", 0))
            if volume > 0 and rate > 0:
                weighted_sum += volume * rate
                total_volume += volume
        
        # Process sell orders
        for order in sell_orders:
            volume = float(order.get("volume", 0))
            rate = float(order.get("rate", 0))
            if volume > 0 and rate > 0:
                weighted_sum += volume * rate
                total_volume += volume
        
        if total_volume > 0:
            return weighted_sum / total_volume
        return 0
    except Exception as e:
        print(f"VWAP calculation error: {e}")
        return 0
