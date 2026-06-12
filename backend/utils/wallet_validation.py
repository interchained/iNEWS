"""
Multi-Chain Wallet Address Validation Utility
Validates blockchain wallet addresses for token/reward distribution

Supported Chains:
- ITC: Interchained (Bitcoin-based, P2PKH, P2SH, Bech32)
- BTC: Bitcoin (P2PKH, P2SH, Bech32)
- ETH, BSC, POLYGON, ARBITRUM, OPTIMISM, AVALANCHE: EVM chains (checksummed addresses)
- TRC20: Tron network
- SOLANA: Solana network
"""

import re
import base58
import hashlib
from typing import Tuple, Optional
from eth_utils.address import is_address, is_checksum_address, to_checksum_address
from tronpy.keys import to_base58check_address, is_base58check_address
import bech32


# ==========================================
# BITCOIN (BTC) VALIDATION
# ==========================================

def validate_base58check(address: str) -> bool:
    """Validate base58check encoding used by Bitcoin"""
    try:
        decoded = base58.b58decode(address)
        # Minimum length: 1 byte version + 20 bytes hash + 4 bytes checksum
        if len(decoded) < 25:
            return False
        
        # Extract payload and checksum
        payload = decoded[:-4]
        checksum = decoded[-4:]
        
        # Calculate checksum
        hash_result = hashlib.sha256(hashlib.sha256(payload).digest()).digest()
        
        # Verify checksum
        return hash_result[:4] == checksum
    except Exception:
        return False


def validate_bech32_with_checksum(address: str) -> bool:
    """Validate bech32 encoding with proper checksum verification using bech32 library"""
    try:
        address = address.lower()
        
        # Must start with bc1
        if not address.startswith('bc1'):
            return False
        
        # Check length
        if len(address) < 14 or len(address) > 90:
            return False
        
        # Decode and verify checksum using bech32 library
        hrp, data = bech32.bech32_decode(address)
        
        # Verify successful decode
        if hrp is None or data is None:
            return False
        
        # Verify correct human-readable part (HRP) for Bitcoin
        if hrp != 'bc':
            return False
        
        # Additional validation: check witness version and program length
        # First data element is witness version (should be 0-16)
        if len(data) < 2:
            return False
        
        witness_version = data[0]
        if witness_version > 16:
            return False
        
        # Witness program length should be 20-40 bytes
        # (data is in 5-bit format, so actual length varies)
        witness_program = bech32.convertbits(data[1:], 5, 8, False)
        if witness_program is None:
            return False
        
        program_len = len(witness_program)
        if program_len < 2 or program_len > 40:
            return False
        
        # For v0 witness, program must be exactly 20 or 32 bytes
        if witness_version == 0:
            if program_len != 20 and program_len != 32:
                return False
        
        return True
    except Exception:
        return False


def validate_itc_bech32_address(address: str) -> bool:
    """Validate ITC (Interchained) bech32 address with itc1 prefix"""
    try:
        address = address.lower()
        
        # Must start with itc1
        if not address.startswith('itc1'):
            return False
        
        # Check length
        if len(address) < 14 or len(address) > 90:
            return False
        
        # Decode and verify checksum using bech32 library
        hrp, data = bech32.bech32_decode(address)
        
        # Verify successful decode
        if hrp is None or data is None:
            return False
        
        # Verify correct human-readable part (HRP) for Interchained
        if hrp != 'itc':
            return False
        
        # Additional validation: check witness version and program length
        if len(data) < 2:
            return False
        
        witness_version = data[0]
        if witness_version > 16:
            return False
        
        # Witness program length should be 20-40 bytes
        witness_program = bech32.convertbits(data[1:], 5, 8, False)
        if witness_program is None:
            return False
        
        program_len = len(witness_program)
        if program_len < 2 or program_len > 40:
            return False
        
        # For v0 witness, program must be exactly 20 or 32 bytes
        if witness_version == 0:
            if program_len != 20 and program_len != 32:
                return False
        
        return True
    except Exception:
        return False


