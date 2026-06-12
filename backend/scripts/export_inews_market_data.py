#!/usr/bin/env python3
"""
iNEWS Market Data Export Script
================================
Exports ONLY market data (VWAPs, orderbooks, arbitrage, exchange status, tickers)
Skips user balances and transactions to keep test data out of production.

Usage:
    python export_inews_market_data.py [--output filename.json]
"""
import redis
import json
import sys
import os
from datetime import datetime
from typing import Dict, List, Any
import argparse

REDIS_HOST = "localhost"
REDIS_PORT = 6379
REDIS_DB = int(os.getenv("REDIS_DB", "0"))

MARKET_DATA_PATTERNS = [
    "iNEWS:ticker:*",
    "iNEWS:orderbook:*",
    "iNEWS:vwap:*",
    "iNEWS:arbitrage:*",
    "iNEWS:exchange:status:*",
]

EXCLUDED_PATTERNS = [
    "inews:balance:*",
    "inews:transaction:*",
    "inews:user:*",
]

def export_market_data(output_file: str = None) -> Dict[str, Any]:
    """
    Export iNEWS market data to JSON file
    
    Returns:
        Dict with export metadata and data
    """
    r = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, db=REDIS_DB, decode_responses=True)
    
    export_data = {
        "metadata": {
            "export_date": datetime.utcnow().isoformat(),
            "source_host": REDIS_HOST,
            "source_port": REDIS_PORT,
            "source_db": REDIS_DB,
            "patterns_included": MARKET_DATA_PATTERNS,
            "patterns_excluded": EXCLUDED_PATTERNS,
        },
        "keys": {}
    }
    
    total_keys = 0
    total_size = 0
    
    print(f"🔍 Scanning Redis for iNEWS market data...")
    print(f"   Host: {REDIS_HOST}:{REDIS_PORT} DB:{REDIS_DB}")
    print()
    
    for pattern in MARKET_DATA_PATTERNS:
        print(f"📊 Scanning pattern: {pattern}")
        keys = list(r.scan_iter(match=pattern, count=1000))
        
        pattern_count = 0
        for key in keys:
            try:
                key_type = r.type(key)
                ttl = r.ttl(key)
                
                if key_type == "string":
                    value = r.get(key)
                elif key_type == "hash":
                    value = r.hgetall(key)
                elif key_type == "list":
                    value = r.lrange(key, 0, -1)
                elif key_type == "set":
                    value = list(r.smembers(key))
                elif key_type == "zset":
                    value = r.zrange(key, 0, -1, withscores=True)
                else:
                    print(f"   ⚠️  Skipping {key} - unsupported type: {key_type}")
                    continue
                
                export_data["keys"][key] = {
                    "type": key_type,
                    "value": value,
                    "ttl": ttl if ttl > 0 else None,
                }
                
                pattern_count += 1
                total_keys += 1
                
                value_str = json.dumps(value)
                total_size += len(value_str)
                
            except Exception as e:
                print(f"   ❌ Error exporting {key}: {e}")
        
        print(f"   ✅ Found {pattern_count} keys")
    
    print()
    print(f"📦 Export Summary:")
    print(f"   Total keys: {total_keys}")
    print(f"   Total size: {total_size:,} bytes ({total_size / 1024:.2f} KB)")
    print()
    
    export_data["metadata"]["total_keys"] = total_keys
    export_data["metadata"]["total_size_bytes"] = total_size
    
    if output_file is None:
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        output_file = f"inews_market_data_{timestamp}.json"
    
    with open(output_file, 'w') as f:
        json.dump(export_data, f, indent=2)
    
    print(f"✅ Export complete: {output_file}")
    print(f"   File size: {len(json.dumps(export_data)):,} bytes")
    
    return export_data

def main():
    parser = argparse.ArgumentParser(
        description="Export iNEWS market data (VWAPs, orderbooks, arbitrage) to JSON"
    )
    parser.add_argument(
        "--output",
        "-o",
        help="Output filename (default: inews_market_data_TIMESTAMP.json)",
        default=None
    )
    
    args = parser.parse_args()
    
    try:
        export_market_data(output_file=args.output)
        sys.exit(0)
    except redis.ConnectionError:
        print("❌ Error: Could not connect to Redis")
        print(f"   Make sure Redis is running on {REDIS_HOST}:{REDIS_PORT}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Export failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
