"""
Smart Bankroll Manager for Crash Game
Ensures sufficient funds for 24h+ operation with risk management
"""
from typing import Dict, Any, Tuple
import math

class BankrollManager:
    """
    Manages crash game bankroll to prevent over-exposure
    Calculates safe bet limits and maximum payouts per round
    """
    
    def __init__(self):
        pass
    
    def calculate_max_risk_per_round(
        self,
        total_bankroll: float,
        daily_allocation: float,
        rounds_per_day: int = 1440,  # 24 hours * 60 minutes (1 round/min default)
        risk_multiplier: float = 0.05  # Max 5% of allocation per round
    ) -> float:
        """
        Calculate maximum risk (potential payout) per round
        
        Args:
            total_bankroll: Total available IGP bankroll
            daily_allocation: IGP allocated for daily payouts
            rounds_per_day: Expected number of rounds in 24 hours
            risk_multiplier: Percentage of allocation to risk per round
        
        Returns:
            Maximum payout allowed for a single round
        """
        # Use the smaller of daily allocation or total bankroll
        available = min(daily_allocation, total_bankroll)
        
        # Calculate per-round allocation
        per_round_allocation = available / rounds_per_day
        
        # Apply risk multiplier for safety margin
        max_risk = per_round_allocation * risk_multiplier
        
        return max(max_risk, 1000000)  # Minimum 1,000,000 IGP risk per round
    
    def calculate_expected_payout(
        self,
        total_bets: float,
        crash_point: float,
        house_edge: float = 0.02
    ) -> float:
        """
        Calculate expected payout for a round
        
        Args:
            total_bets: Sum of all bets placed
            crash_point: The crash multiplier
            house_edge: House edge percentage
        
        Returns:
            Expected payout amount
        """
        # In most rounds, not everyone cashes out
        # Estimate 30-50% of players cash out on average
        estimated_cashout_rate = 0.4
        
        # Calculate potential max payout if everyone cashes at crash point
        max_payout = total_bets * crash_point
        
        # Expected payout (conservative estimate)
        expected = total_bets * estimated_cashout_rate * crash_point
        
        # Factor in house edge (house keeps edge% of total bets)
        house_take = total_bets * house_edge
        expected_profit_for_house = house_take * 0.5  # Conservative
        
        return expected - expected_profit_for_house
    
    def can_accept_bet(
        self,
        current_total_bets: float,
        new_bet_amount: float,
        max_risk_per_round: float,
        max_crash_multiplier: float = 1000.0
    ) -> Tuple[bool, str]:
        """
        Check if a new bet can be safely accepted
        
        Args:
            current_total_bets: Current sum of all bets in round
            new_bet_amount: Amount of new bet
            max_risk_per_round: Maximum payout allowed
            max_crash_multiplier: Maximum possible crash point
        
        Returns:
            Tuple of (can_accept, reason)
        """
        # Calculate worst-case payout (if crash at max multiplier)
        new_total_bets = current_total_bets + new_bet_amount
        worst_case_payout = new_total_bets * max_crash_multiplier
        
        if worst_case_payout > max_risk_per_round:
            return False, f"Bet would exceed round risk limit ({max_risk_per_round:,.0f} IGP)"
        
        return True, "Bet accepted"
    
    def get_safe_bet_limits(
        self,
        current_total_bets: float,
        max_risk_per_round: float,
        max_crash_multiplier: float = 1000.0
    ) -> Dict[str, float]:
        """
        Calculate safe min/max bet limits for current round state
        
        Args:
            current_total_bets: Current sum of all bets
            max_risk_per_round: Maximum payout allowed
            max_crash_multiplier: Maximum possible crash point
        
        Returns:
            Dictionary with min_bet and max_bet values
        """
        # Calculate remaining risk capacity
        remaining_capacity = max_risk_per_round - (current_total_bets * max_crash_multiplier)
        
        # Max single bet that keeps us within risk limit
        calculated_max = remaining_capacity / max_crash_multiplier
        
        return {
            "min_bet": 1,  # Default minimum
            "max_bet": max(1, min(12000, calculated_max))  # Cap at 12k or less
        }
    
    def calculate_bankroll_health(
        self,
        current_bankroll: float,
        initial_bankroll: float,
        rounds_completed: int,
        total_wagered: float,
        total_paid_out: float
    ) -> Dict[str, Any]:
        """
        Assess bankroll health and sustainability
        
        Returns:
            Health metrics and warnings
        """
        # Calculate profit/loss
        net_profit = total_wagered - total_paid_out
        profit_percentage = (net_profit / total_wagered * 100) if total_wagered > 0 else 0
        
        # Bankroll change
        bankroll_change = current_bankroll - initial_bankroll
        bankroll_change_pct = (bankroll_change / initial_bankroll * 100) if initial_bankroll > 0 else 0
        
        # Determine health status
        if current_bankroll < initial_bankroll * 0.7:
            health = "CRITICAL"
            warning = "Bankroll depleted >30%. Consider pausing game or adding funds."
        elif current_bankroll < initial_bankroll * 0.85:
            health = "WARNING"
            warning = "Bankroll down >15%. Monitor closely."
        elif profit_percentage < 0:
            health = "CAUTION"
            warning = "House is currently losing. Normal variance or adjust house edge."
        else:
            health = "HEALTHY"
            warning = None
        
        # Estimate rounds remaining
        avg_payout_per_round = total_paid_out / rounds_completed if rounds_completed > 0 else 0
        estimated_rounds_remaining = current_bankroll / avg_payout_per_round if avg_payout_per_round > 0 else float('inf')
        
        return {
            "health_status": health,
            "warning": warning,
            "current_bankroll": current_bankroll,
            "net_profit": net_profit,
            "profit_percentage": round(profit_percentage, 2),
            "bankroll_change": bankroll_change,
            "bankroll_change_percentage": round(bankroll_change_pct, 2),
            "estimated_rounds_remaining": math.floor(estimated_rounds_remaining) if estimated_rounds_remaining != float('inf') else "∞",
            "total_wagered": total_wagered,
            "total_paid_out": total_paid_out,
            "rounds_completed": rounds_completed
        }
    
    def recommend_settings_adjustment(
        self,
        current_house_edge: float,
        profit_percentage: float,
        bankroll_health: str
    ) -> Dict[str, Any]:
        """
        Recommend settings adjustments based on performance
        
        Returns:
            Recommended adjustments
        """
        recommendations = []
        
        if bankroll_health in ["CRITICAL", "WARNING"]:
            if current_house_edge < 0.05:
                recommendations.append({
                    "setting": "house_edge",
                    "current": current_house_edge,
                    "recommended": current_house_edge + 0.01,
                    "reason": "Increase house edge to improve profitability"
                })
            recommendations.append({
                "setting": "max_bet",
                "action": "reduce",
                "reason": "Lower max bet to reduce risk exposure"
            })
        
        if profit_percentage < -5:
            recommendations.append({
                "setting": "house_edge",
                "current": current_house_edge,
                "recommended": min(0.05, current_house_edge + 0.01),
                "reason": "House is losing money. Increase edge slightly."
            })
        
        if not recommendations:
            recommendations.append({
                "message": "Current settings are performing well. No changes needed."
            })
        
        return {
            "recommendations": recommendations
        }