def validate_itc_address(address: str) -> Tuple[bool, Optional[str]]:
    """
    Validate Interchained (ITC) address
    
    Supported formats:
    - Bech32 (Native SegWit): Starts with itc1 (e.g., itc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq)
    - Legacy P2PKH: Starts with I (uppercase i)
    - Legacy P2SH: Starts with 3
    
    Returns:
        Tuple[bool, Optional[str]]: (is_valid, error_message)
    """
    try:
        address = address.strip()
        
        # Check for empty
        if not address:
            return False, "Interchained address cannot be empty"
        
        # Check length
        if len(address) < 26 or len(address) > 90:
            return False, f"Interchained address length must be 26-90 characters (found {len(address)})"
        
        # Bech32 (Native SegWit) - Starts with itc1 (primary format)
        if address.lower().startswith('itc1'):
            if not validate_itc_bech32_address(address):
                return False, "Invalid Interchained Bech32 address (checksum verification failed or invalid witness program)"
            return True, None
        
        # Legacy P2PKH - Starts with I (uppercase)
        elif address.startswith('I'):
            if not validate_base58check(address):
                return False, "Invalid Interchained P2PKH address (base58check validation failed)"
            return True, None
        
        # Legacy P2SH - Starts with 3
        elif address.startswith('3'):
            if not validate_base58check(address):
                return False, "Invalid Interchained P2SH address (base58check validation failed)"
            return True, None
        
        else:
            return False, "Interchained address must start with itc1 (Bech32), I (P2PKH), or 3 (P2SH)"
    
    except Exception as e:
        return False, f"Interchained address validation error: {str(e)}"


def validate_btc_address(address: str) -> Tuple[bool, Optional[str]]:
    """
    Validate Bitcoin address (P2PKH, P2SH, Bech32)
    
    Supported formats:
    - P2PKH (Legacy): Starts with 1 (e.g., 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa)
    - P2SH (Script): Starts with 3 (e.g., 3J98t1WpEZ73CNmYviecrnyiWrnqRhWNLy)
    - Bech32 (SegWit): Starts with bc1 (e.g., bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq)
    
    Returns:
        Tuple[bool, Optional[str]]: (is_valid, error_message)
    """
    try:
        address = address.strip()
        
        # Check for empty
        if not address:
            return False, "Bitcoin address cannot be empty"
        
        # Check length
        if len(address) < 26 or len(address) > 90:
            return False, f"Bitcoin address length must be 26-90 characters (found {len(address)})"
        
        # P2PKH (Legacy) - Starts with 1
        if address.startswith('1'):
            if not validate_base58check(address):
                return False, "Invalid Bitcoin P2PKH address (base58check validation failed)"
            return True, None
        
        # P2SH (Script) - Starts with 3
        elif address.startswith('3'):
            if not validate_base58check(address):
                return False, "Invalid Bitcoin P2SH address (base58check validation failed)"
            return True, None
        
        # Bech32 (SegWit) - Starts with bc1
        elif address.lower().startswith('bc1'):
            if not validate_bech32_with_checksum(address):
                return False, "Invalid Bitcoin Bech32 address (checksum verification failed or invalid witness program)"
            return True, None
        
        else:
            return False, "Bitcoin address must start with 1 (P2PKH), 3 (P2SH), or bc1 (Bech32)"
    
    except Exception as e:
        return False, f"Bitcoin address validation error: {str(e)}"


# ==========================================
# EVM CHAINS (ETH, BSC, POLYGON, etc.)
# ==========================================

def validate_evm_address(address: str, chain_name: str = "EVM") -> Tuple[bool, Optional[str]]:
    """
    Validate EVM-compatible address (Ethereum, BSC, Polygon, Arbitrum, Optimism, Avalanche)
    
    Format: 0x followed by 40 hexadecimal characters
    Example: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
    
    Performs checksum validation (EIP-55)
    
    Args:
        address: Wallet address to validate
        chain_name: Chain name for error messages (default: "EVM")
    
    Returns:
        Tuple[bool, Optional[str]]: (is_valid, error_message)
    """
    try:
        address = address.strip()
        
        # Check for empty
        if not address:
            return False, f"{chain_name} address cannot be empty"
        
        # Must start with 0x
        if not address.startswith('0x'):
            return False, f"{chain_name} address must start with 0x"
        
        # Check length (0x + 40 hex chars = 42 total)
        if len(address) != 42:
            return False, f"{chain_name} address must be 42 characters (0x + 40 hex digits)"
        
        # Validate address format
        if not is_address(address):
            return False, f"Invalid {chain_name} address format"
        
        # Check if address is checksummed
        # If it contains uppercase letters, it MUST be properly checksummed
        has_uppercase = any(c.isupper() for c in address[2:])
        has_lowercase = any(c.islower() for c in address[2:])
        
        if has_uppercase and has_lowercase:
            # Mixed case - verify checksum
            if not is_checksum_address(address):
                correct_checksum = to_checksum_address(address)
                return False, f"Invalid {chain_name} address checksum. Did you mean: {correct_checksum}?"
        
        # All validations passed
        return True, None
    
    except Exception as e:
        return False, f"{chain_name} address validation error: {str(e)}"


