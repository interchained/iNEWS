"use client";

import { getApiUrl } from "@/lib/api";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";



interface Transaction {
  id: string;
  user_id: string;
  username: string;
  email: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string;
  reference_id: string | null;
  created_at: string;
  engagement_type: string;
  post_id: string;
  comment_id: string;
}

export default function NewsTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<any>(null);
  const [pagination, setPagination] = useState<any>(null);

  const [txTypeFilter, setTxTypeFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [page, setPage] = useState(0);
  const limit = 100;

  useEffect(() => {
    loadTransactions();
    const interval = setInterval(loadTransactions, 30000);
    return () => clearInterval(interval);
  }, [page, txTypeFilter, userFilter]);

  const loadTransactions = async () => {
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: (page * limit).toString(),
      });

      if (txTypeFilter) params.append("tx_type", txTypeFilter);
      if (userFilter) params.append("user_filter", userFilter);

      const response = await axios.get(
        `${getApiUrl()}/api/inews/admin/financials/transactions?${params}`,
        {
          withCredentials: true
        }
      );

      setTransactions(response.data.transactions || []);
      setSummary(response.data.summary || {});
      setPagination(response.data.pagination || {});
    } catch (error: any) {
      console.error("Error loading transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = [
      "ID",
      "Date",
      "User",
      "Type",
      "Amount",
      "Balance After",
      "Description",
      "Engagement Type",
      "Post ID",
      "Reference",
    ];
    const rows = transactions.map((tx) => [
      tx.id,
      new Date(tx.created_at).toLocaleString(),
      tx.user_id,
      tx.type,
      tx.amount.toFixed(5),
      tx.balance_after.toFixed(2),
      tx.description,
      tx.engagement_type || "",
      tx.post_id || "",
      tx.reference_id || "",
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inews-transactions-${new Date().toISOString()}.csv`;
    a.click();
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "earnings":
        return "#10b981";
      case "tip_received":
        return "#8b5cf6";
      case "tip_sent":
        return "#ef4444";
      case "payout":
        return "#f59e0b";
      case "refund":
        return "#3b82f6";
      case "deposit":
        return "#10b981";
      case "withdrawal":
        return "#ef4444";
      case "subscription_payment":
      case "subscription_renewal":
        return "#f59e0b";
      case "crash_win":
        return "#22c55e";
      case "crash_bet":
        return "#ef4444";
      case "airdrop":
        return "#a855f7";
      default:
        return "#6b7280";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "earnings":
        return "💰";
      case "tip_received":
        return "🎁";
      case "tip_sent":
        return "💸";
      case "payout":
        return "🏦";
      case "refund":
        return "🔄";
      case "deposit":
        return "📥";
      case "withdrawal":
        return "📤";
      case "subscription_payment":
      case "subscription_renewal":
        return "⭐";
      case "crash_win":
        return "🎉";
      case "crash_bet":
        return "🎲";
      case "airdrop":
        return "🎁";
      default:
        return "💵";
    }
  };

  const getEngagementIcon = (type: string) => {
    switch (type) {
      case "view":
        return "👁️";
      case "like":
        return "❤️";
      case "dislike":
        return "👎";
      case "comment_posted":
        return "💬";
      case "reply_received":
        return "↩️";
      default:
        return "";
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '400px',
        background: 'linear-gradient(135deg, #0a0e1a 0%, #1a1f35 100%)'
      }}>
        <div style={{
          color: '#ef4444',
          fontSize: '24px',
          fontWeight: '900',
          animation: 'pulse 2s ease-in-out infinite',
          fontFamily: '"SF Mono", monospace',
          textShadow: '0 0 20px rgba(239, 68, 68, 0.5)'
        }}>
          ⚡ Loading transaction ledger...
        </div>
      </div>
    );
  }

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
        borderBottom: '2px solid rgba(132, 204, 22, 0.3)',
        paddingBottom: '24px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px'
        }}>
          <div>
            <h1 style={{
              fontSize: '42px',
              fontWeight: '900',
              background: 'linear-gradient(90deg, #FFD700 0%, #22c55e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-1px',
              margin: 0,
              marginBottom: '8px'
            }}>
              💵 TRANSACTION LEDGER
            </h1>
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
                  background: '#FFD700'
                }}></div>
                Complete Atomic Accounting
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
                  background: '#22c55e'
                }}></div>
                Real-Time Monitoring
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
                  background: '#10b981'
                }}></div>
                Full Auditability
              </span>
            </div>
          </div>
          <Link href="/bullish-alpha/admin/financial">
            <button style={{
              padding: '12px 24px',
              borderRadius: '12px',
              border: '2px solid #FFD700',
              background: 'rgba(132, 204, 22, 0.1)',
              color: '#a3e635',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(132, 204, 22, 0.2)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(132, 204, 22, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(132, 204, 22, 0.2)';
            }}>
              📊 Financial Overview
            </button>
          </Link>
        </div>
      </div>

      {/* BLOOMBERG TERMINAL - SUMMARY STAT CARDS */}
      {summary && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px',
          marginBottom: '32px'
        }}>
          {/* Total Credits Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(16, 185, 129, 0.08) 100%)',
            border: '2px solid rgba(34, 197, 94, 0.35)',
            borderRadius: '18px',
            padding: '24px',
            position: 'relative' as 'relative',
            overflow: 'hidden',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = '0 20px 40px rgba(34, 197, 94, 0.25)';
            e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.35)';
          }}>
            <div style={{
              position: 'absolute' as 'absolute',
              top: 0,
              right: 0,
              width: '120px',
              height: '120px',
              background: 'radial-gradient(circle, rgba(34, 197, 94, 0.15) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}></div>
            <div style={{
              color: '#4ade80',
              fontSize: '11px',
              fontWeight: '700',
              marginBottom: '10px',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              💰 TOTAL CREDITS
            </div>
            <div style={{
              fontSize: '36px',
              fontWeight: '900',
              color: '#ffffff',
              marginBottom: '6px',
              fontFamily: '"SF Mono", monospace',
              letterSpacing: '-1px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              ${summary.total_credited?.toFixed(2) || "0.00"}
            </div>
            <div style={{
              fontSize: '12px',
              color: '#86efac',
              fontWeight: '600',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              Earnings + tips received
            </div>
          </div>

          {/* Total Debits Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(220, 38, 38, 0.08) 100%)',
            border: '2px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '18px',
            padding: '24px',
            position: 'relative' as 'relative',
            overflow: 'hidden',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = '0 20px 40px rgba(239, 68, 68, 0.25)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
          }}>
            <div style={{
              position: 'absolute' as 'absolute',
              top: 0,
              right: 0,
              width: '120px',
              height: '120px',
              background: 'radial-gradient(circle, rgba(239, 68, 68, 0.15) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}></div>
            <div style={{
              color: '#f87171',
              fontSize: '11px',
              fontWeight: '700',
              marginBottom: '10px',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              💸 TOTAL DEBITS
            </div>
            <div style={{
              fontSize: '36px',
              fontWeight: '900',
              color: '#ffffff',
              marginBottom: '6px',
              fontFamily: '"SF Mono", monospace',
              letterSpacing: '-1px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              ${summary.total_debited?.toFixed(2) || "0.00"}
            </div>
            <div style={{
              fontSize: '12px',
              color: '#fca5a5',
              fontWeight: '600',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              Tips sent + payouts
            </div>
          </div>

          {/* Total Refunds Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(234, 88, 12, 0.08) 100%)',
            border: '2px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '18px',
            padding: '24px',
            position: 'relative' as 'relative',
            overflow: 'hidden',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = '0 20px 40px rgba(245, 158, 11, 0.25)';
            e.currentTarget.style.borderColor = 'rgba(245, 158, 11, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(245, 158, 11, 0.35)';
          }}>
            <div style={{
              position: 'absolute' as 'absolute',
              top: 0,
              right: 0,
              width: '120px',
              height: '120px',
              background: 'radial-gradient(circle, rgba(245, 158, 11, 0.15) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}></div>
            <div style={{
              color: '#fb923c',
              fontSize: '11px',
              fontWeight: '700',
              marginBottom: '10px',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              🔄 TOTAL REFUNDS
            </div>
            <div style={{
              fontSize: '36px',
              fontWeight: '900',
              color: '#ffffff',
              marginBottom: '6px',
              fontFamily: '"SF Mono", monospace',
              letterSpacing: '-1px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              ${summary.total_refunded?.toFixed(2) || "0.00"}
            </div>
            <div style={{
              fontSize: '12px',
              color: '#fdba74',
              fontWeight: '600',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              Reversed transactions
            </div>
          </div>

          {/* Net Flow Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.12) 0%, rgba(101, 163, 13, 0.08) 100%)',
            border: '2px solid rgba(132, 204, 22, 0.35)',
            borderRadius: '18px',
            padding: '24px',
            position: 'relative' as 'relative',
            overflow: 'hidden',
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.boxShadow = '0 20px 40px rgba(132, 204, 22, 0.25)';
            e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.35)';
          }}>
            <div style={{
              position: 'absolute' as 'absolute',
              top: 0,
              right: 0,
              width: '120px',
              height: '120px',
              background: 'radial-gradient(circle, rgba(132, 204, 22, 0.15) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}></div>
            <div style={{
              color: '#a3e635',
              fontSize: '11px',
              fontWeight: '700',
              marginBottom: '10px',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              ⚡ NET FLOW
            </div>
            <div style={{
              fontSize: '36px',
              fontWeight: '900',
              color: '#ffffff',
              marginBottom: '6px',
              fontFamily: '"SF Mono", monospace',
              letterSpacing: '-1px',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              ${summary.net_flow?.toFixed(2) || "0.00"}
            </div>
            <div style={{
              fontSize: '12px',
              color: '#bef264',
              fontWeight: '600',
              position: 'relative' as 'relative',
              zIndex: 1
            }}>
              Platform circulation
            </div>
          </div>
        </div>
      )}

      {/* BLOOMBERG TERMINAL - FILTERS & CONTROLS */}
      <div style={{
        borderRadius: '18px',
        padding: '22px',
        border: '2px solid rgba(132, 204, 22, 0.25)',
        background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.08) 0%, rgba(101, 163, 13, 0.05) 100%)',
        marginBottom: '32px',
        backdropFilter: 'blur(12px)'
      }}>
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '16px'
        }}>
          <div style={{ flex: '1', minWidth: '250px' }}>
            <input
              type="text"
              placeholder="🔍 Search user (username)..."
              value={userFilter}
              onChange={(e) => {
                setUserFilter(e.target.value);
                setPage(0);
              }}
              style={{
                width: '100%',
                background: 'rgba(255, 255, 255, 0.95)',
                border: '2px solid #FFD700',
                borderRadius: '12px',
                padding: '12px 16px',
                color: '#0f172a',
                fontWeight: '600',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.3s ease'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#a3e635';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(163, 230, 53, 0.2)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#FFD700';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          <select
            value={txTypeFilter}
            onChange={(e) => {
              setTxTypeFilter(e.target.value);
              setPage(0);
            }}
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              border: '2px solid #FFD700',
              borderRadius: '12px',
              padding: '12px 16px',
              color: '#0f172a',
              fontWeight: '700',
              fontSize: '14px',
              outline: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#a3e635';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(163, 230, 53, 0.2)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#FFD700';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <option value="">All Types</option>
            <option value="earnings">💰 Earnings</option>
            <option value="tip_received">🎁 Tips Received</option>
            <option value="tip_sent">💸 Tips Sent</option>
            <option value="payout">🏦 Payouts</option>
            <option value="refund">🔄 Refunds</option>
          </select>

          <button
            onClick={exportToCSV}
            style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
              color: '#0f172a',
              padding: '12px 24px',
              borderRadius: '12px',
              fontWeight: '900',
              fontSize: '13px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 12px rgba(132, 204, 22, 0.3)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(132, 204, 22, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(132, 204, 22, 0.3)';
            }}
          >
            📊 EXPORT CSV
          </button>
        </div>
      </div>

      {/* BLOOMBERG TERMINAL - TRANSACTION TABLE */}
      <div style={{
        borderRadius: '18px',
        border: '2px solid rgba(132, 204, 22, 0.25)',
        overflow: 'hidden',
        background: 'rgba(17, 24, 39, 0.7)',
        backdropFilter: 'blur(16px)',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{
                background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.15) 0%, rgba(34, 197, 94, 0.08) 100%)',
                borderBottom: '2px solid rgba(132, 204, 22, 0.35)'
              }}>
                <th style={{
                  textAlign: 'left',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  DATE/TIME
                </th>
                <th style={{
                  textAlign: 'left',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  USER
                </th>
                <th style={{
                  textAlign: 'left',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  TYPE
                </th>
                <th style={{
                  textAlign: 'left',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  ENGAGEMENT
                </th>
                <th style={{
                  textAlign: 'right',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  AMOUNT
                </th>
                <th style={{
                  textAlign: 'right',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  BALANCE AFTER
                </th>
                <th style={{
                  textAlign: 'left',
                  padding: '16px',
                  color: '#a3e635',
                  fontWeight: '900',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  fontFamily: '"SF Mono", monospace'
                }}>
                  DESCRIPTION
                </th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '64px' }}>
                    <div style={{ color: '#6b7280', fontSize: '18px', fontWeight: '600' }}>
                      No transactions found
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    style={{
                      borderBottom: '1px solid rgba(132, 204, 22, 0.12)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(132, 204, 22, 0.08)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <td style={{ padding: '16px' }}>
                      <div style={{
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '700',
                        marginBottom: '4px'
                      }}>
                        {new Date(tx.created_at).toLocaleDateString()}
                      </div>
                      <div style={{
                        color: '#9ca3af',
                        fontSize: '11px',
                        fontFamily: '"SF Mono", monospace',
                        fontWeight: '600'
                      }}>
                        {new Date(tx.created_at).toLocaleTimeString()}
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '800',
                        fontFamily: '"SF Mono", monospace'
                      }}>
                        {tx.user_id}
                      </div>
                    </td>
                    <td className="p-4">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "6px 12px",
                          borderRadius: "8px",
                          fontSize: "12px",
                          fontWeight: "800",
                          backgroundColor: `${getTypeColor(tx.type)}20`,
                          color: getTypeColor(tx.type),
                          border: `2px solid ${getTypeColor(tx.type)}40`,
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                        }}
                      >
                        {getTypeIcon(tx.type)} {tx.type}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      {tx.engagement_type && (
                        <span style={{
                          fontSize: '11px',
                          background: 'rgba(31, 41, 55, 0.8)',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid rgba(107, 114, 128, 0.5)',
                          color: '#d1d5db',
                          fontWeight: '700',
                          display: 'inline-block'
                        }}>
                          {getEngagementIcon(tx.engagement_type)} {tx.engagement_type}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <span
                        style={{
                          color:
                            tx.amount >= 0 ||
                            tx.type === "tip_received" ||
                            tx.type === "refund"
                              ? "#10b981"
                              : "#ef4444",
                          fontWeight: "800",
                          fontSize: "16px",
                          fontFamily: "monospace",
                        }}
                      >
                        {tx.amount >= 0 ? "+" : ""}${tx.amount.toFixed(5)}
                      </span>
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <span style={{
                        color: '#ffffff',
                        fontFamily: '"SF Mono", monospace',
                        fontSize: '14px',
                        fontWeight: '800'
                      }}>
                        ${tx.balance_after.toFixed(2)}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <div style={{
                        color: '#d1d5db',
                        fontSize: '13px',
                        maxWidth: '300px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {tx.description}
                      </div>
                      {tx.post_id && (
                        <div style={{
                          fontSize: '11px',
                          color: '#6b7280',
                          marginTop: '4px',
                          fontFamily: '"SF Mono", monospace'
                        }}>
                          Post: {tx.post_id.substring(0, 8)}...
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* BLOOMBERG TERMINAL - PAGINATION */}
        {pagination && (
          <div style={{
            padding: '20px 24px',
            borderTop: '2px solid rgba(132, 204, 22, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.08) 0%, rgba(34, 197, 94, 0.05) 100%)',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{
              color: '#9ca3af',
              fontSize: '13px',
              fontWeight: '700',
              fontFamily: '"SF Mono", monospace'
            }}>
              Showing {page * limit + 1} -{" "}
              {Math.min((page + 1) * limit, pagination.total)} of{" "}
              {pagination.total} transactions
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: '2px solid #FFD700',
                  fontWeight: '800',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  background: page === 0 ? 'rgba(31, 41, 55, 0.8)' : 'rgba(132, 204, 22, 0.12)',
                  color: page === 0 ? '#6b7280' : '#a3e635',
                  cursor: page === 0 ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  opacity: page === 0 ? 0.5 : 1
                }}
                onMouseEnter={(e) => {
                  if (page !== 0) {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
                    e.currentTarget.style.transform = 'translateX(-2px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (page !== 0) {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.12)';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }
                }}
              >
                ← PREV
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={!pagination.has_more}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: '2px solid #FFD700',
                  fontWeight: '800',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  background: !pagination.has_more ? 'rgba(31, 41, 55, 0.8)' : 'rgba(132, 204, 22, 0.12)',
                  color: !pagination.has_more ? '#6b7280' : '#a3e635',
                  cursor: !pagination.has_more ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  opacity: !pagination.has_more ? 0.5 : 1
                }}
                onMouseEnter={(e) => {
                  if (pagination.has_more) {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
                    e.currentTarget.style.transform = 'translateX(2px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (pagination.has_more) {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.12)';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }
                }}
              >
                NEXT →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BLOOMBERG TERMINAL - ATOMIC ACCOUNTING FOOTER */}
      <div style={{
        marginTop: '32px',
        padding: '28px',
        borderRadius: '18px',
        border: '2px solid rgba(132, 204, 22, 0.2)',
        background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.08) 0%, rgba(34, 197, 94, 0.05) 100%)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
      }}>
        <p style={{
          color: '#d1d5db',
          fontSize: '14px',
          lineHeight: '1.8',
          margin: 0
        }}>
          <span style={{
            color: '#a3e635',
            fontWeight: '900',
            fontSize: '20px',
            letterSpacing: '0.5px',
            display: 'inline-block',
            marginBottom: '8px',
            textShadow: '0 0 20px rgba(163, 230, 53, 0.3)'
          }}>
            ⚡ ATOMIC ACCOUNTING:
          </span>
          <br />
          All USDx creator economy transactions are recorded atomically using Redis Lua
          scripts with distributed locking, preventing race conditions and ensuring
          complete data integrity. Every engagement event (view, like, dislike, comment,
          reply) is tracked in real-time with full auditability. Balance operations are
          all-or-nothing transactions that either fully succeed or fully fail,
          maintaining financial consistency under concurrent load.
        </p>
      </div>
    </div>
  );
}
