"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  FileText,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Loader2,
  Copy,
  Check,
  Filter,
  Search,
  Calendar,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";

const API_URL = getApiUrl();

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  created_at: string;
  reference_id?: string;      // Internal payment ID (after verification)
  invoice_id?: string;         // External NowPayments invoice ID
  blockchain_txid?: string;    // Blockchain transaction ID (for withdrawals)
  itc_address?: string;        // ITC destination address (for withdrawals)
}

export default function TransactionsLedgerPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [itemsPerPage] = useState(50);
  
  // Sorting state
  const [sortBy, setSortBy] = useState<string>("date_desc");

  useEffect(() => {
    fetchTransactions();
  }, [currentPage, filterType]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchQuery, sortBy]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * itemsPerPage;
      const params: any = { 
        limit: itemsPerPage,
        offset: offset
      };
      
      // Add type filter if not "all"
      if (filterType !== "all") {
        params.type = filterType;
      }
      
      const response = await axios.get(`${API_URL}/api/inews/wallet/transactions`, {
        withCredentials: true,
        params
      });
      setTransactions(response.data.transactions || []);
      setTotalTransactions(response.data.pagination?.total || 0);
      console.log('📊 Transactions loaded:', {
        page: currentPage,
        count: response.data.transactions?.length || 0,
        total: response.data.pagination?.total || 0,
        filterType: filterType,
        hasMore: response.data.pagination?.has_more
      });
    } catch (error: any) {
      console.error("Failed to fetch transactions:", error);
      if (error.response?.status === 401) {
        router.push("/news/auth/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const filterTransactions = () => {
    let filtered = [...transactions];

    // Type filtering is now done server-side, so we skip it here

    // Filter by search query (client-side for now)
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(tx =>
        tx.description.toLowerCase().includes(query) ||
        tx.type.toLowerCase().includes(query) ||
        (tx.reference_id && tx.reference_id.toLowerCase().includes(query)) ||
        (tx.invoice_id && tx.invoice_id.toLowerCase().includes(query))
      );
    }

    // Apply sorting (client-side)
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "date_desc":
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case "date_asc":
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case "amount_high":
          return Math.abs(b.amount) - Math.abs(a.amount);
        case "amount_low":
          return Math.abs(a.amount) - Math.abs(b.amount);
        case "type":
          return a.type.localeCompare(b.type);
        default:
          return 0;
      }
    });

    setFilteredTransactions(filtered);
  };

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const getTransactionTypeColor = (type: string) => {
    if (type.includes("deposit") || type.includes("tip") || type.includes("airdrop") || type.includes("earnings")) {
      return "#10b981"; // Green
    } else if (type.includes("withdrawal") || type.includes("subscription")) {
      return "#ef4444"; // Red
    }
    return "#3b82f6"; // Blue
  };

  // Show all possible transaction types, not just ones in current data
  const allPossibleTypes = [
    "all",
    "deposit",
    "withdrawal",
    "earnings",
    "tip_received",
    "subscription_payment",
    "subscription_renewal",
    "crash_win",
    "crash_bet",
    "refund",
    "airdrop"
  ];
  
  // Merge with actual types from data (in case there are custom types)
  const dataTypes = [...new Set(transactions.map(tx => tx.type))];
  const uniqueTypes = [...new Set([...allPossibleTypes, ...dataTypes])];

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
      paddingTop: '80px',
      paddingBottom: '96px'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '0 16px'
      }}>
        {/* Header - Bloomberg Terminal Style */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '12px'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              borderRadius: '16px',
              padding: '12px',
              boxShadow: '0 8px 24px rgba(59, 130, 246, 0.3)'
            }}>
              <FileText style={{ width: '32px', height: '32px', color: '#ffffff' }} />
            </div>
            <div>
              <h1 style={{
                fontSize: 'clamp(32px, 5vw, 48px)',
                fontWeight: '800',
                background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                margin: 0
              }}>
                Transaction Ledger
              </h1>
              <p style={{
                color: '#94a3b8',
                fontSize: '16px',
                margin: '4px 0 0 0'
              }}>
                Complete financial history and accounting records
              </p>
            </div>
          </div>
        </div>

        {/* Filters & Search - Bloomberg Style */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(71, 85, 105, 0.3)',
          borderRadius: '20px',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px'
          }}>
            {/* Search */}
            <div>
              <label style={{
                display: 'block',
                color: '#cbd5e1',
                fontSize: '12px',
                fontWeight: '600',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                <Search style={{ width: '14px', height: '14px', display: 'inline', marginRight: '6px' }} />
                Search
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search description, type, invoice ID, or payment ID..."
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(71, 85, 105, 0.5)',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'all 0.2s ease'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#3b82f6';
                  e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            {/* Filter by Type */}
            <div>
              <label style={{
                display: 'block',
                color: '#cbd5e1',
                fontSize: '12px',
                fontWeight: '600',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                <Filter style={{ width: '14px', height: '14px', display: 'inline', marginRight: '6px' }} />
                Transaction Type
              </label>
              <select
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setCurrentPage(1); // Reset to page 1 when filter changes
                }}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(71, 85, 105, 0.5)',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#3b82f6';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {uniqueTypes.map(type => (
                  <option key={type} value={type}>
                    {type === "all" ? "All Transactions" : type}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label style={{
                display: 'block',
                color: '#cbd5e1',
                fontSize: '12px',
                fontWeight: '600',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                <Calendar style={{ width: '14px', height: '14px', display: 'inline', marginRight: '6px' }} />
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(71, 85, 105, 0.5)',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#3b82f6';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(71, 85, 105, 0.5)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <option value="date_desc">Date: Newest First</option>
                <option value="date_asc">Date: Oldest First</option>
                <option value="amount_high">Amount: Highest First</option>
                <option value="amount_low">Amount: Lowest First</option>
                <option value="type">Type: Alphabetical</option>
              </select>
            </div>

            {/* Results Count */}
            <div style={{
              display: 'flex',
              alignItems: 'flex-end',
              paddingBottom: '12px'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(37, 99, 235, 0.1) 100%)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px',
                padding: '12px 20px',
                width: '100%'
              }}>
                <p style={{
                  color: '#60a5fa',
                  fontSize: '13px',
                  fontWeight: '600',
                  margin: 0
                }}>
                  <span style={{ fontSize: '20px', fontWeight: '800', color: '#3b82f6' }}>
                    {filteredTransactions.length}
                  </span>
                  {' '}/ {transactions.length} transactions
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction Ledger Table - Bloomberg Terminal Style */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(71, 85, 105, 0.3)',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)'
        }}>
          {/* Table Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '130px 110px 1fr 140px 140px 120px',
            gap: '12px',
            padding: '20px 24px',
            background: 'linear-gradient(135deg, rgba(51, 65, 85, 0.6) 0%, rgba(30, 41, 59, 0.8) 100%)',
            borderBottom: '2px solid rgba(59, 130, 246, 0.3)'
          }}>
            <p style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              margin: 0
            }}>
              <Calendar style={{ width: '12px', height: '12px', display: 'inline', marginRight: '6px' }} />
              Date
            </p>
            <p style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              margin: 0
            }}>
              Type
            </p>
            <p style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              margin: 0
            }}>
              Description
            </p>
            <p style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              margin: 0
            }}>
              Invoice ID
            </p>
            <p style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              margin: 0
            }}>
              Payment ID
            </p>
            <p style={{
              color: '#60a5fa',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              margin: 0,
              textAlign: 'right'
            }}>
              Amount
            </p>
          </div>

          {/* Table Body */}
          <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
            {filteredTransactions.length === 0 ? (
              <div style={{
                padding: '60px 24px',
                textAlign: 'center',
                color: '#64748b'
              }}>
                <FileText style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.5 }} />
                <p style={{ margin: 0, fontSize: '15px' }}>
                  {searchQuery || filterType !== "all" ? "No transactions match your filters" : "No transactions yet"}
                </p>
              </div>
            ) : (
              filteredTransactions.map((tx, index) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '130px 110px 1fr 140px 140px 120px',
                    gap: '12px',
                    padding: '18px 24px',
                    background: index % 2 === 0 ? 'rgba(51, 65, 85, 0.2)' : 'rgba(30, 41, 59, 0.3)',
                    borderBottom: '1px solid rgba(71, 85, 105, 0.2)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(59, 130, 246, 0.08)';
                    e.currentTarget.style.borderLeft = '3px solid #3b82f6';
                    e.currentTarget.style.paddingLeft = '21px';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = index % 2 === 0 ? 'rgba(51, 65, 85, 0.2)' : 'rgba(30, 41, 59, 0.3)';
                    e.currentTarget.style.borderLeft = 'none';
                    e.currentTarget.style.paddingLeft = '24px';
                  }}
                >
                  {/* Date */}
                  <div>
                    <p style={{
                      color: '#cbd5e1',
                      fontSize: '13px',
                      fontWeight: '600',
                      margin: '0 0 2px 0',
                      fontFamily: 'monospace'
                    }}>
                      {new Date(tx.created_at).toLocaleDateString()}
                    </p>
                    <p style={{
                      color: '#64748b',
                      fontSize: '11px',
                      margin: 0,
                      fontFamily: 'monospace'
                    }}>
                      {new Date(tx.created_at).toLocaleTimeString()}
                    </p>
                  </div>

                  {/* Type */}
                  <div>
                    <div style={{
                      background: `${getTransactionTypeColor(tx.type)}20`,
                      border: `1px solid ${getTransactionTypeColor(tx.type)}40`,
                      borderRadius: '8px',
                      padding: '6px 10px',
                      display: 'inline-block'
                    }}>
                      <p style={{
                        color: getTransactionTypeColor(tx.type),
                        fontSize: '10px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        margin: 0
                      }}>
                        {tx.type}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <p style={{
                      color: '#ffffff',
                      fontSize: '14px',
                      fontWeight: '500',
                      margin: '0 0 4px 0'
                    }}>
                      {tx.description}
                    </p>
                    {tx.blockchain_txid && (
                      <a
                        href={`https://explorer.interchained.org/tx/${tx.blockchain_txid}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: '#10b981',
                          fontSize: '11px',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                        onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                      >
                        🔗 Blockchain TX (Proof)
                      </a>
                    )}
                  </div>

                  {/* Invoice ID (External NowPayments) */}
                  <div>
                    {tx.invoice_id ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <p style={{
                          color: '#a78bfa',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                          margin: 0,
                          flex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {tx.invoice_id}
                        </p>
                        <button
                          onClick={() => handleCopyId(tx.invoice_id!)}
                          style={{
                            background: 'rgba(167, 139, 250, 0.1)',
                            border: '1px solid rgba(167, 139, 250, 0.3)',
                            borderRadius: '6px',
                            padding: '4px 8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(167, 139, 250, 0.2)';
                            e.currentTarget.style.transform = 'scale(1.05)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(167, 139, 250, 0.1)';
                            e.currentTarget.style.transform = 'scale(1)';
                          }}
                          title="Copy Invoice ID"
                        >
                          {copiedId === tx.invoice_id ? (
                            <Check style={{ width: '12px', height: '12px', color: '#10b981' }} />
                          ) : (
                            <Copy style={{ width: '12px', height: '12px', color: '#a78bfa' }} />
                          )}
                        </button>
                      </div>
                    ) : (
                      <p style={{ color: '#475569', fontSize: '12px', margin: 0 }}>—</p>
                    )}
                  </div>

                  {/* Payment ID (Internal Reference) */}
                  <div>
                    {tx.reference_id ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <p style={{
                          color: '#94a3b8',
                          fontSize: '10px',
                          fontFamily: 'monospace',
                          margin: 0,
                          flex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {tx.reference_id.length > 12 ? `${tx.reference_id.slice(0, 12)}...` : tx.reference_id}
                        </p>
                        <button
                          onClick={() => handleCopyId(tx.reference_id!)}
                          style={{
                            background: 'rgba(59, 130, 246, 0.1)',
                            border: '1px solid rgba(59, 130, 246, 0.3)',
                            borderRadius: '6px',
                            padding: '4px 8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)';
                            e.currentTarget.style.transform = 'scale(1.05)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)';
                            e.currentTarget.style.transform = 'scale(1)';
                          }}
                          title="Copy Payment ID"
                        >
                          {copiedId === tx.reference_id ? (
                            <Check style={{ width: '12px', height: '12px', color: '#10b981' }} />
                          ) : (
                            <Copy style={{ width: '12px', height: '12px', color: '#60a5fa' }} />
                          )}
                        </button>
                      </div>
                    ) : (
                      <p style={{ color: '#475569', fontSize: '12px', margin: 0 }}>—</p>
                    )}
                  </div>

                  {/* Amount */}
                  <div style={{ textAlign: 'right' }}>
                    <p style={{
                      fontSize: '16px',
                      fontWeight: '800',
                      color: tx.amount > 0 ? '#10b981' : '#ef4444',
                      margin: 0,
                      fontFamily: 'monospace'
                    }}>
                      {tx.amount > 0 ? '+' : ''}${Math.abs(tx.amount).toFixed(2)}
                    </p>
                    <p style={{
                      color: '#64748b',
                      fontSize: '10px',
                      margin: '2px 0 0 0',
                      fontWeight: '600'
                    }}>
                      USDx
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination Controls */}
          {totalTransactions > itemsPerPage && (
            <div style={{
              marginTop: '32px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: '12px 24px',
                  background: currentPage === 1 ? 'rgba(71, 85, 105, 0.3)' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '12px',
                  color: currentPage === 1 ? '#64748b' : '#ffffff',
                  fontWeight: '600',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease',
                  opacity: currentPage === 1 ? 0.5 : 1
                }}
              >
                ← Previous
              </button>

              <div style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center'
              }}>
                <span style={{
                  color: '#cbd5e1',
                  fontSize: '14px',
                  fontWeight: '600'
                }}>
                  Page {currentPage} of {Math.ceil(totalTransactions / itemsPerPage)}
                </span>
                <span style={{
                  color: '#64748b',
                  fontSize: '12px'
                }}>
                  ({totalTransactions} total)
                </span>
              </div>

              <button
                onClick={() => setCurrentPage(prev => prev + 1)}
                disabled={currentPage >= Math.ceil(totalTransactions / itemsPerPage)}
                style={{
                  padding: '12px 24px',
                  background: currentPage >= Math.ceil(totalTransactions / itemsPerPage) ? 'rgba(71, 85, 105, 0.3)' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '12px',
                  color: currentPage >= Math.ceil(totalTransactions / itemsPerPage) ? '#64748b' : '#ffffff',
                  fontWeight: '600',
                  cursor: currentPage >= Math.ceil(totalTransactions / itemsPerPage) ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease',
                  opacity: currentPage >= Math.ceil(totalTransactions / itemsPerPage) ? 0.5 : 1
                }}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
