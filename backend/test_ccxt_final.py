"""Final comprehensive CCXT test - All exchanges"""
import ccxt
import time
import json

# CONFIRMED WORKING (22 exchanges)
WORKING_EXCHANGES = [
    'bitstamp', 'whitebit', 'poloniex', 'exmo', 'gemini', 
    'coinex', 'probit', 'kucoin', 'bitmart', 'bingx', 
    'mexc', 'ascendex', 'phemex', 'coinbase', 'okx', 
    'kraken', 'bitget', 'bitfinex', 'lbank', 'bitrue', 
    'gateio', 'xt'
]

# FAILED - Skip these
FAILED_EXCHANGES = ['binance', 'bybit', 'huobi']

# NEW BATCH TO TEST (popular exchanges not yet tested)
NEW_EXCHANGES_TO_TEST = [
    'htx',  # Formerly Huobi Global
    'cryptocom', 'currencycom', 'independentreserve',
    'bitso', 'coinone', 'wazirx', 'tokocrypto',
    'tidex', 'yobit', 'cex', 'hitbtc', 'liquid',
    'okcoin', 'bitflyer', 'zaif', 'coincheck',
    'mercado', 'novadax', 'btcmarkets', 'swyftx',
    'delta', 'btcturk', 'coinmate', 'paymium'
]

all_working = []

print("=" * 70)
print("FINAL COMPREHENSIVE CCXT TEST")
print("=" * 70)
print(f"Previously confirmed: {len(WORKING_EXCHANGES)} exchanges")
print(f"Testing new batch: {len(NEW_EXCHANGES_TO_TEST)} exchanges")
print(f"Total potential: {len(WORKING_EXCHANGES) + len(NEW_EXCHANGES_TO_TEST)} exchanges\n")

# Re-validate all working exchanges
print("🔄 RE-VALIDATING KNOWN WORKING EXCHANGES...\n")
for i, exchange_id in enumerate(WORKING_EXCHANGES, 1):
    print(f"[{i}/{len(WORKING_EXCHANGES)}] {exchange_id.upper()}...", end=" ", flush=True)
    try:
        exchange_class = getattr(ccxt, exchange_id)
        exchange = exchange_class({'enableRateLimit': True, 'timeout': 8000})
        ticker = exchange.fetch_ticker('BTC/USDT')
        price = ticker.get('last', 0)
        
        if price > 0:
            all_working.append(exchange_id)
            print(f"✅ ${price:,.2f}")
        else:
            print("❌ No price")
    except:
        print("❌ Failed")

print(f"\n✅ Re-validated: {len(all_working)}/{len(WORKING_EXCHANGES)} exchanges\n")

# Test new batch
print("🆕 TESTING NEW EXCHANGES...\n")
new_working = []
new_failed = []

for i, exchange_id in enumerate(NEW_EXCHANGES_TO_TEST, 1):
    print(f"[{i}/{len(NEW_EXCHANGES_TO_TEST)}] {exchange_id.upper()}...", end=" ", flush=True)
    try:
        exchange_class = getattr(ccxt, exchange_id)
        exchange = exchange_class({'enableRateLimit': True, 'timeout': 8000})
        ticker = exchange.fetch_ticker('BTC/USDT')
        price = ticker.get('last', 0)
        
        if price > 0:
            new_working.append(exchange_id)
            all_working.append(exchange_id)
            print(f"✅ ${price:,.2f}")
        else:
            new_failed.append(exchange_id)
            print("❌ No price")
    except Exception as e:
        new_failed.append(exchange_id)
        print(f"❌ {str(e)[:30]}")

# Sort all working exchanges alphabetically
all_working.sort()

print("\n" + "=" * 70)
print("FINAL RESULTS")
print("=" * 70)

print(f"\n✅ TOTAL WORKING EXCHANGES: {len(all_working)}\n")
for i, ex_id in enumerate(all_working, 1):
    print(f"   {i:2}. {ex_id}")

print(f"\n🆕 NEW WORKING EXCHANGES DISCOVERED: {len(new_working)}\n")
for ex_id in new_working:
    print(f"   • {ex_id}")

print(f"\n❌ KNOWN FAILED EXCHANGES: {len(FAILED_EXCHANGES) + len(new_failed)}\n")
all_failed = FAILED_EXCHANGES + new_failed
for ex_id in all_failed:
    print(f"   • {ex_id}")

print("\n" + "=" * 70)
print(f"FINAL COUNT: {len(all_working)} WORKING EXCHANGES")
print("=" * 70)

# Save final list
final_data = {
    'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'),
    'total_working': len(all_working),
    'working_exchanges': all_working,
    'failed_exchanges': all_failed,
    'success_rate': f"{len(all_working)/(len(all_working)+len(all_failed))*100:.1f}%"
}

with open('backend/inews_exchanges.json', 'w') as f:
    json.dump(final_data, f, indent=2)

print(f"\n💾 Final list saved to: backend/inews_exchanges.json")
print(f"\n🎯 iNEWS EXCHANGE LIST ({len(all_working)} total):")
print(f"   {', '.join(all_working)}")
