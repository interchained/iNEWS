'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl } from '@/lib/api';

interface PayoutRecord {
  id: string;
  operator_username: string;
  amount: number;
  nodes_count: number;
  cycle_start: string;
  cycle_end: string;
  created_at: string;
  created_by: string;
}

const ITEMS_PER_PAGE = 7;

export default function EarningsHistory() {
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchPayoutHistory();
  }, []);

  const fetchPayoutHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(apiUrl('/api/payouts/history'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setPayouts(response.data.payouts);
      }
    } catch (err) {
      console.error('Failed to fetch payout history:', err);
      setError('Failed to load earnings history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateRange = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    
    const startStr = startDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
    
    const endStr = endDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    
    return `${startStr} - ${endStr}`;
  };

  // Pagination
  const totalPages = Math.ceil(payouts.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentPayouts = payouts.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div 
        className="rounded-2xl p-6 md:p-8 shadow-2xl"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 20, 25, 0.95) 0%, rgba(10, 14, 23, 0.98) 100%)',
          border: '4px solid #f0b90b',
          backdropFilter: 'blur(10px)'
        }}
      >
        <div className="flex items-center justify-center py-12">
          <div 
            className="inline-block animate-spin rounded-full h-8 w-8"
            style={{ border: '2px solid transparent', borderTop: '2px solid #f0b90b', borderRight: '2px solid #ffd700' }}
          ></div>
          <p style={{ color: '#9ca3af', marginLeft: '12px' }}>Loading earnings history...</p>
        </div>
      </div>
    );
  }

  if (payouts.length === 0) {
    return (
      <div 
        className="rounded-2xl p-6 md:p-8 shadow-2xl"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 20, 25, 0.95) 0%, rgba(10, 14, 23, 0.98) 100%)',
          border: '4px solid #f0b90b',
          backdropFilter: 'blur(10px)'
        }}
      >
        <h2 
          className="text-2xl md:text-3xl font-bold mb-6"
          style={{
            background: 'linear-gradient(to right, rgb(250, 204, 21), rgb(202, 138, 4))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}
        >
          💰 Earnings History
        </h2>
        <div className="text-center py-12">
          <div 
            className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
            style={{ background: 'rgba(51, 65, 85, 0.5)' }}
          >
            <svg className="w-8 h-8" fill="none" stroke="#6b7280" viewBox="0 0 24 24" style={{ width: '32px', height: '32px' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p style={{ color: '#9ca3af', fontSize: '18px', marginBottom: '8px' }}>No earnings history yet</p>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Your payout history will appear here once the admin processes payouts</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="rounded-2xl p-6 md:p-8 shadow-2xl"
      style={{
        background: 'linear-gradient(135deg, rgba(15, 20, 25, 0.95) 0%, rgba(10, 14, 23, 0.98) 100%)',
        border: '4px solid #f0b90b',
        backdropFilter: 'blur(10px)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 
          className="text-2xl md:text-3xl font-bold"
          style={{
            background: 'linear-gradient(to right, rgb(250, 204, 21), rgb(202, 138, 4))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}
        >
          💰 Earnings History
        </h2>
        <div style={{ fontSize: '14px', color: '#9ca3af' }}>
          {payouts.length} {payouts.length === 1 ? 'payout' : 'payouts'}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(75, 85, 99, 0.5)' }}>
              <th className="text-left py-4 px-4" style={{ fontSize: '14px', fontWeight: '600', color: '#d1d5db' }}>Date Range</th>
              <th className="text-left py-4 px-4" style={{ fontSize: '14px', fontWeight: '600', color: '#d1d5db' }}>Amount</th>
              <th className="text-left py-4 px-4" style={{ fontSize: '14px', fontWeight: '600', color: '#d1d5db' }}>Nodes</th>
              <th className="text-left py-4 px-4" style={{ fontSize: '14px', fontWeight: '600', color: '#d1d5db' }}>Processed</th>
            </tr>
          </thead>
          <tbody>
            {currentPayouts.map((payout) => (
              <tr 
                key={payout.id}
                className="hover:bg-slate-700/20 transition-colors"
                style={{ borderBottom: '1px solid rgba(75, 85, 99, 0.3)' }}
              >
                <td className="py-4 px-4">
                  <div style={{ color: '#ffffff', fontWeight: '500' }}>
                    {formatDateRange(payout.cycle_start, payout.cycle_end)}
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div 
                    className="text-xl font-bold"
                    style={{
                      background: 'linear-gradient(to right, rgb(250, 204, 21), rgb(202, 138, 4))',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      fontSize: '20px'
                    }}
                  >
                    {payout.amount.toFixed(8)} ITC
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2">
                    <svg 
                      fill="none" 
                      stroke="#f0b90b" 
                      viewBox="0 0 24 24"
                      style={{ width: '18px', height: '18px', minWidth: '18px', minHeight: '18px', maxWidth: '18px', maxHeight: '18px' }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                    </svg>
                    <span style={{ color: '#ffffff', fontWeight: '500' }}>{payout.nodes_count}</span>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div style={{ fontSize: '14px', color: '#9ca3af' }}>
                    {formatDate(payout.created_at)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {currentPayouts.map((payout) => (
          <div 
            key={payout.id}
            className="rounded-xl p-4 transition-all"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.5) 0%, rgba(10, 10, 10, 0.8) 100%)',
              border: '3px solid #f0b90b',
              backdropFilter: 'blur(5px)'
            }}
          >
            <div style={{ marginBottom: '12px' }}>
              <div 
                className="text-xl font-bold"
                style={{
                  background: 'linear-gradient(to right, rgb(250, 204, 21), rgb(202, 138, 4))',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  fontSize: '20px',
                  marginBottom: '4px'
                }}
              >
                {payout.amount.toFixed(8)} ITC
              </div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                {formatDateRange(payout.cycle_start, payout.cycle_end)}
              </div>
            </div>

            <div className="flex items-center justify-between" style={{ fontSize: '12px' }}>
              <div className="flex items-center gap-1.5">
                <svg 
                  fill="none" 
                  stroke="#f0b90b" 
                  viewBox="0 0 24 24"
                  style={{ width: '14px', height: '14px', minWidth: '14px', minHeight: '14px', maxWidth: '14px', maxHeight: '14px' }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                </svg>
                <span style={{ color: '#ffffff', fontWeight: '500' }}>{payout.nodes_count} nodes</span>
              </div>
              <div style={{ color: '#9ca3af' }}>
                {formatDate(payout.created_at)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6 pt-6" style={{ borderTop: '1px solid rgba(75, 85, 99, 0.5)' }}>
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: currentPage === 1 ? 'rgba(31, 41, 55, 0.5)' : 'rgba(31, 41, 55, 0.8)',
              color: '#f0b90b',
              border: '1px solid rgba(240, 185, 11, 0.3)'
            }}
          >
            ← Prev
          </button>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => goToPage(page)}
                className="w-9 h-9 rounded-lg text-sm font-medium transition-all"
                style={{
                  background: page === currentPage 
                    ? 'linear-gradient(135deg, #f0b90b, #ffd700)' 
                    : 'rgba(31, 41, 55, 0.5)',
                  color: page === currentPage ? '#000' : '#9ca3af',
                  fontWeight: page === currentPage ? 'bold' : 'normal',
                  border: page === currentPage ? 'none' : '1px solid rgba(240, 185, 11, 0.2)'
                }}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: currentPage === totalPages ? 'rgba(31, 41, 55, 0.5)' : 'rgba(31, 41, 55, 0.8)',
              color: '#f0b90b',
              border: '1px solid rgba(240, 185, 11, 0.3)'
            }}
          >
            Next →
          </button>
        </div>
      )}

      {/* Total Summary */}
      <div className="mt-6 pt-6" style={{ borderTop: '1px solid rgba(75, 85, 99, 0.5)' }}>
        <div className="flex items-center justify-between">
          <div style={{ color: '#9ca3af' }}>Total Earnings</div>
          <div 
            className="text-2xl font-bold"
            style={{
              background: 'linear-gradient(to right, rgb(250, 204, 21), rgb(202, 138, 4))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontSize: '24px'
            }}
          >
            {payouts.reduce((sum, p) => sum + p.amount, 0).toFixed(8)} ITC
          </div>
        </div>
      </div>
    </div>
  );
}
