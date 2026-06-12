'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';



interface Exchange {
  id: string;
  name: string;
  active: boolean;
  excluded: boolean;
}

export default function ExchangesAdminPage() {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, excluded: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchExchanges = async () => {
    try {
      const token = localStorage.getItem('hosting_token');
      if (!token) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }

      const response = await axios.get(`${getApiUrl()}/api/inews/aggregator/admin/exchanges`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setExchanges(response.data.exchanges);
      setStats({
        total: response.data.total,
        active: response.data.active,
        excluded: response.data.excluded
      });
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load exchanges');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExchanges();
  }, []);

  const toggleExchange = async (exchangeId: string, currentlyActive: boolean) => {
    setActionLoading(exchangeId);
    try {
      const token = localStorage.getItem('hosting_token');
      const action = currentlyActive ? 'exclude' : 'include';
      
      await axios.post(
        `${getApiUrl()}/api/inews/aggregator/admin/exchanges/${exchangeId}/${action}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      await fetchExchanges();
    } catch (err: any) {
      alert(err.response?.data?.detail || `Failed to ${currentlyActive ? 'exclude' : 'include'} exchange`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0a0a0a',
        color: '#fff',
        fontSize: 18,
        fontWeight: 600
      }}>
        Loading exchanges...
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: '#fff', padding: 40 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <Link href="/bullish-alpha" style={{
            display: 'inline-block',
            color: '#FFD700',
            textDecoration: 'none',
            marginBottom: 20,
            fontSize: 14,
            fontWeight: 700
          }}>
            ← Back to iNEWS
          </Link>
          <h1 style={{
            fontSize: 36,
            fontWeight: 900,
            marginBottom: 10,
            background: 'linear-gradient(135deg, #fff 0%, #FFD700 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            Exchange Management
          </h1>
          <p style={{ color: '#999', fontSize: 16 }}>
            Control which exchanges are included in live data feeds
          </p>
        </div>

        {/* Stats Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 20,
          marginBottom: 40
        }}>
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
            padding: 24
          }}>
            <div style={{ fontSize: 14, color: '#999', marginBottom: 8, fontWeight: 700 }}>TOTAL EXCHANGES</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#fff' }}>{stats.total}</div>
          </div>
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
            padding: 24
          }}>
            <div style={{ fontSize: 14, color: '#999', marginBottom: 8, fontWeight: 700 }}>ACTIVE</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#FFD700' }}>{stats.active}</div>
          </div>
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
            padding: 24
          }}>
            <div style={{ fontSize: 14, color: '#999', marginBottom: 8, fontWeight: 700 }}>EXCLUDED</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#D4A017' }}>{stats.excluded}</div>
          </div>
        </div>

        {error && (
          <div style={{
            background: '#D4A017',
            color: '#fff',
            padding: 16,
            borderRadius: 8,
            marginBottom: 24,
            fontWeight: 600
          }}>
            {error}
          </div>
        )}

        {/* Exchanges Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 16
        }}>
          {exchanges.map((exchange) => (
            <div
              key={exchange.id}
              style={{
                background: '#1a1a1a',
                border: `2px solid ${exchange.active ? '#FFD700' : '#D4A017'}`,
                borderRadius: 12,
                padding: 20,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.2s ease'
              }}
            >
              <div>
                <div style={{
                  fontSize: 18,
                  fontWeight: 900,
                  marginBottom: 4,
                  color: exchange.active ? '#fff' : '#999'
                }}>
                  {exchange.name}
                </div>
                <div style={{
                  fontSize: 12,
                  color: exchange.active ? '#FFD700' : '#D4A017',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  {exchange.active ? '● ACTIVE' : '● PAUSED'}
                </div>
              </div>
              
              <button
                onClick={() => toggleExchange(exchange.id, exchange.active)}
                disabled={actionLoading === exchange.id}
                style={{
                  background: exchange.active 
                    ? 'linear-gradient(135deg, #D4A017 0%, #991b1b 100%)'
                    : 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                  color: exchange.active ? '#fff' : '#000',
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 16px',
                  fontSize: 13,
                  fontWeight: 900,
                  cursor: actionLoading === exchange.id ? 'not-allowed' : 'pointer',
                  opacity: actionLoading === exchange.id ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}
              >
                {actionLoading === exchange.id ? '...' : exchange.active ? 'Pause' : 'Resume'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
