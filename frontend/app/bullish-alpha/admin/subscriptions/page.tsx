'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Crown, DollarSign, Users, TrendingUp, Calendar, X, Check, AlertCircle, Search } from 'lucide-react';

interface SubscriptionStats {
  total_subscribers: number;
  monthly_subscribers: number;
  annual_subscribers: number;
  monthly_revenue: number;
  annual_revenue: number;
  total_revenue: number;
}

interface RecentSubscription {
  username: string;
  tier: string;
  billing_period: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  auto_renew: boolean;
}

interface UserSubscription extends RecentSubscription {
  cancelled_at?: string;
  subscription_history: Array<{
    tier: string;
    start_date: string;
    end_date: string;
    status: string;
  }>;
}

export default function AdminSubscriptionsPage() {
  const router = useRouter();
  const [stats, setStats] = useState<SubscriptionStats | null>(null);
  const [recentSubscriptions, setRecentSubscriptions] = useState<RecentSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchUsername, setSearchUsername] = useState('');
  const [searchedUser, setSearchedUser] = useState<UserSubscription | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  const fetchSubscriptionData = async () => {
    try {
      const [statsRes, recentRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/admin/subscriptions/stats`, {
          withCredentials: true
        }),
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/admin/subscriptions/recent?limit=10`, {
          withCredentials: true
        })
      ]);

      setStats(statsRes.data.stats);
      setRecentSubscriptions(recentRes.data.subscriptions);
    } catch (error: any) {
      console.error('Failed to fetch subscription data:', error);
      if (error.response?.status === 403) {
        router.push('/news');
      }
    } finally {
      setLoading(false);
    }
  };

  const searchUser = async () => {
    if (!searchUsername.trim()) return;

    setSearchLoading(true);
    setSearchedUser(null);

    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/admin/subscriptions/user/${searchUsername}`,
        { withCredentials: true }
      );

      setSearchedUser(response.data.subscription);
    } catch (error: any) {
      console.error('Failed to search user:', error);
      alert(error.response?.data?.detail || 'Failed to fetch user subscription');
    } finally {
      setSearchLoading(false);
    }
  };

  const grantPremium = async (username: string, tier: 'monthly' | 'annual') => {
    if (!confirm(`Grant ${tier} premium subscription to @${username}?`)) return;

    setActionLoading(true);
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/admin/subscriptions/grant`,
        { username, tier },
        { withCredentials: true }
      );

      alert(`Successfully granted ${tier} premium to @${username}`);
      if (searchedUser?.username === username) {
        searchUser();
      }
      fetchSubscriptionData();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Failed to grant premium');
    } finally {
      setActionLoading(false);
    }
  };

  const revokePremium = async (username: string) => {
    if (!confirm(`Revoke premium subscription from @${username}? This will cancel immediately.`)) return;

    setActionLoading(true);
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/admin/subscriptions/revoke`,
        { username },
        { withCredentials: true }
      );

      alert(`Successfully revoked premium from @${username}`);
      if (searchedUser?.username === username) {
        searchUser();
      }
      fetchSubscriptionData();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Failed to revoke premium');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '80px 20px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <p style={{ color: '#FFD700', fontSize: '18px' }}>Loading subscription data...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)', padding: '80px 20px 120px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{
            fontSize: '32px',
            fontWeight: 'bold',
            background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px'
          }}>
            Premium Subscriptions
          </h1>
          <p style={{ color: '#9ca3af' }}>Manage premium subscriptions and revenue metrics</p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            <div style={{
              background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)',
              border: '1px solid rgba(251, 191, 36, 0.2)',
              borderRadius: '12px',
              padding: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <Users style={{ color: '#fbbf24', width: '24px', height: '24px' }} />
                <span style={{ color: '#9ca3af', fontSize: '14px' }}>Total Subscribers</span>
              </div>
              <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#fbbf24' }}>{stats.total_subscribers}</p>
              <p style={{ fontSize: '12px', color: '#71717a', marginTop: '4px' }}>
                {stats.monthly_subscribers} monthly • {stats.annual_subscribers} annual
              </p>
            </div>

            <div style={{
              background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(22, 163, 74, 0.05) 100%)',
              border: '1px solid rgba(34, 197, 94, 0.2)',
              borderRadius: '12px',
              padding: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <DollarSign style={{ color: '#22c55e', width: '24px', height: '24px' }} />
                <span style={{ color: '#9ca3af', fontSize: '14px' }}>Monthly Revenue</span>
              </div>
              <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#22c55e' }}>
                ${stats.monthly_revenue.toFixed(2)}
              </p>
              <p style={{ fontSize: '12px', color: '#71717a', marginTop: '4px' }}>
                Per month recurring
              </p>
            </div>

            <div style={{
              background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(101, 163, 13, 0.05) 100%)',
              border: '1px solid rgba(132, 204, 22, 0.2)',
              borderRadius: '12px',
              padding: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <TrendingUp style={{ color: '#FFD700', width: '24px', height: '24px' }} />
                <span style={{ color: '#9ca3af', fontSize: '14px' }}>Total Revenue</span>
              </div>
              <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#FFD700' }}>
                ${stats.total_revenue.toFixed(2)}
              </p>
              <p style={{ fontSize: '12px', color: '#71717a', marginTop: '4px' }}>
                All-time earnings
              </p>
            </div>
          </div>
        )}

        {/* User Search */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '12px',
          padding: '24px',
          marginBottom: '32px'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'white', marginBottom: '16px' }}>
            Search User Subscription
          </h2>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="Enter username..."
              value={searchUsername}
              onChange={(e) => setSearchUsername(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchUser()}
              style={{
                flex: 1,
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '8px',
                padding: '12px',
                color: 'white',
                fontSize: '14px'
              }}
            />
            <button
              onClick={searchUser}
              disabled={searchLoading || !searchUsername.trim()}
              style={{
                background: 'linear-gradient(90deg, #FFD700 0%, #65a30d 100%)',
                color: 'black',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                fontWeight: 'bold',
                cursor: searchLoading || !searchUsername.trim() ? 'not-allowed' : 'pointer',
                opacity: searchLoading || !searchUsername.trim() ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Search style={{ width: '16px', height: '16px' }} />
              {searchLoading ? 'Searching...' : 'Search'}
            </button>
          </div>

          {searchedUser && (
            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              border: '1px solid ' + (searchedUser.is_active ? 'rgba(251, 191, 36, 0.3)' : 'rgba(255, 255, 255, 0.1)'),
              borderRadius: '8px',
              padding: '20px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: 'white', marginBottom: '8px' }}>
                    @{searchedUser.username}
                  </h3>
                  {searchedUser.is_active ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Crown style={{ width: '16px', height: '16px', color: '#fbbf24' }} />
                      <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>
                        {searchedUser.tier.toUpperCase()} - {searchedUser.billing_period}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: '#9ca3af' }}>No active subscription</span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {!searchedUser.is_active && (
                    <>
                      <button
                        onClick={() => grantPremium(searchedUser.username, 'monthly')}
                        disabled={actionLoading}
                        style={{
                          background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '8px 16px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: actionLoading ? 'not-allowed' : 'pointer',
                          opacity: actionLoading ? 0.5 : 1
                        }}
                      >
                        Grant Monthly
                      </button>
                      <button
                        onClick={() => grantPremium(searchedUser.username, 'annual')}
                        disabled={actionLoading}
                        style={{
                          background: 'linear-gradient(90deg, #8b5cf6 0%, #7c3aed 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '8px 16px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          cursor: actionLoading ? 'not-allowed' : 'pointer',
                          opacity: actionLoading ? 0.5 : 1
                        }}
                      >
                        Grant Annual
                      </button>
                    </>
                  )}
                  {searchedUser.is_active && (
                    <button
                      onClick={() => revokePremium(searchedUser.username)}
                      disabled={actionLoading}
                      style={{
                        background: 'linear-gradient(90deg, #ef4444 0%, #D4A017 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '8px 16px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        cursor: actionLoading ? 'not-allowed' : 'pointer',
                        opacity: actionLoading ? 0.5 : 1
                      }}
                    >
                      Revoke Premium
                    </button>
                  )}
                </div>
              </div>

              {searchedUser.is_active && (
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '14px' }}>
                    <div>
                      <p style={{ color: '#9ca3af', marginBottom: '4px' }}>Start Date</p>
                      <p style={{ color: 'white' }}>{new Date(searchedUser.start_date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p style={{ color: '#9ca3af', marginBottom: '4px' }}>End Date</p>
                      <p style={{ color: 'white' }}>{new Date(searchedUser.end_date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p style={{ color: '#9ca3af', marginBottom: '4px' }}>Auto-Renew</p>
                      <p style={{ color: searchedUser.auto_renew ? '#22c55e' : '#ef4444' }}>
                        {searchedUser.auto_renew ? 'Enabled' : 'Disabled'}
                      </p>
                    </div>
                    {searchedUser.cancelled_at && (
                      <div>
                        <p style={{ color: '#9ca3af', marginBottom: '4px' }}>Cancelled At</p>
                        <p style={{ color: '#ef4444' }}>{new Date(searchedUser.cancelled_at).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Recent Subscriptions */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '12px',
          padding: '24px'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'white', marginBottom: '16px' }}>
            Recent Subscriptions
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <th style={{ textAlign: 'left', padding: '12px', color: '#9ca3af', fontSize: '12px', fontWeight: 600 }}>USER</th>
                  <th style={{ textAlign: 'left', padding: '12px', color: '#9ca3af', fontSize: '12px', fontWeight: 600 }}>TIER</th>
                  <th style={{ textAlign: 'left', padding: '12px', color: '#9ca3af', fontSize: '12px', fontWeight: 600 }}>BILLING</th>
                  <th style={{ textAlign: 'left', padding: '12px', color: '#9ca3af', fontSize: '12px', fontWeight: 600 }}>START DATE</th>
                  <th style={{ textAlign: 'left', padding: '12px', color: '#9ca3af', fontSize: '12px', fontWeight: 600 }}>END DATE</th>
                  <th style={{ textAlign: 'left', padding: '12px', color: '#9ca3af', fontSize: '12px', fontWeight: 600 }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {recentSubscriptions.map((sub, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '12px', color: 'white', fontSize: '14px' }}>@{sub.username}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)',
                        color: 'black',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {sub.tier.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: '#9ca3af', fontSize: '14px' }}>{sub.billing_period}</td>
                    <td style={{ padding: '12px', color: '#9ca3af', fontSize: '14px' }}>
                      {new Date(sub.start_date).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px', color: '#9ca3af', fontSize: '14px' }}>
                      {new Date(sub.end_date).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {sub.is_active ? (
                          <>
                            <Check style={{ width: '14px', height: '14px', color: '#22c55e' }} />
                            <span style={{ color: '#22c55e', fontSize: '12px', fontWeight: 600 }}>Active</span>
                          </>
                        ) : (
                          <>
                            <X style={{ width: '14px', height: '14px', color: '#ef4444' }} />
                            <span style={{ color: '#ef4444', fontSize: '12px', fontWeight: 600 }}>Expired</span>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
