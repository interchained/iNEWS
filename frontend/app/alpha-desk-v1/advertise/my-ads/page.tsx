'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { TrendingUp, Pause, Play, Trash2, Eye, MousePointerClick, DollarSign, Calendar, Target, AlertCircle, CheckCircle, Clock, Ban } from 'lucide-react';
import { getApiUrl } from '@/lib/api';

const API_URL = getApiUrl();

interface Campaign {
  id: string;
  title: string;
  content: string;
  content_type: string;
  image_url: string | null;
  cta_text: string;
  cta_url: string;
  package_days: number;
  daily_budget_cap: number;
  created_at: string;
  expires_at: string;
  status: 'active' | 'paused' | 'depleted' | 'expired';
  total_impressions: number;
  total_clicks: number;
  total_spent: number;
}

export default function MyAdsPage() {
  const router = useRouter();
  
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/ads/my-ads`, { withCredentials: true });
      setCampaigns(response.data.campaigns || []);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const handlePause = async (campaignId: string) => {
    setActionLoading(campaignId);
    try {
      await axios.post(`${API_URL}/api/inews/ads/campaigns/${campaignId}/pause`, {}, { withCredentials: true });
      await fetchCampaigns();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to pause campaign');
    } finally {
      setActionLoading(null);
    }
  };

  const handleResume = async (campaignId: string) => {
    setActionLoading(campaignId);
    try {
      await axios.post(`${API_URL}/api/inews/ads/campaigns/${campaignId}/resume`, {}, { withCredentials: true });
      await fetchCampaigns();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to resume campaign');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#C9B896';
      case 'paused': return '#f59e0b';
      case 'depleted': return '#ef4444';
      case 'expired': return '#666';
      default: return '#888';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle style={{ width: '16px', height: '16px' }} />;
      case 'paused': return <Pause style={{ width: '16px', height: '16px' }} />;
      case 'depleted': return <Ban style={{ width: '16px', height: '16px' }} />;
      case 'expired': return <Clock style={{ width: '16px', height: '16px' }} />;
      default: return <AlertCircle style={{ width: '16px', height: '16px' }} />;
    }
  };

  const calculateCTR = (clicks: number, impressions: number) => {
    if (impressions === 0) return '0.00';
    return ((clicks / impressions) * 100).toFixed(2);
  };

  const getDaysRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();
    const days = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
    return days;
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '48px', height: '48px', border: '4px solid rgba(132, 204, 22, 0.2)', borderTop: '4px solid #C9B896', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ marginTop: '16px', color: '#C9B896', fontSize: '16px', fontWeight: '600' }}>Loading campaigns...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#fff', marginBottom: '8px', textShadow: '0 0 20px rgba(132, 204, 22, 0.3)' }}>
              My Ad Campaigns
            </h1>
            <p style={{ color: '#888', fontSize: '16px' }}>
              Manage and track your advertising campaigns
            </p>
          </div>
          <button
            onClick={() => router.push('/news/advertise/create')}
            style={{
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #C9B896, #65a30d)',
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 20px rgba(132, 204, 22, 0.3)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 30px rgba(132, 204, 22, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(132, 204, 22, 0.3)';
            }}
          >
            + Create New Campaign
          </button>
        </div>

        {error && (
          <div style={{ marginBottom: '24px', padding: '16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertCircle style={{ width: '24px', height: '24px', color: '#ef4444' }} />
            <p style={{ color: '#ef4444', fontWeight: '600' }}>{error}</p>
          </div>
        )}

        {campaigns.length === 0 && !error && (
          <div style={{ textAlign: 'center', padding: '64px 20px', background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))', border: '1px solid rgba(132, 204, 22, 0.2)', borderRadius: '16px' }}>
            <TrendingUp style={{ width: '64px', height: '64px', color: '#C9B896', margin: '0 auto 24px' }} />
            <h3 style={{ fontSize: '24px', fontWeight: '700', color: '#fff', marginBottom: '12px' }}>No campaigns yet</h3>
            <p style={{ color: '#888', marginBottom: '24px' }}>Create your first ad campaign to start promoting your content</p>
            <button
              onClick={() => router.push('/news/advertise/create')}
              style={{
                padding: '12px 32px',
                background: 'linear-gradient(135deg, #C9B896, #65a30d)',
                color: '#000',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Create Campaign
            </button>
          </div>
        )}

        <div style={{ display: 'grid', gap: '20px' }}>
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              style={{
                background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.95), rgba(25, 25, 25, 0.95))',
                border: `1px solid ${getStatusColor(campaign.status)}40`,
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = `${getStatusColor(campaign.status)}60`;
                e.currentTarget.style.boxShadow = `0 12px 40px rgba(0, 0, 0, 0.5), 0 0 20px ${getStatusColor(campaign.status)}20`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = `${getStatusColor(campaign.status)}40`;
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.4)';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#fff' }}>{campaign.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: `${getStatusColor(campaign.status)}20`, border: `1px solid ${getStatusColor(campaign.status)}`, borderRadius: '12px' }}>
                      {getStatusIcon(campaign.status)}
                      <span style={{ color: getStatusColor(campaign.status), fontSize: '12px', fontWeight: '600', textTransform: 'uppercase' }}>
                        {campaign.status}
                      </span>
                    </div>
                  </div>
                  <p style={{ color: '#888', fontSize: '14px' }}>
                    {campaign.content_type === 'markdown' ? '📝 Markdown Content' : '🖼️ Image + CTA'} • Created {new Date(campaign.created_at).toLocaleDateString()}
                  </p>
                </div>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => router.push(`/news/advertise/analytics/${campaign.id}`)}
                    style={{
                      padding: '8px 16px',
                      background: 'rgba(132, 204, 22, 0.1)',
                      border: '1px solid #C9B896',
                      borderRadius: '8px',
                      color: '#C9B896',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    <TrendingUp style={{ width: '16px', height: '16px', display: 'inline', marginRight: '6px' }} />
                    View Analytics
                  </button>
                  
                  {campaign.status === 'depleted' && (
                    <>
                      <button
                        onClick={() => handleResume(campaign.id)}
                        disabled={actionLoading === campaign.id}
                        style={{
                          padding: '8px 16px',
                          background: 'rgba(132, 204, 22, 0.1)',
                          border: '1px solid #C9B896',
                          borderRadius: '8px',
                          color: '#C9B896',
                          fontWeight: '600',
                          cursor: actionLoading === campaign.id ? 'not-allowed' : 'pointer',
                          opacity: actionLoading === campaign.id ? 0.5 : 1,
                        }}
                      >
                        <Play style={{ width: '16px', height: '16px', display: 'inline', marginRight: '6px' }} />
                        Top Up & Resume
                      </button>
                      <div style={{ padding: '8px 16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', color: '#ef4444', fontSize: '13px', fontWeight: '600' }}>
                        Auto-paused: Insufficient funds
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                <div style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '12px', border: '1px solid rgba(132, 204, 22, 0.1)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <Eye style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                    <span style={{ color: '#888', fontSize: '12px' }}>Impressions</span>
                  </div>
                  <p style={{ color: '#fff', fontSize: '24px', fontWeight: '700' }}>{campaign.total_impressions.toLocaleString()}</p>
                </div>

                <div style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '12px', border: '1px solid rgba(132, 204, 22, 0.1)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <MousePointerClick style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                    <span style={{ color: '#888', fontSize: '12px' }}>Clicks</span>
                  </div>
                  <p style={{ color: '#fff', fontSize: '24px', fontWeight: '700' }}>{campaign.total_clicks.toLocaleString()}</p>
                </div>

                <div style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '12px', border: '1px solid rgba(132, 204, 22, 0.1)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <TrendingUp style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                    <span style={{ color: '#888', fontSize: '12px' }}>CTR</span>
                  </div>
                  <p style={{ color: '#fff', fontSize: '24px', fontWeight: '700' }}>{calculateCTR(campaign.total_clicks, campaign.total_impressions)}%</p>
                </div>

                <div style={{ padding: '16px', background: 'rgba(0, 0, 0, 0.3)', borderRadius: '12px', border: '1px solid rgba(132, 204, 22, 0.1)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <DollarSign style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                    <span style={{ color: '#888', fontSize: '12px' }}>Total Spent</span>
                  </div>
                  <p style={{ color: '#fff', fontSize: '24px', fontWeight: '700' }}>${campaign.total_spent.toFixed(2)}</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', padding: '16px', background: 'rgba(0, 0, 0, 0.2)', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                  <span style={{ color: '#888', fontSize: '14px' }}>Package:</span>
                  <span style={{ color: '#fff', fontWeight: '600', fontSize: '14px' }}>{campaign.package_days} days</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                  <span style={{ color: '#888', fontSize: '14px' }}>Days Remaining:</span>
                  <span style={{ color: '#fff', fontWeight: '600', fontSize: '14px' }}>{getDaysRemaining(campaign.expires_at)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Target style={{ width: '16px', height: '16px', color: '#C9B896' }} />
                  <span style={{ color: '#888', fontSize: '14px' }}>Daily Cap:</span>
                  <span style={{ color: '#fff', fontWeight: '600', fontSize: '14px' }}>${campaign.daily_budget_cap.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
