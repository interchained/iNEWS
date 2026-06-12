"""
LEGENDARY Trade Stream Aggregator
Real-time trading activity from 67 exchanges combined into volume-weighted unified stream
This is the REAL market intelligence!
"""
import asyncio
import ccxt
from typing import Dict, List, Optional, Deque
from collections import deque
from datetime import datetime, timedelta
import logging
from decimal import Decimal
import statistics

from news.aggregator import PRIORITY_EXCHANGES, WORKING_EXCHANGES

logger = logging.getLogger(__name__)

class Trade:
    """Single trade from any exchange"""
    def __init__(self, exchange: str, symbol: str, price: float, amount: float, 
                 side: str, timestamp: int):
        self.exchange = exchange
        self.symbol = symbol
        self.price = Decimal(str(price))
        self.amount = Decimal(str(amount))
        self.side = side  # 'buy' or 'sell'
        self.timestamp = timestamp
        self.volume_usd = self.price * self.amount
        
    def to_dict(self) -> Dict:
        return {
            'exchange': self.exchange,
            'symbol': self.symbol,
            'price': float(self.price),
            'amount': float(self.amount),
            'side': self.side,
            'timestamp': self.timestamp,
            'volume_usd': float(self.volume_usd),
            'datetime': datetime.fromtimestamp(self.timestamp / 1000).isoformat()
        }

class VolumeWeightedTradeStream:
    """
    Aggregates trades from multiple exchanges
    Calculates volume-weighted average price (VWAP) over time windows
    """
    
    def __init__(self, symbol: str = 'BTC/USDT', window_seconds: int = 60):
        self.symbol = symbol
        self.window_seconds = window_seconds
        self.trades: Deque[Trade] = deque(maxlen=1000)  # Keep last 1000 trades
        self.exchanges = {}
        
    def add_trade(self, trade: Trade):
        """Add trade to stream"""
        self.trades.append(trade)
        
        # Update exchange volume stats
        if trade.exchange not in self.exchanges:
            self.exchanges[trade.exchange] = {
                'total_volume': Decimal('0'),
                'trade_count': 0,
                'last_price': trade.price
            }
        
        self.exchanges[trade.exchange]['total_volume'] += trade.volume_usd
        self.exchanges[trade.exchange]['trade_count'] += 1
        self.exchanges[trade.exchange]['last_price'] = trade.price
    
    def get_recent_trades(self, seconds: int = 60) -> List[Trade]:
        """Get trades within time window"""
        cutoff = (datetime.utcnow() - timedelta(seconds=seconds)).timestamp() * 1000
        return [t for t in self.trades if t.timestamp >= cutoff]
    
    def calculate_vwap(self, seconds: int = 60) -> Optional[float]:
        """Calculate VWAP over time window"""
        recent = self.get_recent_trades(seconds)
        if not recent:
            return None
        
        total_volume = sum(t.volume_usd for t in recent)
        if total_volume == 0:
            return None
        
        vwap = sum(t.price * t.volume_usd for t in recent) / total_volume
        return float(vwap)
    
    def get_trade_flow(self, seconds: int = 60) -> Dict:
        """
        Calculate buy/sell pressure over time window
        Positive = more buying, Negative = more selling
        """
        recent = self.get_recent_trades(seconds)
        if not recent:
            return {'buy_volume': 0, 'sell_volume': 0, 'net_flow': 0, 'pressure': 0}
        
        buy_volume = sum(t.volume_usd for t in recent if t.side == 'buy')
        sell_volume = sum(t.volume_usd for t in recent if t.side == 'sell')
        net_flow = buy_volume - sell_volume
        
        total = buy_volume + sell_volume
        pressure = (net_flow / total * 100) if total > 0 else 0
        
        return {
            'buy_volume': float(buy_volume),
            'sell_volume': float(sell_volume),
            'net_flow': float(net_flow),
            'pressure': float(pressure)  # -100 to +100
        }
    
    def get_exchange_distribution(self) -> List[Dict]:
        """Get volume distribution across exchanges"""
        total_volume = sum(e['total_volume'] for e in self.exchanges.values())
        
        distribution = []
        for exchange, stats in sorted(
            self.exchanges.items(), 
            key=lambda x: x[1]['total_volume'], 
            reverse=True
        ):
            share = (stats['total_volume'] / total_volume * 100) if total_volume > 0 else 0
            distribution.append({
                'exchange': exchange,
                'volume': float(stats['total_volume']),
                'share': float(share),
                'trades': stats['trade_count'],
                'last_price': float(stats['last_price'])
            })
        
        return distribution
    
    def get_statistics(self, seconds: int = 60) -> Dict:
        """Get comprehensive statistics"""
        recent = self.get_recent_trades(seconds)
        
        if not recent:
            return {
                'vwap': None,
                'trades_count': 0,
                'total_volume': 0,
                'avg_trade_size': 0,
                'price_range': {'min': 0, 'max': 0, 'spread': 0}
            }
        
        prices = [float(t.price) for t in recent]
        volumes = [float(t.volume_usd) for t in recent]
        
        return {
            'vwap': self.calculate_vwap(seconds),
            'trades_count': len(recent),
            'total_volume': sum(volumes),
            'avg_trade_size': statistics.mean(volumes),
            'price_range': {
                'min': min(prices),
                'max': max(prices),
                'spread': max(prices) - min(prices),
                'std_dev': statistics.stdev(prices) if len(prices) > 1 else 0
            },
            'trade_flow': self.get_trade_flow(seconds),
            'exchanges_active': len(set(t.exchange for t in recent))
        }

