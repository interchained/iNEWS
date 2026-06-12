"""
CCXT Exchange Connectivity Test
Test which exchanges work for BTC/USDT, ETH/USDT, BNB/USDT without API keys
"""
import ccxt
import asyncio
import time
from typing import Dict, List

# Top exchanges to test
EXCHANGES_TO_TEST = [
    'binance', 'coinbase', 'kraken', 'bybit', 'okx',
    'kucoin', 'gateio', 'huobi', 'bitfinex', 'bitstamp',
    'gemini', 'bitget', 'mexc', 'poloniex', 'bitmart',
    'exmo', 'lbank', 'ascendex', 'bingx', 'whitebit'
]

SYMBOLS = ['BTC/USDT', 'ETH/USDT', 'BNB/USDT']

async def test_exchange(exchange_id: str, symbol: str) -> Dict:
    """Test single exchange for single symbol"""
    try:
        # Initialize exchange
        exchange_class = getattr(ccxt, exchange_id)
        exchange = exchange_class({
            'enableRateLimit': True,
            'timeout': 10000,  # 10 second timeout
        })
        
        start_time = time.time()
        
        # Fetch ticker
        ticker = exchange.fetch_ticker(symbol)
        
        response_time = (time.time() - start_time) * 1000  # Convert to ms
        
        return {
            'exchange': exchange_id,
            'symbol': symbol,
            'status': 'success',
            'price': ticker['last'],
            'volume_24h': ticker.get('baseVolume', 0),
            'bid': ticker.get('bid'),
            'ask': ticker.get('ask'),
            'response_time_ms': round(response_time, 2),
            'timestamp': ticker.get('timestamp')
        }
        
    except ccxt.NetworkError as e:
        return {
            'exchange': exchange_id,
            'symbol': symbol,
            'status': 'network_error',
            'error': str(e)[:100]
        }
    except ccxt.ExchangeError as e:
        return {
            'exchange': exchange_id,
            'symbol': symbol,
            'status': 'exchange_error',
            'error': str(e)[:100]
        }
    except Exception as e:
        return {
            'exchange': exchange_id,
            'symbol': symbol,
            'status': 'error',
            'error': str(e)[:100]
        }

async def test_all_exchanges():
    """Test all exchanges for all symbols"""
    print("=" * 80)
    print("CCXT EXCHANGE CONNECTIVITY TEST")
    print("=" * 80)
    print(f"\nTesting {len(EXCHANGES_TO_TEST)} exchanges")
    print(f"Symbols: {', '.join(SYMBOLS)}")
    print("\n" + "=" * 80 + "\n")
    
    # Test each exchange for each symbol
    tasks = []
    for exchange_id in EXCHANGES_TO_TEST:
        for symbol in SYMBOLS:
            tasks.append(test_exchange(exchange_id, symbol))
    
    # Run all tests concurrently
    results = await asyncio.gather(*tasks)
    
    # Organize results by exchange
    exchange_results = {}
    for result in results:
        exchange_id = result['exchange']
        if exchange_id not in exchange_results:
            exchange_results[exchange_id] = []
        exchange_results[exchange_id].append(result)
    
    # Print results
    successful_exchanges = []
    failed_exchanges = []
    
    for exchange_id in EXCHANGES_TO_TEST:
        exchange_data = exchange_results.get(exchange_id, [])
        success_count = sum(1 for r in exchange_data if r['status'] == 'success')
        
        if success_count > 0:
            successful_exchanges.append(exchange_id)
            print(f"✅ {exchange_id.upper()}")
            for result in exchange_data:
                if result['status'] == 'success':
                    print(f"   {result['symbol']}: ${result['price']:,.2f} | Vol: {result.get('volume_24h', 0):,.0f} | Response: {result['response_time_ms']}ms")
                else:
                    print(f"   {result['symbol']}: ❌ {result['status']} - {result.get('error', 'Unknown error')}")
        else:
            failed_exchanges.append(exchange_id)
            print(f"❌ {exchange_id.upper()}")
            for result in exchange_data:
                print(f"   {result['symbol']}: {result['status']} - {result.get('error', 'Unknown error')}")
        print()
    
    # Summary
    print("=" * 80)
    print("SUMMARY")
    print("=" * 80)
    print(f"\n✅ Working exchanges ({len(successful_exchanges)}):")
    print(f"   {', '.join(successful_exchanges)}\n")
    
    if failed_exchanges:
        print(f"❌ Failed exchanges ({len(failed_exchanges)}):")
        print(f"   {', '.join(failed_exchanges)}\n")
    
    print(f"Success rate: {len(successful_exchanges)}/{len(EXCHANGES_TO_TEST)} ({len(successful_exchanges)/len(EXCHANGES_TO_TEST)*100:.1f}%)")
    print("=" * 80)
    
    return {
        'successful': successful_exchanges,
        'failed': failed_exchanges,
        'results': exchange_results
    }

if __name__ == '__main__':
    asyncio.run(test_all_exchanges())
