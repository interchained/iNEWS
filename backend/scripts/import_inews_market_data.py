#!/usr/bin/env python3
"""
iNEWS Market Data Import Script
================================
Imports market data from JSON export to production Redis.
Refreshes TTLs so data doesn't immediately expire.

Usage:
    python import_inews_market_data.py <export_file.json> [--dry-run] [--host HOST] [--port PORT] [--db DB]

Safety Features:
    - Dry-run mode to preview changes
    - Custom Redis connection settings
    - Validation before import
    - Progress reporting
"""
import redis
import json
import sys
import os
from datetime import datetime
from typing import Dict, Any
import argparse

DEFAULT_TTLS = {
    "ticker": 60,
    "orderbook": 90,
    "vwap": 60,
    "arbitrage": 120,
    "exchange:status": 300,
}

def get_ttl_for_key(key: str, original_ttl: int = None) -> int:
    """
    Get appropriate TTL for a key based on its type
    
    Args:
        key: Redis key name
        original_ttl: Original TTL from export (if available)
    
    Returns:
        TTL in seconds
    """
    for key_type, default_ttl in DEFAULT_TTLS.items():
        if key_type in key:
            return default_ttl
    
    return original_ttl if original_ttl and original_ttl > 0 else 300

def import_market_data(
    import_file: str,
    host: str = "localhost",
    port: int = 6379,
    db: int = 8,
    dry_run: bool = False
) -> None:
    """
    Import market data from JSON export
    
    Args:
        import_file: Path to JSON export file
        host: Redis host
        port: Redis port
        db: Redis database number
        dry_run: If True, preview changes without writing to Redis
    """
    
    print(f"📂 Loading export file: {import_file}")
    with open(import_file, 'r') as f:
        export_data = json.load(f)
    
    metadata = export_data.get("metadata", {})
    keys_data = export_data.get("keys", {})
    
    print()
    print(f"📊 Export Metadata:")
    print(f"   Exported: {metadata.get('export_date')}")
    print(f"   Source: {metadata.get('source_host')}:{metadata.get('source_port')}")
    print(f"   Total keys: {metadata.get('total_keys')}")
    print(f"   Size: {metadata.get('total_size_bytes', 0):,} bytes")
    print()
    
    if dry_run:
        print("🔍 DRY RUN MODE - No changes will be made")
    else:
        print(f"🎯 Target Redis: {host}:{port} DB:{db}")
    
    print()
    
    if not dry_run:
        r = redis.Redis(host=host, port=port, db=db, decode_responses=True)
        
        try:
            r.ping()
            print("✅ Connected to Redis")
        except redis.ConnectionError:
            print(f"❌ Error: Could not connect to Redis at {host}:{port}")
            sys.exit(1)
    else:
        r = None
    
    print()
    print(f"🚀 Importing {len(keys_data)} keys...")
    print()
    
    imported = 0
    skipped = 0
    errors = 0
    
    for key, data in keys_data.items():
        key_type = data.get("type")
        value = data.get("value")
        original_ttl = data.get("ttl")
        
        ttl = get_ttl_for_key(key, original_ttl)
        
        try:
            if dry_run:
                print(f"   [DRY RUN] Would import: {key} (type={key_type}, ttl={ttl}s)")
                imported += 1
            else:
                if key_type == "string":
                    r.setex(key, ttl, value)
                elif key_type == "hash":
                    r.hset(key, mapping=value)
                    if ttl:
                        r.expire(key, ttl)
                elif key_type == "list":
                    r.delete(key)
                    if value:
                        r.rpush(key, *value)
                    if ttl:
                        r.expire(key, ttl)
                elif key_type == "set":
                    r.delete(key)
                    if value:
                        r.sadd(key, *value)
                    if ttl:
                        r.expire(key, ttl)
                elif key_type == "zset":
                    r.delete(key)
                    if value:
                        r.zadd(key, {k: v for k, v in value})
                    if ttl:
                        r.expire(key, ttl)
                else:
                    print(f"   ⚠️  Skipping {key} - unsupported type: {key_type}")
                    skipped += 1
                    continue
                
                imported += 1
                
                if imported % 100 == 0:
                    print(f"   📝 Imported {imported}/{len(keys_data)} keys...")
        
        except Exception as e:
            print(f"   ❌ Error importing {key}: {e}")
            errors += 1
    
    print()
    print(f"✅ Import Summary:")
    print(f"   Imported: {imported}")
    print(f"   Skipped: {skipped}")
    print(f"   Errors: {errors}")
    
    if dry_run:
        print()
        print(f"💡 Dry run complete. Run without --dry-run to apply changes.")
    else:
        print()
        print(f"🎉 Import complete!")

def main():
    parser = argparse.ArgumentParser(
        description="Import iNEWS market data from JSON export to Redis"
    )
    parser.add_argument(
        "import_file",
        help="Path to JSON export file"
    )
    parser.add_argument(
        "--host",
        default="localhost",
        help="Redis host (default: localhost)"
    )
    parser.add_argument(
        "--port",
        type=int,
        default=6379,
        help="Redis port (default: 6379)"
    )
    parser.add_argument(
        "--db",
        type=int,
        default=int(os.getenv("REDIS_DB", "0")),
        help="Redis database number (default: 0)"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview changes without writing to Redis"
    )
    
    args = parser.parse_args()
    
    try:
        import_market_data(
            import_file=args.import_file,
            host=args.host,
            port=args.port,
            db=args.db,
            dry_run=args.dry_run
        )
        sys.exit(0)
    except FileNotFoundError:
        print(f"❌ Error: File not found: {args.import_file}")
        sys.exit(1)
    except json.JSONDecodeError:
        print(f"❌ Error: Invalid JSON file: {args.import_file}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Import failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
