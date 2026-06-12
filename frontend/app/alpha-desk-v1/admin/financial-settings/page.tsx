"use client";

import { getApiUrl } from "@/lib/api";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/news/context/AuthContext";
import axios from "axios";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  MessageCircle,
  Eye,
  Save,
  AlertCircle,
  Zap,
  Activity,
} from "lucide-react";



interface FinancialSettings {
  earnings_rates: {
    view: number;
    premium_emoji: number;
    premium_emoji_cost: number;
  };
  withdrawal: {
    minimum_amount: number;
    processing_fee: number;
  };
  platform: {
    revenue_share: number;
    premium_subscription_monthly: number;
    premium_subscription_yearly: number;
    itc_reserves: number;
  };
  otc_rate: number; // Read-only, calculated from reserves
}

export default function FinancialSettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [settings, setSettings] = useState<FinancialSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [rates, setRates] = useState({
    view: 0.01337,
    premium_emoji: 0.05,
    premium_emoji_cost: 0.025,
  });

  const [withdrawal, setWithdrawal] = useState({
    minimum_amount: 10.0,
    processing_fee: 2.0,
  });

  const [platform, setPlatform] = useState({
    revenue_share: 0.0,
    premium_subscription_monthly: 4.0,
    premium_subscription_yearly: 40.0,
    itc_reserves: 0.0,
  });

  const [otcRate, setOtcRate] = useState(0.0);
  const [showOTCModal, setShowOTCModal] = useState(false);
  const [newITCReserve, setNewITCReserve] = useState(0);
  const [otcReason, setOtcReason] = useState("");
  const [updatingOTC, setUpdatingOTC] = useState(false);
  
  // ITC Reserves Calculator state
  const [itcReserves, setItcReserves] = useState<any>(null);
  const [itcLoading, setItcLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== "admin" && user.role !== "super_admin")) {
      router.push("/news");
      return;
    }
    fetchSettings();
    fetchITCReserves();
  }, [user, authLoading, router]);
  
  // Auto-refresh ITC reserves every 30 seconds
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(() => {
      fetchITCReserves();
    }, 30000); // 30 seconds
    
    return () => clearInterval(interval);
  }, [user]);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(
        `${getApiUrl()}/api/inews/admin/financial-settings`,
        { withCredentials: true },
      );

      if (response.data.success) {
        setSettings(response.data.settings);

        // Set active earnings rates (views + premium emojis only)
        const fetchedRates = response.data.settings.earnings_rates;
        setRates({
          view: fetchedRates.view ?? 0.01337,
          premium_emoji: fetchedRates.premium_emoji ?? 0.05,
          premium_emoji_cost: fetchedRates.premium_emoji_cost ?? 0.025,
        });

        setWithdrawal(response.data.settings.withdrawal);
        setPlatform(response.data.settings.platform);
        setOtcRate(response.data.settings.otc_rate || 0);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };
  
  const fetchITCReserves = async () => {
    try {
      const response = await axios.get(
        `${getApiUrl()}/api/inews/admin/itc-reserves-calculator`,
        { withCredentials: true },
      );

      if (response.data.success) {
        setItcReserves(response.data);
      }
    } catch (err: any) {
      console.error("Failed to fetch ITC reserves:", err);
    } finally {
      setItcLoading(false);
    }
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await axios.put(
        `${getApiUrl()}/api/inews/admin/financial-settings`,
        {
          earnings_rates: rates,
          withdrawal: withdrawal,
          platform: platform,
        },
        { withCredentials: true },
      );

      if (response.data.success) {
        setSuccess(
          "⚡ SETTINGS UPDATED! New rates are now LIVE across the entire platform!",
        );
        await fetchSettings();
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateITCReserve = async () => {
    if (!otcReason.trim()) {
      setError("Please provide a reason for this adjustment");
      return;
    }
    
    if (newITCReserve <= 0) {
      setError("ITC reserve must be greater than 0");
      return;
    }

    setError("");
    setSuccess("");
    setUpdatingOTC(true);

    try {
      const response = await axios.post(
        `${getApiUrl()}/api/admin/otc/adjust-itc`,
        {
          amount: newITCReserve,
          reason: otcReason
        },
        { withCredentials: true }
      );

      if (response.data.success) {
        setSuccess(
          `💰 ITC Reserve updated! ${response.data.old_reserve.toFixed(2)} → ${response.data.new_reserve.toFixed(2)} ITC | New OTC Rate: ${response.data.new_rate.toFixed(8)}`
        );
        setPlatform({ ...platform, itc_reserves: response.data.new_reserve });
        setOtcRate(response.data.new_rate);
        setShowOTCModal(false);
        setOtcReason("");
        await fetchSettings(); // Refresh all settings
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to update ITC reserves");
    } finally {
      setUpdatingOTC(false);
    }
  };

  // Calculate preview earnings
  const calculatePreviewEarnings = () => {
    const views = 1000;
    const premiumEmojis = 20; // Assume 20 premium emoji reactions

    return views * rates.view + premiumEmojis * rates.premium_emoji;
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background:
            "radial-gradient(ellipse at top, #18181b 0%, #000 50%, #18181b 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Animated background */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "repeating-linear-gradient(90deg, transparent 0px, transparent 40px, rgba(132, 204, 22, 0.03) 40px, rgba(132, 204, 22, 0.03) 80px)",
            animation: "slideRight 20s linear infinite",
          }}
        ></div>

        <div style={{ position: "relative", zIndex: 10 }}>
          <div
            style={{
              width: "100px",
              height: "100px",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                border: "5px solid transparent",
                borderTopColor: "#C9B896",
                borderRightColor: "#C9B896",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                boxShadow: "0 0 40px rgba(132, 204, 22, 0.5)",
              }}
            ></div>
            <div
              style={{
                position: "absolute",
                inset: "10px",
                border: "4px solid transparent",
                borderBottomColor: "#22c55e",
                borderLeftColor: "#22c55e",
                borderRadius: "50%",
                animation: "spinReverse 1.5s linear infinite",
                boxShadow: "0 0 30px rgba(34, 197, 94, 0.5)",
              }}
            ></div>
          </div>
        </div>

        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes spinReverse { to { transform: rotate(-360deg); } }
          @keyframes slideRight { to { transform: translateX(80px); } }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(ellipse at top, #18181b 0%, #000 50%, #18181b 100%)",
        padding: "2rem",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* EPIC Background Effects */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background:
            "repeating-linear-gradient(90deg, transparent 0px, transparent 40px, rgba(132, 204, 22, 0.02) 40px, rgba(132, 204, 22, 0.02) 80px)",
          animation: "slideRight 20s linear infinite",
          pointerEvents: "none",
          zIndex: 0,
        }}
      ></div>

      {/* Floating gradient orbs */}
      <div
        style={{
          position: "fixed",
          top: "10%",
          left: "20%",
          width: "500px",
          height: "500px",
          background:
            "radial-gradient(circle, rgba(132, 204, 22, 0.15) 0%, transparent 70%)",
          borderRadius: "50%",
          filter: "blur(80px)",
          animation: "float 8s ease-in-out infinite",
          pointerEvents: "none",
          zIndex: 0,
        }}
      ></div>

      <div
        style={{
          position: "fixed",
          bottom: "10%",
          right: "15%",
          width: "600px",
          height: "600px",
          background:
            "radial-gradient(circle, rgba(34, 197, 94, 0.12) 0%, transparent 70%)",
          borderRadius: "50%",
          filter: "blur(90px)",
          animation: "float 10s ease-in-out infinite reverse",
          pointerEvents: "none",
          zIndex: 0,
        }}
      ></div>

      {/* Content Container */}
      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            marginBottom: "3rem",
          }}
        >
          <button
            onClick={() => router.push("/news/admin/financials")}
            style={{
              background: "rgba(132, 204, 22, 0.05)",
              border: "1px solid rgba(132, 204, 22, 0.3)",
              color: "#C9B896",
              padding: "0.75rem 1.5rem",
              borderRadius: "12px",
              cursor: "pointer",
              marginBottom: "1.5rem",
              fontSize: "15px",
              fontWeight: "600",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 20px rgba(132, 204, 22, 0.1)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(132, 204, 22, 0.15)";
              e.currentTarget.style.transform = "translateX(-4px)";
              e.currentTarget.style.boxShadow =
                "0 6px 30px rgba(132, 204, 22, 0.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(132, 204, 22, 0.05)";
              e.currentTarget.style.transform = "translateX(0)";
              e.currentTarget.style.boxShadow =
                "0 4px 20px rgba(132, 204, 22, 0.1)";
            }}
          >
            ← Back to Financials
          </button>

          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)",
              border: "1px solid rgba(132, 204, 22, 0.2)",
              borderRadius: "24px",
              padding: "2.5rem",
              backdropFilter: "blur(20px)",
              boxShadow:
                "0 8px 40px rgba(132, 204, 22, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  background:
                    "linear-gradient(135deg, #C9B896 0%, #22c55e 100%)",
                  borderRadius: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 8px 30px rgba(132, 204, 22, 0.4)",
                  animation: "pulse 2s ease-in-out infinite",
                }}
              >
                <DollarSign size={32} style={{ color: "#000" }} />
              </div>
              <div>
                <h1
                  style={{
                    fontSize: "3rem",
                    fontWeight: "900",
                    background:
                      "linear-gradient(to right, #C9B896, #22c55e, #C9B896)",
                    backgroundSize: "200% auto",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    animation: "shimmer 3s linear infinite",
                    letterSpacing: "-0.02em",
                    marginBottom: "0.25rem",
                  }}
                >
                  ECONOMIC CONTROL CENTER
                </h1>
                <p
                  style={{
                    color: "#9ca3af",
                    fontSize: "1.1rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <Zap size={18} style={{ color: "#C9B896" }} />
                  Live platform-wide creator economy configuration
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div
            style={{
              maxWidth: "1400px",
              margin: "0 auto 1.5rem",
              background: "rgba(239, 68, 68, 0.1)",
              border: "2px solid rgba(239, 68, 68, 0.4)",
              color: "#ef4444",
              padding: "1.25rem",
              borderRadius: "16px",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              backdropFilter: "blur(10px)",
              animation: "slideIn 0.3s ease-out",
            }}
          >
            <AlertCircle size={24} />
            <span style={{ fontSize: "1.05rem", fontWeight: "600" }}>
              {error}
            </span>
          </div>
        )}

        {success && (
          <div
            style={{
              maxWidth: "1400px",
              margin: "0 auto 1.5rem",
              background:
                "linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(132, 204, 22, 0.1) 100%)",
              border: "2px solid rgba(34, 197, 94, 0.5)",
              color: "#22c55e",
              padding: "1.25rem",
              borderRadius: "16px",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              backdropFilter: "blur(10px)",
              boxShadow: "0 8px 30px rgba(34, 197, 94, 0.2)",
              animation: "slideIn 0.3s ease-out, glow 2s ease-in-out infinite",
            }}
          >
            <Zap size={24} />
            <span style={{ fontSize: "1.05rem", fontWeight: "700" }}>
              {success}
            </span>
          </div>
        )}

        {/* Main Content */}
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {/* Live Preview Card */}
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(132, 204, 22, 0.08) 0%, rgba(34, 197, 94, 0.05) 100%)",
              border: "2px solid rgba(132, 204, 22, 0.3)",
              borderRadius: "20px",
              padding: "2rem",
              marginBottom: "2rem",
              backdropFilter: "blur(20px)",
              boxShadow:
                "0 8px 40px rgba(132, 204, 22, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "2px",
                background:
                  "linear-gradient(90deg, transparent, #C9B896, transparent)",
                animation: "slideRight 2s linear infinite",
              }}
            ></div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem",
                marginBottom: "1.5rem",
              }}
            >
              <Activity size={28} style={{ color: "#C9B896" }} />
              <h2
                style={{
                  fontSize: "1.75rem",
                  fontWeight: "bold",
                  color: "#fff",
                  letterSpacing: "-0.01em",
                }}
              >
                LIVE EARNINGS PREVIEW
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "1.5rem",
              }}
            >
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.3)",
                  border: "1px solid rgba(132, 204, 22, 0.2)",
                  borderRadius: "12px",
                  padding: "1.25rem",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    color: "#9ca3af",
                    fontSize: "0.9rem",
                    marginBottom: "0.5rem",
                  }}
                >
                  1,000 Views
                </div>
                <div
                  style={{
                    fontSize: "1.75rem",
                    fontWeight: "bold",
                    color: "#C9B896",
                  }}
                >
                  ${(1000 * rates.view).toFixed(2)}
                </div>
              </div>

              <div
                style={{
                  background: "rgba(0, 0, 0, 0.3)",
                  border: "1px solid rgba(251, 191, 36, 0.3)",
                  borderRadius: "12px",
                  padding: "1.25rem",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    color: "#9ca3af",
                    fontSize: "0.9rem",
                    marginBottom: "0.5rem",
                  }}
                >
                  20 Premium Emojis 💎
                </div>
                <div
                  style={{
                    fontSize: "1.75rem",
                    fontWeight: "bold",
                    color: "#fbbf24",
                  }}
                >
                  ${(20 * rates.premium_emoji).toFixed(2)}
                </div>
              </div>

              <div
                style={{
                  background:
                    "linear-gradient(135deg, rgba(132, 204, 22, 0.15) 0%, rgba(34, 197, 94, 0.1) 100%)",
                  border: "2px solid rgba(132, 204, 22, 0.4)",
                  borderRadius: "12px",
                  padding: "1.25rem",
                  textAlign: "center",
                  boxShadow: "0 4px 20px rgba(132, 204, 22, 0.2)",
                }}
              >
                <div
                  style={{
                    color: "#C9B896",
                    fontSize: "0.9rem",
                    marginBottom: "0.5rem",
                    fontWeight: "bold",
                  }}
                >
                  TOTAL EARNINGS
                </div>
                <div
                  style={{
                    fontSize: "2rem",
                    fontWeight: "900",
                    background: "linear-gradient(to right, #C9B896, #22c55e)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  ${calculatePreviewEarnings().toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Earnings Rates Grid */}
          <div
            style={{
              background: "rgba(24, 24, 27, 0.6)",
              border: "2px solid rgba(132, 204, 22, 0.25)",
              borderRadius: "20px",
              padding: "2.5rem",
              marginBottom: "2rem",
              backdropFilter: "blur(20px)",
              boxShadow:
                "0 8px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
            }}
          >
            <h2
              style={{
                fontSize: "2rem",
                fontWeight: "bold",
                color: "#fff",
                marginBottom: "2rem",
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                letterSpacing: "-0.01em",
              }}
            >
              <DollarSign size={32} style={{ color: "#C9B896" }} />
              CREATOR EARNINGS RATES
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "2rem",
              }}
            >
              {/* View Rate */}
              <RateInput
                icon={<Eye size={20} />}
                label="View Earnings"
                sublabel="per unique view"
                value={rates.view}
                onChange={(val) => setRates({ ...rates, view: val })}
                color="#C9B896"
              />

              {/* Premium Emoji Earnings (Author) */}
              <RateInput
                icon={<span style={{ fontSize: "20px" }}>💎</span>}
                label="Premium Emoji Earnings"
                sublabel="author earns (premium only)"
                value={rates.premium_emoji}
                onChange={(val) => setRates({ ...rates, premium_emoji: val })}
                color="#fbbf24"
              />

              {/* Premium Emoji Cost (Reactor) */}
              <RateInput
                icon={<span style={{ fontSize: "20px" }}>🔥</span>}
                label="Premium Emoji Cost"
                sublabel="reactor pays (premium only)"
                value={rates.premium_emoji_cost}
                onChange={(val) =>
                  setRates({ ...rates, premium_emoji_cost: val })
                }
                color="#f97316"
              />
            </div>

            {/* Economy Updates Notice */}
            <div
              style={{
                marginTop: "1.5rem",
                padding: "1.5rem",
                background:
                  "linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)",
                border: "2px solid rgba(132, 204, 22, 0.3)",
                borderRadius: "12px",
                display: "grid",
                gap: "1rem",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "1rem" }}
              >
                <MessageCircle
                  size={24}
                  style={{ color: "#C9B896", flexShrink: 0 }}
                />
                <div>
                  <div
                    style={{
                      color: "#C9B896",
                      fontWeight: "bold",
                      fontSize: "1.05rem",
                      marginBottom: "0.25rem",
                    }}
                  >
                    💬 Comments Are Completely FREE
                  </div>
                  <div style={{ color: "#a1a1aa", fontSize: "0.9rem" }}>
                    No cost to post, no earnings for receiving. Pure engagement
                    to prevent spam.
                  </div>
                </div>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "1rem" }}
              >
                <div style={{ fontSize: "24px", flexShrink: 0 }}>👍👎</div>
                <div>
                  <div
                    style={{
                      color: "#22c55e",
                      fontWeight: "bold",
                      fontSize: "1.05rem",
                      marginBottom: "0.25rem",
                    }}
                  >
                    Basic Reactions Are FREE
                  </div>
                  <div style={{ color: "#a1a1aa", fontSize: "0.9rem" }}>
                    Likes and dislikes cost nothing and earn nothing. Use 🚩
                    Flag button to report inappropriate content.
                  </div>
                </div>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "1rem" }}
              >
                <div style={{ fontSize: "24px", flexShrink: 0 }}>
                  🔥💎⚡🚀👑
                </div>
                <div>
                  <div
                    style={{
                      color: "#fbbf24",
                      fontWeight: "bold",
                      fontSize: "1.05rem",
                      marginBottom: "0.25rem",
                    }}
                  >
                    Premium Emoji Reactions - NEW USDx Economy
                  </div>
                  <div style={{ color: "#a1a1aa", fontSize: "0.9rem" }}>
                    Premium-only emoji reactions cost USDx (reactor pays) and
                    earn USDx (author earns). Prevents inflation while driving
                    premium subscriptions.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 💎 ITC RESERVES CALCULATOR - Bloomberg Terminal Style */}
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)",
              backdropFilter: "blur(20px)",
              border: "2px solid rgba(132, 204, 22, 0.3)",
              borderRadius: "24px",
              padding: "2.5rem",
              marginBottom: "2rem",
              boxShadow:
                "0 20px 60px rgba(132, 204, 22, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Terminal grid pattern background */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "repeating-linear-gradient(0deg, transparent 0px, transparent 1px, rgba(132, 204, 22, 0.03) 1px, rgba(132, 204, 22, 0.03) 2px), repeating-linear-gradient(90deg, transparent 0px, transparent 1px, rgba(132, 204, 22, 0.03) 1px, rgba(132, 204, 22, 0.03) 2px)",
                backgroundSize: "20px 20px",
                opacity: 0.5,
                pointerEvents: "none",
              }}
            ></div>

            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
                <div
                  style={{
                    width: "50px",
                    height: "50px",
                    background: "linear-gradient(135deg, #C9B896 0%, #22c55e 100%)",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 8px 30px rgba(132, 204, 22, 0.4)",
                    animation: "pulse 2s ease-in-out infinite",
                  }}
                >
                  <span style={{ fontSize: "28px" }}>💎</span>
                </div>
                <div>
                  <h3
                    style={{
                      fontSize: "1.75rem",
                      fontWeight: "900",
                      background: "linear-gradient(135deg, #C9B896 0%, #22c55e 100%)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      marginBottom: "0.25rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    ITC RESERVES CALCULATOR
                  </h3>
                  <p style={{ color: "#9ca3af", fontSize: "0.95rem" }}>
                    Real-time reserve optimization for 1:1 USDx backing
                  </p>
                </div>
              </div>

              {itcLoading ? (
                <div style={{ textAlign: "center", padding: "3rem", color: "#C9B896" }}>
                  <div
                    style={{
                      width: "60px",
                      height: "60px",
                      border: "4px solid rgba(132, 204, 22, 0.2)",
                      borderTopColor: "#C9B896",
                      borderRadius: "50%",
                      animation: "spin 1s linear infinite",
                      margin: "0 auto 1rem",
                    }}
                  ></div>
                  <div style={{ fontSize: "1.1rem", fontWeight: "600" }}>Loading reserves data...</div>
                </div>
              ) : itcReserves ? (
                <>
                  {/* Status Bar */}
                  <div
                    style={{
                      background:
                        itcReserves.status.health === "healthy"
                          ? "rgba(34, 197, 94, 0.15)"
                          : itcReserves.status.health === "warning"
                          ? "rgba(251, 191, 36, 0.15)"
                          : "rgba(239, 68, 68, 0.15)",
                      border: `2px solid ${
                        itcReserves.status.health === "healthy"
                          ? "rgba(34, 197, 94, 0.4)"
                          : itcReserves.status.health === "warning"
                          ? "rgba(251, 191, 36, 0.4)"
                          : "rgba(239, 68, 68, 0.4)"
                      }`,
                      borderRadius: "12px",
                      padding: "1.25rem",
                      marginBottom: "2rem",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "1.2rem",
                        fontWeight: "700",
                        color:
                          itcReserves.status.health === "healthy"
                            ? "#22c55e"
                            : itcReserves.status.health === "warning"
                            ? "#fbbf24"
                            : "#ef4444",
                      }}
                    >
                      {itcReserves.status.recommendation}
                    </div>
                  </div>

                  {/* Data Grid */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                      gap: "1.5rem",
                      marginBottom: "2rem",
                    }}
                  >
                    {/* USDx Circulation */}
                    <div
                      style={{
                        background: "rgba(0, 0, 0, 0.3)",
                        border: "1px solid rgba(132, 204, 22, 0.3)",
                        borderRadius: "12px",
                        padding: "1.5rem",
                      }}
                    >
                      <div style={{ color: "#9ca3af", fontSize: "0.85rem", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        USDx Circulation
                      </div>
                      <div style={{ fontSize: "2rem", fontWeight: "900", color: "#C9B896", fontFamily: "monospace" }}>
                        {itcReserves.usdx_circulation.formatted}
                      </div>
                    </div>

                    {/* ITC Price */}
                    <div
                      style={{
                        background: "rgba(0, 0, 0, 0.3)",
                        border: "1px solid rgba(132, 204, 22, 0.3)",
                        borderRadius: "12px",
                        padding: "1.5rem",
                      }}
                    >
                      <div style={{ color: "#9ca3af", fontSize: "0.85rem", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        ITC/USDT VWAP
                      </div>
                      <div style={{ fontSize: "2rem", fontWeight: "900", color: "#22c55e", fontFamily: "monospace" }}>
                        {itcReserves.itc_market.formatted_price}
                      </div>
                      <div style={{ color: "#71717a", fontSize: "0.75rem", marginTop: "0.5rem" }}>
                        {itcReserves.itc_market.source_count} sources
                      </div>
                    </div>

                    {/* Required Reserves */}
                    <div
                      style={{
                        background: "rgba(0, 0, 0, 0.3)",
                        border: "1px solid rgba(251, 191, 36, 0.3)",
                        borderRadius: "12px",
                        padding: "1.5rem",
                      }}
                    >
                      <div style={{ color: "#9ca3af", fontSize: "0.85rem", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Required ITC
                      </div>
                      <div style={{ fontSize: "2rem", fontWeight: "900", color: "#fbbf24", fontFamily: "monospace" }}>
                        {itcReserves.reserves.required_itc_formatted}
                      </div>
                      <div style={{ color: "#71717a", fontSize: "0.75rem", marginTop: "0.5rem" }}>
                        For 1:1 backing
                      </div>
                    </div>

                    {/* Current Holdings */}
                    <div
                      style={{
                        background: "rgba(0, 0, 0, 0.3)",
                        border: "1px solid rgba(132, 204, 22, 0.3)",
                        borderRadius: "12px",
                        padding: "1.5rem",
                      }}
                    >
                      <div style={{ color: "#9ca3af", fontSize: "0.85rem", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Current Holdings
                      </div>
                      <div style={{ fontSize: "2rem", fontWeight: "900", color: "#C9B896", fontFamily: "monospace" }}>
                        {itcReserves.reserves.current_itc_formatted}
                      </div>
                    </div>

                    {/* Backing Ratio */}
                    <div
                      style={{
                        background:
                          itcReserves.status.health === "healthy"
                            ? "rgba(34, 197, 94, 0.1)"
                            : itcReserves.status.health === "warning"
                            ? "rgba(251, 191, 36, 0.1)"
                            : "rgba(239, 68, 68, 0.1)",
                        border: `2px solid ${
                          itcReserves.status.health === "healthy"
                            ? "rgba(34, 197, 94, 0.4)"
                            : itcReserves.status.health === "warning"
                            ? "rgba(251, 191, 36, 0.4)"
                            : "rgba(239, 68, 68, 0.4)"
                        }`,
                        borderRadius: "12px",
                        padding: "1.5rem",
                        boxShadow: "0 4px 20px rgba(132, 204, 22, 0.2)",
                      }}
                    >
                      <div style={{ color: "#9ca3af", fontSize: "0.85rem", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Backing Ratio
                      </div>
                      <div
                        style={{
                          fontSize: "2.5rem",
                          fontWeight: "900",
                          color:
                            itcReserves.status.health === "healthy"
                              ? "#22c55e"
                              : itcReserves.status.health === "warning"
                              ? "#fbbf24"
                              : "#ef4444",
                          fontFamily: "monospace",
                        }}
                      >
                        {itcReserves.reserves.backing_ratio_formatted}
                      </div>
                    </div>
                  </div>

                  {/* Auto-refresh indicator */}
                  <div style={{ textAlign: "center", color: "#71717a", fontSize: "0.85rem" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                      <div
                        style={{
                          width: "8px",
                          height: "8px",
                          background: "#22c55e",
                          borderRadius: "50%",
                          animation: "pulse 2s ease-in-out infinite",
                        }}
                      ></div>
                      Live data • Auto-refreshes every 30s
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center", padding: "3rem", color: "#ef4444" }}>
                  <div style={{ fontSize: "1.1rem", fontWeight: "600" }}>Failed to load reserves data</div>
                </div>
              )}
            </div>
          </div>

          {/* 💰 WITHDRAWAL SETTINGS - Editable */}
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(132, 204, 22, 0.05) 100%)",
              backdropFilter: "blur(20px)",
              border: "2px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "24px",
              padding: "2rem",
              marginBottom: "2rem",
              boxShadow:
                "0 20px 60px rgba(239, 68, 68, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
            }}
          >
            <h3
              style={{
                fontSize: "1.5rem",
                fontWeight: "900",
                background: "linear-gradient(135deg, #ef4444 0%, #C9B896 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                marginBottom: "1.5rem",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              💰 WITHDRAWAL SETTINGS
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "2rem",
              }}
            >
              <RateInput
                icon={<DollarSign size={20} />}
                label="Minimum Withdrawal"
                sublabel="in USDx"
                value={withdrawal.minimum_amount}
                onChange={(val) =>
                  setWithdrawal({ ...withdrawal, minimum_amount: val })
                }
                color="#ef4444"
                step={0.001}
              />

              <RateInput
                icon={<DollarSign size={20} />}
                label="Processing Fee"
                sublabel="in USDx"
                value={withdrawal.processing_fee}
                onChange={(val) =>
                  setWithdrawal({ ...withdrawal, processing_fee: val })
                }
                color="#ef4444"
                step={0.01}
              />

              {/* OTC Rate - Read-only Display */}
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.3)",
                  border: "2px solid rgba(239, 68, 68, 0.5)",
                  borderRadius: "16px",
                  padding: "1.5rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    marginBottom: "0.5rem",
                  }}
                >
                  <Activity size={20} style={{ color: "#C9B896" }} />
                  <div>
                    <div
                      style={{
                        fontSize: "0.875rem",
                        color: "#C9B896",
                        fontWeight: "700",
                      }}
                    >
                      OTC Exchange Rate
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                      calculated automatically
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: "2rem",
                    fontWeight: "900",
                    color: "#C9B896",
                    fontFamily: '"SF Mono", monospace',
                  }}
                >
                  ${otcRate.toFixed(8)}
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "#9ca3af",
                    marginTop: "0.5rem",
                  }}
                >
                  ITC per USDx • Read-only
                </div>
              </div>
            </div>
          </div>

          {/* ⚙️ PLATFORM SETTINGS - Editable */}
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(132, 204, 22, 0.05) 100%)",
              backdropFilter: "blur(20px)",
              border: "2px solid rgba(59, 130, 246, 0.3)",
              borderRadius: "24px",
              padding: "2rem",
              marginBottom: "2rem",
              boxShadow:
                "0 20px 60px rgba(59, 130, 246, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
            }}
          >
            <h3
              style={{
                fontSize: "1.5rem",
                fontWeight: "900",
                background: "linear-gradient(135deg, #3b82f6 0%, #C9B896 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                marginBottom: "1.5rem",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              ⚙️ PLATFORM SETTINGS
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "2rem",
              }}
            >
              <RateInput
                icon={<Zap size={20} />}
                label="Platform Revenue Share"
                sublabel="0.0 = 0%, 1.0 = 100%"
                value={platform.revenue_share}
                onChange={(val) =>
                  setPlatform({ ...platform, revenue_share: val })
                }
                color="#3b82f6"
              />

              <RateInput
                icon={<DollarSign size={20} />}
                label="Premium Monthly Price"
                sublabel="in USD"
                value={platform.premium_subscription_monthly}
                onChange={(val) =>
                  setPlatform({
                    ...platform,
                    premium_subscription_monthly: val,
                  })
                }
                color="#3b82f6"
              />

              <RateInput
                icon={<DollarSign size={20} />}
                label="Premium Yearly Price"
                sublabel="in USD"
                value={platform.premium_subscription_yearly}
                onChange={(val) =>
                  setPlatform({ ...platform, premium_subscription_yearly: val })
                }
                color="#3b82f6"
              />

              {/* ITC Reserves - Editable (super_admin only) */}
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.3)",
                  border: "2px solid rgba(245, 158, 11, 0.5)",
                  borderRadius: "16px",
                  padding: "1.5rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "0.75rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <Zap size={20} style={{ color: "#f59e0b" }} />
                    <div>
                      <div
                        style={{
                          fontSize: "0.875rem",
                          color: "#f59e0b",
                          fontWeight: "700",
                        }}
                      >
                        ITC Reserves
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                        OTC withdrawal pool • super_admin only
                      </div>
                    </div>
                  </div>
                  {user?.role === "super_admin" && (
                    <button
                      onClick={() => {
                        setNewITCReserve(platform.itc_reserves);
                        setShowOTCModal(true);
                      }}
                      style={{
                        padding: "0.5rem 1rem",
                        background: "linear-gradient(135deg, #f59e0b, #d97706)",
                        border: "none",
                        borderRadius: "8px",
                        color: "#000",
                        fontSize: "0.75rem",
                        fontWeight: "700",
                        cursor: "pointer",
                        transition: "all 0.3s ease",
                        boxShadow: "0 4px 15px rgba(245, 158, 11, 0.3)",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-2px)";
                        e.currentTarget.style.boxShadow = "0 6px 25px rgba(245, 158, 11, 0.5)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "0 4px 15px rgba(245, 158, 11, 0.3)";
                      }}
                    >
                      ⚡ REBALANCE
                    </button>
                  )}
                </div>
                <div
                  style={{
                    fontSize: "2rem",
                    fontWeight: "900",
                    color: "#f59e0b",
                    fontFamily: '"SF Mono", monospace',
                    marginBottom: "0.5rem",
                  }}
                >
                  {platform.itc_reserves.toFixed(2)} ITC
                </div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "#9ca3af",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <span>OTC Rate: {otcRate.toFixed(8)} ITC/USDx</span>
                  <span>•</span>
                  <span>Click REBALANCE to update reserves</span>
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: "100%",
              padding: "1.75rem 3rem",
              background: saving
                ? "rgba(132, 204, 22, 0.2)"
                : "linear-gradient(135deg, #C9B896 0%, #22c55e 100%)",
              border: "none",
              borderRadius: "16px",
              color: "#000",
              fontSize: "1.3rem",
              fontWeight: "900",
              cursor: saving ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.75rem",
              transition: "all 0.3s ease",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              boxShadow: saving
                ? "0 4px 20px rgba(132, 204, 22, 0.1)"
                : "0 8px 40px rgba(132, 204, 22, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.3)",
              position: "relative",
              overflow: "hidden",
            }}
            onMouseEnter={(e) => {
              if (!saving) {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow =
                  "0 12px 50px rgba(132, 204, 22, 0.6)";
              }
            }}
            onMouseLeave={(e) => {
              if (!saving) {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow =
                  "0 8px 40px rgba(132, 204, 22, 0.4)";
              }
            }}
          >
            {saving && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)",
                  animation: "shimmerMove 1.5s infinite",
                }}
              ></div>
            )}
            <Save size={24} />
            {saving ? "UPDATING PLATFORM..." : "⚡ SAVE & DEPLOY SETTINGS"}
          </button>
        </div>
      </div>

      {/* OTC Rebalance Modal */}
      {showOTCModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(12px)",
            animation: "fadeIn 0.3s ease-out"
          }}
          onClick={() => !updatingOTC && setShowOTCModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "600px",
              background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
              border: "2px solid rgba(245, 158, 11, 0.3)",
              borderRadius: "24px",
              padding: "2rem",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(245, 158, 11, 0.1)",
              animation: "slideUp 0.3s ease-out"
            }}
          >
            {/* Header */}
            <div style={{ marginBottom: "1.5rem" }}>
              <h3 style={{
                fontSize: "1.75rem",
                fontWeight: "bold",
                color: "#f59e0b",
                marginBottom: "0.5rem",
                display: "flex",
                alignItems: "center",
                gap: "0.75rem"
              }}>
                <Zap size={28} />
                Rebalance ITC Reserves
              </h3>
              <p style={{ color: "#9ca3af", fontSize: "0.9rem" }}>
                Update the ITC reserve pool to rebalance the OTC exchange rate
              </p>
            </div>

            {/* Current Stats */}
            <div style={{
              background: "rgba(0, 0, 0, 0.3)",
              border: "1px solid rgba(245, 158, 11, 0.2)",
              borderRadius: "12px",
              padding: "1rem",
              marginBottom: "1.5rem"
            }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "0.25rem" }}>
                    Current Reserve
                  </div>
                  <div style={{ fontSize: "1.25rem", fontWeight: "bold", color: "#f59e0b" }}>
                    {platform.itc_reserves.toFixed(2)} ITC
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginBottom: "0.25rem" }}>
                    Current OTC Rate
                  </div>
                  <div style={{ fontSize: "1.25rem", fontWeight: "bold", color: "#f59e0b" }}>
                    {otcRate.toFixed(8)}
                  </div>
                </div>
              </div>
            </div>

            {/* New Reserve Input */}
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{
                display: "block",
                fontSize: "0.875rem",
                color: "#f59e0b",
                fontWeight: "600",
                marginBottom: "0.5rem"
              }}>
                New ITC Reserve Amount
              </label>
              <input
                type="number"
                step="0.01"
                value={newITCReserve}
                onChange={(e) => setNewITCReserve(parseFloat(e.target.value) || 0)}
                disabled={updatingOTC}
                style={{
                  width: "100%",
                  padding: "1rem",
                  background: "rgba(0, 0, 0, 0.5)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  borderRadius: "12px",
                  color: "#fff",
                  fontSize: "1.25rem",
                  fontWeight: "bold",
                  outline: "none",
                  transition: "all 0.3s ease"
                }}
              />
            </div>

            {/* Reason Input */}
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{
                display: "block",
                fontSize: "0.875rem",
                color: "#f59e0b",
                fontWeight: "600",
                marginBottom: "0.5rem"
              }}>
                Adjustment Reason
              </label>
              <textarea
                value={otcReason}
                onChange={(e) => setOtcReason(e.target.value)}
                disabled={updatingOTC}
                placeholder="e.g., Wallet refill, rate adjustment, market rebalance..."
                style={{
                  width: "100%",
                  padding: "1rem",
                  background: "rgba(0, 0, 0, 0.5)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  borderRadius: "12px",
                  color: "#fff",
                  fontSize: "0.9rem",
                  outline: "none",
                  minHeight: "80px",
                  resize: "vertical",
                  fontFamily: "inherit"
                }}
              />
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", gap: "1rem" }}>
              <button
                onClick={() => setShowOTCModal(false)}
                disabled={updatingOTC}
                style={{
                  flex: 1,
                  padding: "1rem 2rem",
                  background: "rgba(107, 114, 128, 0.2)",
                  border: "1px solid rgba(107, 114, 128, 0.3)",
                  borderRadius: "12px",
                  color: "#9ca3af",
                  fontSize: "0.9rem",
                  fontWeight: "600",
                  cursor: updatingOTC ? "not-allowed" : "pointer",
                  opacity: updatingOTC ? 0.5 : 1,
                  transition: "all 0.3s ease"
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateITCReserve}
                disabled={updatingOTC}
                style={{
                  flex: 1,
                  padding: "1rem 2rem",
                  background: updatingOTC
                    ? "rgba(245, 158, 11, 0.2)"
                    : "linear-gradient(135deg, #f59e0b, #d97706)",
                  border: "none",
                  borderRadius: "12px",
                  color: "#000",
                  fontSize: "0.9rem",
                  fontWeight: "700",
                  cursor: updatingOTC ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  boxShadow: updatingOTC
                    ? "none"
                    : "0 4px 20px rgba(245, 158, 11, 0.4)",
                  transition: "all 0.3s ease"
                }}
              >
                {updatingOTC ? (
                  <>
                    <div style={{
                      width: "16px",
                      height: "16px",
                      border: "2px solid #000",
                      borderTopColor: "transparent",
                      borderRadius: "50%",
                      animation: "spin 1s linear infinite"
                    }} />
                    Updating...
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    Update & Rebalance
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes spinReverse { to { transform: rotate(-360deg); } }
        @keyframes slideRight { to { transform: translateX(80px); } }
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-20px) translateX(20px); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @keyframes shimmer {
          to { background-position: 200% center; }
        }
        @keyframes shimmerMove {
          to { transform: translateX(100%); }
        }
        @keyframes glow {
          0%, 100% { box-shadow: 0 8px 30px rgba(34, 197, 94, 0.2); }
          50% { box-shadow: 0 8px 40px rgba(34, 197, 94, 0.4); }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

// Rate Input Component
function RateInput({
  icon,
  label,
  sublabel,
  value,
  onChange,
  color,
  isNegative = false,
}: any) {
  const [focused, setFocused] = useState(false);

  return (
    <div
      style={{
        background: "rgba(0, 0, 0, 0.3)",
        border: `2px solid ${focused ? color : "rgba(132, 204, 22, 0.15)"}`,
        borderRadius: "16px",
        padding: "1.5rem",
        transition: "all 0.3s ease",
        boxShadow: focused
          ? `0 8px 30px ${color}40, inset 0 1px 0 rgba(255, 255, 255, 0.1)`
          : "0 4px 15px rgba(0, 0, 0, 0.3)",
        transform: focused ? "translateY(-2px)" : "translateY(0)",
      }}
    >
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          color: "#e5e7eb",
          marginBottom: "0.75rem",
          fontSize: "1rem",
          fontWeight: "700",
        }}
      >
        <span style={{ color }}>{icon}</span>
        <div>
          <div>{label}</div>
          <div
            style={{ fontSize: "0.75rem", color: "#9ca3af", fontWeight: "400" }}
          >
            {sublabel}
          </div>
        </div>
      </label>
      <div style={{ position: "relative" }}>
        <span
          style={{
            position: "absolute",
            left: "1.25rem",
            top: "50%",
            transform: "translateY(-50%)",
            color,
            fontWeight: "bold",
            fontSize: "1.25rem",
            zIndex: 1,
          }}
        >
          $
        </span>
        <input
          type="number"
          step="0.00001"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: "100%",
            padding: "1rem 1.25rem 1rem 2.75rem",
            background: "rgba(0, 0, 0, 0.5)",
            border: `1px solid ${color}30`,
            borderRadius: "12px",
            color: "#fff",
            fontSize: "1.25rem",
            fontWeight: "bold",
            outline: "none",
            transition: "all 0.3s ease",
          }}
        />
        {focused && (
          <div
            style={{
              position: "absolute",
              bottom: "-8px",
              left: 0,
              right: 0,
              height: "2px",
              background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
              borderRadius: "2px",
              animation: "shimmer 2s linear infinite",
            }}
          ></div>
        )}
      </div>
    </div>
  );
}

