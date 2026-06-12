"""Comprehensive CCXT test - Build working exchange list"""
import ccxt
import time
import json

# Expanded list of exchanges to test
EXCHANGES_TO_TEST = [
    # Already tested
    'binance', 'coinbase', 'kraken', 'bybit', 'okx',
    # New batch
    'kucoin', 'gateio', 'huobi', 'bitfinex', 'bitstamp',
    'gemini', 'bitget', 'mexc', 'poloniex', 'bitmart',
    'exmo', 'lbank', 'ascendex', 'bingx', 'whitebit',
    'bitrue', 'xt', 'probit', 'coinex', 'phemex'
]

working_exchanges = []
failed_exchanges = []

print("=" * 70)
print("COMPREHENSIVE CCXT EXCHANGE TEST")
print("=" * 70)
print(f"Testing {len(EXCHANGES_TO_TEST)} exchanges for BTC/USDT ticker data\n")

for i, exchange_id in enumerate(EXCHANGES_TO_TEST, 1):
    print(f"[{i}/{len(EXCHANGES_TO_TEST)}] Testing {exchange_id.upper()}...", end=" ", flush=True)
    
    try:
        # Initialize exchange
        exchange_class = getattr(ccxt, exchange_id)
        exchange = exchange_class({
            'enableRateLimit': True,
            'timeout': 8000  # 8 second timeout
        })
        
        # Test BTC/USDT
        start = time.time()
        ticker = exchange.fetch_ticker('BTC/USDT')
        response_time = (time.time() - start) * 1000
        
        price = ticker.get('last', 0)
        volume = ticker.get('baseVolume', 0)
        
        if price and price > 0:
            working_exchanges.append({
                'id': exchange_id,
                'name': exchange_id.upper(),
                'price': price,
                'volume': volume,
                'response_time_ms': round(response_time, 0),
                'has_volume': volume is not None and volume > 0
            })
            print(f"✅ ${price:,.2f} ({response_time:.0f}ms)")
        else:
            failed_exchanges.append({'id': exchange_id, 'reason': 'No price data'})
            print(f"❌ No price")
        
    except ccxt.NetworkError as e:
        failed_exchanges.append({'id': exchange_id, 'reason': 'Network error'})
        print(f"❌ Network error")
    except ccxt.ExchangeError as e:
        error_msg = str(e)[:50]
        failed_exchanges.append({'id': exchange_id, 'reason': f'Exchange error: {error_msg}'})
        print(f"❌ Exchange error")
    except AttributeError:
        failed_exchanges.append({'id': exchange_id, 'reason': 'Exchange not found'})
        print(f"❌ Not found")
    except Exception as e:
        error_msg = str(e)[:50]
        failed_exchanges.append({'id': exchange_id, 'reason': f'Error: {error_msg}'})
        print(f"❌ {error_msg}")

# Sort working exchanges by response time
working_exchanges.sort(key=lambda x: x['response_time_ms'])

print("\n" + "=" * 70)
print("RESULTS SUMMARY")
print("=" * 70)

print(f"\n✅ WORKING EXCHANGES ({len(working_exchanges)}):\n")
for ex in working_exchanges:
    volume_str = f"{ex['volume']:,.0f}" if ex['has_volume'] else "N/A"
    print(f"   {ex['name']:12} | ${ex['price']:>10,.2f} | Vol: {volume_str:>12} | {ex['response_time_ms']:.0f}ms")

print(f"\n❌ FAILED EXCHANGES ({len(failed_exchanges)}):\n")
for ex in failed_exchanges:
    print(f"   {ex['id']:12} | {ex['reason']}")

print("\n" + "=" * 70)
print(f"Success Rate: {len(working_exchanges)}/{len(EXCHANGES_TO_TEST)} ({len(working_exchanges)/len(EXCHANGES_TO_TEST)*100:.1f}%)")
print("=" * 70)

# Save working list to JSON
working_list = {
    'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'),
    'total_tested': len(EXCHANGES_TO_TEST),
    'working_count': len(working_exchanges),
    'working_exchanges': [ex['id'] for ex in working_exchanges],
    'details': working_exchanges
}

with open('backend/working_exchanges.json', 'w') as f:
    json.dump(working_list, f, indent=2)

print(f"\n💾 Saved working exchange list to: backend/working_exchanges.json")
print(f"\n🎯 GOOD EXCHANGES FOR iNEWS:")
print(f"   {', '.join([ex['id'] for ex in working_exchanges])}")
