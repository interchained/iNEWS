"""
PSBT Builder using wallet-funded PSBT method (production-ready, fast, NO RBF)
Based on proven ambassador distribution script
"""
import os
from typing import List, Dict, Any, Tuple
from .itc_rpc import itc_rpc
from collections import OrderedDict


class SimplePSBTBuilder:
    """Build and broadcast ITC transactions using wallet-funded PSBT (lightning-fast)"""
    
    def __init__(self):
        self.conf_target = 6  # Confirmation target (blocks)
        
    async def create_payout_transaction(self, payouts: List[Dict[str, Any]]) -> Tuple[str, Dict[str, Any]]:
        """
        Create, sign, and prepare a payout transaction using wallet-funded PSBT
        
        This method uses walletcreatefundedpsbt which automatically handles:
        - UTXO selection
        - Change outputs  
        - Fee estimation
        - Everything!
        
        Args:
            payouts: List of dicts with 'wallet_address' and 'amount' (in ITC)
            
        Returns:
            Tuple of (signed_tx_hex, transaction_info)
        """
        if not payouts:
            raise Exception("No payouts to process")
            
        try:
            # Build outputs dictionary (address -> amount)
            outputs_dict = OrderedDict()
            total_payout_amount = 0.0
            
            for payout in payouts:
                recipient_addr = payout['wallet_address']
                amount_itc = float(payout['amount'])
                
                # Validate amount
                if amount_itc <= 0:
                    raise Exception(f"Invalid amount for {recipient_addr}: {amount_itc} (must be > 0)")
                
                # Round to 8 decimal places (Bitcoin precision)
                amount_itc = round(amount_itc, 8)
                total_payout_amount += amount_itc
                
                # If address already in outputs, add to it (RPC doesn't support duplicate addresses)
                if recipient_addr in outputs_dict:
                    outputs_dict[recipient_addr] = round(outputs_dict[recipient_addr] + amount_itc, 8)
                else:
                    outputs_dict[recipient_addr] = amount_itc
            
            print(f"💰 [PSBT] Building transaction:")
            for addr, amt in outputs_dict.items():
                print(f"   → {addr}: {amt:.8f} ITC")
            
            # PSBT options - uses wallet to auto-select UTXOs, create change, estimate fees
            psbt_opts = {
                "change_type": "bech32",           # Use native segwit for change
                "replaceable": False,               # NO RBF - not replaceable
                "conf_target": self.conf_target     # Fee estimation target (6 blocks)
            }
            # NOTE: In "exact" mode, we do NOT set subtractFeeFromOutputs
            # Fees come from wallet inputs/change, NOT deducted from recipient amounts
            
            print(f"💰 [PSBT] Creating funded PSBT for {len(outputs_dict)} recipients, total: {total_payout_amount:.8f} ITC")
            
            # Step 1: Create funded PSBT (wallet auto-selects UTXOs, adds change, estimates fee)
            # walletcreatefundedpsbt(inputs, outputs, locktime, options, bip32derivs)
            # Convert OrderedDict to regular dict for RPC compatibility
            outputs_plain = dict(outputs_dict)
            
            funded_result = await itc_rpc.wallet_create_funded_psbt(
                [],              # Empty inputs = let wallet choose
                outputs_plain,   # Our recipient outputs (plain dict)
                0,               # Locktime = 0
                psbt_opts,       # Options (no RBF, bech32 change, conf_target)
                True             # bip32derivs = True
            )
            
            psbt = funded_result.get("psbt")
            estimated_fee = float(funded_result.get("fee", 0))
            changepos = funded_result.get("changepos", -1)
            
            if not psbt:
                raise Exception("walletcreatefundedpsbt returned empty PSBT")
            
            print(f"✅ [PSBT] Funded PSBT created - Fee: {estimated_fee:.8f} ITC, Change pos: {changepos}")
            
            # Step 2: Sign the PSBT with wallet keys
            # walletprocesspsbt(psbt, sign, sighashtype, bip32derivs)
            process_result = await itc_rpc.wallet_process_psbt(
                psbt,     # The PSBT to sign
                True,     # sign = True (sign it)
                "ALL",    # sighashtype = ALL (standard)
                True      # bip32derivs = True
            )
            
            signed_psbt = process_result.get("psbt")
            if not signed_psbt:
                raise Exception("walletprocesspsbt returned empty signed PSBT")
            
            print(f"✅ [PSBT] PSBT signed successfully")
            
            # Step 3: Finalize the PSBT (convert to final transaction hex)
            finalized_result = await itc_rpc.finalize_psbt(signed_psbt)
            
            if not finalized_result.get("complete", False):
                raise Exception("PSBT not complete after finalization - check wallet keys/UTXOs")
            
            signed_tx_hex = finalized_result.get("hex", "")
            if not signed_tx_hex:
                raise Exception("Finalized PSBT returned empty hex")
            
            print(f"✅ [PSBT] PSBT finalized - ready for broadcast")
            
            # Build transaction info
            transaction_info = {
                "total_payout": total_payout_amount,
                "fee": estimated_fee,
                "total": total_payout_amount + estimated_fee,
                "recipient_count": len(outputs_dict),
                "changepos": changepos
            }
            
            return signed_tx_hex, transaction_info
            
        except Exception as e:
            raise Exception(f"Failed to create transaction: {str(e)}")
    
    async def broadcast_transaction(self, tx_hex: str) -> str:
        """
        Broadcast a signed transaction to the network
        
        Args:
            tx_hex: Signed transaction in hex format
            
        Returns:
            Transaction ID (txid)
        """
        try:
            txid = await itc_rpc.send_raw_transaction(tx_hex)
            if not txid:
                raise Exception("Broadcast returned empty txid")
            return txid
        except Exception as e:
            raise Exception(f"Failed to broadcast transaction: {str(e)}")


# Global instance
simple_psbt_builder = SimplePSBTBuilder()
