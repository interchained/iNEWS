"use client";

import { getApiUrl } from "@/lib/api";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  DollarSign,
  TrendingUp,
  Users,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Heart,
  Eye,
  MessageCircle,
  Coins,
  RefreshCw,
  Lock,
  Unlock,
  AlertTriangle,
} from "lucide-react";



interface FinancialData {
  total_revenue: number;
  total_user_balances: number;
  total_spent: number;
  pending_revenue: number;
  recent_transactions: any[];
  revenue_by_month: Array<{ month: string; revenue: number }>;
  platform_health: {
    total_creators: number;
    total_in_circulation: number;
    net_earnings_distributed: number;
    pending_payouts: number;
    total_tips_sent: number;
    total_tips_received: number;
  };
}

interface OTCStats {
  itc_reserve: number;
  usdx_supply: number;
  adjustment_factor: number;
  current_rate: number;
  paused: boolean;
  last_updated: string;
}

export default function NewsFinancialAdmin() {
  const [financial, setFinancial] = useState<FinancialData | null>(null);
  const [otcStats, setOtcStats] = useState<OTCStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [freezeUsername, setFreezeUsername] = useState("");
  const [freezeReason, setFreezeReason] = useState("");
  const [unfreezeUsername, setUnfreezeUsername] = useState("");
  const [freezeMessage, setFreezeMessage] = useState("");
  const [processingFreeze, setProcessingFreeze] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileMessage, setReconcileMessage] = useState("");

  useEffect(() => {
    loadFinancial();
    loadOTCStats();
    const interval = setInterval(() => {
      loadFinancial();
      loadOTCStats();
    }, 10000); // Update every 10 seconds for live OTC data
    return () => clearInterval(interval);
  }, []);

  const loadFinancial = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/admin/financial`, {
        withCredentials: true
      });
      setFinancial(response.data);
    } catch (error) {
      console.error("Error loading financial data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadOTCStats = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/admin/otc/stats`, {
        withCredentials: true
      });
      setOtcStats(response.data);
    } catch (error) {
      console.error("Error loading OTC stats:", error);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  const getTransactionIcon = (type: string) => {
    return type === "earnings" || type === "tip_received" ? (
      <ArrowDownRight className="w-4 h-4 text-green-400" />
    ) : (
      <ArrowUpRight className="w-4 h-4 text-red-400" />
    );
  };

  const getTransactionColor = (type: string) => {
    return type === "earnings" || type === "tip_received"
      ? "text-green-400 bg-green-500/10"
      : "text-red-400 bg-red-500/10";
  };

  const handleFreezeAccount = async () => {
    if (!freezeUsername.trim() || !freezeReason.trim()) {
      setFreezeMessage("❌ Username and reason are required");
      return;
    }

    setProcessingFreeze(true);
    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/accounts/freeze`,
        { username: freezeUsername.trim(), reason: freezeReason.trim() },
        { withCredentials: true }
      );

      if (response.data.success) {
        setFreezeMessage(`✅ Successfully froze account @${freezeUsername}`);
        setFreezeUsername("");
        setFreezeReason("");
      }
    } catch (error: any) {
      setFreezeMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
    } finally {
      setProcessingFreeze(false);
    }
  };

  const handleReconcileBalances = async () => {
    if (!confirm("⚠️ This will rebuild all balance sheets from the transaction ledger. This may take a moment. Continue?")) {
      return;
    }

    setReconciling(true);
    setReconcileMessage("🔄 Reconciling balances...");
    
    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/financials/reconcile-balances`,
        {},
        { withCredentials: true }
      );

      if (response.data.success) {
        const summary = response.data.reconciliation_summary;
        setReconcileMessage(
          `✅ Reconciliation complete!\n` +
          `📊 Processed ${summary.transactions_processed} transactions\n` +
          `👥 Updated ${summary.users_updated} users\n` +
          `💰 Total Earned: $${summary.total_earned}\n` +
          `🎁 Total Tips: $${summary.total_received}`
        );
        // Reload financial data to show updated numbers
        loadFinancial();
      }
    } catch (error: any) {
      setReconcileMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
    } finally {
      setReconciling(false);
    }
  };

  const handleUnfreezeAccount = async () => {
    if (!unfreezeUsername.trim()) {
      setFreezeMessage("❌ Username is required");
      return;
    }

    setProcessingFreeze(true);
    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/accounts/unfreeze`,
        { username: unfreezeUsername.trim() },
        { withCredentials: true }
      );

      if (response.data.success) {
        setFreezeMessage(`✅ Successfully unfroze account @${unfreezeUsername}`);
        setUnfreezeUsername("");
      }
    } catch (error: any) {
      setFreezeMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
    } finally {
      setProcessingFreeze(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-red-500 text-xl animate-pulse font-bold">
          Loading creator economy data...
        </div>
      </div>
    );
  }

  if (!financial) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-red-400">Failed to load financial data</div>
      </div>
    );
  }

  const netRevenue = financial.total_revenue - financial.total_spent;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0e1a 0%, #1a1f35 50%, #0f1419 100%)',
      padding: '32px',
      fontFamily: '"SF Mono", "Monaco", "Cascadia Code", monospace'
    }}>
      {/* Bloomberg Terminal Header */}
      <div style={{
        marginBottom: '32px',
        borderBottom: '2px solid rgba(16, 185, 129, 0.3)',
        paddingBottom: '24px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px'
        }}>
          <h1 style={{
            fontSize: '42px',
            fontWeight: '900',
            background: 'linear-gradient(90deg, #10b981 0%, #3b82f6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-1px',
            margin: 0
          }}>
            💰 CREATOR ECONOMY TRACKER
          </h1>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 16px',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '8px'
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
              animation: 'pulse 2s ease-in-out infinite'
            }}></div>
            <span style={{
              color: '#10b981',
              fontSize: '12px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}>LIVE</span>
          </div>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          color: '#94a3b8',
          fontSize: '14px',
          fontWeight: '600'
        }}>
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#10b981'
            }}></div>
            Atomic Accounting
          </span>
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#3b82f6'
            }}></div>
            Complete Audit Trail
          </span>
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#f59e0b'
            }}></div>
            Real-Time Analytics
          </span>
        </div>
      </div>

      {/* Admin Actions Bar */}
      <div style={{
        display: 'flex',
        gap: '16px',
        marginBottom: '32px',
        flexWrap: 'wrap' as 'wrap',
        alignItems: 'center'
      }}>
        <button
          onClick={handleReconcileBalances}
          disabled={reconciling}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            borderRadius: '12px',
            border: '2px solid #3b82f6',
            background: reconciling ? 'rgba(59, 130, 246, 0.05)' : 'rgba(59, 130, 246, 0.1)',
            color: reconciling ? '#6b7280' : '#60a5fa',
            fontWeight: '700',
            fontSize: '14px',
            cursor: reconciling ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',
            fontFamily: '"SF Mono", monospace'
          }}
          onMouseEnter={(e) => {
            if (!reconciling) {
              e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(59, 130, 246, 0.3)';
            }
          }}
          onMouseLeave={(e) => {
            if (!reconciling) {
              e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.2)';
            }
          }}
        >
          <RefreshCw style={{ 
            width: '16px', 
            height: '16px',
            animation: reconciling ? 'spin 1s linear infinite' : 'none'
          }} />
          {reconciling ? 'Reconciling...' : '📃 Reconcile Balance Sheets'}
        </button>

        {reconcileMessage && (
          <div style={{
            padding: '12px 20px',
            borderRadius: '8px',
            background: reconcileMessage.includes('✅') 
              ? 'rgba(16, 185, 129, 0.1)' 
              : reconcileMessage.includes('❌')
              ? 'rgba(239, 68, 68, 0.1)'
              : 'rgba(59, 130, 246, 0.1)',
            border: `1px solid ${
              reconcileMessage.includes('✅') 
                ? 'rgba(16, 185, 129, 0.3)' 
                : reconcileMessage.includes('❌')
                ? 'rgba(239, 68, 68, 0.3)'
                : 'rgba(59, 130, 246, 0.3)'
            }`,
            color: reconcileMessage.includes('✅') 
              ? '#10b981' 
              : reconcileMessage.includes('❌')
              ? '#ef4444'
              : '#60a5fa',
            fontSize: '13px',
            fontWeight: '600',
            fontFamily: '"SF Mono", monospace',
            whiteSpace: 'pre-line' as 'pre-line',
            flex: 1,
            maxWidth: '600px'
          }}>
            {reconcileMessage}
          </div>
        )}
      </div>

      {/* BLOOMBERG-STYLE STAT CARDS */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '20px',
        marginBottom: '32px'
      }}>
        {/* Total Earnings Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(16, 185, 129, 0.02) 100%)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          borderRadius: '16px',
          padding: '24px',
          position: 'relative' as 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = '0 20px 40px rgba(16, 185, 129, 0.2)';
          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        }}>
          <div style={{
            position: 'absolute' as 'absolute',
            top: 0,
            right: 0,
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(16, 185, 129, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}></div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}>
            <span style={{
              color: '#6ee7b7',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1.5px'
            }}>TOTAL EARNINGS</span>
            <div style={{
              padding: '6px',
              background: 'rgba(16, 185, 129, 0.15)',
              borderRadius: '8px',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}>
              <DollarSign style={{ width: '18px', height: '18px', color: '#10b981' }} />
            </div>
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: '900',
            color: '#ffffff',
            marginBottom: '8px',
            fontFamily: '"SF Mono", monospace',
            letterSpacing: '-1px'
          }}>
            ${financial.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{
            fontSize: '12px',
            color: '#64748b',
            fontWeight: '600'
          }}>
            All-time distributed • {financial.platform_health.total_creators} wallets
          </div>
        </div>

        {/* Creator Balances Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(59, 130, 246, 0.02) 100%)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '16px',
          padding: '24px',
          position: 'relative' as 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = '0 20px 40px rgba(59, 130, 246, 0.2)';
          e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.3)';
        }}>
          <div style={{
            position: 'absolute' as 'absolute',
            top: 0,
            right: 0,
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}></div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}>
            <span style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1.5px'
            }}>ACTIVE WALLETS</span>
            <div style={{
              padding: '6px',
              background: 'rgba(59, 130, 246, 0.15)',
              borderRadius: '8px',
              border: '1px solid rgba(59, 130, 246, 0.3)'
            }}>
              <Users style={{ width: '18px', height: '18px', color: '#3b82f6' }} />
            </div>
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: '900',
            color: '#ffffff',
            marginBottom: '8px',
            fontFamily: '"SF Mono", monospace',
            letterSpacing: '-1px'
          }}>
            ${financial.total_user_balances.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{
            fontSize: '12px',
            color: '#64748b',
            fontWeight: '600'
          }}>
            {financial.platform_health.total_creators} active • 621 total users
          </div>
        </div>

        {/* Pending Payouts Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, rgba(168, 85, 247, 0.02) 100%)',
          border: '1px solid rgba(168, 85, 247, 0.3)',
          borderRadius: '16px',
          padding: '24px',
          position: 'relative' as 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = '0 20px 40px rgba(168, 85, 247, 0.2)';
          e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.3)';
        }}>
          <div style={{
            position: 'absolute' as 'absolute',
            top: 0,
            right: 0,
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(168, 85, 247, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}></div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}>
            <span style={{
              color: '#c084fc',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1.5px'
            }}>PENDING PAYOUTS</span>
            <div style={{
              padding: '6px',
              background: 'rgba(168, 85, 247, 0.15)',
              borderRadius: '8px',
              border: '1px solid rgba(168, 85, 247, 0.3)'
            }}>
              <TrendingUp style={{ width: '18px', height: '18px', color: '#a855f7' }} />
            </div>
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: '900',
            color: '#ffffff',
            marginBottom: '8px',
            fontFamily: '"SF Mono", monospace',
            letterSpacing: '-1px'
          }}>
            ${financial.pending_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{
            fontSize: '12px',
            color: '#64748b',
            fontWeight: '600'
          }}>
            Unpaid earnings • Awaiting distribution
          </div>
        </div>

        {/* Tips & Payouts Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.05) 0%, rgba(239, 68, 68, 0.02) 100%)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '16px',
          padding: '24px',
          position: 'relative' as 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = '0 20px 40px rgba(239, 68, 68, 0.2)';
          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
        }}>
          <div style={{
            position: 'absolute' as 'absolute',
            top: 0,
            right: 0,
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(239, 68, 68, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}></div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}>
            <span style={{
              color: '#f87171',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1.5px'
            }}>PLATFORM OUTFLOWS</span>
            <div style={{
              padding: '6px',
              background: 'rgba(239, 68, 68, 0.15)',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.3)'
            }}>
              <Activity style={{ width: '18px', height: '18px', color: '#ef4444' }} />
            </div>
          </div>
          <div style={{
            fontSize: '36px',
            fontWeight: '900',
            color: '#ffffff',
            marginBottom: '8px',
            fontFamily: '"SF Mono", monospace',
            letterSpacing: '-1px'
          }}>
            ${financial.total_spent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{
            fontSize: '12px',
            color: '#64748b',
            fontWeight: '600'
          }}>
            Tips & payouts • Creator-to-creator
          </div>
        </div>
      </div>

      {/* 🚀 BLOOMBERG TERMINAL - LIVE OTC EXCHANGE SYSTEM */}
      {otcStats && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(217, 119, 6, 0.1) 0%, rgba(234, 88, 12, 0.05) 50%, rgba(245, 158, 11, 0.08) 100%)',
          border: '2px solid rgba(245, 158, 11, 0.4)',
          borderRadius: '20px',
          padding: '28px',
          marginBottom: '32px',
          boxShadow: '0 25px 50px rgba(245, 158, 11, 0.15), inset 0 1px 0 rgba(245, 158, 11, 0.1)',
          position: 'relative' as 'relative',
          overflow: 'hidden'
        }}>
          {/* Animated Background Glow */}
          <div style={{
            position: 'absolute' as 'absolute',
            top: '-50%',
            right: '-20%',
            width: '400px',
            height: '400px',
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.15) 0%, transparent 70%)',
            animation: 'pulse 4s ease-in-out infinite',
            pointerEvents: 'none'
          }}></div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '28px',
            position: 'relative' as 'relative',
            zIndex: 1
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                padding: '14px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
                boxShadow: '0 8px 24px rgba(245, 158, 11, 0.4)'
              }}>
                <Coins style={{ width: '32px', height: '32px', color: '#ffffff' }} />
              </div>
              <div>
                <h3 style={{
                  fontSize: '28px',
                  fontWeight: '900',
                  color: '#ffffff',
                  marginBottom: '6px',
                  letterSpacing: '-0.5px'
                }}>
                  🚀 LIVE OTC EXCHANGE SYSTEM
                </h3>
                <p style={{
                  color: '#fbbf24',
                  fontSize: '13px',
                  fontWeight: '700',
                  letterSpacing: '0.5px'
                }}>
                  Auto-calculated from 77 wallets • Updates every 10 seconds
                </p>
              </div>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 18px',
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1.5px solid rgba(34, 197, 94, 0.4)',
              borderRadius: '10px',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.2)'
            }}>
              <RefreshCw style={{
                width: '16px',
                height: '16px',
                color: '#22c55e',
                animation: 'spin 3s linear infinite'
              }} />
              <span style={{
                color: '#22c55e',
                fontWeight: '700',
                fontSize: '13px',
                letterSpacing: '1px'
              }}>
                LIVE
              </span>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            position: 'relative' as 'relative',
            zIndex: 1
          }}>
            {/* Live OTC Rate Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(234, 88, 12, 0.08) 100%)',
              backdropFilter: 'blur(12px)',
              borderRadius: '14px',
              padding: '22px',
              border: '1.5px solid rgba(245, 158, 11, 0.35)',
              boxShadow: '0 8px 20px rgba(245, 158, 11, 0.1)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px'
              }}>
                <TrendingUp style={{ width: '14px', height: '14px', color: '#fbbf24' }} />
                <span style={{
                  color: '#fbbf24',
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  LIVE OTC RATE
                </span>
              </div>
              <div style={{
                fontSize: '38px',
                fontWeight: '900',
                color: '#ffffff',
                marginBottom: '6px',
                fontFamily: '"SF Mono", monospace',
                letterSpacing: '-1px'
              }}>
                {otcStats.current_rate.toFixed(4)}
              </div>
              <div style={{
                color: '#fcd34d',
                fontSize: '13px',
                fontWeight: '600'
              }}>
                ITC per 1 USDx
              </div>
            </div>

            {/* ITC Reserve Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(14, 165, 233, 0.08) 100%)',
              backdropFilter: 'blur(12px)',
              borderRadius: '14px',
              padding: '22px',
              border: '1.5px solid rgba(59, 130, 246, 0.35)',
              boxShadow: '0 8px 20px rgba(59, 130, 246, 0.1)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px'
              }}>
                <Coins style={{ width: '14px', height: '14px', color: '#60a5fa' }} />
                <span style={{
                  color: '#60a5fa',
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  ITC RESERVE
                </span>
              </div>
              <div style={{
                fontSize: '38px',
                fontWeight: '900',
                color: '#ffffff',
                marginBottom: '6px',
                fontFamily: '"SF Mono", monospace',
                letterSpacing: '-1px'
              }}>
                {otcStats.itc_reserve.toLocaleString()}
              </div>
              <div style={{
                color: '#93c5fd',
                fontSize: '13px',
                fontWeight: '600'
              }}>
                ITC allocated for OTC
              </div>
            </div>

            {/* USDx Supply Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(16, 185, 129, 0.08) 100%)',
              backdropFilter: 'blur(12px)',
              borderRadius: '14px',
              padding: '22px',
              border: '1.5px solid rgba(34, 197, 94, 0.35)',
              boxShadow: '0 8px 20px rgba(34, 197, 94, 0.1)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px'
              }}>
                <DollarSign style={{ width: '14px', height: '14px', color: '#4ade80' }} />
                <span style={{
                  color: '#4ade80',
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  USDX SUPPLY
                </span>
              </div>
              <div style={{
                fontSize: '38px',
                fontWeight: '900',
                color: '#ffffff',
                marginBottom: '6px',
                fontFamily: '"SF Mono", monospace',
                letterSpacing: '-1px'
              }}>
                ${otcStats.usdx_supply.toLocaleString()}
              </div>
              <div style={{
                color: '#86efac',
                fontSize: '13px',
                fontWeight: '600'
              }}>
                Circulating from 77 wallets
              </div>
            </div>

            {/* Adjustment Factor Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.12) 0%, rgba(192, 132, 252, 0.08) 100%)',
              backdropFilter: 'blur(12px)',
              borderRadius: '14px',
              padding: '22px',
              border: '1.5px solid rgba(168, 85, 247, 0.35)',
              boxShadow: '0 8px 20px rgba(168, 85, 247, 0.1)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px'
              }}>
                <Activity style={{ width: '14px', height: '14px', color: '#c084fc' }} />
                <span style={{
                  color: '#c084fc',
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '1px'
                }}>
                  ADJUSTMENT FACTOR
                </span>
              </div>
              <div style={{
                fontSize: '38px',
                fontWeight: '900',
                color: '#ffffff',
                marginBottom: '6px',
                fontFamily: '"SF Mono", monospace',
                letterSpacing: '-1px'
              }}>
                {otcStats.adjustment_factor.toFixed(2)}x
              </div>
              <div style={{
                color: '#d8b4fe',
                fontSize: '13px',
                fontWeight: '600'
              }}>
                Volatility dampener
              </div>
            </div>
          </div>

          {/* Status Footer */}
          <div style={{
            marginTop: '20px',
            paddingTop: '20px',
            borderTop: '1px solid rgba(245, 158, 11, 0.25)',
            position: 'relative' as 'relative',
            zIndex: 1
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '13px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: otcStats.paused ? '#ef4444' : '#22c55e',
                  animation: 'pulse 2s ease-in-out infinite'
                }}></div>
                <span style={{ color: '#9ca3af' }}>
                  Status:{' '}
                  <span style={{
                    fontWeight: '700',
                    color: otcStats.paused ? '#f87171' : '#4ade80'
                  }}>
                    {otcStats.paused ? 'PAUSED' : 'ACTIVE'}
                  </span>
                </span>
              </div>
              <span style={{ color: '#9ca3af' }}>
                Updated:{' '}
                <span style={{
                  color: '#fcd34d',
                  fontFamily: '"SF Mono", monospace',
                  fontWeight: '600'
                }}>
                  {new Date(otcStats.last_updated).toLocaleTimeString()}
                </span>
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-lime-500/20">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-lime-400" />
            Net Creator Economy Health
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-gray-400">Total Earned</span>
                <span className="text-green-400 font-semibold">
                  +${financial.total_revenue.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-gray-400">Total Spent</span>
                <span className="text-red-400 font-semibold">
                  -${financial.total_spent.toFixed(2)}
                </span>
              </div>
              <div className="h-px bg-gray-700 my-3"></div>
              <div className="flex justify-between">
                <span className="text-white font-bold">Net in Circulation</span>
                <span
                  className={`font-bold text-lg ${
                    netRevenue >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  ${netRevenue.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-lime-500/20">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500" />
            Engagement Economics
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-400" />
                <span className="text-gray-400">Views</span>
              </div>
              <span className="text-white font-mono">$0.01337 each</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-red-400" />
                <span className="text-gray-400">Likes</span>
              </div>
              <span className="text-white font-mono">$0.03333 each</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-green-400" />
                <span className="text-gray-400">Comments</span>
              </div>
              <span className="text-white font-mono">$0.01337 each</span>
            </div>
            <div className="text-xs text-gray-500 mt-4 pt-4 border-t border-gray-700">
              💰 Every engagement is atomically tracked with complete audit trail
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-lime-500/20">
        <h3 className="text-lg font-bold text-white mb-6">
          Recent Transactions ({financial.recent_transactions.length})
        </h3>
        {financial.recent_transactions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            No transactions yet
          </div>
        ) : (
          <div className="space-y-3">
            {financial.recent_transactions.slice(0, 20).map((tx, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 bg-black/30 rounded-lg border border-gray-800 hover:border-lime-500/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${getTransactionColor(tx.type)}`}>
                    {getTransactionIcon(tx.type)}
                  </div>
                  <div>
                    <div className="text-white font-medium">
                      {tx.description || "Transaction"}
                    </div>
                    <div className="text-xs text-gray-500">
                      {tx.user_id} • {formatDate(tx.created_at)}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={`font-bold ${
                      tx.amount >= 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {tx.amount >= 0 ? "+" : ""}$
                    {parseFloat(tx.amount).toFixed(5)}
                  </div>
                  <div className="text-xs text-gray-500">
                    Balance: ${parseFloat(tx.balance_after).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 bg-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-lime-500/20">
        <h3 className="text-lg font-bold text-white mb-6">Platform Health</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-sm text-gray-400 mb-2">Total Creators</div>
            <div className="text-3xl font-bold text-lime-400">
              {financial.platform_health.total_creators}
            </div>
            <div className="text-xs text-gray-500 mt-1">Active earners</div>
          </div>
          <div>
            <div className="text-sm text-gray-400 mb-2">Tips Sent</div>
            <div className="text-3xl font-bold text-purple-400">
              ${financial.platform_health.total_tips_sent.toFixed(2)}
            </div>
            <div className="text-xs text-gray-500 mt-1">Creator to creator</div>
          </div>
          <div>
            <div className="text-sm text-gray-400 mb-2">Avg Balance/Creator</div>
            <div className="text-3xl font-bold text-blue-400">
              $
              {financial.platform_health.total_creators > 0
                ? (
                    financial.total_user_balances /
                    financial.platform_health.total_creators
                  ).toFixed(2)
                : "0.00"}
            </div>
            <div className="text-xs text-gray-500 mt-1">Per creator average</div>
          </div>
        </div>
      </div>

      {/* SECURITY: Account Freeze Management */}
      <div
        style={{
          marginTop: "32px",
          background: "linear-gradient(135deg, rgba(220, 38, 38, 0.1) 0%, rgba(0, 0, 0, 0.3) 100%)",
          backdropFilter: "blur(16px)",
          borderRadius: "16px",
          padding: "28px",
          border: "2px solid rgba(220, 38, 38, 0.3)",
          boxShadow: "0 0 40px rgba(220, 38, 38, 0.15), inset 0 0 20px rgba(220, 38, 38, 0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "28px" }}>
          <AlertTriangle style={{ width: "28px", height: "28px", color: "#ef4444" }} />
          <h3
            style={{
              fontSize: "22px",
              fontWeight: "800",
              color: "#ffffff",
              fontFamily: "monospace",
              letterSpacing: "1px",
              textShadow: "0 0 20px rgba(239, 68, 68, 0.5)",
            }}
          >
            🔒 ACCOUNT FREEZE MANAGEMENT
          </h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          {/* Freeze Account Section */}
          <div
            style={{
              background: "linear-gradient(135deg, rgba(0, 0, 0, 0.4) 0%, rgba(20, 20, 20, 0.6) 100%)",
              padding: "24px",
              borderRadius: "12px",
              border: "1px solid rgba(239, 68, 68, 0.3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
              <Lock style={{ width: "20px", height: "20px", color: "#ef4444" }} />
              <h4
                style={{
                  fontSize: "16px",
                  fontWeight: "700",
                  color: "#ef4444",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                }}
              >
                Freeze Account
              </h4>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "#9ca3af",
                  marginBottom: "8px",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Username
              </label>
              <input
                type="text"
                value={freezeUsername}
                onChange={(e) => setFreezeUsername(e.target.value)}
                placeholder="@username"
                disabled={processingFreeze}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  background: "rgba(0, 0, 0, 0.6)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  borderRadius: "8px",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontFamily: "monospace",
                  outline: "none",
                }}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "#9ca3af",
                  marginBottom: "8px",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Freeze Reason (required)
              </label>
              <textarea
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder="Suspicious activity, fraud investigation, etc..."
                disabled={processingFreeze}
                rows={3}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  background: "rgba(0, 0, 0, 0.6)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  borderRadius: "8px",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontFamily: "monospace",
                  outline: "none",
                  resize: "vertical",
                }}
              />
            </div>

            <button
              onClick={handleFreezeAccount}
              disabled={processingFreeze}
              style={{
                width: "100%",
                padding: "14px",
                background: processingFreeze
                  ? "linear-gradient(135deg, rgba(107, 114, 128, 0.3) 0%, rgba(75, 85, 99, 0.3) 100%)"
                  : "linear-gradient(135deg, rgba(220, 38, 38, 0.8) 0%, rgba(153, 27, 27, 0.8) 100%)",
                border: processingFreeze ? "2px solid #4b5563" : "2px solid #ef4444",
                borderRadius: "8px",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: "800",
                fontFamily: "monospace",
                textTransform: "uppercase",
                letterSpacing: "1px",
                cursor: processingFreeze ? "not-allowed" : "pointer",
                boxShadow: processingFreeze
                  ? "none"
                  : "0 0 20px rgba(239, 68, 68, 0.4), inset 0 2px 8px rgba(255, 255, 255, 0.1)",
                transition: "all 0.3s ease",
              }}
            >
              {processingFreeze ? "⏳ Processing..." : "🔒 FREEZE ACCOUNT"}
            </button>
          </div>

          {/* Unfreeze Account Section */}
          <div
            style={{
              background: "linear-gradient(135deg, rgba(0, 0, 0, 0.4) 0%, rgba(20, 20, 20, 0.6) 100%)",
              padding: "24px",
              borderRadius: "12px",
              border: "1px solid rgba(34, 197, 94, 0.3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
              <Unlock style={{ width: "20px", height: "20px", color: "#22c55e" }} />
              <h4
                style={{
                  fontSize: "16px",
                  fontWeight: "700",
                  color: "#22c55e",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                }}
              >
                Unfreeze Account
              </h4>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  color: "#9ca3af",
                  marginBottom: "8px",
                  fontFamily: "monospace",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Username
              </label>
              <input
                type="text"
                value={unfreezeUsername}
                onChange={(e) => setUnfreezeUsername(e.target.value)}
                placeholder="@username"
                disabled={processingFreeze}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  background: "rgba(0, 0, 0, 0.6)",
                  border: "1px solid rgba(34, 197, 94, 0.3)",
                  borderRadius: "8px",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontFamily: "monospace",
                  outline: "none",
                }}
              />
            </div>

            <button
              onClick={handleUnfreezeAccount}
              disabled={processingFreeze}
              style={{
                width: "100%",
                padding: "14px",
                background: processingFreeze
                  ? "linear-gradient(135deg, rgba(107, 114, 128, 0.3) 0%, rgba(75, 85, 99, 0.3) 100%)"
                  : "linear-gradient(135deg, rgba(34, 197, 94, 0.8) 0%, rgba(22, 163, 74, 0.8) 100%)",
                border: processingFreeze ? "2px solid #4b5563" : "2px solid #22c55e",
                borderRadius: "8px",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: "800",
                fontFamily: "monospace",
                textTransform: "uppercase",
                letterSpacing: "1px",
                cursor: processingFreeze ? "not-allowed" : "pointer",
                boxShadow: processingFreeze
                  ? "none"
                  : "0 0 20px rgba(34, 197, 94, 0.4), inset 0 2px 8px rgba(255, 255, 255, 0.1)",
                transition: "all 0.3s ease",
              }}
            >
              {processingFreeze ? "⏳ Processing..." : "🔓 UNFREEZE ACCOUNT"}
            </button>

            <div
              style={{
                marginTop: "20px",
                padding: "16px",
                background: "rgba(34, 197, 94, 0.1)",
                border: "1px solid rgba(34, 197, 94, 0.3)",
                borderRadius: "8px",
              }}
            >
              <p style={{ fontSize: "12px", color: "#86efac", fontFamily: "monospace", margin: 0 }}>
                ✓ Frozen accounts can still receive earnings
                <br />✓ Blocks: tips sent, payouts, bets, withdrawals
              </p>
            </div>
          </div>
        </div>

        {/* Status Message */}
        {freezeMessage && (
          <div
            style={{
              marginTop: "24px",
              padding: "16px 20px",
              background: freezeMessage.startsWith("✅")
                ? "linear-gradient(135deg, rgba(34, 197, 94, 0.2) 0%, rgba(22, 163, 74, 0.2) 100%)"
                : "linear-gradient(135deg, rgba(220, 38, 38, 0.2) 0%, rgba(153, 27, 27, 0.2) 100%)",
              border: freezeMessage.startsWith("✅")
                ? "2px solid rgba(34, 197, 94, 0.4)"
                : "2px solid rgba(220, 38, 38, 0.4)",
              borderRadius: "12px",
              color: "#ffffff",
              fontSize: "15px",
              fontWeight: "600",
              fontFamily: "monospace",
              textAlign: "center",
              boxShadow: freezeMessage.startsWith("✅")
                ? "0 0 30px rgba(34, 197, 94, 0.3)"
                : "0 0 30px rgba(220, 38, 38, 0.3)",
            }}
          >
            {freezeMessage}
          </div>
        )}
      </div>
    </div>
  );
}