class MultiExchangeTradeAggregator:
    """
    Fetch recent trades from multiple exchanges and aggregate them
    Creates unified trade stream for LEGENDARY charts
    """
    
    def __init__(self, exchanges: Optional[List[str]] = None):
        self.exchanges = exchanges or PRIORITY_EXCHANGES
        self.exchange_clients = {}
        self.streams = {}  # symbol -> VolumeWeightedTradeStream
    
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
    
    async def fetch_recent_trades(self, exchange_id: str, symbol: str, limit: int = 100) -> List[Trade]:
        """Fetch recent trades from single exchange"""
        try:
            exchange = self._get_exchange_client(exchange_id)
            if not exchange:
                return []
            
            # Fetch trades
            trades = await asyncio.to_thread(exchange.fetch_trades, symbol, limit=limit)
            
            # Convert to Trade objects
            return [
                Trade(
                    exchange=exchange_id,
                    symbol=symbol,
                    price=t['price'],
                    amount=t['amount'],
                    side=t['side'],
                    timestamp=t['timestamp']
                )
                for t in trades if t.get('price') and t.get('amount')
            ]
        
        except Exception as e:
            logger.debug(f"{exchange_id} trades error for {symbol}: {str(e)[:50]}")
            return []
    
    async def aggregate_trades(self, symbol: str = 'BTC/USDT', limit_per_exchange: int = 50) -> VolumeWeightedTradeStream:
        """
        Fetch and aggregate trades from all exchanges
        Creates unified volume-weighted stream
        """
        # Get or create stream
        if symbol not in self.streams:
            self.streams[symbol] = VolumeWeightedTradeStream(symbol)
        
        stream = self.streams[symbol]
        
        # Fetch from all exchanges in parallel
        tasks = [
            self.fetch_recent_trades(ex, symbol, limit_per_exchange) 
            for ex in self.exchanges
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Add all trades to stream
        for trades in results:
            if isinstance(trades, list):
                for trade in trades:
                    stream.add_trade(trade)
        
        return stream
    
    async def get_unified_chart_data(self, symbol: str = 'BTC/USDT', 
                                      window_seconds: int = 300) -> Dict:
        """
        Get unified chart data showing volume-weighted trading activity
        Perfect for LEGENDARY hybrid charts!
        """
        stream = await self.aggregate_trades(symbol)
        
        # Get recent trades for charting
        recent_trades = stream.get_recent_trades(window_seconds)
        
        # Group trades into time buckets (1-second intervals)
        buckets = {}
        for trade in recent_trades:
            bucket_time = (trade.timestamp // 1000) * 1000  # Round to second
            if bucket_time not in buckets:
                buckets[bucket_time] = {
                    'timestamp': bucket_time,
                    'trades': [],
                    'total_volume': Decimal('0'),
                    'buy_volume': Decimal('0'),
                    'sell_volume': Decimal('0')
                }
            
            buckets[bucket_time]['trades'].append(trade)
            buckets[bucket_time]['total_volume'] += trade.volume_usd
            
            if trade.side == 'buy':
                buckets[bucket_time]['buy_volume'] += trade.volume_usd
            else:
                buckets[bucket_time]['sell_volume'] += trade.volume_usd
        
        # Convert to chart data points
        chart_data = []
        for bucket_time in sorted(buckets.keys()):
            bucket = buckets[bucket_time]
            trades = bucket['trades']
            
            # Calculate VWAP for this bucket
            total_vol = bucket['total_volume']
            vwap = sum(t.price * t.volume_usd for t in trades) / total_vol if total_vol > 0 else 0
            
            prices = [float(t.price) for t in trades]
            
            chart_data.append({
                'timestamp': bucket_time,
                'datetime': datetime.fromtimestamp(bucket_time / 1000).isoformat(),
                'vwap': float(vwap),
                'high': max(prices),
                'low': min(prices),
                'open': prices[0] if prices else 0,
                'close': prices[-1] if prices else 0,
                'volume': float(bucket['total_volume']),
                'buy_volume': float(bucket['buy_volume']),
                'sell_volume': float(bucket['sell_volume']),
                'trades_count': len(trades),
                'exchanges': len(set(t.exchange for t in trades))
            })
        
        # Get statistics
        stats = stream.get_statistics(window_seconds)
        distribution = stream.get_exchange_distribution()
        
        return {
            'symbol': symbol,
            'window_seconds': window_seconds,
            'chart_data': chart_data,
            'statistics': stats,
            'exchange_distribution': distribution[:10],  # Top 10 exchanges
            'total_trades': len(recent_trades),
            'timestamp': datetime.utcnow().isoformat()
        }

# Global aggregator instance
trade_aggregator = MultiExchangeTradeAggregator()

# Convenience functions
async def get_btc_trade_stream() -> Dict:
    """Get BTC/USDT unified trade stream"""
    return await trade_aggregator.get_unified_chart_data('BTC/USDT', 300)

async def get_trade_stream(symbol: str, window: int = 300) -> Dict:
    """Get unified trade stream for any symbol"""
    return await trade_aggregator.get_unified_chart_data(symbol, window)
