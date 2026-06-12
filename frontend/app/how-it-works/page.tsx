"use client";

import { apiUrl } from "../../lib/api";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AnimatedPatternBackground from "../components/AnimatedPatternBackground";
import Footer from "../components/Footer";
import MobileBottomNav from "../components/MobileBottomNav";
import GlowingBook3D from "../components/GlowingBook3D";
import gsap from "gsap";
import axios from "axios";

export default function HowItWorksPage() {
  const router = useRouter();
  const [pointsConfig, setPointsConfig] = useState<any>(null);
  const [subscriptionTiers, setSubscriptionTiers] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [configRes, tiersRes] = await Promise.all([
          axios.get(apiUrl("/api/points/public/summary")),
          axios.get(apiUrl("/api/subscriptions/tiers")),
        ]);
        setPointsConfig(configRes.data);
        setSubscriptionTiers(tiersRes.data);
      } catch (err) {
        console.error("Failed to load data", err);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    gsap.fromTo(
      ".hero-title",
      { opacity: 0, y: -50 },
      { opacity: 1, y: 0, duration: 1, ease: "power3.out" },
    );

    gsap.fromTo(
      ".step-card",
      { opacity: 0, y: 30 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.2,
        delay: 0.3,
        ease: "power3.out",
      },
    );
  }, []);

  // Calculate max subscription boost
  const maxBoost =
    subscriptionTiers.length > 0
      ? Math.max(...subscriptionTiers.map((t) => t.points_boost_percentage))
      : 5;

  // Get tier names sorted by price (BASIC, VIP, ELITE) - ensure it's an array
  const sortedTiers = Array.isArray(subscriptionTiers)
    ? [...subscriptionTiers].sort((a, b) => a.price_usd - b.price_usd)
    : [];

  // Format node limits dynamically
  const getNodeLimitsText = () => {
    if (sortedTiers.length === 0) return "varying limits per tier";
    return sortedTiers.map((t) => `${t.name}: ${t.max_nodes}`).join(", ");
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <AnimatedPatternBackground />

      <div className="container mx-auto px-4 py-8 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            {/* 3D Glowing Book */}
            <div className="w-full h-96 md:h-[500px] mb-8 relative">
              <GlowingBook3D />
            </div>

            <h1 className="hero-title text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text text-transparent">
              How It Works
            </h1>
            <p className="text-xl text-gray-100 max-w-3xl mx-auto">
              Earn{" "}
              <strong className="font-semibold text-yellow-400">
                passive ITC rewards
              </strong>{" "}
              by running Interchained blockchain nodes. Our platform monitors
              your node performance and distributes{" "}
              <strong className="font-semibold">
                rewards from a shared pool
              </strong>{" "}
              every <strong className="font-semibold">24 hours</strong>.
            </p>
            <button
              onClick={() => router.push("/oracle")}
              className="mt-8 px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 rounded-lg transition-all shadow-lg shadow-yellow-500/20 font-semibold transition-colors"
            >
              💬 Talk to the Oracle
            </button>
          </div>

          <div className="space-y-12">
            <div className="step-card glass-feature-card">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-4 text-yellow-400">
                    Get Started
                  </h3>
                  <p className="text-gray-200 mb-4">
                    <strong className="text-yellow-400">
                      Invite-Only or Public Subscription:
                    </strong>{" "}
                    You have{" "}
                    <strong className="font-semibold">two paths</strong> to join
                    the platform:
                  </p>
                  <ul className="list-disc list-inside text-gray-200 space-y-2 ml-4">
                    <li>
                      <strong>Referral Code:</strong> Receive an 8-character
                      invite code from an existing operator. When you register
                      with a referral code, your referrer earns a{" "}
                      {pointsConfig?.referral_bonus_percentage || 10}% bonus on
                      your points automatically (if they have a premium
                      subscription).
                    </li>
                    <li>
                      <strong>Public Subscription:</strong> Purchase a premium
                      subscription tier (BASIC, VIP, or ELITE) using
                      cryptocurrency via NowPayments. You'll receive a
                      subscription token to register without needing a referral
                      code.
                    </li>
                  </ul>
                  <p className="text-gray-200 mt-4">
                    Create your account with your email, username, and password.
                    Enable{" "}
                    <strong className="font-semibold text-yellow-400">
                      2FA (Two-Factor Authentication)
                    </strong>{" "}
                    for enhanced security.
                  </p>
                </div>
              </div>
            </div>

            <div className="step-card glass-feature-card">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-4 text-blue-400">
                    Register Your Nodes
                  </h3>
                  <p className="text-gray-200 mb-4">
                    Add your Interchained blockchain nodes to the monitoring
                    system:
                  </p>
                  <ul className="list-disc list-inside text-gray-200 space-y-2 ml-4">
                    <li>
                      <strong>P2P Endpoint:</strong> Your node's P2P host and
                      port (e.g., 123.45.67.89:8333)
                    </li>
                    <li>
                      <strong>Wallet Address:</strong> Your ITC wallet address
                      for receiving daily payouts
                    </li>
                    <li>
                      <strong>Node Name:</strong> A friendly name to identify
                      your node
                    </li>
                  </ul>
                  <p className="text-gray-200 mt-4">
                    <strong className="text-yellow-400">
                      Subscription Limits:
                    </strong>{" "}
                    Free tier allows <strong>1 node</strong>. Premium tiers
                    allow{" "}
                    <strong className="text-yellow-400">
                      {getNodeLimitsText()} nodes
                    </strong>{" "}
                    respectively. Admins and super admins have unlimited
                    capacity for fully managed and co-hosted node service for
                    subscribers...
                  </p>
                </div>
              </div>
            </div>

            <div className="step-card glass-feature-card">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-4 text-green-400">
                    Automatic Monitoring
                  </h3>
                  <p className="text-gray-200 mb-4">
                    Our platform{" "}
                    <strong className="font-semibold text-yellow-400">
                      continuously monitors
                    </strong>{" "}
                    your nodes:
                  </p>
                  <ul className="list-disc list-inside text-gray-200 space-y-2 ml-4">
                    <li>
                      <strong>P2P Health Checks:</strong> Every 30 seconds, we
                      perform a full Bitcoin protocol handshake to verify your
                      node is online and synced
                    </li>
                    <li>
                      <strong>Blockchain Sync Status:</strong> Compares your
                      node's height against the network tip from
                      explorer.interchained.org
                    </li>
                    <li>
                      <strong>Real-Time Dashboard:</strong> View live status,
                      uptime percentage, and performance sparkline charts
                    </li>
                  </ul>
                  <p className="text-gray-200 mt-4">
                    Nodes are classified as{" "}
                    <strong className="text-green-400">ACTIVE</strong> (P2P
                    online) or{" "}
                    <strong className="text-red-400">INACTIVE</strong> (P2P
                    offline). Only active nodes earn points.
                  </p>
                </div>
              </div>
            </div>

            <div className="step-card glass-feature-card">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  4
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-4 text-purple-400">
                    Earn IGP (Interchained Genesis Points)
                  </h3>
                  <p className="text-gray-200 mb-4">
                    Points are calculated every 30 seconds based on node
                    performance:
                  </p>
                  <div className="bg-gray-900/50 border border-yellow-500/30 rounded-lg p-4 mb-4">
                    <h4 className="font-bold text-yellow-400 mb-2">
                      Points Formula:
                    </h4>
                    <p className="text-sm text-gray-100 font-mono">
                      Base Points = Points Per Hour ÷ 120 (30-second intervals)
                    </p>
                    <p className="text-sm text-gray-100 font-mono mt-2">
                      + Uptime Bonus: 10% extra if enabled by admin
                    </p>
                    <p className="text-sm text-gray-100 font-mono mt-2">
                      + Subscription Boost: Up to {maxBoost}% extra for premium
                      tiers
                    </p>
                  </div>
                  <ul className="list-disc list-inside text-gray-200 space-y-2 ml-4">
                    <li>
                      <strong>Configurable by Admin:</strong> Super admins can
                      adjust points per hour and enable/disable uptime bonuses
                    </li>
                    <li>
                      <strong>Cumulative:</strong> Your points stack up
                      continuously as long as your node stays online
                    </li>
                    <li>
                      <strong>Referral Bonus:</strong> If you referred
                      operators, you earn{" "}
                      {pointsConfig?.referral_bonus_percentage || 10}% of their
                      NEW points earned each cycle (requires premium
                      subscription)
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="step-card glass-feature-card">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  5
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-4 text-yellow-400">
                    Receive ITC Rewards
                  </h3>
                  <p className="text-gray-200 mb-4">
                    Every 24 hours, the admin distributes rewards from the
                    shared pool:
                  </p>
                  <div className="bg-gray-900/50 border border-green-500/30 rounded-lg p-4 mb-4">
                    <h4 className="font-bold text-green-400 mb-2">
                      Reward Formula:
                    </h4>
                    <p className="text-sm text-gray-100 font-mono">
                      Your Reward = (Your IGP / Total Network IGP) × Pool
                      Balance
                    </p>
                  </div>
                  <ul className="list-disc list-inside text-gray-200 space-y-2 ml-4">
                    <li>
                      <strong>Proportional Distribution:</strong> The more IGP
                      you earn, the larger your share of the pool
                    </li>
                    <li>
                      <strong>Flagged Nodes:</strong> Admins can temporarily
                      exclude specific nodes from payouts if needed
                    </li>
                    <li>
                      <strong>IGP Reset:</strong> After payout distribution,
                      admins reset all IGP to zero for the next cycle
                    </li>
                    <li>
                      <strong>Wallet Payouts:</strong> Rewards are sent to your
                      registered ITC wallet address
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="step-card glass-feature-card">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center text-3xl font-bold flex-shrink-0">
                  6
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-4 text-pink-400">
                    Premium Benefits (Optional)
                  </h3>
                  <p className="text-gray-200 mb-4">
                    Subscribe to a premium tier for enhanced rewards and
                    features:
                  </p>
                  <ul className="list-disc list-inside text-gray-200 space-y-2 ml-4">
                    <li>
                      <strong>Up to {maxBoost}% IGP Boost:</strong> Premium
                      subscribers earn up to {maxBoost}% more points
                      automatically depending on tier
                    </li>
                    <li>
                      <strong>Daily Airdrops:</strong> Claim tier-based ITC
                      airdrops every day (requires 2FA verification)
                    </li>
                    <li>
                      <strong>Higher Node Limits:</strong> Run more nodes (
                      {getNodeLimitsText()})
                    </li>
                    <li>
                      <strong>Priority Support:</strong> Get faster assistance
                      from our team
                    </li>
                  </ul>
                  <p className="text-gray-200 mt-4">
                    Payment via NowPayments (BTC, ETH, USDT, and more).
                    Subscriptions are time-limited and can be renewed.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-16 space-y-12">
            {/* Security & Trust Section */}
            <div className="glass-feature-card">
              <h3 className="text-2xl font-bold mb-6 text-center text-cyan-400">
                🔐 Security & Trust
              </h3>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-4xl mb-3">🛡️</div>
                  <h4 className="font-bold text-white mb-2">
                    Enterprise Security
                  </h4>
                  <p className="text-gray-200 text-sm">
                    Bcrypt password hashing, JWT authentication, and optional
                    2FA with recovery codes
                  </p>
                </div>
                <div className="text-center">
                  <div className="text-4xl mb-3">🔍</div>
                  <h4 className="font-bold text-white mb-2">
                    Transparent Monitoring
                  </h4>
                  <p className="text-gray-200 text-sm">
                    Real-time P2P health checks every 30 seconds with full
                    Bitcoin protocol verification
                  </p>
                </div>
                <div className="text-center">
                  <div className="text-4xl mb-3">💎</div>
                  <h4 className="font-bold text-white mb-2">
                    Fair Distribution
                  </h4>
                  <p className="text-gray-200 text-sm">
                    Proportional rewards based on actual node performance and
                    uptime - no tricks
                  </p>
                </div>
              </div>
            </div>

            {/* Key Features */}
            <div className="glass-feature-card">
              <h3 className="text-2xl font-bold mb-6 text-center text-purple-400">
                ✨ Key Features
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="flex items-start gap-3">
                  <div className="text-2xl flex-shrink-0">⚡</div>
                  <div>
                    <h4 className="font-bold text-white mb-1">
                      Real-Time Dashboard
                    </h4>
                    <p className="text-gray-200 text-sm">
                      Live node status, uptime graphs, IGP tracking, and
                      performance sparklines updated every 30 seconds
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl flex-shrink-0">📊</div>
                  <div>
                    <h4 className="font-bold text-white mb-1">
                      Earnings Calculator
                    </h4>
                    <p className="text-gray-200 text-sm">
                      Estimate your potential rewards with our conservative
                      calculator based on real-time network data
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl flex-shrink-0">🤝</div>
                  <div>
                    <h4 className="font-bold text-white mb-1">
                      Referral System
                    </h4>
                    <p className="text-gray-200 text-sm">
                      Earn {pointsConfig?.referral_bonus_percentage || 10}%
                      bonus on your referrals' new points every cycle (premium
                      members only)
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-2xl flex-shrink-0">📱</div>
                  <div>
                    <h4 className="font-bold text-white mb-1">
                      Mobile Optimized
                    </h4>
                    <p className="text-gray-200 text-sm">
                      Full mobile experience with iOS-style bottom navigation
                      and touch-friendly controls
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Section */}
            <div className="text-center">
              <div className="glass-feature-card inline-block max-w-2xl">
                <h3 className="text-3xl font-bold mb-4 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
                  Ready to Start Earning?
                </h3>
                <p className="text-gray-100 mb-6 text-lg">
                  Join the Interchained node operators community and start
                  earning passive ITC rewards today.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
                  <button
                    onClick={() => router.push("/auth/login")}
                    className="px-8 py-4 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 rounded-lg font-bold text-lg shadow-lg shadow-yellow-500/20 transition-all transition-colors"
                  >
                    Get Started →
                  </button>
                  <button
                    onClick={() => router.push("/pricing")}
                    className="px-8 py-4 bg-gray-800 hover:bg-gray-700 rounded-lg font-bold text-lg transition-colors"
                  >
                    View Pricing
                  </button>
                </div>
                <p className="text-sm text-gray-200">
                  🎁 Use referral code or purchase a subscription to get started
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div
        className="md:hidden"
        style={{ height: "130px", minHeight: "130px", visibility: "hidden" }}
        aria-hidden="true"
      >
        ⚡ Powered by Interchained
      </div>

      <MobileBottomNav />
    </div>
  );
}