# ==========================================
# TRON (TRC20) VALIDATION
# ==========================================

def validate_trc20_address(address: str) -> Tuple[bool, Optional[str]]:
    """
    Validate Tron (TRC20) address
    
    Format: Starts with T, 34 characters, base58check encoded
    Example: TYASr5UV6HEcXatwdFQfmLVUqQQQMUxHLS
    
    Returns:
        Tuple[bool, Optional[str]]: (is_valid, error_message)
    """
    try:
        address = address.strip()
        
        # Check for empty
        if not address:
            return False, "Tron address cannot be empty"
        
        # Must start with T
        if not address.startswith('T'):
            return False, "Tron address must start with 'T'"
        
        # Must be exactly 34 characters
        if len(address) != 34:
            return False, f"Tron address must be 34 characters (found {len(address)})"
        
        # Validate base58check format
        try:
            # Check if it's valid base58check
            if not is_base58check_address(address):
                return False, "Invalid Tron address base58check encoding"
            
            return True, None
        
        except Exception as e:
            return False, f"Invalid Tron address format: {str(e)}"
    
    except Exception as e:
        return False, f"Tron address validation error: {str(e)}"


# ==========================================
# SOLANA VALIDATION
# ==========================================

def validate_solana_address(address: str) -> Tuple[bool, Optional[str]]:
    """
    Validate Solana address
    
    Format: Base58 encoded public key, typically 32-44 characters
    Example: 7EqQdEULxWcraVx3mXKFjc84LhCkMGZCkRuDpkvrPr3e
    
    Returns:
        Tuple[bool, Optional[str]]: (is_valid, error_message)
    """
    try:
        address = address.strip()
        
        # Check for empty
        if not address:
            return False, "Solana address cannot be empty"
        
        # Check length (typically 32-44 characters)
        if len(address) < 32 or len(address) > 44:
            return False, f"Solana address must be 32-44 characters (found {len(address)})"
        
        # Validate base58 encoding
        try:
            decoded = base58.b58decode(address)
            
            # Solana public keys are 32 bytes
            if len(decoded) != 32:
                return False, f"Invalid Solana address: decoded length is {len(decoded)} bytes (expected 32)"
            
            return True, None
        
        except Exception as e:
            return False, f"Invalid Solana address base58 encoding: {str(e)}"
    
    except Exception as e:
        return False, f"Solana address validation error: {str(e)}"


# ==========================================
# MAIN VALIDATION FUNCTION
# ==========================================

