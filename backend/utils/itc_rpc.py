import os
import httpx
from typing import Dict, Any, List, Optional
import json

class ITCRPCClient:
    def __init__(self):
        self.node_url = os.getenv("ITC_RPC_URL", "http://127.0.0.1:8332")
        self.wallet_name = os.getenv("ITC_WALLET_NAME", "")
        self.username = os.getenv("ITC_RPC_USERNAME", "demo_user")
        self.password = os.getenv("ITC_RPC_PASSWORD", "demo_pass")
        self.fallback_fee = float(os.getenv("ITC_FALLBACK_FEE", "10"))
        
        if self.wallet_name:
            self.node_url = f"{self.node_url.rstrip('/')}/wallet/{self.wallet_name}"
        
    async def _call_rpc(self, method: str, params: List[Any] = []) -> Any:
            
        payload = {
            "jsonrpc": "1.0",
            "id": "itc-payout-system",
            "method": method,
            "params": params
        }
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    self.node_url,
                    auth=(self.username, self.password),
                    json=payload,
                    timeout=30.0
                )
                
                # Log the raw response for debugging 500 errors
                if response.status_code >= 500:
                    print(f"❌ [ITC RPC] {method} failed with {response.status_code}")
                    print(f"   Request: {payload}")
                    print(f"   Response: {response.text[:500]}")
                
                response.raise_for_status()
                result = response.json()
                
                if result.get("error"):
                    error_msg = result['error']
                    print(f"❌ [ITC RPC] {method} returned error: {error_msg}")
                    raise Exception(f"RPC Error ({method}): {error_msg}")
                    
                return result.get("result")
            except httpx.HTTPStatusError as e:
                # More detailed error for HTTP status errors
                raise Exception(f"ITC node returned {e.response.status_code} for {method}: {e.response.text[:200]}")
            except httpx.HTTPError as e:
                raise Exception(f"HTTP Error calling {method}: {str(e)}")
            except Exception as e:
                if "RPC Error" in str(e):
                    raise  # Re-raise RPC errors as-is
                raise Exception(f"RPC call {method} failed: {str(e)}")
    
    async def get_balance(self) -> float:
        result = await self._call_rpc("getbalance")
        return float(result) if result is not None else 0.0
    
    async def estimate_smart_fee(self, conf_target: int = 6) -> Optional[float]:
        try:
            result = await self._call_rpc("estimatesmartfee", [conf_target])
            if result and "feerate" in result:
                fee_rate_btc_per_kb = float(result["feerate"])
                fee_rate_sat_per_byte = (fee_rate_btc_per_kb * 100000000) / 1024
                return fee_rate_sat_per_byte
            return None
        except:
            return None
    
    async def list_unspent(self, min_conf: int = 1) -> List[Dict[str, Any]]:
        result = await self._call_rpc("listunspent", [min_conf])
        return result if isinstance(result, list) else []
    
    async def get_raw_change_address(self) -> str:
        result = await self._call_rpc("getrawchangeaddress")
        return str(result) if result else ""
    
    async def send_raw_transaction(self, hex_tx: str) -> str:
        result = await self._call_rpc("sendrawtransaction", [hex_tx])
        return str(result) if result else ""
    
    async def get_transaction_fee(self, tx_size_bytes: int) -> float:
        fee_rate = await self.estimate_smart_fee()
        
        if fee_rate is None:
            fee_rate = self.fallback_fee
            
        total_fee_satoshis = tx_size_bytes * fee_rate
        
        return total_fee_satoshis / 100000000
    
    async def create_raw_transaction(self, inputs: List[Dict], outputs: Dict[str, float]) -> str:
        """Create a raw transaction using RPC"""
        result = await self._call_rpc("createrawtransaction", [inputs, outputs])
        return str(result) if result else ""
    
    async def sign_raw_transaction_with_wallet(self, hex_tx: str) -> Dict[str, Any]:
        """Sign a raw transaction with the wallet's private keys"""
        result = await self._call_rpc("signrawtransactionwithwallet", [hex_tx])
        return result if isinstance(result, dict) else {}
    
    async def get_new_address(self) -> str:
        """Get a new receiving address"""
        result = await self._call_rpc("getnewaddress")
        return str(result) if result else ""
    
    # ============ PSBT Methods (wallet-funded PSBT approach) ============
    
    async def wallet_create_funded_psbt(
        self, 
        inputs: List[Dict], 
        outputs: Dict[str, float], 
        locktime: int = 0, 
        options: Dict[str, Any] = None, 
        bip32derivs: bool = True
    ) -> Dict[str, Any]:
        """
        Create a funded PSBT with wallet auto-selection of UTXOs
        
        Args:
            inputs: List of input UTXOs (empty list = let wallet choose)
            outputs: Dict of {address: amount}
            locktime: Transaction locktime (default 0)
            options: PSBT options dict (change_type, replaceable, conf_target, etc.)
            bip32derivs: Include BIP32 derivation info
            
        Returns:
            Dict with 'psbt', 'fee', 'changepos'
        """
        params = [inputs, outputs, locktime]
        if options:
            params.append(options)
        if bip32derivs:
            params.append(bip32derivs)
            
        result = await self._call_rpc("walletcreatefundedpsbt", params)
        return result if isinstance(result, dict) else {}
    
    async def wallet_process_psbt(
        self, 
        psbt: str, 
        sign: bool = True, 
        sighashtype: str = "ALL", 
        bip32derivs: bool = True
    ) -> Dict[str, Any]:
        """
        Sign a PSBT with wallet keys
        
        Args:
            psbt: Base64-encoded PSBT
            sign: Whether to sign (default True)
            sighashtype: Signature hash type (default "ALL")
            bip32derivs: Include BIP32 derivation info
            
        Returns:
            Dict with 'psbt' (signed) and 'complete' (bool)
        """
        params = [psbt, sign, sighashtype, bip32derivs]
        result = await self._call_rpc("walletprocesspsbt", params)
        return result if isinstance(result, dict) else {}
    
    async def finalize_psbt(self, psbt: str) -> Dict[str, Any]:
        """
        Finalize a PSBT to produce final transaction hex
        
        Args:
            psbt: Base64-encoded signed PSBT
            
        Returns:
            Dict with 'hex' (final tx), 'complete' (bool)
        """
        result = await self._call_rpc("finalizepsbt", [psbt])
        return result if isinstance(result, dict) else {}

itc_rpc = ITCRPCClient()
