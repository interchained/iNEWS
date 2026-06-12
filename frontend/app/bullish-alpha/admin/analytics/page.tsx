'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import axios from 'axios';
import {
  Activity, Eye, TrendingUp, Users, Globe, BarChart3,
  Clock, Zap, RefreshCw
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';



interface AnalyticsSummary {
  total_views: number;
  total_pages: number;
  views_today: number;
  live_users: number;
  hot_pages: { page: string; views: number }[];
}

interface LiveTraffic {
  total_live: number;
  pages: {
    page: string;
    count: number;
    visitors: {
      username: string;
      ip: string;
      timestamp: string;
      user_agent: string;
    }[];
  }[];
}

interface TimelineData {
  date: string;
  total_views: number;
  unique_pages: number;
  top_page: string | null;
}

interface HourlyData {
  hour: string;
  total_views: number;
}

export default function AnalyticsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [liveTraffic, setLiveTraffic] = useState<LiveTraffic | null>(null);
  const [timeline, setTimeline] = useState<TimelineData[]>([]);
  const [hourly, setHourly] = useState<HourlyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      router.push('/news');
      return;
    }
    fetchAllData();
  }, [user, authLoading, router]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchAllData(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const fetchAllData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      const [summaryRes, liveRes, timelineRes, hourlyRes] = await Promise.all([
        axios.get(`${getApiUrl()}/api/inews/analytics/summary`, { withCredentials: true }),
        axios.get(`${getApiUrl()}/api/inews/analytics/live-traffic`, { withCredentials: true }),
        axios.get(`${getApiUrl()}/api/inews/analytics/timeline?days=7`, { withCredentials: true }),
        axios.get(`${getApiUrl()}/api/inews/analytics/hourly?hours=24`, { withCredentials: true })
      ]);

      setSummary(summaryRes.data);
      setLiveTraffic(liveRes.data);
      setTimeline(timelineRes.data.timeline || []);
      setHourly(hourlyRes.data.hourly || []);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0D0D0D',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#10b981'
      }}>
        <Activity size={48} className="animate-pulse" />
      </div>
    );
  }

  const COLORS = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444'];

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0D0D0D',
      padding: '24px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '700',
            color: 'white',
            marginBottom: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <Activity size={36} style={{ color: '#10b981' }} />
            Analytics Dashboard
          </h1>
          <p style={{ color: '#8A8A8A', fontSize: '15px' }}>
            Real-time traffic analytics & page insights
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            style={{
              padding: '10px 20px',
              background: autoRefresh ? '#10b981' : '#1A1A1A',
              border: `2px solid ${autoRefresh ? '#10b981' : '#333'}`,
              borderRadius: '8px',
              color: autoRefresh ? 'black' : 'white',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <RefreshCw size={16} className={autoRefresh ? 'animate-spin' : ''} />
            Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
          </button>

          <button
            onClick={() => fetchAllData()}
            style={{
              padding: '10px 20px',
              background: '#1A1A1A',
              border: '2px solid #10b981',
              borderRadius: '8px',
              color: '#10b981',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Refresh Now
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px',
          marginBottom: '32px'
        }}>
          <StatCard
            icon={<Eye size={24} />}
            label="Total Views"
            value={summary?.total_views?.toLocaleString() || '0'}
            color="#10b981"
          />
          <StatCard
            icon={<Globe size={24} />}
            label="Total Pages"
            value={summary?.total_pages?.toLocaleString() || '0'}
            color="#06b6d4"
          />
          <StatCard
            icon={<TrendingUp size={24} />}
            label="Views Today"
            value={summary?.views_today?.toLocaleString() || '0'}
            color="#8b5cf6"
          />
          <StatCard
            icon={<Users size={24} />}
            label="Live Now"
            value={liveTraffic?.total_live?.toLocaleString() || '0'}
            color="#f59e0b"
            pulse={true}
          />
        </div>

        {/* Charts Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
          gap: '24px',
          marginBottom: '32px'
        }}>
          {/* 7-Day Traffic Timeline */}
          <ChartCard title="7-Day Traffic Timeline" icon={<BarChart3 />}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={timeline}>
                <defs>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" />
                <XAxis
                  dataKey="date"
                  stroke="#8A8A8A"
                  style={{ fontSize: '12px' }}
                />
                <YAxis stroke="#8A8A8A" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    background: '#1A1A1A',
                    border: '1px solid #333',
                    borderRadius: '8px',
                    color: 'white'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total_views"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#colorViews)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* 24-Hour Traffic */}
          <ChartCard title="24-Hour Traffic" icon={<Clock />}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" />
                <XAxis
                  dataKey="hour"
                  stroke="#8A8A8A"
                  style={{ fontSize: '10px' }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis stroke="#8A8A8A" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    background: '#1A1A1A',
                    border: '1px solid #333',
                    borderRadius: '8px',
                    color: 'white'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="total_views"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  dot={{ fill: '#06b6d4', r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Hot Pages & Live Traffic */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
          gap: '24px'
        }}>
          {/* Hot Pages */}
          <div style={{
            background: '#1A1A1A',
            border: '1px solid #2A2A2A',
            borderRadius: '12px',
            padding: '24px'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              color: 'white',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <TrendingUp size={20} style={{ color: '#10b981' }} />
              Hot Pages
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {summary?.hot_pages?.slice(0, 10).map((page, idx) => (
                <div
                  key={page.page}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px',
                    background: '#0D0D0D',
                    borderRadius: '8px',
                    border: `1px solid ${idx === 0 ? '#10b981' : '#2A2A2A'}`
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                    <div style={{
                      minWidth: '24px',
                      height: '24px',
                      borderRadius: '4px',
                      background: idx < 3 ? '#10b981' : '#2A2A2A',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: '700',
                      color: idx < 3 ? 'black' : 'white'
                    }}>
                      {idx + 1}
                    </div>
                    <span style={{
                      color: 'white',
                      fontSize: '14px',
                      fontFamily: 'monospace',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {page.page}
                    </span>
                  </div>
                  <span style={{
                    color: '#10b981',
                    fontSize: '16px',
                    fontWeight: '700',
                    marginLeft: '12px'
                  }}>
                    {page.views.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Traffic */}
          <div style={{
            background: '#1A1A1A',
            border: '1px solid #2A2A2A',
            borderRadius: '12px',
            padding: '24px'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              color: 'white',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Zap size={20} style={{ color: '#f59e0b' }} />
              Live Traffic (Last 5 min)
            </h3>
            {liveTraffic && liveTraffic.pages.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {liveTraffic.pages.slice(0, 10).map((page) => (
                  <div
                    key={page.page}
                    style={{
                      padding: '12px',
                      background: '#0D0D0D',
                      borderRadius: '8px',
                      border: '1px solid #f59e0b'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: '8px'
                    }}>
                      <span style={{
                        color: 'white',
                        fontSize: '14px',
                        fontFamily: 'monospace'
                      }}>
                        {page.page}
                      </span>
                      <span style={{
                        color: '#f59e0b',
                        fontSize: '14px',
                        fontWeight: '700'
                      }}>
                        {page.count} user{page.count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#8A8A8A' }}>
                      {page.visitors.map((v, idx) => v.username).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '40px',
                color: '#8A8A8A'
              }}>
                No live traffic at the moment
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, color, pulse = false }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  pulse?: boolean;
}) {
  return (
    <div style={{
      background: '#1A1A1A',
      border: `2px solid ${color}`,
      borderRadius: '12px',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {pulse && (
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '8px',
          height: '8px',
          background: color,
          borderRadius: '50%',
          margin: '12px',
          animation: 'pulse 2s infinite'
        }} />
      )}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '12px'
      }}>
        <div style={{ color }}>{icon}</div>
        <div style={{ color: '#8A8A8A', fontSize: '14px', fontWeight: '600' }}>
          {label}
        </div>
      </div>
      <div style={{
        fontSize: '32px',
        fontWeight: '700',
        color: 'white',
        letterSpacing: '-0.5px'
      }}>
        {value}
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}

// Chart Card Component
function ChartCard({ title, icon, children }: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      background: '#1A1A1A',
      border: '1px solid #2A2A2A',
      borderRadius: '12px',
      padding: '24px'
    }}>
      <h3 style={{
        fontSize: '18px',
        fontWeight: '600',
        color: 'white',
        marginBottom: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        <span style={{ color: '#10b981' }}>{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}
