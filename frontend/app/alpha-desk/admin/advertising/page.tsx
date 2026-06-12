'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { DollarSign, TrendingUp, Eye, MousePointerClick, Settings } from 'lucide-react';
import { getApiUrl } from '@/lib/api';

interface PlatformStats {
  total_impressions: number;
  total_clicks: number;
  total_revenue_usdx: number;
  active_campaigns: number;
  paused_campaigns: number;
}

interface PlatformRates {
  daily_minimum_usdx: number;
  ppc_rate: number;
  ppi_rate: number;
}

interface ActiveAd {
  ad_id: string;
  advertiser: string;
  title: string;
  status: string;
  impressions: number;
  clicks: number;
  spend: number;
}

export default function AdminAdvertisingPage() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [rates, setRates] = useState<PlatformRates | null>(null);
  const [activeAds, setActiveAds] = useState<ActiveAd[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Edit mode for rates
  const [editingRates, setEditingRates] = useState(false);
  const [newDailyMinimum, setNewDailyMinimum] = useState('');
  const [newPPCRate, setNewPPCRate] = useState('');
  const [newPPIRate, setNewPPIRate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadPlatformStats();
  }, []);

  const loadPlatformStats = async () => {
    try {
      const response = await axios.get(
        `${getApiUrl()}/api/inews/admin/ads/platform-stats`,
        { withCredentials: true }
      );
      
      if (response.data.success) {
        setStats(response.data.platform_stats);
        setRates(response.data.current_rates);
        setActiveAds(response.data.active_ads || []);
        
        // Initialize edit form
        setNewDailyMinimum(response.data.current_rates.daily_minimum_usdx.toString());
        setNewPPCRate(response.data.current_rates.ppc_rate.toString());
        setNewPPIRate(response.data.current_rates.ppi_rate.toString());
      }
    } catch (error) {
      console.error('Error loading platform stats:', error);
      alert('Failed to load advertising stats');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRates = async () => {
    try {
      setSaving(true);
      
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/ads/set-rates`,
        {
          daily_minimum: parseFloat(newDailyMinimum),
          ppc_rate: parseFloat(newPPCRate),
          ppi_rate: parseFloat(newPPIRate),
        },
        { withCredentials: true }
      );
      
      if (response.data.success) {
        alert('Rates updated successfully!');
        setEditingRates(false);
        await loadPlatformStats();
      }
    } catch (error: any) {
      console.error('Error saving rates:', error);
      alert(error.response?.data?.detail || 'Failed to save rates');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0f1e 0%, #1a1f2e 100%)',
        padding: '40px 20px',
        color: '#fff'
      }}>
        <div style={{ textAlign: 'center', paddingTop: '100px' }}>
          <div style={{
            fontSize: '18px',
            color: '#10b981',
            animation: 'pulse 2s infinite'
          }}>
            Loading advertising platform...
          </div>
        </div>
      </div>
    );
  }

  const ctr = stats && stats.total_impressions > 0
    ? (stats.total_clicks / stats.total_impressions * 100).toFixed(2)
    : '0.00';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0f1e 0%, #1a1f2e 100%)',
      padding: '40px 20px',
      color: '#fff'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '40px' }}>
          <h1 style={{
            fontSize: '36px',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '12px'
          }}>
            💰 Advertising Manager
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '16px' }}>
            Platform-wide advertising statistics, rate configuration, and campaign management
          </p>
        </div>

        {/* Platform Stats Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px',
          marginBottom: '40px'
        }}>
          {/* Total Revenue */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.05) 100%)',
            border: '2px solid #10b981',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 0 30px rgba(16, 185, 129, 0.2)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <DollarSign size={24} color="#10b981" />
              <div style={{ fontSize: '14px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>
                Total Revenue
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#10b981' }}>
              ${stats?.total_revenue_usdx.toFixed(2)}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
              All-time USDx earnings
            </div>
          </div>

          {/* Total Impressions */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(37, 99, 235, 0.05) 100%)',
            border: '2px solid #3b82f6',
            borderRadius: '16px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <Eye size={24} color="#3b82f6" />
              <div style={{ fontSize: '14px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>
                Impressions
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#3b82f6' }}>
              {stats?.total_impressions.toLocaleString()}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
              Total ad views
            </div>
          </div>

          {/* Total Clicks */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(147, 51, 234, 0.05) 100%)',
            border: '2px solid #a855f7',
            borderRadius: '16px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <MousePointerClick size={24} color="#a855f7" />
              <div style={{ fontSize: '14px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>
                Clicks
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#a855f7' }}>
              {stats?.total_clicks.toLocaleString()}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
              CTR: {ctr}%
            </div>
          </div>

          {/* Active Campaigns */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.1) 0%, rgba(202, 138, 4, 0.05) 100%)',
            border: '2px solid #eab308',
            borderRadius: '16px',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <TrendingUp size={24} color="#eab308" />
              <div style={{ fontSize: '14px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>
                Campaigns
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#eab308' }}>
              {stats?.active_campaigns}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
              {stats?.paused_campaigns} paused
            </div>
          </div>
        </div>

        {/* Rate Configuration */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(5, 150, 105, 0.02) 100%)',
          border: '2px solid #10b981',
          borderRadius: '16px',
          padding: '32px',
          marginBottom: '40px',
          boxShadow: '0 0 40px rgba(16, 185, 129, 0.15)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Settings size={28} color="#10b981" />
              <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981' }}>
                Platform Rates Configuration
              </h2>
            </div>
            
            {!editingRates ? (
              <button
                onClick={() => setEditingRates(true)}
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'transform 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                Edit Rates
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => {
                    setEditingRates(false);
                    if (rates) {
                      setNewDailyMinimum(rates.daily_minimum_usdx.toString());
                      setNewPPCRate(rates.ppc_rate.toString());
                      setNewPPIRate(rates.ppi_rate.toString());
                    }
                  }}
                  style={{
                    background: 'rgba(107, 114, 128, 0.2)',
                    color: '#9ca3af',
                    border: '1px solid #4b5563',
                    borderRadius: '8px',
                    padding: '10px 20px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveRates}
                  disabled={saving}
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px 20px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.6 : 1
                  }}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px'
          }}>
            {/* Daily Minimum */}
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#9ca3af', marginBottom: '8px' }}>
                Daily Minimum (USDx/day)
              </label>
              {editingRates ? (
                <input
                  type="number"
                  step="0.01"
                  value={newDailyMinimum}
                  onChange={(e) => setNewDailyMinimum(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(17, 24, 39, 0.6)',
                    border: '2px solid #10b981',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    fontSize: '18px',
                    fontWeight: 'bold'
                  }}
                />
              ) : (
                <div style={{
                  fontSize: '28px',
                  fontWeight: 'bold',
                  color: '#10b981'
                }}>
                  ${rates?.daily_minimum_usdx.toFixed(2)}
                </div>
              )}
              <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
                Minimum daily charge for all campaigns
              </div>
            </div>

            {/* PPC Rate */}
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#9ca3af', marginBottom: '8px' }}>
                PPC Rate (Per Click)
              </label>
              {editingRates ? (
                <input
                  type="number"
                  step="0.01"
                  value={newPPCRate}
                  onChange={(e) => setNewPPCRate(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(17, 24, 39, 0.6)',
                    border: '2px solid #10b981',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    fontSize: '18px',
                    fontWeight: 'bold'
                  }}
                />
              ) : (
                <div style={{
                  fontSize: '28px',
                  fontWeight: 'bold',
                  color: '#3b82f6'
                }}>
                  ${rates?.ppc_rate.toFixed(4)}
                </div>
              )}
              <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
                Cost per click (real-time billing)
              </div>
            </div>

            {/* PPI Rate */}
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#9ca3af', marginBottom: '8px' }}>
                PPI Rate (Per Impression)
              </label>
              {editingRates ? (
                <input
                  type="number"
                  step="0.001"
                  value={newPPIRate}
                  onChange={(e) => setNewPPIRate(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(17, 24, 39, 0.6)',
                    border: '2px solid #10b981',
                    borderRadius: '8px',
                    padding: '12px',
                    color: '#fff',
                    fontSize: '18px',
                    fontWeight: 'bold'
                  }}
                />
              ) : (
                <div style={{
                  fontSize: '28px',
                  fontWeight: 'bold',
                  color: '#a855f7'
                }}>
                  ${rates?.ppi_rate.toFixed(4)}
                </div>
              )}
              <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
                Cost per impression (real-time billing)
              </div>
            </div>
          </div>
        </div>

        {/* Active Campaigns Table */}
        <div style={{
          background: 'rgba(17, 24, 39, 0.6)',
          border: '1px solid rgba(75, 85, 99, 0.3)',
          borderRadius: '16px',
          padding: '32px',
          overflow: 'hidden'
        }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            color: '#10b981',
            marginBottom: '24px'
          }}>
            Active Campaigns ({activeAds.length})
          </h2>

          {activeAds.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
              <div style={{ fontSize: '18px' }}>No active ad campaigns</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(75, 85, 99, 0.3)' }}>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' }}>
                      Advertiser
                    </th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' }}>
                      Title
                    </th>
                    <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' }}>
                      Status
                    </th>
                    <th style={{ padding: '12px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' }}>
                      Impressions
                    </th>
                    <th style={{ padding: '12px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' }}>
                      Clicks
                    </th>
                    <th style={{ padding: '12px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' }}>
                      Spend
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeAds.map((ad) => (
                    <tr
                      key={ad.ad_id}
                      style={{
                        borderBottom: '1px solid rgba(75, 85, 99, 0.2)',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.05)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '16px', color: '#10b981', fontWeight: 600 }}>
                        {ad.advertiser}
                      </td>
                      <td style={{ padding: '16px', color: '#e5e7eb' }}>
                        {ad.title}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '4px 12px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 600,
                          background: ad.status === 'active' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(234, 179, 8, 0.2)',
                          color: ad.status === 'active' ? '#10b981' : '#eab308'
                        }}>
                          {ad.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right', color: '#3b82f6', fontWeight: 600 }}>
                        {ad.impressions.toLocaleString()}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right', color: '#a855f7', fontWeight: 600 }}>
                        {ad.clicks.toLocaleString()}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right', color: '#10b981', fontWeight: 600 }}>
                        ${ad.spend.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
