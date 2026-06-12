"""Test EVERY exchange supported by CCXT"""
import ccxt
import time
import json

# Get ALL exchanges supported by CCXT
ALL_EXCHANGES = ccxt.exchanges

print("=" * 70)
print("TESTING ALL CCXT EXCHANGES")
print("=" * 70)
print(f"Total exchanges to test: {len(ALL_EXCHANGES)}\n")

working_exchanges = []
failed_exchanges = []

for i, exchange_id in enumerate(sorted(ALL_EXCHANGES), 1):
    print(f"[{i}/{len(ALL_EXCHANGES)}] {exchange_id:20}", end=" ", flush=True)
    
    try:
        # Initialize exchange
        exchange_class = getattr(ccxt, exchange_id)
        exchange = exchange_class({
            'enableRateLimit': True,
            'timeout': 8000
        })
        
        # Try BTC/USDT first
        ticker = None
        symbol_used = None
        
        try:
            ticker = exchange.fetch_ticker('BTC/USDT')
            symbol_used = 'BTC/USDT'
        except:
            # Try BTC/USD if USDT doesn't work
            try:
                ticker = exchange.fetch_ticker('BTC/USD')
                symbol_used = 'BTC/USD'
            except:
                pass
        
        if ticker and ticker.get('last', 0) > 0:
            price = ticker['last']
            volume = ticker.get('baseVolume', 0)
            working_exchanges.append({
                'id': exchange_id,
                'symbol': symbol_used,
                'price': price,
                'volume': volume
            })
            print(f"✅ {symbol_used}: ${price:,.2f}")
        else:
            failed_exchanges.append({'id': exchange_id, 'reason': 'No price data'})
            print("❌ No price")
            
    except ccxt.NetworkError:
        failed_exchanges.append({'id': exchange_id, 'reason': 'Network error'})
        print("❌ Network")
    except ccxt.ExchangeError:
        failed_exchanges.append({'id': exchange_id, 'reason': 'Exchange error'})
        print("❌ Exchange error")
    except AttributeError:
        failed_exchanges.append({'id': exchange_id, 'reason': 'Not found in CCXT'})
        print("❌ Not found")
    except Exception as e:
        error = str(e)[:30]
        failed_exchanges.append({'id': exchange_id, 'reason': error})
        print(f"❌ {error}")

# Sort by ID
working_exchanges.sort(key=lambda x: x['id'])

print("\n" + "=" * 70)
print("COMPLETE RESULTS")
print("=" * 70)

print(f"\n✅ WORKING EXCHANGES ({len(working_exchanges)}):\n")
for i, ex in enumerate(working_exchanges, 1):
    vol_str = f"{ex['volume']:,.0f}" if ex['volume'] else "N/A"
    print(f"   {i:3}. {ex['id']:20} | {ex['symbol']:10} | ${ex['price']:>10,.2f} | Vol: {vol_str}")

print(f"\n❌ FAILED EXCHANGES ({len(failed_exchanges)}):\n")
for i, ex in enumerate(failed_exchanges, 1):
    print(f"   {i:3}. {ex['id']:20} | {ex['reason']}")

print("\n" + "=" * 70)
success_rate = len(working_exchanges) / len(ALL_EXCHANGES) * 100
print(f"SUCCESS RATE: {len(working_exchanges)}/{len(ALL_EXCHANGES)} ({success_rate:.1f}%)")
print("=" * 70)

# Save complete results
complete_data = {
    'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'),
    'total_tested': len(ALL_EXCHANGES),
    'total_working': len(working_exchanges),
    'total_failed': len(failed_exchanges),
    'success_rate': f"{success_rate:.1f}%",
    'working_exchanges': [ex['id'] for ex in working_exchanges],
    'working_details': working_exchanges,
    'failed_exchanges': [ex['id'] for ex in failed_exchanges],
    'failed_details': failed_exchanges
}

with open('backend/ccxt_all_exchanges.json', 'w') as f:
    json.dump(complete_data, f, indent=2)

print(f"\n💾 Complete results saved to: backend/ccxt_all_exchanges.json")
print(f"\n🎯 FINAL iNEWS EXCHANGE LIST ({len(working_exchanges)} exchanges):")
print(f"\n{', '.join([ex['id'] for ex in working_exchanges])}")
