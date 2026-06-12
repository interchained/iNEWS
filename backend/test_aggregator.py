"""Test the LEGENDARY multi-exchange aggregator"""
import asyncio
import sys
sys.path.insert(0, '/home/runner/workspace/backend')

from news.aggregator import (
    MultiExchangeAggregator, 
    get_btc_vwap, 
    get_combined_book,
    get_top_3_coins
)

async def test_aggregator():
    """Test multi-exchange aggregation"""
    
    print("=" * 80)
    print("🔥 LEGENDARY MULTI-EXCHANGE AGGREGATOR TEST 🔥")
    print("=" * 80)
    
    aggregator = MultiExchangeAggregator()
    
    # Test 1: Combined ticker for BTC
    print("\n📊 Test 1: BTC/USDT Aggregated Ticker (All 67 Exchanges)")
    print("-" * 80)
    btc_ticker = await aggregator.get_combined_ticker('BTC/USDT')
    
    print(f"   Symbol: {btc_ticker['symbol']}")
    print(f"   Exchanges responding: {btc_ticker['exchanges_count']}/67")
    print(f"   🎯 TRUE VWAP: ${btc_ticker['vwap']:,.2f}" if btc_ticker['vwap'] else "   VWAP: N/A")
    print(f"   Median Price: ${btc_ticker['median_price']:,.2f}" if btc_ticker['median_price'] else "")
    print(f"   Mean Price: ${btc_ticker['mean_price']:,.2f}" if btc_ticker['mean_price'] else "")
    print(f"   Min Price: ${btc_ticker['min_price']:,.2f}" if btc_ticker['min_price'] else "")
    print(f"   Max Price: ${btc_ticker['max_price']:,.2f}" if btc_ticker['max_price'] else "")
    print(f"   Price Spread: ${(btc_ticker['max_price'] - btc_ticker['min_price']):,.2f}" if btc_ticker['max_price'] and btc_ticker['min_price'] else "")
    print(f"   Total Volume: {btc_ticker['total_volume']:,.2f} BTC" if btc_ticker['total_volume'] else "")
    print(f"   Total Quote Volume: ${btc_ticker['total_quote_volume']:,.0f}" if btc_ticker['total_quote_volume'] else "")
    
    # Show top 5 exchanges
    print("\n   Top 5 Exchanges by Price:")
    sorted_exchanges = sorted(btc_ticker['exchange_data'], key=lambda x: x.get('last', 0), reverse=True)[:5]
    for i, ex in enumerate(sorted_exchanges, 1):
        print(f"      {i}. {ex['exchange']:15} | ${ex['last']:>10,.2f} | Vol: {ex.get('volume', 0):>10,.2f} BTC")
    
    # Test 2: LEGENDARY Combined Order Book
    print("\n\n📖 Test 2: LEGENDARY Combined Order Book")
    print("-" * 80)
    combined_book = await aggregator.get_combined_order_book('BTC/USDT', limit=10)
    book_dict = combined_book.to_dict()
    
    print(f"   Exchanges aggregated: {book_dict['exchanges_count']}")
    print(f"   Total Bid Volume: {book_dict['total_bid_volume']:,.2f} BTC")
    print(f"   Total Ask Volume: {book_dict['total_ask_volume']:,.2f} BTC")
    
    if book_dict['best_bid']:
        print(f"\n   🟢 BEST BID (Highest across all exchanges):")
        print(f"      Price: ${book_dict['best_bid']['price']:,.2f}")
        print(f"      Amount: {book_dict['best_bid']['amount']:.4f} BTC")
        print(f"      Exchange: {book_dict['best_bid']['exchange']}")
    
    if book_dict['best_ask']:
        print(f"\n   🔴 BEST ASK (Lowest across all exchanges):")
        print(f"      Price: ${book_dict['best_ask']['price']:,.2f}")
        print(f"      Amount: {book_dict['best_ask']['amount']:.4f} BTC")
        print(f"      Exchange: {book_dict['best_ask']['exchange']}")
    
    if book_dict['spread']:
        print(f"\n   💰 Global Spread: ${book_dict['spread']:,.2f}")
        print(f"   📊 Mid Price: ${book_dict['mid_price']:,.2f}")
    
    print("\n   Top 5 Combined Bids:")
    for i, bid in enumerate(book_dict['bids_top_10'][:5], 1):
        print(f"      {i}. ${bid['price']:>10,.2f} | {bid['amount']:>8.4f} BTC | {bid['exchange']:15}")
    
    print("\n   Top 5 Combined Asks:")
    for i, ask in enumerate(book_dict['asks_top_10'][:5], 1):
        print(f"      {i}. ${ask['price']:>10,.2f} | {ask['amount']:>8.4f} BTC | {ask['exchange']:15}")
    
    # Test 3: Arbitrage Opportunities
    print("\n\n💎 Test 3: Arbitrage Opportunities")
    print("-" * 80)
    arb_opportunities = await aggregator.get_arbitrage_opportunities('BTC/USDT')
    
    if arb_opportunities:
        print(f"   Found {len(arb_opportunities)} arbitrage opportunities:")
        for i, opp in enumerate(arb_opportunities[:5], 1):
            print(f"\n   {i}. Buy on {opp['buy_exchange']:15} @ ${opp['buy_price']:>10,.2f}")
            print(f"      Sell on {opp['sell_exchange']:15} @ ${opp['sell_price']:>10,.2f}")
            print(f"      Profit: ${opp['profit_usd']:>6,.2f} ({opp['profit_pct']:.3f}%)")
    else:
        print("   No arbitrage opportunities found (markets are efficient!)")
    
    # Test 4: Top 3 Coins
    print("\n\n🏆 Test 4: BTC, ETH, BNB Aggregated Data")
    print("-" * 80)
    top_3 = await get_top_3_coins()
    
    for coin, data in top_3.items():
        if 'vwap' in data and data['vwap']:
            print(f"\n   {coin}:")
            print(f"      VWAP: ${data['vwap']:>10,.2f}")
            print(f"      Median: ${data['median_price']:>10,.2f}")
            print(f"      Exchanges: {data['exchanges_count']}")
            print(f"      Volume: {data['total_volume']:>10,.2f}")
    
    print("\n" + "=" * 80)
    print("✅ LEGENDARY AGGREGATOR IS OPERATIONAL!")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(test_aggregator())
