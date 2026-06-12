"""
ITC Multi-Source Aggregator
Fetches ITC (native) and WITC (wrapped) price data from 10 sources and calculates separate VWAPs

ITC Native Sources: Bitstorage (USDT+USDC), Gamexchange, Dex-Trade (USDT+USDC), Vindax
WITC Wrapped Sources: Indoex, Exbitron, BitGoGet, PancakeSwap

Contract Info:
- ITC Source Code: https://github.com/interchained/interchained
- WITC Contract: 0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1 (BSC)
"""
import httpx
import logging
from typing import Dict, List, Tuple, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

class ITCAggregator:
    """Aggregates ITC (native) and WITC (wrapped) price data from multiple sources"""
    
    def __init__(self):
        self.timeout = 10.0
    
    async def fetch_exbitron(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from Exbitron WITC/USDT"""
        try:
            ticker_url = "https://api.exbitron.com/api/v1/trading/info/WITC-USDT"
            resp = await client.get(ticker_url, timeout=self.timeout)
            data = resp.json()
            
            market = data.get("data", {}).get("market", {})
            dynamics = market.get("marketDynamics", {})
            
            price = float(dynamics.get("lastPrice", 0))
            volume = float(dynamics.get("volume24h", 0))
            
            return (price, volume, "Exbitron")
        except Exception as e:
            logger.debug(f"Exbitron fetch failed: {e}")
            return None
    
    async def fetch_dextrade(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from Dex-Trade ITC/USDT"""
        try:
            url = "https://api.dex-trade.com/v1/public/ticker?pair=ITCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
                
            ticker = data.get("data", {})
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("volume_24H", 0))
            
            return (price, volume, "Dex-Trade")
        except Exception as e:
            logger.debug(f"Dex-Trade fetch failed: {e}")
            return None
    
    async def fetch_vindax(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from Vindax ITC/USDT (ticker shows WITC but it's actually native ITC)"""
        try:
            url = "https://api.vindax.com/api/v1/returnTicker?symbol=WITCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            ticker = data.get("WITC_USDT", {})
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("baseVolume", 0))
            
            return (price, volume, "Vindax")
        except Exception as e:
            logger.debug(f"Vindax fetch failed: {e}")
            return None
    
    async def fetch_bitgoget(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from BitGoGet WITC/USDT"""
        try:
            url = "https://bitgoget.com/api/v2/spot/public/markets/witcusdt/tickers"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            ticker = data.get("ticker", {})
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("vol", 0))
            
            return (price, volume, "BitGoGet")
        except Exception as e:
            logger.debug(f"BitGoGet fetch failed: {e}")
            return None
    
    async def fetch_indoex(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from indoex WITC/USDT"""
        try:
            url = "https://api.indoex.io/getSelectedMarket/WITC_USDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            market_details = data.get("marketdetails", [])
            if not market_details:
                return None
                
            ticker = market_details[0]
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("baseVolume", 0))
            
            return (price, volume, "indoex")
        except Exception as e:
            logger.debug(f"indoex fetch failed: {e}")
            return None
    
    async def fetch_bitstorage(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from bitstorage.finance ITC/USDT"""
        try:
            url = "https://api.bitstorage.finance/v1/public/ticker?pair=ITCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
                
            ticker = data.get("data", {})
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("volume_24H", 0))
            
            return (price, volume, "bitstorage.finance")
        except Exception as e:
            logger.debug(f"bitstorage.finance fetch failed: {e}")
            return None
    
    async def fetch_bitstorage_usdc(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from bitstorage.finance ITC/USDC"""
        try:
            url = "https://api.bitstorage.finance/v1/public/ticker?pair=ITCUSDC"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
                
            ticker = data.get("data", {})
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("volume_24H", 0))
            
            return (price, volume, "bitstorage.finance USDC")
        except Exception as e:
            logger.debug(f"bitstorage.finance USDC fetch failed: {e}")
            return None
    
    async def fetch_dextrade_usdc(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from Dex-Trade ITC/USDC"""
        try:
            url = "https://api.dex-trade.com/v1/public/ticker?pair=ITCUSDC"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
                
            ticker = data.get("data", {})
            price = float(ticker.get("last", 0))
            volume = float(ticker.get("volume_24H", 0))
            
            return (price, volume, "Dex-Trade USDC")
        except Exception as e:
            logger.debug(f"Dex-Trade USDC fetch failed: {e}")
            return None
    
    async def fetch_gamexchange(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from GameXchange ITC-USDX"""
        try:
            url = "https://app.gamexchange.org/load_markets.php"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            for market in data:
                if market.get("market") == "ITC-USDX":
                    price = float(market.get("price", 0) or 0)
                    volume = float(market.get("volume", 0) or 0)
                    return (price, volume, "GameXchange")
            
            return None
        except Exception as e:
            logger.debug(f"GameXchange fetch failed: {e}")
            return None
    
    async def fetch_pancakeswap(self, client: httpx.AsyncClient) -> Optional[Tuple[float, float, str]]:
        """Fetch from PancakeSwap wITC/WBNB via GeckoTerminal"""
        try:
            pool_address = "0x3d1dbd7b5518f161f2827dc94a519987249c1aaf"
            url = f"https://api.geckoterminal.com/api/v2/networks/bsc/pools/{pool_address}"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            attributes = data.get("data", {}).get("attributes", {})
            price = float(attributes.get("base_token_price_usd", 0))
            volume_usd = float(attributes.get("volume_usd", {}).get("h24", 0))
            volume_itc = volume_usd / price if price > 0 else 0
            
            return (price, volume_itc, "PancakeSwap")
        except Exception as e:
            logger.debug(f"PancakeSwap fetch failed: {e}")
            return None
    
    async def aggregate_itc_vwap(self) -> Dict:
        """Fetch from all sources and calculate separate VWAPs for ITC (native) and WITC (wrapped)"""
        async with httpx.AsyncClient() as client:
            # Fetch from all sources in parallel (removed seed.interchained.org)
            results = await asyncio.gather(
                # ITC Native Sources (USDT pairs)
                self.fetch_bitstorage(client),
                self.fetch_gamexchange(client),
                self.fetch_dextrade(client),
                self.fetch_vindax(client),
                # ITC Native Sources (USDC pairs)
                self.fetch_bitstorage_usdc(client),
                self.fetch_dextrade_usdc(client),
                # WITC Wrapped Sources
                self.fetch_indoex(client),
                self.fetch_exbitron(client),
                self.fetch_bitgoget(client),
                self.fetch_pancakeswap(client),
                return_exceptions=True
            )
            
            # ITC Native source names (includes both USDT and USDC pairs)
            itc_sources = {"bitstorage.finance", "bitstorage.finance USDC", "GameXchange", "Dex-Trade", "Dex-Trade USDC", "Vindax"}
            
            # WITC Wrapped source names
            witc_sources = {"indoex", "Exbitron", "BitGoGet", "PancakeSwap"}
            
            # Split results into ITC and WITC
            itc_data = []
            witc_data = []
            all_source_data = {}
            
            for result in results:
                if result and not isinstance(result, Exception):
                    price, volume, source_name = result
                    if price > 0:
                        all_source_data[source_name] = {
                            "price": price,
                            "volume": volume
                        }
                        
                        if source_name in itc_sources:
                            itc_data.append((price, volume, source_name))
                        elif source_name in witc_sources:
                            witc_data.append((price, volume, source_name))
            
            # Calculate ITC VWAP
            itc_vwap_result = self._calculate_vwap(itc_data, "ITC")
            
            # Calculate WITC VWAP
            witc_vwap_result = self._calculate_vwap(witc_data, "WITC")
            
            # Calculate combined metrics for backward compatibility
            all_data = itc_data + witc_data
            combined_vwap_result = self._calculate_vwap(all_data, "Combined")
            
            logger.info(f"✅ ITC VWAP: ${itc_vwap_result['vwap']:.6f} from {itc_vwap_result['source_count']} sources")
            logger.info(f"✅ WITC VWAP: ${witc_vwap_result['vwap']:.6f} from {witc_vwap_result['source_count']} sources")
            
            return {
                # Combined data (for backward compatibility)
                "vwap": combined_vwap_result["vwap"],
                "source_count": combined_vwap_result["source_count"],
                "volume_24h": combined_vwap_result["volume_24h"],
                "high_24h": combined_vwap_result["high_24h"],
                "low_24h": combined_vwap_result["low_24h"],
                "change_24h": combined_vwap_result["change_24h"],
                "sources": all_source_data,
                
                # ITC Native data
                "itc": {
                    "vwap": itc_vwap_result["vwap"],
                    "source_count": itc_vwap_result["source_count"],
                    "volume_24h": itc_vwap_result["volume_24h"],
                    "high_24h": itc_vwap_result["high_24h"],
                    "low_24h": itc_vwap_result["low_24h"],
                    "change_24h": itc_vwap_result["change_24h"],
                    "sources": [s for s in all_source_data.keys() if s in itc_sources],
                    "github": "https://github.com/interchained/interchained"
                },
                
                # WITC Wrapped data
                "witc": {
                    "vwap": witc_vwap_result["vwap"],
                    "source_count": witc_vwap_result["source_count"],
                    "volume_24h": witc_vwap_result["volume_24h"],
                    "high_24h": witc_vwap_result["high_24h"],
                    "low_24h": witc_vwap_result["low_24h"],
                    "change_24h": witc_vwap_result["change_24h"],
                    "sources": [s for s in all_source_data.keys() if s in witc_sources],
                    "contract": "0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1",
                    "chain": "BSC"
                }
            }
    
    def _calculate_vwap(self, data: List[Tuple[float, float, str]], asset_type: str) -> Dict:
        """Helper to calculate VWAP for a list of (price, volume, source) tuples"""
        if not data:
            return {
                "vwap": 0,
                "source_count": 0,
                "volume_24h": 0,
                "high_24h": 0,
                "low_24h": 0,
                "change_24h": 0
            }
        
        # Calculate VWAP
        total_volume = sum(vol for _, vol, _ in data)
        
        if total_volume > 0:
            vwap = sum(price * vol for price, vol, _ in data) / total_volume
        else:
            # Simple average if no volume data
            vwap = sum(price for price, _, _ in data) / len(data)
        
        # Calculate high/low/change
        prices = [price for price, _, _ in data]
        high_24h = max(prices)
        low_24h = min(prices)
        change_24h = ((vwap - low_24h) / low_24h * 100) if low_24h > 0 else 0
        
        return {
            "vwap": vwap,
            "source_count": len(data),
            "volume_24h": total_volume,
            "high_24h": high_24h,
            "low_24h": low_24h,
            "change_24h": change_24h
        }
    
    async def fetch_bitstorage_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from bitstorage.finance ITC/USDT"""
        try:
            url = "https://api.bitstorage.finance/v1/public/book?pair=ITCUSDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
            
            book_data = data.get("data", {})
            # bitstorage uses "sell" for asks and "buy" for bids
            # Fields are "rate" (price) and "volume" (amount)
            sell_orders = book_data.get("sell", [])
            buy_orders = book_data.get("buy", [])
            
            # Convert to standard format: [price, amount]
            formatted_asks = [[float(order["rate"]), float(order["volume"])] for order in sell_orders[:20]]
            formatted_bids = [[float(order["rate"]), float(order["volume"])] for order in buy_orders[:20]]
            
            return {
                "exchange": "bitstorage.finance",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"bitstorage.finance orderbook fetch failed: {e}")
            return None
    
    async def fetch_dextrade_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from Dex-Trade ITC/USDT"""
        try:
            url = "https://api.dex-trade.com/v1/public/book?pair=ITCUSDT&limit=100"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
            
            book_data = data.get("data", {})
            # dex-trade uses "sell" for asks and "buy" for bids
            # Fields are "rate" (price) and "volume" (amount)
            sell_orders = book_data.get("sell", [])
            buy_orders = book_data.get("buy", [])
            
            # Convert to standard format: [price, amount]
            formatted_asks = [[float(order["rate"]), float(order["volume"])] for order in sell_orders[:20]]
            formatted_bids = [[float(order["rate"]), float(order["volume"])] for order in buy_orders[:20]]
            
            return {
                "exchange": "Dex-Trade",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"Dex-Trade orderbook fetch failed: {e}")
            return None
    
    async def fetch_bitstorage_usdc_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from bitstorage.finance ITC/USDC"""
        try:
            url = "https://api.bitstorage.finance/v1/public/book?pair=ITCUSDC"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
            
            book_data = data.get("data", {})
            sell_orders = book_data.get("sell", [])
            buy_orders = book_data.get("buy", [])
            
            formatted_asks = [[float(order["rate"]), float(order["volume"])] for order in sell_orders[:20]]
            formatted_bids = [[float(order["rate"]), float(order["volume"])] for order in buy_orders[:20]]
            
            return {
                "exchange": "bitstorage.finance USDC",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"bitstorage.finance USDC orderbook fetch failed: {e}")
            return None
    
    async def fetch_dextrade_usdc_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from Dex-Trade ITC/USDC"""
        try:
            url = "https://api.dex-trade.com/v1/public/book?pair=ITCUSDC&limit=100"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if not data.get("status"):
                return None
            
            book_data = data.get("data", {})
            sell_orders = book_data.get("sell", [])
            buy_orders = book_data.get("buy", [])
            
            formatted_asks = [[float(order["rate"]), float(order["volume"])] for order in sell_orders[:20]]
            formatted_bids = [[float(order["rate"]), float(order["volume"])] for order in buy_orders[:20]]
            
            return {
                "exchange": "Dex-Trade USDC",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"Dex-Trade USDC orderbook fetch failed: {e}")
            return None
    
    async def fetch_vindax_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from Vindax ITC/USDT (symbol says WITCUSDT but it's native ITC)"""
        try:
            url = "https://api.vindax.com/api/v1/depth?symbol=WITCUSDT&limit=100"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            # Vindax returns {"bids": [[price, amount], ...], "asks": [[price, amount], ...]}
            bids = data.get("bids", [])
            asks = data.get("asks", [])
            
            if not bids or not asks:
                return None
            
            # Already in [price, amount] format, just convert to floats
            formatted_asks = [[float(p), float(q)] for p, q in asks[:20]]
            formatted_bids = [[float(p), float(q)] for p, q in bids[:20]]
            
            return {
                "exchange": "Vindax",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"Vindax orderbook fetch failed: {e}")
            return None
    
    async def fetch_gamexchange_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from GameXchange ITC/USDX"""
        try:
            url = "https://app.gamexchange.org/ITC-USDX/get_orders.php"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if data.get("status") != "success":
                return None
            
            # GameXchange returns {"buy_orders": [...], "sell_orders": [...]}
            # Fields: "price", "total_amount", "volume"
            buy_orders = data.get("buy_orders", [])
            sell_orders = data.get("sell_orders", [])
            
            if not buy_orders or not sell_orders:
                return None
            
            # Convert to [price, amount] format
            formatted_bids = [[float(order["price"]), float(order["total_amount"])] for order in buy_orders[:20]]
            formatted_asks = [[float(order["price"]), float(order["total_amount"])] for order in sell_orders[:20]]
            
            return {
                "exchange": "GameXchange",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"GameXchange orderbook fetch failed: {e}")
            return None
    
    async def fetch_exbitron_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from Exbitron WITC/USDT"""
        try:
            url = "https://api.exbitron.com/api/v1/orderbook/WITC-USDT?limit=200"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            # Exbitron returns {"bids": [[price, qty], ...], "asks": [[price, qty], ...]}
            bids = data.get("bids", [])
            asks = data.get("asks", [])
            
            if not bids or not asks:
                return None
            
            # Already in [price, amount] format, just convert to floats
            formatted_asks = [[float(p), float(q)] for p, q in asks[:20]]
            formatted_bids = [[float(p), float(q)] for p, q in bids[:20]]
            
            return {
                "exchange": "Exbitron",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"Exbitron orderbook fetch failed: {e}")
            return None
    
    async def fetch_indoex_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from Indoex WITC/USDT"""
        try:
            url = "https://api.indoex.io/getOrderBook/WITC_USDT"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            if data.get("status") != 1:
                return None
            
            orderbook = data.get("orderbook", [])
            if not orderbook:
                return None
            
            # Separate buy and sell orders
            # "ordertype": "Sell Order" or "Buy Order"
            # "cost": price in USDT
            # "coins": amount of WITC
            bids = []
            asks = []
            
            for order in orderbook:
                ordertype = order.get("ordertype", "")
                price = float(order.get("cost", 0))
                amount = float(order.get("coins", 0))
                
                if price > 0 and amount > 0:
                    if ordertype == "Buy Order":
                        bids.append([price, amount])
                    elif ordertype == "Sell Order":
                        asks.append([price, amount])
            
            if not bids or not asks:
                return None
            
            # Take top 20
            formatted_asks = asks[:20]
            formatted_bids = bids[:20]
            
            return {
                "exchange": "Indoex",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"Indoex orderbook fetch failed: {e}")
            return None
    
    async def fetch_bitgoget_orderbook(self, client: httpx.AsyncClient) -> Optional[Dict]:
        """Fetch orderbook from BitGoGet WITC/USDT"""
        try:
            url = "https://bitgoget.com/api/v2/spot/public/markets/witcusdt/depth?limit=100"
            resp = await client.get(url, timeout=self.timeout)
            data = resp.json()
            
            # BitGoGet returns {"asks": [[price, amount], ...], "bids": [[price, amount], ...]}
            bids = data.get("bids", [])
            asks = data.get("asks", [])
            
            if not bids or not asks:
                return None
            
            # Already in [price, amount] format, just convert to floats
            formatted_asks = [[float(p), float(q)] for p, q in asks[:20]]
            formatted_bids = [[float(p), float(q)] for p, q in bids[:20]]
            
            return {
                "exchange": "BitGoGet",
                "asks": formatted_asks,
                "bids": formatted_bids
            }
        except Exception as e:
            logger.debug(f"BitGoGet orderbook fetch failed: {e}")
            return None
    
    async def aggregate_itc_orderbook(self) -> Dict:
        """Fetch ITC native orderbooks (Bitstorage + Dex-Trade + Vindax + GameXchange + USDC pairs) - returns CombinedOrderBook format"""
        async with httpx.AsyncClient() as client:
            # Fetch from ITC native exchanges (USDT and USDC pairs)
            results = await asyncio.gather(
                self.fetch_bitstorage_orderbook(client),
                self.fetch_dextrade_orderbook(client),
                self.fetch_vindax_orderbook(client),
                self.fetch_gamexchange_orderbook(client),
                self.fetch_bitstorage_usdc_orderbook(client),
                self.fetch_dextrade_usdc_orderbook(client),
                return_exceptions=True
            )
            
            # Combine all orderbooks
            all_bids = []
            all_asks = []
            exchanges_count = 0
            
            for result in results:
                if result and not isinstance(result, Exception):
                    exchange_name = result["exchange"]
                    exchanges_count += 1
                    
                    # Add exchange label to each order
                    for price, amount in result["bids"]:
                        all_bids.append({"price": price, "amount": amount, "exchange": exchange_name})
                    
                    for price, amount in result["asks"]:
                        all_asks.append({"price": price, "amount": amount, "exchange": exchange_name})
            
            if not all_bids or not all_asks:
                return {
                    "timestamp": datetime.utcnow().isoformat(),
                    "exchanges_count": 0,
                    "total_bid_volume": 0.0,
                    "total_ask_volume": 0.0,
                    "best_bid": None,
                    "best_ask": None,
                    "spread": None,
                    "mid_price": None,
                    "bids_top_10": [],
                    "asks_top_10": []
                }
            
            # Sort bids (highest price first) and asks (lowest price first)
            all_bids.sort(key=lambda x: x["price"], reverse=True)
            all_asks.sort(key=lambda x: x["price"])
            
            # Get top 10 from each side
            bids_top_10 = all_bids[:10]
            asks_top_10 = all_asks[:10]
            
            # Calculate best bid/ask
            best_bid = bids_top_10[0] if bids_top_10 else None
            best_ask = asks_top_10[0] if asks_top_10 else None
            
            # Calculate spread and mid price
            spread = (best_ask["price"] - best_bid["price"]) if (best_bid and best_ask) else 0
            mid_price = ((best_bid["price"] + best_ask["price"]) / 2) if (best_bid and best_ask) else 0
            
            # Calculate total volumes
            total_bid_volume = sum(bid["amount"] for bid in bids_top_10)
            total_ask_volume = sum(ask["amount"] for ask in asks_top_10)
            
            return {
                "timestamp": datetime.utcnow().isoformat(),
                "exchanges_count": exchanges_count,
                "total_bid_volume": total_bid_volume,
                "total_ask_volume": total_ask_volume,
                "best_bid": {"price": best_bid["price"], "amount": best_bid["amount"]} if best_bid else None,
                "best_ask": {"price": best_ask["price"], "amount": best_ask["amount"]} if best_ask else None,
                "spread": spread,
                "mid_price": mid_price,
                "bids_top_10": bids_top_10,
                "asks_top_10": asks_top_10
            }
    
    async def aggregate_witc_orderbook(self) -> Dict:
        """Fetch WITC wrapped orderbooks (Exbitron + Indoex + BitGoGet) - returns CombinedOrderBook format"""
        async with httpx.AsyncClient() as client:
            # Fetch from WITC wrapped exchanges
            results = await asyncio.gather(
                self.fetch_exbitron_orderbook(client),
                self.fetch_indoex_orderbook(client),
                self.fetch_bitgoget_orderbook(client),
                return_exceptions=True
            )
            
            # Combine all orderbooks
            all_bids = []
            all_asks = []
            exchanges_count = 0
            
            for result in results:
                if result and not isinstance(result, Exception):
                    exchange_name = result["exchange"]
                    exchanges_count += 1
                    
                    # Add exchange label to each order
                    for price, amount in result["bids"]:
                        all_bids.append({"price": price, "amount": amount, "exchange": exchange_name})
                    
                    for price, amount in result["asks"]:
                        all_asks.append({"price": price, "amount": amount, "exchange": exchange_name})
            
            if not all_bids or not all_asks:
                return {
                    "timestamp": datetime.utcnow().isoformat(),
                    "exchanges_count": 0,
                    "total_bid_volume": 0.0,
                    "total_ask_volume": 0.0,
                    "best_bid": None,
                    "best_ask": None,
                    "spread": None,
                    "mid_price": None,
                    "bids_top_10": [],
                    "asks_top_10": []
                }
            
            # Sort bids (highest price first) and asks (lowest price first)
            all_bids.sort(key=lambda x: x["price"], reverse=True)
            all_asks.sort(key=lambda x: x["price"])
            
            # Get top 10 from each side
            bids_top_10 = all_bids[:10]
            asks_top_10 = all_asks[:10]
            
            # Calculate best bid/ask
            best_bid = bids_top_10[0] if bids_top_10 else None
            best_ask = asks_top_10[0] if asks_top_10 else None
            
            # Calculate spread and mid price
            spread = (best_ask["price"] - best_bid["price"]) if (best_bid and best_ask) else 0
            mid_price = ((best_bid["price"] + best_ask["price"]) / 2) if (best_bid and best_ask) else 0
            
            # Calculate total volumes
            total_bid_volume = sum(bid["amount"] for bid in bids_top_10)
            total_ask_volume = sum(ask["amount"] for ask in asks_top_10)
            
            return {
                "timestamp": datetime.utcnow().isoformat(),
                "exchanges_count": exchanges_count,
                "total_bid_volume": total_bid_volume,
                "total_ask_volume": total_ask_volume,
                "best_bid": {"price": best_bid["price"], "amount": best_bid["amount"]} if best_bid else None,
                "best_ask": {"price": best_ask["price"], "amount": best_ask["amount"]} if best_ask else None,
                "spread": spread,
                "mid_price": mid_price,
                "bids_top_10": bids_top_10,
                "asks_top_10": asks_top_10
            }


# Import asyncio at the top if not already present
import asyncio
