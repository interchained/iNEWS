"""
Custom Exchange Aggregator for ITC/WITC Partner Exchanges
Fetches BTC/USDT ticker data from exchanges not supported by CCXT
Normalizes responses to match CCXT format for seamless integration
"""
import httpx
import asyncio
from typing import Dict, Optional, List
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

class CustomExchangeAggregator:
    """Aggregate BTC/USDT data from custom exchanges (non-CCXT)"""
    
    def __init__(self, timeout: int = 10):
        self.timeout = timeout
        self.exchanges = [
            'bitstorage',
            'dex-trade',
            'vindax',
            'exbitron',
            'indoex',
            'bitgoget'
        ]
    
    async def fetch_bitstorage_btc(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch BTC/USDT from Bitstorage"""
        try:
            url = "https://api.bitstorage.finance/v1/public/ticker?pair=BTCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
            
            ticker = data.get("data", {})
            
            return {
                'exchange': 'bitstorage',
                'symbol': 'BTC/USDT',
                'last': float(ticker.get('last', 0)),
                'bid': float(ticker.get('bid', 0)),
                'ask': float(ticker.get('ask', 0)),
                'volume': float(ticker.get('volume', 0)),
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.debug(f"Bitstorage BTC fetch failed: {e}")
            return None
    
    async def fetch_dextrade_btc(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch BTC/USDT from Dex-Trade"""
        try:
            url = "https://api.dex-trade.com/v1/public/ticker?pair=BTCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
            
            ticker = data.get("data", {})
            
            return {
                'exchange': 'dex-trade',
                'symbol': 'BTC/USDT',
                'last': float(ticker.get('last', 0)),
                'bid': float(ticker.get('bid', 0)),
                'ask': float(ticker.get('ask', 0)),
                'volume': float(ticker.get('volume', 0)),
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.debug(f"Dex-Trade BTC fetch failed: {e}")
            return None
    
    async def fetch_vindax_btc(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch BTC/USDT from Vindax"""
        try:
            url = "https://api.vindax.com/api/v1/returnTicker?symbol=BTCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            last = float(data.get('last', 0))
            if not last or last <= 0:
                return None
            
            return {
                'exchange': 'vindax',
                'symbol': 'BTC/USDT',
                'last': last,
                'bid': float(data.get('highestBid', 0)),
                'ask': float(data.get('lowestAsk', 0)),
                'volume': float(data.get('baseVolume', 0)),
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.debug(f"Vindax BTC fetch failed: {e}")
            return None
    
    async def fetch_exbitron_btc(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch BTC/USDT from Exbitron"""
        try:
            url = "https://api.exbitron.com/api/v1/trading/info/BTC-USDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            last = float(data.get('lastPrice', 0))
            if not last or last <= 0:
                return None
            
            return {
                'exchange': 'exbitron',
                'symbol': 'BTC/USDT',
                'last': last,
                'bid': float(data.get('bid', 0)),
                'ask': float(data.get('ask', 0)),
                'volume': float(data.get('volume', 0)),
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.debug(f"Exbitron BTC fetch failed: {e}")
            return None
    
    async def fetch_indoex_btc(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch BTC/USDT from Indoex"""
        try:
            url = "https://api.indoex.io/getSelectedMarket/BTC_USDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            last = float(data.get('last', 0))
            if not last or last <= 0:
                return None
            
            return {
                'exchange': 'indoex',
                'symbol': 'BTC/USDT',
                'last': last,
                'bid': float(data.get('highestBid', 0)),
                'ask': float(data.get('lowestAsk', 0)),
                'volume': float(data.get('baseVolume', 0)),
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.debug(f"Indoex BTC fetch failed: {e}")
            return None
    
    async def fetch_bitgoget_btc(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch BTC/USDT from BitGoGet"""
        try:
            url = "https://bitgoget.com/api/v2/spot/public/markets/btcusdt/tickers"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            last = float(data.get('close', 0))
            if not last or last <= 0:
                return None
            
            return {
                'exchange': 'bitgoget',
                'symbol': 'BTC/USDT',
                'last': last,
                'bid': float(data.get('buy', 0)),
                'ask': float(data.get('sell', 0)),
                'volume': float(data.get('vol', 0)),
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            logger.debug(f"BitGoGet BTC fetch failed: {e}")
            return None
    
    async def fetch_all_btc_tickers(self) -> List[Dict]:
        """
        Fetch BTC/USDT ticker from all custom exchanges in parallel
        Returns list of normalized ticker dicts matching CCXT format
        """
        async with httpx.AsyncClient() as client:
            results = await asyncio.gather(
                self.fetch_bitstorage_btc(client),
                self.fetch_dextrade_btc(client),
                self.fetch_vindax_btc(client),
                self.fetch_exbitron_btc(client),
                self.fetch_indoex_btc(client),
                self.fetch_bitgoget_btc(client),
                return_exceptions=True
            )
            
            valid_tickers = []
            for result in results:
                if isinstance(result, dict) and result.get('last', 0) > 0:
                    valid_tickers.append(result)
                elif isinstance(result, Exception):
                    logger.debug(f"Custom exchange fetch error: {result}")
            
            logger.info(f"✅ Custom exchanges BTC/USDT: {len(valid_tickers)}/{len(self.exchanges)} succeeded")
            return valid_tickers
