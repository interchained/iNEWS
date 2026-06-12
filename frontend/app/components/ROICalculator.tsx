"use client";

import { apiUrl } from '../../lib/api';
import { useState, useEffect } from "react";
import axios from "axios";

interface ROIData {
  points_config: {
    points_per_hour: number;
    uptime_bonus_enabled: boolean;
    uptime_bonus_percentage: number;
  };
  network_stats: {
    total_nodes: number;
    active_nodes: number;
    total_network_points: number;
    pool_balance: number;
  };
  subscription_boosts: {
    max_boost_percentage: number;
    available_tiers: number;
  };
  earnings_estimates: {
    base_igp_per_day: number;
    max_igp_per_day_with_uptime_bonus: number;
    max_igp_per_day_with_all_bonuses: number;
    estimated_itc_per_node_per_day: number;
  };
}

export default function ROICalculator() {
  const [nodes, setNodes] = useState(1);
  const [uptime, setUptime] = useState(95);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [roiData, setRoiData] = useState<ROIData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchROIData = async () => {
      try {
        const response = await axios.get(
          apiUrl('/api/monitoring/public/roi-calculator'),
        );
        setRoiData(response.data);
      } catch (error) {
        console.error("Failed to fetch ROI data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchROIData();
  }, []);

  if (loading || !roiData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400"></div>
      </div>
    );
  }

  // Calculate earnings based on user inputs
  const calculateEarnings = () => {
    const { points_config, network_stats, subscription_boosts } = roiData;

    // Base IGP per node per day
    let igpPerNode = points_config.points_per_hour * 24;

    // Apply uptime factor
    const uptimeFactor = uptime / 100;
    igpPerNode = igpPerNode * uptimeFactor;

    // Apply uptime bonus if enabled and uptime >= 90%
    if (points_config.uptime_bonus_enabled && uptime >= 90) {
      // Fixed 10% bonus for good uptime (90%+)
      igpPerNode = igpPerNode * 1.10;
    }

    // Apply subscription boost if selected - adds exactly boost% on top
    if (hasSubscription && subscription_boosts.max_boost_percentage > 0) {
      const boostAmount = igpPerNode * (subscription_boosts.max_boost_percentage / 100);
      igpPerNode = igpPerNode + boostAmount;
    }

    // Calculate total daily IGP for all user nodes
    const userDailyIGP = igpPerNode * nodes;

    // Estimate ITC payout based on DAILY competition
    let estimatedDailyITC = 0;
    if (network_stats.pool_balance > 0) {
      // Estimate daily network IGP (competition)
      // Assume average node: 95% uptime, ~50% achieve uptime bonus, ~20% have subscriptions
      let avgNodeDailyIGP = points_config.points_per_hour * 24 * 0.95; // 95% avg uptime
      
      if (points_config.uptime_bonus_enabled) {
        // 50% of nodes achieve 90%+ uptime and get 10% bonus = 1.05 avg multiplier
        avgNodeDailyIGP *= 1.05;
      }
      
      if (subscription_boosts.max_boost_percentage > 0) {
        // ~20% of network has subscriptions with avg 2.5% boost = 1.005 avg multiplier
        avgNodeDailyIGP *= 1.005;
      }
      
      let userShare;
      if (network_stats.active_nodes > 0) {
        // Total daily network IGP from all active nodes
        const totalDailyNetworkIGP = avgNodeDailyIGP * network_stats.active_nodes;
        
        // User's share of the daily pool
        userShare = userDailyIGP / (totalDailyNetworkIGP + userDailyIGP);
      } else {
        // No competition yet - new user gets 100% of pool
        userShare = 1.0;
      }
      
      // User's daily ITC earnings (raw calculation)
      const rawDailyITC = network_stats.pool_balance * userShare;
      
      // Apply 70% conservative multiplier to account for:
      // - Pool balance fluctuations (±50% daily)
      // - Network competition variance
      // - Under-promise, over-deliver philosophy
      estimatedDailyITC = rawDailyITC * 0.70;
    }

    return {
      igpPerDay: Math.round(userDailyIGP),
      itcPerDay: estimatedDailyITC.toFixed(4),
      igpPerMonth: Math.round(userDailyIGP * 30),
      itcPerMonth: (estimatedDailyITC * 30).toFixed(2),
    };
  };

  const earnings = calculateEarnings();

  return (
    <div className="glass-feature-card max-w-4xl mx-auto">
      <h3 className="text-2xl font-bold mb-6 text-yellow-400 text-center">
        💰 Earnings Calculator
      </h3>
      <p className="text-gray-400 text-center mb-8">
        Estimate your potential earnings with real-time network data
      </p>

      {/* Input Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Number of Nodes */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Number of Nodes
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={nodes}
            onChange={(e) => setNodes(parseInt(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-400"
          />
          <div className="flex justify-between text-sm text-gray-400 mt-1">
            <span>1</span>
            <span className="text-yellow-400 font-bold">{nodes}</span>
            <span>10</span>
          </div>
        </div>

        {/* Uptime Percentage */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Average Uptime %
          </label>
          <input
            type="range"
            min="50"
            max="100"
            value={uptime}
            onChange={(e) => setUptime(parseInt(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-400"
          />
          <div className="flex justify-between text-sm text-gray-400 mt-1">
            <span>50%</span>
            <span
              className={`font-bold ${uptime >= 95 ? "text-green-400" : uptime >= 90 ? "text-yellow-400" : "text-orange-400"}`}
            >
              {uptime}%
            </span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* Subscription Toggle */}
      <div className="mb-8 flex items-center justify-center gap-3">
        <label className="flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={hasSubscription}
            onChange={(e) => setHasSubscription(e.target.checked)}
            className="w-5 h-5 text-yellow-400 bg-gray-700 border-gray-600 rounded focus:ring-yellow-400 focus:ring-2"
          />
          <span className="ml-3 text-gray-300">
            Include ELITE Subscription Boost (+
            {roiData.subscription_boosts.max_boost_percentage}%)
          </span>
        </label>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-black/30 rounded-lg border border-yellow-400/20">
        {/* Daily Earnings */}
        <div className="text-center">
          <div className="text-sm text-gray-400 mb-1">Daily Earnings</div>
          <div className="text-3xl font-bold text-yellow-400 mb-1">
            {earnings.igpPerDay} IGP
          </div>
          <div className="text-xl text-green-400">~{earnings.itcPerDay} ITC</div>
        </div>

        {/* Monthly Earnings */}
        <div className="text-center">
          <div className="text-sm text-gray-400 mb-1">Monthly Earnings</div>
          <div className="text-3xl font-bold text-yellow-400 mb-1">
            {earnings.igpPerMonth} IGP
          </div>
          <div className="text-xl text-green-400">
            ~{earnings.itcPerMonth} ITC
          </div>
        </div>
      </div>

      {/* Network Context */}
      <div className="mt-6 pt-6 border-t border-gray-700">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-sm">
          <div>
            <div className="text-gray-400">Pool Balance</div>
            <div className="text-yellow-400 font-bold">
              {roiData.network_stats.pool_balance.toFixed(2)} ITC
            </div>
          </div>
          <div>
            <div className="text-gray-400">Active Nodes</div>
            <div className="text-green-400 font-bold">
              {roiData.network_stats.active_nodes}
            </div>
          </div>
          <div>
            <div className="text-gray-400">Network IGP</div>
            <div className="text-purple-400 font-bold">
              {roiData.network_stats.total_network_points.toFixed(0)}
            </div>
          </div>
          <div>
            <div className="text-gray-400">IGP Rate</div>
            <div className="text-blue-400 font-bold">
              {roiData.points_config.points_per_hour}/hr
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="text-xs text-gray-500 text-center mt-6 space-y-1">
        <p>
          * Conservative estimates based on <strong>daily competition</strong> with {roiData.network_stats.active_nodes} active {roiData.network_stats.active_nodes === 1 ? 'competitor' : 'competitors'}
        </p>
        <p>
          Assumes: avg competitor 95% uptime, 50% earn uptime bonus, 20% have subscriptions
        </p>
        <p>
          Applied 70% conservative multiplier for pool fluctuations (±50%)
        </p>
        <p className="text-yellow-400 font-semibold">
          Actual earnings may be <strong>higher</strong> - we under-promise to over-deliver!
        </p>
      </div>
    </div>
  );
}
