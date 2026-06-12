"""Test Binance API integration"""
import asyncio
import sys
sys.path.insert(0, '/home/runner/workspace/backend')

from news.binance_client import BinanceClient, get_btc_price, get_top_coins, get_multi_coin_prices

async def test_binance():
    """Test all Binance API endpoints"""
    
    print("=" * 70)
    print("BINANCE API INTEGRATION TEST")
    print("=" * 70)
    
    async with BinanceClient() as client:
        # Test 1: Get BTC price
        print("\n📊 Test 1: Get BTC/USDT Price")
        btc_data = await client.get_price("BTCUSDT")
        print(f"   BTC/USDT: ${float(btc_data['price']):,.2f}")
        
        # Test 2: Get 24h stats
        print("\n📈 Test 2: Get 24h Statistics")
        stats = await client.get_24h_stats("BTCUSDT")
        print(f"   Symbol: {stats['symbol']}")
        print(f"   Price: ${float(stats['lastPrice']):,.2f}")
        print(f"   24h Change: {float(stats['priceChangePercent']):.2f}%")
        print(f"   24h High: ${float(stats['highPrice']):,.2f}")
        print(f"   24h Low: ${float(stats['lowPrice']):,.2f}")
        print(f"   24h Volume: {float(stats['volume']):,.2f} BTC")
        print(f"   24h Quote Volume: ${float(stats['quoteVolume']):,.0f}")
        
        # Test 3: Get order book
        print("\n📖 Test 3: Get Order Book")
        depth = await client.get_order_book("BTCUSDT", limit=5)
        print(f"   Top 5 Bids:")
        for i, bid in enumerate(depth['bids'][:5], 1):
            print(f"      {i}. ${float(bid[0]):,.2f} - {float(bid[1]):.4f} BTC")
        print(f"   Top 5 Asks:")
        for i, ask in enumerate(depth['asks'][:5], 1):
            print(f"      {i}. ${float(ask[0]):,.2f} - {float(ask[1]):.4f} BTC")
        
        # Test 4: Get recent trades
        print("\n🔄 Test 4: Get Recent Trades")
        trades = await client.get_recent_trades("BTCUSDT", limit=5)
        print(f"   Last 5 trades:")
        for trade in trades[:5]:
            side = "BUY" if trade['isBuyerMaker'] else "SELL"
            print(f"      {side}: {float(trade['qty']):.4f} BTC @ ${float(trade['price']):,.2f}")
        
        # Test 5: Get klines (candlestick data)
        print("\n🕯️  Test 5: Get Klines (1-minute candles)")
        klines = await client.get_klines("BTCUSDT", interval="1m", limit=5)
        print(f"   Last 5 candles:")
        for k in klines:
            print(f"      O: ${float(k[1]):,.2f} | H: ${float(k[2]):,.2f} | L: ${float(k[3]):,.2f} | C: ${float(k[4]):,.2f}")
        
        # Test 6: Get average price
        print("\n💰 Test 6: Get Average Price")
        avg = await client.get_avg_price("BTCUSDT")
        print(f"   {avg['mins']}-minute average: ${float(avg['price']):,.2f}")
        
        # Test 7: Get book ticker
        print("\n💵 Test 7: Get Best Bid/Ask")
        ticker = await client.get_book_ticker("BTCUSDT")
        print(f"   Best Bid: ${float(ticker['bidPrice']):,.2f} ({float(ticker['bidQty']):.4f} BTC)")
        print(f"   Best Ask: ${float(ticker['askPrice']):,.2f} ({float(ticker['askQty']):.4f} BTC)")
        spread = float(ticker['askPrice']) - float(ticker['bidPrice'])
        print(f"   Spread: ${spread:.2f}")
    
    # Test convenience functions
    print("\n" + "=" * 70)
    print("CONVENIENCE FUNCTIONS TEST")
    print("=" * 70)
    
    # Test 8: Quick BTC price
    print("\n⚡ Test 8: Quick BTC Price")
    price = await get_btc_price()
    print(f"   BTC/USDT: ${price:,.2f}")
    
    # Test 9: Top coins
    print("\n🏆 Test 9: Top 10 Coins by Volume")
    top_coins = await get_top_coins(limit=10)
    for i, coin in enumerate(top_coins, 1):
        print(f"   {i:2}. {coin['base_asset']:8} | ${coin['price']:>10,.2f} | {coin['change_24h']:>6.2f}% | Vol: ${coin['volume_24h']:>15,.0f}")
    
    # Test 10: Multi-coin prices
    print("\n🔢 Test 10: Multi-Coin Prices")
    prices = await get_multi_coin_prices(["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT"])
    for symbol, price in prices.items():
        coin = symbol.replace("USDT", "")
        print(f"   {coin:5}: ${price:>10,.2f}")
    
    print("\n" + "=" * 70)
    print("✅ ALL TESTS PASSED")
    print("=" * 70)

if __name__ == "__main__":
    asyncio.run(test_binance())
