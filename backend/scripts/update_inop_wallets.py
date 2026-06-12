#!/usr/bin/env python3
"""
Update all INOP node wallet addresses to a new address
Usage: python backend/scripts/update_inop_wallets.py
"""

import asyncio
import redis.asyncio as redis
import os
from dotenv import load_dotenv

load_dotenv()

NEW_WALLET_ADDRESS = "itc1qmk6c9ww6crvcuug0kte2hraxzxgaepajp3untw"

async def update_all_wallets():
    """Update wallet addresses for all active INOP nodes"""
    
    redis_host = os.getenv("REDIS_HOST", "localhost")
    redis_port = int(os.getenv("REDIS_PORT", "6379"))
    redis_db = int(os.getenv("REDIS_DB", "0"))
    
    r = await redis.from_url(
        f"redis://{redis_host}:{redis_port}/{redis_db}",
        decode_responses=True
    )
    
    try:
        node_ids = await r.smembers("nodes")
        
        if not node_ids:
            print("❌ No nodes found in the system")
            return
        
        print(f"📊 Found {len(node_ids)} total nodes")
        print(f"🎯 New wallet address: {NEW_WALLET_ADDRESS}\n")
        
        updated_count = 0
        skipped_count = 0
        
        for node_id in node_ids:
            node_key = f"node:{node_id}"
            node_data = await r.hgetall(node_key)
            
            if not node_data:
                print(f"⚠️  Node {node_id} not found, skipping")
                skipped_count += 1
                continue
            
            is_active = node_data.get("is_active", "").lower() in ["true", "1"]
            current_wallet = node_data.get("wallet_address", "N/A")
            operator = node_data.get("operator_username", "Unknown")
            p2p_host = node_data.get("p2p_host", "Unknown")
            
            if not is_active:
                print(f"⏭️  {operator}'s node ({p2p_host}) - INACTIVE, skipped")
                skipped_count += 1
                continue
            
            if current_wallet == NEW_WALLET_ADDRESS:
                print(f"✅ {operator}'s node ({p2p_host}) - Already updated")
                skipped_count += 1
                continue
            
            await r.hset(node_key, "wallet_address", NEW_WALLET_ADDRESS)
            updated_count += 1
            
            print(f"🔄 {operator}'s node ({p2p_host})")
            print(f"   Old: {current_wallet}")
            print(f"   New: {NEW_WALLET_ADDRESS}")
        
        print(f"\n{'='*60}")
        print(f"✅ Updated: {updated_count} nodes")
        print(f"⏭️  Skipped: {skipped_count} nodes (inactive or already updated)")
        print(f"📊 Total processed: {len(node_ids)} nodes")
        print(f"{'='*60}")
        
    finally:
        await r.aclose()

if __name__ == "__main__":
    asyncio.run(update_all_wallets())