// Info Card Component
function InfoCard({ title, data }: any) {
  return (
    <div
      style={{
        background: "rgba(24, 24, 27, 0.6)",
        border: "1px solid rgba(132, 204, 22, 0.2)",
        borderRadius: "16px",
        padding: "2rem",
        backdropFilter: "blur(20px)",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
        transition: "all 0.3s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = "0 8px 30px rgba(132, 204, 22, 0.2)";
        e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.4)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.3)";
        e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.2)";
      }}
    >
      <h3
        style={{
          color: "#C9B896",
          fontSize: "1.1rem",
          marginBottom: "1.25rem",
          fontWeight: "bold",
          letterSpacing: "0.05em",
        }}
      >
        {title}
      </h3>
      <div
        style={{
          color: "#9ca3af",
          fontSize: "0.95rem",
          lineHeight: "2",
        }}
      >
        {data.map((item: any, i: number) => (
          <div
            key={i}
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderBottom:
                i < data.length - 1
                  ? "1px solid rgba(132, 204, 22, 0.1)"
                  : "none",
              paddingBottom: "0.75rem",
              marginBottom: "0.75rem",
            }}
          >
            <span style={{ color: "#6b7280" }}>{item.label}</span>
            <span style={{ color: "#fff", fontWeight: "600" }}>
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
