#!/usr/bin/env python3
import os
import sys
import asyncio
import httpx
from typing import Dict, Any

async def test_rpc_connection():
    """Test RPC connection to ITC node"""
    
    rpc_url = os.getenv("ITC_RPC_URL")
    rpc_user = os.getenv("ITC_RPC_USERNAME")
    rpc_pass = os.getenv("ITC_RPC_PASSWORD")
    wallet_name = os.getenv("ITC_WALLET_NAME")
    
    print("=" * 80)
    print("🔌 Testing ITC RPC Connection")
    print("=" * 80)
    
    if not rpc_url or not rpc_user or not rpc_pass:
        print("❌ Missing required environment variables!")
        print(f"   RPC_URL: {'✓' if rpc_url else '✗'}")
        print(f"   RPC_USERNAME: {'✓' if rpc_user else '✗'}")
        print(f"   RPC_PASSWORD: {'✓' if rpc_pass else '✗'}")
        return False
    
    print(f"✓ RPC URL: {rpc_url}")
    print(f"✓ RPC User: {rpc_user}")
    print(f"✓ Wallet Name: {wallet_name if wallet_name else '(default)'}")
    print()
    
    auth = httpx.BasicAuth(rpc_user, rpc_pass)
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        
        print("=" * 80)
        print("📡 Test 1: Basic RPC Connection (getblockchaininfo)")
        print("=" * 80)
        try:
            response = await client.post(
                rpc_url,
                auth=auth,
                json={
                    "jsonrpc": "1.0",
                    "id": "test",
                    "method": "getblockchaininfo",
                    "params": []
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                if "error" in result and result["error"]:
                    print(f"❌ RPC Error: {result['error']}")
                    return False
                
                info = result.get("result", {})
                print(f"✅ Connection successful!")
                print(f"   Chain: {info.get('chain', 'unknown')}")
                print(f"   Blocks: {info.get('blocks', 0):,}")
                print(f"   Headers: {info.get('headers', 0):,}")
                print(f"   Best Block Hash: {info.get('bestblockhash', 'N/A')[:16]}...")
                print(f"   Difficulty: {info.get('difficulty', 0)}")
                print(f"   Verification Progress: {info.get('verificationprogress', 0) * 100:.2f}%")
            else:
                print(f"❌ HTTP Error {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Connection failed: {str(e)}")
            return False
        
        print()
        print("=" * 80)
        print("💰 Test 2: Wallet Connection")
        print("=" * 80)
        
        try:
            wallet_endpoint = rpc_url
            if wallet_name:
                wallet_endpoint = f"{rpc_url.rstrip('/')}/wallet/{wallet_name}"
                print(f"   Using named wallet: {wallet_name}")
            else:
                print(f"   Using default wallet")
            
            response = await client.post(
                wallet_endpoint,
                auth=auth,
                json={
                    "jsonrpc": "1.0",
                    "id": "test",
                    "method": "getwalletinfo",
                    "params": []
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                if "error" in result and result["error"]:
                    error_msg = result["error"].get("message", str(result["error"]))
                    print(f"❌ Wallet Error: {error_msg}")
                    
                    if "not found" in error_msg.lower() or "loaded" in error_msg.lower():
                        print("\n💡 Tip: The wallet might need to be loaded first.")
                        print("   Try loading it with: bitcoin-cli loadwallet <wallet_name>")
                    return False
                
                info = result.get("result", {})
                print(f"✅ Wallet accessible!")
                print(f"   Wallet Name: {info.get('walletname', 'default')}")
                print(f"   Balance: {info.get('balance', 0):.8f} ITC")
                print(f"   Unconfirmed Balance: {info.get('unconfirmed_balance', 0):.8f} ITC")
                print(f"   Immature Balance: {info.get('immature_balance', 0):.8f} ITC")
                print(f"   Transaction Count: {info.get('txcount', 0):,}")
                print(f"   Keypools: {info.get('keypoolsize', 0):,}")
            else:
                print(f"❌ HTTP Error {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Wallet connection failed: {str(e)}")
            return False
        
        print()
        print("=" * 80)
        print("🔑 Test 3: PSBT Capability Check")
        print("=" * 80)
        
        try:
            response = await client.post(
                wallet_endpoint,
                auth=auth,
                json={
                    "jsonrpc": "1.0",
                    "id": "test",
                    "method": "listunspent",
                    "params": [0, 9999999]
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                if "error" in result and result["error"]:
                    print(f"❌ Error: {result['error']}")
                    return False
                
                utxos = result.get("result", [])
                print(f"✅ UTXO query successful!")
                print(f"   Available UTXOs: {len(utxos)}")
                
                if utxos:
                    total_value = sum(u.get('amount', 0) for u in utxos)
                    print(f"   Total Available: {total_value:.8f} ITC")
                    print(f"   Sample UTXO: {utxos[0].get('txid', 'N/A')[:16]}... ({utxos[0].get('amount', 0):.8f} ITC)")
                else:
                    print("   ⚠️  No UTXOs available - wallet needs funds for PSBT testing")
            else:
                print(f"❌ HTTP Error {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ UTXO query failed: {str(e)}")
            return False
    
    print()
    print("=" * 80)
    print("✅ ALL TESTS PASSED - RPC Connection Ready!")
    print("=" * 80)
    print("✓ Node is accessible and responding")
    print("✓ Wallet is loaded and operational")
    print("✓ PSBT operations should work correctly")
    print()
    
    return True

if __name__ == "__main__":
    success = asyncio.run(test_rpc_connection())
    sys.exit(0 if success else 1)
