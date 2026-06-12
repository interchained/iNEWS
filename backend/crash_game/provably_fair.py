"""
Provably Fair Crash Algorithm
Uses SHA-256 hash chain for transparent, verifiable randomness
"""
import hashlib
import hmac
import secrets
from typing import Tuple

class ProvablyFairCrash:
    """
    Provably fair crash point generator using cryptographic hashing
    
    Algorithm:
    1. Server generates a secret seed at the start of each day/session
    2. Each round uses: hash(server_seed + client_seed + nonce)
    3. Hash is converted to crash multiplier
    4. House edge is applied
    """
    
    def __init__(self, house_edge: float = 0.02):
        self.house_edge = house_edge
    
    @staticmethod
    def generate_server_seed() -> str:
        """Generate a random server seed (256-bit hex string)"""
        return secrets.token_hex(32)
    
    @staticmethod
    def generate_client_seed() -> str:
        """Generate a random client seed"""
        return secrets.token_hex(16)
    
    @staticmethod
    def hash_inputs(server_seed: str, client_seed: str, nonce: int) -> str:
        """
        Create SHA-256 hash from inputs
        
        Args:
            server_seed: Server's secret seed
            client_seed: Client/round seed
            nonce: Round number
        
        Returns:
            Hex hash string
        """
        combined = f"{server_seed}:{client_seed}:{nonce}"
        return hashlib.sha256(combined.encode()).hexdigest()
    
    def hash_to_crash_point(self, hash_hex: str) -> float:
        """
        Convert hash to crash multiplier
        
        Algorithm:
        1. Take first 8 hex characters
        2. Convert to integer (0 to 2^32-1)
        3. Map to crash point with exponential distribution
        4. Apply house edge
        
        Args:
            hash_hex: SHA-256 hash string
        
        Returns:
            Crash multiplier (e.g., 1.5, 2.0, 10.5)
        """
        # Take first 8 characters and convert to int
        hex_value = int(hash_hex[:8], 16)
        
        # Max value for 8 hex chars
        max_value = 0xFFFFFFFF
        
        # Normalize to 0-1 range
        normalized = hex_value / max_value
        
        # Apply house edge (make slightly harder to win)
        # This shifts the distribution slightly
        normalized_with_edge = normalized * (1 - self.house_edge)
        
        # Convert to crash point using exponential distribution
        # This creates realistic crash points: many low, few high
        # Formula: 1 / (1 - normalized) gives exponential distribution
        # Minimum crash point is 1.0
        if normalized_with_edge >= 0.99:
            crash_point = 1.0  # Instant crash
        else:
            crash_point = 1.0 / (1.0 - normalized_with_edge)
        
        # Cap maximum multiplier at 1000x (very rare but possible)
        crash_point = min(crash_point, 1000.0)
        
        # Round to 2 decimal places
        return round(crash_point, 2)
    
    def generate_crash_point(self, server_seed: str, client_seed: str, nonce: int) -> Tuple[float, str]:
        """
        Generate a provably fair crash point
        
        Args:
            server_seed: Server's secret seed
            client_seed: Client/round seed
            nonce: Round number
        
        Returns:
            Tuple of (crash_point, hash_used)
        """
        game_hash = self.hash_inputs(server_seed, client_seed, nonce)
        crash_point = self.hash_to_crash_point(game_hash)
        
        return crash_point, game_hash
    
    @staticmethod
    def create_hash_commitment(server_seed: str) -> str:
        """
        Create a hash commitment of server seed (revealed before round starts)
        This proves server didn't change seed after seeing bets
        
        Args:
            server_seed: Server's secret seed
        
        Returns:
            SHA-256 hash of server seed
        """
        return hashlib.sha256(server_seed.encode()).hexdigest()
    
    @staticmethod
    def verify_crash_point(
        server_seed: str,
        client_seed: str,
        nonce: int,
        claimed_crash_point: float,
        house_edge: float = 0.02
    ) -> bool:
        """
        Verify that a crash point was generated fairly
        
        Args:
            server_seed: Revealed server seed
            client_seed: Client seed used
            nonce: Round number
            claimed_crash_point: The crash point to verify
            house_edge: House edge used
        
        Returns:
            True if crash point is valid
        """
        generator = ProvablyFairCrash(house_edge=house_edge)
        calculated_crash, _ = generator.generate_crash_point(
            server_seed, client_seed, nonce
        )
        
        # Allow small floating point difference
        return abs(calculated_crash - claimed_crash_point) < 0.01
    
    def calculate_expected_crash_points(self, num_samples: int = 1000) -> dict:
        """
        Calculate distribution statistics for crash points
        Useful for admin monitoring
        
        Returns:
            Dictionary with statistics
        """
        crash_points = []
        server_seed = self.generate_server_seed()
        client_seed = self.generate_client_seed()
        
        for nonce in range(num_samples):
            crash_point, _ = self.generate_crash_point(server_seed, client_seed, nonce)
            crash_points.append(crash_point)
        
        crash_points.sort()
        
        return {
            "samples": num_samples,
            "min": min(crash_points),
            "max": max(crash_points),
            "median": crash_points[num_samples // 2],
            "avg": sum(crash_points) / num_samples,
            "below_2x": sum(1 for cp in crash_points if cp < 2.0) / num_samples * 100,
            "above_5x": sum(1 for cp in crash_points if cp >= 5.0) / num_samples * 100,
            "above_10x": sum(1 for cp in crash_points if cp >= 10.0) / num_samples * 100
        }


def example_usage():
    """Example of how to use the provably fair system"""
    pf = ProvablyFairCrash(house_edge=0.02)
    
    # Server generates and commits to seed before round
    server_seed = pf.generate_server_seed()
    server_commitment = pf.create_hash_commitment(server_seed)
    print(f"Server commitment (shown before round): {server_commitment}")
    
    # Round starts with client seed and nonce
    client_seed = pf.generate_client_seed()
    nonce = 1
    
    # Generate crash point
    crash_point, game_hash = pf.generate_crash_point(server_seed, client_seed, nonce)
    print(f"Crash point: {crash_point}x")
    print(f"Game hash: {game_hash}")
    
    # After round, players can verify
    is_fair = pf.verify_crash_point(server_seed, client_seed, nonce, crash_point)
    print(f"Verification: {'FAIR ✓' if is_fair else 'UNFAIR ✗'}")
    
    # Statistics
    stats = pf.calculate_expected_crash_points()
    print(f"\nDistribution stats (1000 samples):")
    print(f"  Average: {stats['avg']:.2f}x")
    print(f"  Median: {stats['median']:.2f}x")
    print(f"  Below 2x: {stats['below_2x']:.1f}%")
    print(f"  Above 5x: {stats['above_5x']:.1f}%")
    print(f"  Above 10x: {stats['above_10x']:.1f}%")


if __name__ == "__main__":
    example_usage()
