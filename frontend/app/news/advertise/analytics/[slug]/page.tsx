'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { TrendingUp, Eye, MousePointerClick, DollarSign, Smartphone, Monitor, Tablet, Users, ArrowLeft, Calendar, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getApiUrl } from '@/lib/api';

const API_URL = getApiUrl();

interface CampaignAnalytics {
  campaign: {
    id: string;
    title: string;
    status: string;
    created_at: string;
    end_date: string;
  };
  overview: {
    total_impressions: number;
    total_clicks: number;
    overall_ctr: number;
    total_cost: number;
    impression_cost: number;
    click_cost: number;
    avg_cost_per_click: number;
  };
  time_series: Array<{
    hour: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }>;
  device_breakdown: Array<{
    device: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }>;
  user_breakdown: {
    impressions: { authenticated: number; anonymous: number };
    clicks: { authenticated: number; anonymous: number };
  };
  current_rates: {
    daily_minimum: number;
    ppc_rate: number;
    ppi_rate: number;
  };
}

export default function CampaignAnalyticsPage() {
  const params = useParams();
  const router = useRouter();
  const adId = params.slug as string;
  
  const [analytics, setAnalytics] = useState<CampaignAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, [adId]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/ads/analytics/${adId}`, { withCredentials: true });
      setAnalytics(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const getDeviceIcon = (device: string) => {
    switch (device) {
      case 'mobile': return <Smartphone style={{ width: '20px', height: '20px' }} />;
      case 'tablet': return <Tablet style={{ width: '20px', height: '20px' }} />;
      case 'desktop': return <Monitor style={{ width: '20px', height: '20px' }} />;
      default: return <Monitor style={{ width: '20px', height: '20px' }} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#84cc16';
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
          <div style={{ width: '48px', height: '48px', border: '4px solid rgba(132, 204, 22, 0.2)', borderTop: '4px solid #84cc16', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ marginTop: '16px', color: '#84cc16', fontSize: '16px', fontWeight: '600' }}>Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '20px' }}>
        <div style={{ maxWidth: '600px', margin: '100px auto', textAlign: 'center', padding: '40px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '16px' }}>
          <p style={{ color: '#ef4444', fontSize: '18px', fontWeight: '600' }}>{error || 'Analytics not found'}</p>
          <button
            onClick={() => router.push('/news/advertise/my-ads')}
            style={{ marginTop: '24px', padding: '12px 24px', background: '#84cc16', color: '#000', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
          >
            Back to My Ads
          </button>
        </div>
      </div>
    );
  }

  const { campaign, overview, time_series, device_breakdown, user_breakdown, current_rates } = analytics;

  // Filter to only show time slots with actual data (impressions or clicks > 0)
  const activeTimeSlots = time_series.filter(d => d.impressions > 0 || d.clicks > 0);
  
  // If no active data, show last 24 hours as placeholder
  const chartData = activeTimeSlots.length > 0 ? activeTimeSlots : time_series.slice(-24);

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '20px', paddingBottom: '60px' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        {/* Header with back button */}
        <div style={{ marginBottom: '32px' }}>
          <button
            onClick={() => router.push('/news/advertise/my-ads')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              background: 'rgba(132, 204, 22, 0.1)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              borderRadius: '8px',
              color: '#84cc16',
              fontWeight: '600',
              cursor: 'pointer',
              marginBottom: '24px',
            }}
          >
            <ArrowLeft style={{ width: '16px', height: '16px' }} />
            Back to My Ads
          </button>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#fff', marginBottom: '8px', textShadow: '0 0 20px rgba(132, 204, 22, 0.3)' }}>
                Campaign Analytics
              </h1>
              <p style={{ color: '#888', fontSize: '16px' }}>{campaign.title}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: `${getStatusColor(campaign.status)}20`, border: `1px solid ${getStatusColor(campaign.status)}`, borderRadius: '12px' }}>
              <span style={{ color: getStatusColor(campaign.status), fontSize: '14px', fontWeight: '600', textTransform: 'uppercase' }}>
                {campaign.status}
              </span>
            </div>
          </div>
        </div>

        {/* 🔥 BLOOMBERG TERMINAL GRID - KEY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #84cc16, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <Eye style={{ width: '24px', height: '24px', color: '#84cc16' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Impressions</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              {overview.total_impressions.toLocaleString()}
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              ${overview.impression_cost.toFixed(4)} total cost
            </p>
          </div>

          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #84cc16, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <MousePointerClick style={{ width: '24px', height: '24px', color: '#84cc16' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Clicks</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              {overview.total_clicks.toLocaleString()}
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              ${overview.click_cost.toFixed(4)} total cost
            </p>
          </div>

          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #84cc16, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <TrendingUp style={{ width: '24px', height: '24px', color: '#84cc16' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>CTR</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              {overview.overall_ctr}%
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              Click-through rate
            </p>
          </div>

          <div style={{ position: 'relative', padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.3)', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'linear-gradient(180deg, #84cc16, transparent)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <DollarSign style={{ width: '24px', height: '24px', color: '#84cc16' }} />
              <span style={{ color: '#888', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Spent</span>
            </div>
            <p style={{ color: '#fff', fontSize: '36px', fontWeight: '700', fontFamily: 'monospace', textShadow: '0 0 10px rgba(132, 204, 22, 0.3)' }}>
              ${overview.total_cost.toFixed(2)}
            </p>
            <p style={{ color: '#666', fontSize: '11px', marginTop: '8px' }}>
              ${overview.avg_cost_per_click.toFixed(4)} avg/click
            </p>
          </div>
        </div>

        {/* 📊 PERFORMANCE CHART - Professional Exchange Style */}
        <div style={{ marginBottom: '32px', padding: '32px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <h3 style={{ color: '#84cc16', fontWeight: '700', fontSize: '18px', textTransform: 'uppercase', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              📈 Campaign Performance
              {chartData.length > 0 && (
                <span style={{ color: '#666', fontSize: '12px', fontWeight: '500', textTransform: 'none', letterSpacing: '0' }}>
                  ({chartData.length} data points)
                </span>
              )}
            </h3>
          </div>
          
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={chartData} 
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <defs>
                  <linearGradient id="impressionsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#84cc16" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#65a30d" stopOpacity={0.7}/>
                  </linearGradient>
                  <linearGradient id="clicksGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.7}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(132, 204, 22, 0.1)" />
                <XAxis 
                  dataKey="hour" 
                  stroke="#666" 
                  tick={{ fill: '#888', fontSize: 11 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis 
                  stroke="#666" 
                  tick={{ fill: '#888', fontSize: 11 }}
                  allowDecimals={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    background: 'linear-gradient(135deg, rgba(10, 10, 10, 0.98), rgba(20, 20, 20, 0.98))', 
                    border: '1px solid rgba(132, 204, 22, 0.3)',
                    borderRadius: '8px',
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)',
                    padding: '12px'
                  }}
                  labelStyle={{ color: '#84cc16', fontWeight: '700', marginBottom: '8px' }}
                  itemStyle={{ color: '#fff', fontSize: '12px' }}
                  cursor={{ fill: 'rgba(132, 204, 22, 0.05)' }}
                />
                <Legend 
                  wrapperStyle={{ 
                    paddingTop: '20px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                  iconType="square"
                />
                <Bar 
                  dataKey="impressions" 
                  fill="url(#impressionsGradient)" 
                  name="Impressions"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={60}
                />
                <Bar 
                  dataKey="clicks" 
                  fill="url(#clicksGradient)" 
                  name="Clicks"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={60}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ 
              height: '300px', 
              display: 'flex', 
              flexDirection: 'column',
              alignItems: 'center', 
              justifyContent: 'center',
              border: '2px dashed rgba(132, 204, 22, 0.2)',
              borderRadius: '12px',
              background: 'rgba(0, 0, 0, 0.2)'
            }}>
              <Target style={{ width: '48px', height: '48px', color: '#444', marginBottom: '16px' }} />
              <p style={{ color: '#666', fontSize: '14px', fontWeight: '600', textAlign: 'center' }}>
                No performance data available yet
              </p>
              <p style={{ color: '#555', fontSize: '12px', marginTop: '8px', textAlign: 'center', maxWidth: '400px' }}>
                Data will appear here once your campaign receives impressions or clicks
              </p>
            </div>
          )}
        </div>

        {/* Device & User Breakdown */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginBottom: '32px' }}>
          
          {/* Device Breakdown */}
          <div style={{ padding: '32px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <h3 style={{ color: '#84cc16', fontWeight: '700', marginBottom: '24px', fontSize: '18px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              📱 Device Breakdown
            </h3>
            <div style={{ display: 'grid', gap: '16px' }}>
              {device_breakdown.map((device) => (
                <div key={device.device} style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(132, 204, 22, 0.1)', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ color: '#84cc16' }}>
                        {getDeviceIcon(device.device)}
                      </div>
                      <span style={{ color: '#fff', fontWeight: '600', textTransform: 'capitalize' }}>{device.device}</span>
                    </div>
                    <span style={{ color: '#84cc16', fontWeight: '700', fontSize: '18px' }}>{device.ctr}%</span>
                  </div>
                  <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
                    <div>
                      <span style={{ color: '#666' }}>Impressions: </span>
                      <span style={{ color: '#fff', fontWeight: '600' }}>{device.impressions.toLocaleString()}</span>
                    </div>
                    <div>
                      <span style={{ color: '#666' }}>Clicks: </span>
                      <span style={{ color: '#fff', fontWeight: '600' }}>{device.clicks.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* User Type Breakdown */}
          <div style={{ padding: '32px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
            <h3 style={{ color: '#84cc16', fontWeight: '700', marginBottom: '24px', fontSize: '18px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              👥 User Type Breakdown
            </h3>
            <div style={{ display: 'grid', gap: '16px' }}>
              <div style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(132, 204, 22, 0.1)', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Users style={{ width: '20px', height: '20px', color: '#84cc16' }} />
                    <span style={{ color: '#fff', fontWeight: '600' }}>Authenticated Users</span>
                  </div>
                  <span style={{ color: '#84cc16', fontWeight: '700', fontSize: '18px' }}>
                    {((user_breakdown.clicks.authenticated / Math.max(user_breakdown.impressions.authenticated, 1)) * 100).toFixed(2)}%
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
                  <div>
                    <span style={{ color: '#666' }}>Impressions: </span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>{user_breakdown.impressions.authenticated.toLocaleString()}</span>
                  </div>
                  <div>
                    <span style={{ color: '#666' }}>Clicks: </span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>{user_breakdown.clicks.authenticated.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(132, 204, 22, 0.1)', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Users style={{ width: '20px', height: '20px', color: '#888' }} />
                    <span style={{ color: '#fff', fontWeight: '600' }}>Anonymous Users</span>
                  </div>
                  <span style={{ color: '#84cc16', fontWeight: '700', fontSize: '18px' }}>
                    {((user_breakdown.clicks.anonymous / Math.max(user_breakdown.impressions.anonymous, 1)) * 100).toFixed(2)}%
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
                  <div>
                    <span style={{ color: '#666' }}>Impressions: </span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>{user_breakdown.impressions.anonymous.toLocaleString()}</span>
                  </div>
                  <div>
                    <span style={{ color: '#666' }}>Clicks: </span>
                    <span style={{ color: '#fff', fontWeight: '600' }}>{user_breakdown.clicks.anonymous.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Current Rates */}
        <div style={{ padding: '24px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)' }}>
          <h3 style={{ color: '#84cc16', fontWeight: '700', marginBottom: '16px', fontSize: '16px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            💰 Current Platform Rates
          </h3>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <div>
              <span style={{ color: '#666', fontSize: '13px' }}>Impression Rate: </span>
              <span style={{ color: '#fff', fontWeight: '600' }}>${current_rates.ppi_rate.toFixed(4)}</span>
            </div>
            <div>
              <span style={{ color: '#666', fontSize: '13px' }}>Click Rate: </span>
              <span style={{ color: '#fff', fontWeight: '600' }}>${current_rates.ppc_rate.toFixed(4)}</span>
            </div>
            <div>
              <span style={{ color: '#666', fontSize: '13px' }}>Daily Minimum: </span>
              <span style={{ color: '#fff', fontWeight: '600' }}>${current_rates.daily_minimum.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
