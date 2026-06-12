"""
Benchmark script to test iNEWS data fetching speed
Tests different exchange pool sizes: 5, 10, 25, 67
"""
import asyncio
import time
import sys
sys.path.insert(0, '/home/runner/workspace/backend')

from news.aggregator import MultiExchangeAggregator, PRIORITY_EXCHANGES, WORKING_EXCHANGES

async def benchmark_ticker(exchanges, symbol='BTC/USDT'):
    """Benchmark ticker fetching"""
    aggregator = MultiExchangeAggregator(exchanges)
    
    start = time.time()
    ticker = await aggregator.get_combined_ticker(symbol)
    elapsed = time.time() - start
    
    return {
        'exchanges_tested': len(exchanges),
        'exchanges_responded': ticker.get('exchanges_count', 0),
        'elapsed_seconds': elapsed,
        'vwap': ticker.get('vwap'),
        'total_volume': ticker.get('total_volume')
    }

async def benchmark_orderbook(exchanges, symbol='BTC/USDT'):
    """Benchmark order book fetching"""
    aggregator = MultiExchangeAggregator(exchanges)
    
    start = time.time()
    orderbook = await aggregator.get_combined_order_book(symbol, limit=20)
    elapsed = time.time() - start
    
    book_dict = orderbook.to_dict()
    
    return {
        'exchanges_tested': len(exchanges),
        'exchanges_responded': book_dict.get('exchanges_count', 0),
        'elapsed_seconds': elapsed,
        'bids': len(book_dict.get('bids_top_10', [])),
        'asks': len(book_dict.get('asks_top_10', []))
    }

async def run_benchmarks():
    """Run comprehensive benchmarks"""
    print("\n" + "="*80)
    print("🚀 iNEWS EXCHANGE AGGREGATION BENCHMARK")
    print("="*80 + "\n")
    
    # Test different pool sizes
    test_pools = [
        ("Priority 5", PRIORITY_EXCHANGES[:5]),
        ("Priority 10", PRIORITY_EXCHANGES + WORKING_EXCHANGES[:5] if len(PRIORITY_EXCHANGES) < 10 else WORKING_EXCHANGES[:10]),
        ("Top 25", WORKING_EXCHANGES[:25]),
        ("All 67", WORKING_EXCHANGES)
    ]
    
    for pool_name, exchanges in test_pools:
        print(f"\n📊 Testing {pool_name} ({len(exchanges)} exchanges)")
        print("-" * 80)
        
        # Ticker benchmark
        ticker_result = await benchmark_ticker(exchanges)
        print(f"\n✅ TICKER DATA:")
        print(f"   Exchanges tested: {ticker_result['exchanges_tested']}")
        print(f"   Exchanges responded: {ticker_result['exchanges_responded']}")
        print(f"   Time elapsed: {ticker_result['elapsed_seconds']:.2f}s")
        print(f"   VWAP: ${ticker_result['vwap']:,.2f}" if ticker_result['vwap'] else "   VWAP: N/A")
        print(f"   Volume: {ticker_result['total_volume']:.4f} BTC" if ticker_result['total_volume'] else "   Volume: N/A")
        
        # Order book benchmark
        orderbook_result = await benchmark_orderbook(exchanges)
        print(f"\n✅ ORDER BOOK DATA:")
        print(f"   Exchanges tested: {orderbook_result['exchanges_tested']}")
        print(f"   Exchanges responded: {orderbook_result['exchanges_responded']}")
        print(f"   Time elapsed: {orderbook_result['elapsed_seconds']:.2f}s")
        print(f"   Bid levels: {orderbook_result['bids']}")
        print(f"   Ask levels: {orderbook_result['asks']}")
        
        print("\n")
    
    print("="*80)
    print("🎯 BENCHMARK COMPLETE!")
    print("="*80)

if __name__ == "__main__":
    asyncio.run(run_benchmarks())