def validate_wallet_address(address: str, chain: str) -> dict:
    """
    Validate wallet address for specified blockchain
    
    Args:
        address: Wallet address to validate
        chain: Blockchain type (ITC, BTC, ETH, BSC, POLYGON, ARBITRUM, OPTIMISM, AVALANCHE, SOLANA, TRC20)
    
    Returns:
        dict: {
            "valid": bool,
            "chain": str,
            "address": str (trimmed),
            "message": Optional[str] (error message if invalid)
        }
    """
    # Normalize chain name
    chain = chain.upper().strip()
    address = address.strip()
    
    # Validate based on chain type
    if chain in ["ITC", "INTERCHAINED"]:
        is_valid, error_msg = validate_itc_address(address)
        chain_display = "Interchained (ITC)"
    
    elif chain == "BTC":
        is_valid, error_msg = validate_btc_address(address)
        chain_display = "Bitcoin"
    
    elif chain in ["ETH", "ETHEREUM"]:
        is_valid, error_msg = validate_evm_address(address, "Ethereum")
        chain_display = "Ethereum"
    
    elif chain in ["BSC", "BNB", "BINANCE"]:
        is_valid, error_msg = validate_evm_address(address, "Binance Smart Chain")
        chain_display = "Binance Smart Chain"
    
    elif chain == "POLYGON":
        is_valid, error_msg = validate_evm_address(address, "Polygon")
        chain_display = "Polygon"
    
    elif chain == "ARBITRUM":
        is_valid, error_msg = validate_evm_address(address, "Arbitrum")
        chain_display = "Arbitrum"
    
    elif chain == "OPTIMISM":
        is_valid, error_msg = validate_evm_address(address, "Optimism")
        chain_display = "Optimism"
    
    elif chain == "AVALANCHE":
        is_valid, error_msg = validate_evm_address(address, "Avalanche")
        chain_display = "Avalanche"
    
    elif chain in ["TRC20", "TRON"]:
        is_valid, error_msg = validate_trc20_address(address)
        chain_display = "Tron (TRC20)"
    
    elif chain in ["SOLANA", "SOL"]:
        is_valid, error_msg = validate_solana_address(address)
        chain_display = "Solana"
    
    else:
        return {
            "valid": False,
            "chain": chain,
            "address": address,
            "message": f"Unsupported chain: {chain}. Supported chains: ITC, BTC, ETH, BSC, POLYGON, ARBITRUM, OPTIMISM, AVALANCHE, TRC20, SOLANA"
        }
    
    # Return result
    return {
        "valid": is_valid,
        "chain": chain_display,
        "address": address,
        "message": error_msg if not is_valid else None
    }


# ==========================================
# UTILITY FUNCTIONS
# ==========================================

def get_supported_chains() -> list:
    """Get list of supported blockchain networks"""
    return [
        {
            "code": "ITC",
            "name": "Interchained",
            "formats": ["P2PKH (1...)", "P2SH (3...)", "Bech32 (bc1...)"]
        },
        {
            "code": "BTC",
            "name": "Bitcoin",
            "formats": ["P2PKH (1...)", "P2SH (3...)", "Bech32 (bc1...)"]
        },
        {
            "code": "ETH",
            "name": "Ethereum",
            "formats": ["ERC-20 (0x...)"]
        },
        {
            "code": "BSC",
            "name": "Binance Smart Chain",
            "formats": ["BEP-20 (0x...)"]
        },
        {
            "code": "POLYGON",
            "name": "Polygon",
            "formats": ["Polygon (0x...)"]
        },
        {
            "code": "ARBITRUM",
            "name": "Arbitrum",
            "formats": ["Arbitrum (0x...)"]
        },
        {
            "code": "OPTIMISM",
            "name": "Optimism",
            "formats": ["Optimism (0x...)"]
        },
        {
            "code": "AVALANCHE",
            "name": "Avalanche C-Chain",
            "formats": ["Avalanche (0x...)"]
        },
        {
            "code": "TRC20",
            "name": "Tron",
            "formats": ["TRC-20 (T...)"]
        },
        {
            "code": "SOLANA",
            "name": "Solana",
            "formats": ["Solana (base58)"]
        }
    ]


def get_address_format_hint(chain: str) -> str:
    """Get formatting hint for a specific chain"""
    chain = chain.upper().strip()
    
    hints = {
        "ITC": "Interchained address must start with 1 (P2PKH), 3 (P2SH), or bc1 (Bech32)",
        "BTC": "Bitcoin address must start with 1 (P2PKH), 3 (P2SH), or bc1 (Bech32)",
        "ETH": "Ethereum address must be 42 characters starting with 0x",
        "BSC": "BSC address must be 42 characters starting with 0x",
        "POLYGON": "Polygon address must be 42 characters starting with 0x",
        "ARBITRUM": "Arbitrum address must be 42 characters starting with 0x",
        "OPTIMISM": "Optimism address must be 42 characters starting with 0x",
        "AVALANCHE": "Avalanche address must be 42 characters starting with 0x",
        "TRC20": "Tron address must be 34 characters starting with T",
        "SOLANA": "Solana address must be 32-44 base58 characters"
    }
    
    return hints.get(chain, "Unknown chain format")
