'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { TrendingUp, Eye, MousePointerClick, DollarSign, Activity, Target, Award, AlertCircle } from 'lucide-react';
import { getApiUrl } from '@/lib/api';

const API_URL = getApiUrl();

interface PlatformAnalytics {
  platform_overview: {
    total_revenue: number;
    total_impressions: number;
    total_clicks: number;
    overall_ctr: number;
    active_campaigns: number;
    paused_campaigns: number;
    depleted_campaigns: number;
    total_campaigns: number;
  };
  revenue_breakdown: {
    impression_revenue: number;
    click_revenue: number;
    ppi_rate: number;
    ppc_rate: number;
  };
  top_campaigns: Array<{
    id: string;
    title: string;
    advertiser: string;
    status: string;
    impressions: number;
    clicks: number;
    ctr: number;
    spend: number;
    created_at: string;
  }>;
  all_campaigns: Array<{
    id: string;
    title: string;
    advertiser: string;
    status: string;
    impressions: number;
    clicks: number;
    ctr: number;
    spend: number;
    created_at: string;
  }>;
  current_rates: {
    daily_minimum: number;
    ppc_rate: number;
    ppi_rate: number;
  };
}

export default function AdminAdvertisingAnalyticsPage() {
  const router = useRouter();
  
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/admin/ads/analytics/platform`, { withCredentials: true });
      setAnalytics(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load platform analytics');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#FFD700';
      case 'paused': return '#f59e0b';
      case 'depleted': return '#ef4444';
      case 'expired': return '#666';
      default: return '#888';
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid rgba(132, 204, 22, 0.2)', borderTop: '4px solid #FFD700', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ marginTop: '16px', color: '#FFD700', fontSize: '16px', fontWeight: '600' }}>Loading platform analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '20px' }}>
        <div style={{ maxWidth: '600px', margin: '100px auto', textAlign: 'center', padding: '40px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '16px' }}>
          <AlertCircle style={{ width: '48px', height: '48px', color: '#ef4444', margin: '0 auto 16px' }} />
          <p style={{ color: '#ef4444', fontSize: '18px', fontWeight: '600' }}>{error || 'Analytics not found'}</p>
          <button
            onClick={() => router.push('/news/admin')}
            style={{ marginTop: '24px', padding: '12px 24px', background: '#FFD700', color: '#000', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
          >
            Back to Admin
          </button>
        </div>
      </div>
    );
  }

  const { platform_overview, revenue_breakdown, top_campaigns, all_campaigns, current_rates } = analytics;

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '20px', paddingBottom: '60px' }}>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
        
        {/* 🔥 EPIC BLOOMBERG TERMINAL HEADER */}
        <div style={{ marginBottom: '32px', padding: '32px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '2px solid #FFD700', borderRadius: '16px', boxShadow: '0 0 40px rgba(132, 204, 22, 0.3), 0 8px 32px rgba(0, 0, 0, 0.4)', position: 'relative', overflow: 'hidden' }}>
          {/* Terminal grid effect */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundImage: 'linear-gradient(rgba(132, 204, 22, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(132, 204, 22, 0.03) 1px, transparent 1px)', backgroundSize: '20px 20px', pointerEvents: 'none' }} />
          
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <Activity style={{ width: '32px', height: '32px', color: '#FFD700' }} />
              <h1 style={{ fontSize: '36px', fontWeight: '700', color: '#fff', fontFamily: 'monospace', textShadow: '0 0 20px rgba(132, 204, 22, 0.5)' }}>
                ADVERTISING PLATFORM ANALYTICS
              </h1>
            </div>
            <p style={{ color: '#FFD700', fontSize: '14px', fontWeight: '600', letterSpacing: '2px', textTransform: 'uppercase' }}>
              Real-time platform-wide metrics & revenue tracking
            </p>
          </div>
        </div>

        {/* 💰 BLOOMBERG TERMINAL REVENUE GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '2px solid #FFD700', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 0 30px rgba(132, 204, 22, 0.3)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '4px', background: 'linear-gradient(90deg, #FFD700, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <DollarSign style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Revenue</span>
            </div>
            <p style={{ color: '#FFD700', fontSize: '42px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 15px rgba(132, 204, 22, 0.5)' }}>
              ${platform_overview.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px', fontFamily: 'monospace' }}>
              USDX EARNED FROM ADS
            </p>
          </div>

          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #FFD700, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <Eye style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Impressions</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              {platform_overview.total_impressions.toLocaleString()}
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              ${revenue_breakdown.impression_revenue.toFixed(2)} revenue
            </p>
          </div>

          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #FFD700, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <MousePointerClick style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Clicks</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              {platform_overview.total_clicks.toLocaleString()}
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              ${revenue_breakdown.click_revenue.toFixed(2)} revenue
            </p>
          </div>

          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #FFD700, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <TrendingUp style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Overall CTR</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              {platform_overview.overall_ctr}%
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              Platform average
            </p>
          </div>
        </div>

        {/* Campaign Status Overview */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          <div style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1), rgba(101, 163, 13, 0.05))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px' }}>
            <p style={{ color: '#888', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>ACTIVE CAMPAIGNS</p>
            <p style={{ color: '#FFD700', fontSize: '32px', fontWeight: '700', fontFamily: 'monospace' }}>{platform_overview.active_campaigns}</p>
          </div>
          <div style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.05))', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '12px' }}>
            <p style={{ color: '#888', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>PAUSED CAMPAIGNS</p>
            <p style={{ color: '#f59e0b', fontSize: '32px', fontWeight: '700', fontFamily: 'monospace' }}>{platform_overview.paused_campaigns}</p>
          </div>
          <div style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1), rgba(220, 38, 38, 0.05))', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '12px' }}>
            <p style={{ color: '#888', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>DEPLETED CAMPAIGNS</p>
            <p style={{ color: '#ef4444', fontSize: '32px', fontWeight: '700', fontFamily: 'monospace' }}>{platform_overview.depleted_campaigns}</p>
          </div>
          <div style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.2))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '12px' }}>
            <p style={{ color: '#888', fontSize: '12px', fontWeight: '600', marginBottom: '8px' }}>TOTAL CAMPAIGNS</p>
            <p style={{ color: '#fff', fontSize: '32px', fontWeight: '700', fontFamily: 'monospace' }}>{platform_overview.total_campaigns}</p>
          </div>
        </div>

        {/* 🏆 TOP PERFORMING CAMPAIGNS */}
        <div style={{ marginBottom: '32px', padding: '32px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <Award style={{ width: '24px', height: '24px', color: '#FFD700' }} />
            <h3 style={{ color: '#FFD700', fontWeight: '700', fontSize: '20px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Top 10 Campaigns by Revenue
            </h3>
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(132, 204, 22, 0.3)' }}>
                  <th style={{ padding: '12px', textAlign: 'left', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Rank</th>
                  <th style={{ padding: '12px', textAlign: 'left', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Campaign</th>
                  <th style={{ padding: '12px', textAlign: 'left', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Advertiser</th>
                  <th style={{ padding: '12px', textAlign: 'center', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Impressions</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Clicks</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>CTR</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: '#FFD700', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {top_campaigns.map((campaign, index) => (
                  <tr key={campaign.id} style={{ borderBottom: '1px solid rgba(132, 204, 22, 0.1)', transition: 'background 0.2s ease' }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(132, 204, 22, 0.05)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <td style={{ padding: '16px 12px' }}>
                      <span style={{ color: '#FFD700', fontSize: '18px', fontWeight: '700', fontFamily: 'monospace' }}>#{index + 1}</span>
                    </td>
                    <td style={{ padding: '16px 12px', color: '#fff', fontWeight: '600', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {campaign.title}
                    </td>
                    <td style={{ padding: '16px 12px', color: '#888', fontSize: '14px' }}>
                      @{campaign.advertiser}
                    </td>
                    <td style={{ padding: '16px 12px', textAlign: 'center' }}>
                      <span style={{ padding: '4px 12px', background: `${getStatusColor(campaign.status)}20`, border: `1px solid ${getStatusColor(campaign.status)}`, borderRadius: '12px', color: getStatusColor(campaign.status), fontSize: '11px', fontWeight: '600', textTransform: 'uppercase' }}>
                        {campaign.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px 12px', color: '#fff', fontWeight: '600', fontFamily: 'monospace', textAlign: 'right' }}>
                      {campaign.impressions.toLocaleString()}
                    </td>
                    <td style={{ padding: '16px 12px', color: '#fff', fontWeight: '600', fontFamily: 'monospace', textAlign: 'right' }}>
                      {campaign.clicks.toLocaleString()}
                    </td>
                    <td style={{ padding: '16px 12px', color: '#FFD700', fontWeight: '700', fontFamily: 'monospace', textAlign: 'right' }}>
                      {campaign.ctr}%
                    </td>
                    <td style={{ padding: '16px 12px', color: '#FFD700', fontSize: '16px', fontWeight: '700', fontFamily: 'monospace', textAlign: 'right' }}>
                      ${campaign.spend.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Current Platform Rates */}
        <div style={{ padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Target style={{ width: '20px', height: '20px', color: '#FFD700' }} />
            <h3 style={{ color: '#FFD700', fontWeight: '700', fontSize: '16px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Current Platform Rates
            </h3>
          </div>
          <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
            <div>
              <span style={{ color: '#666', fontSize: '13px', fontFamily: 'monospace' }}>IMPRESSION RATE: </span>
              <span style={{ color: '#fff', fontWeight: '700', fontSize: '16px', fontFamily: 'monospace' }}>${current_rates.ppi_rate.toFixed(4)}</span>
            </div>
            <div>
              <span style={{ color: '#666', fontSize: '13px', fontFamily: 'monospace' }}>CLICK RATE: </span>
              <span style={{ color: '#fff', fontWeight: '700', fontSize: '16px', fontFamily: 'monospace' }}>${current_rates.ppc_rate.toFixed(4)}</span>
            </div>
            <div>
              <span style={{ color: '#666', fontSize: '13px', fontFamily: 'monospace' }}>DAILY MINIMUM: </span>
              <span style={{ color: '#fff', fontWeight: '700', fontSize: '16px', fontFamily: 'monospace' }}>${current_rates.daily_minimum.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
