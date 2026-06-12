#!/usr/bin/env python3
"""
Discover all available USDT trading pairs across exchanges using CCXT.
This helps us identify which pairs to add to the iNEWS coin explorer.
"""

import ccxt
import asyncio
from collections import Counter

# Popular exchanges to check
EXCHANGES = [
    'binance', 'coinbase', 'kraken', 'bybit', 'okx',
    'gateio', 'kucoin', 'huobi', 'mexc', 'bitget'
]

async def discover_usdt_pairs():
    """Discover all USDT pairs available across major exchanges."""
    all_pairs = []
    
    for exchange_id in EXCHANGES:
        try:
            exchange = getattr(ccxt, exchange_id)()
            markets = await exchange.load_markets()
            
            # Find all USDT pairs
            usdt_pairs = [
                symbol for symbol in markets.keys() 
                if '/USDT' in symbol and ':USDT' not in symbol  # Exclude futures
            ]
            
            all_pairs.extend(usdt_pairs)
            print(f"✓ {exchange_id}: {len(usdt_pairs)} USDT pairs")
            
        except Exception as e:
            print(f"✗ {exchange_id}: {e}")
    
    # Count frequency (pairs available on more exchanges = more liquid)
    pair_counts = Counter(all_pairs)
    
    print("\n" + "="*80)
    print("TOP 30 MOST AVAILABLE USDT PAIRS (by exchange count)")
    print("="*80)
    
    for pair, count in pair_counts.most_common(30):
        base = pair.split('/')[0]
        print(f"{pair:<15} - Available on {count:>2} exchanges - {base}")
    
    return pair_counts

if __name__ == "__main__":
    asyncio.run(discover_usdt_pairs())
