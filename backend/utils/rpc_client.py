"""
ITC Node RPC Client
Raw RPC calls to Interchained node for PSBT operations
"""
import requests
from requests.auth import HTTPBasicAuth
from typing import Any, Optional
from config import settings
from urllib.parse import urlparse

class ITCRPCClient:
    """Interchained node RPC client using raw HTTP calls"""
    
    def __init__(
        self,
        host: str = None,
        port: int = None,
        username: str = None,
        password: str = None,
        wallet: str = None
    ):
        # Use full RPC URL directly (includes reverse proxy port)
        # Strip trailing slash to avoid double slashes
        self.base_url = settings.ITC_RPC_URL.rstrip('/')
        self.username = username or settings.ITC_RPC_USERNAME
        self.password = password or settings.ITC_RPC_PASSWORD
        self.wallet = wallet or settings.ITC_WALLET_NAME
        
    def call(self, method: str, params: list = None) -> Any:
        """Make RPC call to ITC node"""
        url = f"{self.base_url}/wallet/{self.wallet}" if self.wallet else self.base_url
        
        payload = {
            "jsonrpc": "1.0",
            "id": "inop",
            "method": method,
            "params": params or []
        }
        
        auth = HTTPBasicAuth(self.username, self.password) if self.username else None
        
        try:
            response = requests.post(url, auth=auth, json=payload, timeout=30)
            response.raise_for_status()
            data = response.json()
            
            if data.get("error"):
                raise Exception(f"RPC error for {method}: {data['error']}")
                
            return data.get("result")
            
        except requests.RequestException as e:
            raise Exception(f"RPC request failed for {method}: {str(e)}")
    
    def validate_address(self, address: str) -> dict:
        """Validate an ITC address"""
        return self.call("validateaddress", [address])
    
    def get_balance(self, minconf: int = 1) -> dict:
        """Get wallet balance"""
        return self.call("getbalances")
    
    def create_funded_psbt(
        self,
        outputs: dict,
        options: dict = None
    ) -> dict:
        """
        Create a funded PSBT
        outputs: {address: amount, ...}
        options: {
            "feeRate": float,  # absolute fee rate per kB
            "conf_target": int,  # or use confirmation target
            "replaceable": bool,  # RBF (default False - NO RBF)
            "subtractFeeFromOutputs": [0, 1, ...],  # subtract fees from these output indices
            "change_type": "bech32"
        }
        """
        default_opts = {
            "change_type": "bech32",
            "replaceable": False,  # NO RBF by default
        }
        if options:
            default_opts.update(options)
        
        # Convert outputs dict to list of single-entry dicts (Bitcoin RPC format)
        # {addr1: amt1, addr2: amt2} → [{addr1: amt1}, {addr2: amt2}]
        outputs_list = [{addr: amt} for addr, amt in outputs.items()]
            
        # walletcreatefundedpsbt(inputs, outputs, locktime, options, bip32derivs)
        result = self.call("walletcreatefundedpsbt", [
            [],  # inputs (empty = auto-select)
            outputs_list,  # outputs as list of dicts
            0,  # locktime
            default_opts,
            True  # bip32derivs
        ])
        return result
    
    def process_psbt(self, psbt: str, sign: bool = True) -> dict:
        """Process and optionally sign PSBT"""
        return self.call("walletprocesspsbt", [
            psbt,
            sign,
            "ALL",  # sighashtype
            True  # bip32derivs
        ])
    
    def finalize_psbt(self, psbt: str) -> dict:
        """Finalize PSBT"""
        return self.call("finalizepsbt", [psbt])
    
    def send_raw_transaction(self, hex_tx: str) -> str:
        """Broadcast raw transaction, returns txid"""
        return self.call("sendrawtransaction", [hex_tx])
    
    def get_transaction(self, txid: str) -> dict:
        """Get transaction details"""
        return self.call("gettransaction", [txid])


# Global RPC client instance
def get_rpc_client() -> ITCRPCClient:
    """Get configured RPC client"""
    return ITCRPCClient()
