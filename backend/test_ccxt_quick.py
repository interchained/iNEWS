"""Quick CCXT test for top 5 exchanges"""
import ccxt
import time

# Top 5 major exchanges
EXCHANGES = ['binance', 'coinbase', 'kraken', 'bybit', 'okx']
SYMBOLS = ['BTC/USDT', 'ETH/USDT', 'BNB/USDT']

print("=" * 60)
print("QUICK CCXT TEST - TOP 5 EXCHANGES")
print("=" * 60)

for exchange_id in EXCHANGES:
    print(f"\n🔍 Testing {exchange_id.upper()}...")
    
    try:
        # Initialize exchange
        exchange_class = getattr(ccxt, exchange_id)
        exchange = exchange_class({'enableRateLimit': True})
        
        # Test BTC/USDT
        start = time.time()
        ticker = exchange.fetch_ticker('BTC/USDT')
        response_time = (time.time() - start) * 1000
        
        print(f"✅ {exchange_id.upper()} WORKS!")
        print(f"   BTC/USDT: ${ticker['last']:,.2f}")
        print(f"   Volume: {ticker.get('baseVolume', 0):,.0f} BTC")
        print(f"   Response time: {response_time:.0f}ms")
        
    except Exception as e:
        print(f"❌ {exchange_id.upper()} FAILED: {str(e)[:80]}")

print("\n" + "=" * 60)
print("Test complete!")
