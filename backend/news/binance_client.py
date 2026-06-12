"""
Binance API Client for iNEWS
Direct REST API integration without CCXT
Supports all public endpoints for market data
"""
import httpx
import asyncio
from typing import Dict, List, Optional, Any
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class BinanceClient:
    """
    Binance REST API client for public market data
    No API keys required for public endpoints
    """
    
    BASE_URL = "https://api.binance.us/api/v3"
    
    def __init__(self, timeout: int = 10):
        """
        Initialize Binance client
        
        Args:
            timeout: Request timeout in seconds
        """
        self.timeout = timeout
        self.session = None
    
    async def _get_session(self) -> httpx.AsyncClient:
        """Get or create async HTTP session"""
        if self.session is None:
            self.session = httpx.AsyncClient(timeout=self.timeout)
        return self.session
    
    async def _request(self, endpoint: str, params: Optional[Dict] = None) -> Any:
        """
        Make async GET request to Binance API
        
        Args:
            endpoint: API endpoint (e.g., "/ticker/price")
            params: Query parameters
            
        Returns:
            JSON response
            
        Raises:
            httpx.HTTPError: On request failure
        """
        url = f"{self.BASE_URL}{endpoint}"
        session = await self._get_session()
        
        try:
            response = await session.get(url, params=params or {})
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            logger.error(f"Binance API error for {endpoint}: {e}")
            raise
    
    async def get_exchange_info(self) -> Dict:
        """
        Get all trading pairs and exchange metadata
        
        Returns:
            {
                "timezone": "UTC",
                "serverTime": 1234567890,
                "symbols": [
                    {
                        "symbol": "BTCUSDT",
                        "status": "TRADING",
                        "baseAsset": "BTC",
                        "quoteAsset": "USDT",
                        "baseAssetPrecision": 8,
                        "quotePrecision": 8,
                        ...
                    }
                ]
            }
        """
        return await self._request("/exchangeInfo")
    
    async def get_price(self, symbol: str) -> Dict:
        """
        Get latest price for a symbol
        
        Args:
            symbol: Trading pair (e.g., "BTCUSDT")
            
        Returns:
            {"symbol": "BTCUSDT", "price": "50000.00"}
        """
        return await self._request("/ticker/price", {"symbol": symbol})
    
    async def get_all_prices(self) -> List[Dict]:
        """
        Get latest prices for all symbols
        
        Returns:
            [{"symbol": "BTCUSDT", "price": "50000.00"}, ...]
        """
        return await self._request("/ticker/price")
    
    async def get_24h_stats(self, symbol: str) -> Dict:
        """
        Get 24-hour statistics for a symbol
        
        Args:
            symbol: Trading pair (e.g., "BTCUSDT")
            
        Returns:
            {
                "symbol": "BTCUSDT",
                "priceChange": "500.00",
                "priceChangePercent": "1.00",
                "weightedAvgPrice": "50250.00",
                "prevClosePrice": "50000.00",
                "lastPrice": "50500.00",
                "lastQty": "0.05",
                "bidPrice": "50499.00",
                "askPrice": "50501.00",
                "openPrice": "50000.00",
                "highPrice": "51000.00",
                "lowPrice": "49500.00",
                "volume": "12345.67",
                "quoteVolume": "620000000.00",
                "openTime": 1234567890000,
                "closeTime": 1234654290000,
                "firstId": 123456,
                "lastId": 234567,
                "count": 111111
            }
        """
        return await self._request("/ticker/24hr", {"symbol": symbol})
    
    async def get_all_24h_stats(self) -> List[Dict]:
        """
        Get 24-hour statistics for all symbols
        
        Returns:
            List of 24h stats for all trading pairs
        """
        return await self._request("/ticker/24hr")
    
    async def get_order_book(self, symbol: str, limit: int = 100) -> Dict:
        """
        Get order book (market depth) for a symbol
        
        Args:
            symbol: Trading pair (e.g., "BTCUSDT")
            limit: Number of levels (5, 10, 20, 50, 100, 500, 1000, 5000)
            
        Returns:
            {
                "lastUpdateId": 123456789,
                "bids": [["50000.00", "1.5"], ["49999.00", "2.0"]],
                "asks": [["50001.00", "1.2"], ["50002.00", "1.8"]]
            }
        """
        return await self._request("/depth", {"symbol": symbol, "limit": limit})
    
    async def get_recent_trades(self, symbol: str, limit: int = 500) -> List[Dict]:
        """
        Get recent trades for a symbol
        
        Args:
            symbol: Trading pair (e.g., "BTCUSDT")
            limit: Number of trades (max 1000)
            
        Returns:
            [
                {
                    "id": 123456,
                    "price": "50000.00",
                    "qty": "0.5",
                    "quoteQty": "25000.00",
                    "time": 1234567890000,
                    "isBuyerMaker": true,
                    "isBestMatch": true
                }
            ]
        """
        return await self._request("/trades", {"symbol": symbol, "limit": min(limit, 1000)})
    
    async def get_klines(
        self, 
        symbol: str, 
        interval: str = "1m", 
        limit: int = 500,
        start_time: Optional[int] = None,
        end_time: Optional[int] = None
    ) -> List[List]:
        """
        Get candlestick/kline data (OHLCV)
        
        Args:
            symbol: Trading pair (e.g., "BTCUSDT")
            interval: Interval (1m, 5m, 15m, 1h, 4h, 1d, 1w, 1M)
            limit: Number of candles (max 1000)
            start_time: Start timestamp in milliseconds
            end_time: End timestamp in milliseconds
            
        Returns:
            [
                [
                    1234567890000,      # Open time
                    "50000.00",         # Open
                    "51000.00",         # High
                    "49500.00",         # Low
                    "50500.00",         # Close
                    "1234.56",          # Volume
                    1234654290000,      # Close time
                    "62000000.00",      # Quote asset volume
                    1234,               # Number of trades
                    "617.28",           # Taker buy base volume
                    "31000000.00",      # Taker buy quote volume
                    "0"                 # Ignore
                ]
            ]
        """
        params = {
            "symbol": symbol,
            "interval": interval,
            "limit": min(limit, 1000)
        }
        
        if start_time:
            params["startTime"] = start_time
        if end_time:
            params["endTime"] = end_time
        
        return await self._request("/klines", params)
    
    async def get_avg_price(self, symbol: str) -> Dict:
        """
        Get current average price for a symbol
        
        Args:
            symbol: Trading pair (e.g., "BTCUSDT")
            
        Returns:
            {"mins": 5, "price": "50250.00"}
        """
        return await self._request("/avgPrice", {"symbol": symbol})
    
    async def get_book_ticker(self, symbol: Optional[str] = None) -> Any:
        """
        Get best bid/ask prices
        
        Args:
            symbol: Trading pair (optional, returns all if not specified)
            
        Returns:
            Single symbol:
                {
                    "symbol": "BTCUSDT",
                    "bidPrice": "50000.00",
                    "bidQty": "1.5",
                    "askPrice": "50001.00",
                    "askQty": "1.2"
                }
            All symbols:
                [{"symbol": "BTCUSDT", ...}, ...]
        """
        params = {"symbol": symbol} if symbol else {}
        return await self._request("/ticker/bookTicker", params)
    
    async def close(self):
        """Close HTTP session"""
        if self.session:
            await self.session.aclose()
            self.session = None

    async def __aenter__(self):
        """Async context manager entry"""
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit"""
        await self.close()


# Convenience functions for common operations

async def get_btc_price() -> float:
    """Get current BTC/USDT price"""
    async with BinanceClient() as client:
        data = await client.get_price("BTCUSDT")
        return float(data["price"])

async def get_top_coins(limit: int = 20) -> List[Dict]:
    """
    Get top cryptocurrencies by 24h volume
    
    Returns:
        [
            {
                "symbol": "BTCUSDT",
                "price": 50000.00,
                "change_24h": 1.5,
                "volume_24h": 1234567890.0,
                "high_24h": 51000.00,
                "low_24h": 49500.00
            }
        ]
    """
    async with BinanceClient() as client:
        stats = await client.get_all_24h_stats()
        
        # Filter USDT pairs only
        usdt_pairs = [s for s in stats if s["symbol"].endswith("USDT")]
        
        # Sort by 24h volume (quote volume)
        usdt_pairs.sort(key=lambda x: float(x.get("quoteVolume", 0)), reverse=True)
        
        # Format top results
        top_coins = []
        for stat in usdt_pairs[:limit]:
            try:
                top_coins.append({
                    "symbol": stat["symbol"],
                    "base_asset": stat["symbol"].replace("USDT", ""),
                    "price": float(stat["lastPrice"]),
                    "change_24h": float(stat["priceChangePercent"]),
                    "volume_24h": float(stat["quoteVolume"]),
                    "high_24h": float(stat["highPrice"]),
                    "low_24h": float(stat["lowPrice"]),
                    "trades_24h": stat["count"]
                })
            except (ValueError, KeyError) as e:
                logger.warning(f"Skipping {stat.get('symbol')}: {e}")
                continue
        
        return top_coins

async def get_multi_coin_prices(symbols: List[str]) -> Dict[str, float]:
    """
    Get prices for multiple coins efficiently
    
    Args:
        symbols: List of symbols (e.g., ["BTCUSDT", "ETHUSDT"])
        
    Returns:
        {"BTCUSDT": 50000.00, "ETHUSDT": 3000.00}
    """
    async with BinanceClient() as client:
        all_prices = await client.get_all_prices()
        
        # Create lookup dict
        price_map = {p["symbol"]: float(p["price"]) for p in all_prices}
        
        # Return requested symbols
        return {s: price_map.get(s, 0.0) for s in symbols}
