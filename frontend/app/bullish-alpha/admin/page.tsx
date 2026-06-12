'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import axios from 'axios';
import {
  DollarSign, TrendingUp, FileText, MessageCircle, Settings,
  BarChart3, Activity, Zap, Crown, Shield, Database, Globe,
  Users, PieChart, Wallet, ArrowRightLeft, Coins, LogOut, Target
} from 'lucide-react';



interface QuickStats {
  total_creators: number;
  total_balance: number;
  total_earned: number;
}

export default function AdminHQHub() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [stats, setStats] = useState<QuickStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showToast, setShowToast] = useState(false);
  const [registrationMode, setRegistrationMode] = useState<'referral_only' | 'open_registration'>('referral_only');
  const [loadingMode, setLoadingMode] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      router.push('/news');
      return;
    }
    fetchQuickStats();
    fetchRegistrationMode();
  }, [user, authLoading, router]);

  const fetchQuickStats = async () => {
    try {
      const response = await axios.get(
        `${getApiUrl()}/api/inews/admin/financial`,
        { withCredentials: true }
      );

      if (response.data.success) {
        const data = response.data.financial_overview;
        setStats({
          total_creators: data.total_users || 0,
          total_balance: data.total_current_balances || 0,
          total_earned: data.total_gross_earnings || 0
        });
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRegistrationMode = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/auth/registration-mode`);
      if (response.data.success) {
        setRegistrationMode(response.data.mode);
      }
    } catch (err) {
      console.error('Failed to load registration mode:', err);
    } finally {
      setLoadingMode(false);
    }
  };

  const toggleRegistrationMode = async () => {
    try {
      const newMode = registrationMode === 'referral_only' ? 'open_registration' : 'referral_only';
      
      const response = await axios.post(
        `${getApiUrl()}/api/inews/auth/registration-mode`,
        { mode: newMode },
        { withCredentials: true }
      );

      if (response.data.success) {
        setRegistrationMode(newMode);
      }
    } catch (err) {
      console.error('Failed to toggle registration mode:', err);
    }
  };

  const handleRugged = () => {
    setShowToast(true);
    setTimeout(() => {
      logout();
    }, 1500);
  };

  const adminSections = [
    {
      id: 'analytics',
      title: 'Traffic Analytics',
      description: 'Real-time traffic stats, hot pages, live visitors & charts',
      icon: <Activity size={32} />,
      color: '#10b981',
      gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      path: '/news/admin/analytics',
      stats: 'Live traffic'
    },
    {
      id: 'guardians',
      title: 'Guardian Command Center',
      description: '20 AI-powered premium users bootstrapping platform activity',
      icon: <Users size={32} />,
      color: '#a855f7',
      gradient: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
      path: '/news/admin/guardians',
      stats: '🤖 AI Guardians'
    },
    {
      id: 'financials',
      title: 'Financial Analytics',
      description: 'Platform revenue, creator earnings, transaction history',
      icon: <BarChart3 size={32} />,
      color: '#FFD700',
      gradient: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
      path: '/news/admin/financial',
      stats: stats ? `$${stats.total_earned.toFixed(2)} earned` : 'Loading...'
    },
    {
      id: 'settings',
      title: 'Financial Settings',
      description: 'Configure creator economy rates, withdrawal limits, platform fees',
      icon: <Settings size={32} />,
      color: '#22c55e',
      gradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
      path: '/news/admin/financial-settings',
      stats: 'Economy control'
    },
    {
      id: 'transactions',
      title: 'Transaction Ledger',
      description: 'Complete atomic transaction history with search & filters',
      icon: <ArrowRightLeft size={32} />,
      color: '#10b981',
      gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      path: '/news/admin/transactions',
      stats: 'Atomic ledger'
    },
    {
      id: 'advertising-manager',
      title: 'Advertising Manager',
      description: 'Create campaigns, manage ads, pause/unpause promotions',
      icon: <Target size={32} />,
      color: '#f97316',
      gradient: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      path: '/news/admin/advertising',
      stats: 'Campaign control'
    },
    {
      id: 'advertising',
      title: 'Advertising Analytics',
      description: 'Campaign performance, impressions, clicks, revenue tracking',
      icon: <PieChart size={32} />,
      color: '#f59e0b',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      path: '/news/admin/advertising/analytics',
      stats: 'Ad platform'
    },
    {
      id: 'blog',
      title: 'Blog Management',
      description: 'Moderate content, manage posts, AI content generation',
      icon: <FileText size={32} />,
      color: '#14b8a6',
      gradient: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
      path: '/news/admin/blog',
      stats: 'Content control'
    },
    {
      id: 'comments',
      title: 'Comment Moderation',
      description: 'Review flagged comments, manage community interactions',
      icon: <MessageCircle size={32} />,
      color: '#06b6d4',
      gradient: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
      path: '/news/admin/comments',
      stats: 'Community mod'
    },
    {
      id: 'exchanges',
      title: 'Exchange Monitor',
      description: 'Live market data aggregation from 65+ exchanges',
      icon: <Globe size={32} />,
      color: '#0ea5e9',
      gradient: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
      path: '/news/admin/exchanges',
      stats: '65+ exchanges'
    }
  ];

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'radial-gradient(ellipse at top, #18181b 0%, #000 50%, #18181b 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'repeating-linear-gradient(90deg, transparent 0px, transparent 40px, rgba(132, 204, 22, 0.03) 40px, rgba(132, 204, 22, 0.03) 80px)',
          animation: 'slideRight 20s linear infinite'
        }}></div>
        
        <div style={{ position: 'relative', zIndex: 10 }}>
          <div style={{
            width: '100px',
            height: '100px',
            position: 'relative'
          }}>
            <div style={{
              position: 'absolute',
              inset: 0,
              border: '5px solid transparent',
              borderTopColor: '#FFD700',
              borderRightColor: '#FFD700',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              boxShadow: '0 0 40px rgba(132, 204, 22, 0.5)'
            }}></div>
            <div style={{
              position: 'absolute',
              inset: '10px',
              border: '4px solid transparent',
              borderBottomColor: '#22c55e',
              borderLeftColor: '#22c55e',
              borderRadius: '50%',
              animation: 'spinReverse 1.5s linear infinite',
              boxShadow: '0 0 30px rgba(34, 197, 94, 0.5)'
            }}></div>
          </div>
        </div>
        
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes spinReverse { to { transform: rotate(-360deg); } }
          @keyframes slideRight { to { transform: translateX(80px); } }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #18181b 0%, #000 50%, #18181b 100%)',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* EPIC Background Effects */}
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'repeating-linear-gradient(90deg, transparent 0px, transparent 40px, rgba(132, 204, 22, 0.02) 40px, rgba(132, 204, 22, 0.02) 80px)',
        animation: 'slideRight 20s linear infinite',
        pointerEvents: 'none',
        zIndex: 0
      }}></div>

      {/* Floating gradient orbs */}
      <div style={{
        position: 'fixed',
        top: '5%',
        left: '10%',
        width: '600px',
        height: '600px',
        background: 'radial-gradient(circle, rgba(132, 204, 22, 0.15) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(100px)',
        animation: 'float 10s ease-in-out infinite',
        pointerEvents: 'none',
        zIndex: 0
      }}></div>
      
      <div style={{
        position: 'fixed',
        bottom: '5%',
        right: '10%',
        width: '700px',
        height: '700px',
        background: 'radial-gradient(circle, rgba(34, 197, 94, 0.12) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(110px)',
        animation: 'float 12s ease-in-out infinite reverse',
        pointerEvents: 'none',
        zIndex: 0
      }}></div>

      {/* MOBILE: Scroll to Guardian hint */}
      <div style={{
        position: 'fixed',
        top: '100px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 100,
        background: 'linear-gradient(135deg, #a855f7, #9333ea)',
        padding: '0.75rem 1.5rem',
        borderRadius: '12px',
        boxShadow: '0 8px 30px rgba(168, 85, 247, 0.6)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: '#fff',
        fontWeight: '600',
        fontSize: '0.9rem',
        cursor: 'pointer',
        animation: 'bounce 2s infinite'
      }}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <Users size={20} />
        <span>Guardian Command Center ↑</span>
      </div>

      {/* Toast Notification */}
      {showToast && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          background: 'linear-gradient(135deg, #ef4444, #D4A017)',
          padding: '2rem 3rem',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(239, 68, 68, 0.8)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          color: '#fff',
          fontSize: '2rem',
          fontWeight: 'bold',
          animation: 'toastPopIn 0.3s ease-out'
        }}>
          <span>Rugged 🥂</span>
        </div>
      )}

      {/* Rugged Button - Top Right */}
      <button
        onClick={handleRugged}
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 200,
          width: '56px',
          height: '56px',
          background: 'linear-gradient(135deg, #ef4444, #D4A017)',
          border: '2px solid #ff0000',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          boxShadow: '0 8px 30px rgba(239, 68, 68, 0.6)'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)';
          e.currentTarget.style.boxShadow = '0 12px 40px rgba(239, 68, 68, 0.8)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
          e.currentTarget.style.boxShadow = '0 8px 30px rgba(239, 68, 68, 0.6)';
        }}
      >
        <LogOut size={28} style={{ color: '#fff' }} />
      </button>

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1600px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '3rem' }}>
          <button
            onClick={() => router.push('/news/dashboard')}
            style={{
              background: 'rgba(132, 204, 22, 0.05)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              color: '#FFD700',
              padding: '0.75rem 1.5rem',
              borderRadius: '12px',
              cursor: 'pointer',
              marginBottom: '2rem',
              fontSize: '15px',
              fontWeight: '600',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 20px rgba(132, 204, 22, 0.1)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.15)';
              e.currentTarget.style.transform = 'translateX(-4px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.05)';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            ← Back to Dashboard
          </button>

          <div style={{
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
            border: '2px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '24px',
            padding: '3rem',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 8px 40px rgba(132, 204, 22, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Animated top border */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '3px',
              background: 'linear-gradient(90deg, transparent, #FFD700, #22c55e, transparent)',
              animation: 'slideRight 3s linear infinite'
            }}></div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
              <div style={{
                width: '80px',
                height: '80px',
                background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                borderRadius: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 10px 40px rgba(132, 204, 22, 0.5)',
                animation: 'pulse 2s ease-in-out infinite',
                position: 'relative'
              }}>
                <Shield size={44} style={{ color: '#000' }} />
                <div style={{
                  position: 'absolute',
                  inset: '-4px',
                  border: '2px solid rgba(132, 204, 22, 0.3)',
                  borderRadius: '22px',
                  animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite'
                }}></div>
              </div>
              
              <div>
                <h1 style={{
                  fontSize: '3.5rem',
                  fontWeight: '900',
                  background: 'linear-gradient(to right, #FFD700, #22c55e, #FFD700)',
                  backgroundSize: '200% auto',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  animation: 'shimmer 3s linear infinite',
                  letterSpacing: '-0.02em',
                  marginBottom: '0.5rem'
                }}>
                  ADMIN CONTROL CENTER
                </h1>
                <p style={{
                  color: '#9ca3af',
                  fontSize: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  <Zap size={20} style={{ color: '#FFD700' }} />
                  Platform-wide management & analytics HQ
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            {stats && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1.5rem',
                marginTop: '2rem'
              }}>
                <QuickStatCard
                  icon={<Users size={24} />}
                  label="Total Creators"
                  value={stats.total_creators.toString()}
                  color="#FFD700"
                />
                <QuickStatCard
                  icon={<Wallet size={24} />}
                  label="Current Balances"
                  value={`$${stats.total_balance.toFixed(2)}`}
                  color="#22c55e"
                />
                <QuickStatCard
                  icon={<TrendingUp size={24} />}
                  label="Total Earned"
                  value={`$${stats.total_earned.toFixed(2)}`}
                  color="#10b981"
                />
                <QuickStatCard
                  icon={<Activity size={24} />}
                  label="Platform Status"
                  value="LIVE"
                  color="#14b8a6"
                />
              </div>
            )}
          </div>
        </div>

        {/* Registration Mode Toggle */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(147, 51, 234, 0.05) 100%)',
          border: '2px solid rgba(168, 85, 247, 0.3)',
          borderRadius: '24px',
          padding: '2rem',
          marginBottom: '3rem',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 8px 40px rgba(168, 85, 247, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: 'linear-gradient(90deg, transparent, #a855f7, #9333ea, transparent)',
            animation: 'slideRight 3s linear infinite'
          }}></div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ flex: 1, minWidth: '250px' }}>
              <h3 style={{ 
                fontSize: '1.75rem', 
                fontWeight: 'bold', 
                color: '#fff', 
                marginBottom: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <Users size={28} style={{ color: '#a855f7' }} />
                Registration Mode
              </h3>
              <p style={{ color: '#9ca3af', fontSize: '0.95rem', lineHeight: '1.5' }}>
                {registrationMode === 'referral_only' 
                  ? '🔒 Invite-only: New users need a referral code to register'
                  : '🌍 Open: Anyone can register without a referral code'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ 
                  color: '#fff', 
                  fontSize: '1.1rem', 
                  fontWeight: '600',
                  marginBottom: '0.25rem'
                }}>
                  {registrationMode === 'referral_only' ? 'Referral Only' : 'Open Registration'}
                </div>
                <div style={{ 
                  color: '#9ca3af', 
                  fontSize: '0.85rem'
                }}>
                  {registrationMode === 'referral_only' ? 'Stage 1: Controlled Growth' : 'Stage 2: Public Access'}
                </div>
              </div>

              {/* iOS-style Toggle Switch */}
              <button
                onClick={toggleRegistrationMode}
                disabled={loadingMode}
                style={{
                  position: 'relative',
                  width: '68px',
                  height: '36px',
                  background: registrationMode === 'referral_only' 
                    ? 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)'
                    : 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                  borderRadius: '18px',
                  border: 'none',
                  cursor: loadingMode ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: registrationMode === 'referral_only'
                    ? '0 4px 12px rgba(107, 114, 128, 0.3), inset 0 2px 4px rgba(0, 0, 0, 0.2)'
                    : '0 4px 20px rgba(168, 85, 247, 0.6), inset 0 2px 4px rgba(0, 0, 0, 0.2)',
                  opacity: loadingMode ? 0.6 : 1
                }}
                onMouseEnter={(e) => {
                  if (!loadingMode) {
                    e.currentTarget.style.transform = 'scale(1.05)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                {/* Toggle Knob */}
                <div style={{
                  position: 'absolute',
                  top: '3px',
                  left: registrationMode === 'referral_only' ? '3px' : 'calc(100% - 30px - 3px)',
                  width: '30px',
                  height: '30px',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)',
                  borderRadius: '50%',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {registrationMode === 'referral_only' ? (
                    <span style={{ fontSize: '14px' }}>🔒</span>
                  ) : (
                    <span style={{ fontSize: '14px' }}>🌍</span>
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Admin Sections Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem',
          padding: '0 0.5rem'
        }}>
          {adminSections.map((section, index) => (
            <AdminCard
              key={section.id}
              {...section}
              onClick={() => router.push(section.path)}
              delay={index * 0.1}
            />
          ))}
        </div>

        {/* Footer Info */}
        <div style={{
          marginTop: '3rem',
          textAlign: 'center',
          color: '#6b7280',
          fontSize: '0.95rem'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(132, 204, 22, 0.05)',
            border: '1px solid rgba(132, 204, 22, 0.2)',
            padding: '1rem 2rem',
            borderRadius: '12px'
          }}>
            <Crown size={18} style={{ color: '#FFD700' }} />
            <span>Super Admin Access</span>
            <span style={{ color: '#FFD700' }}>•</span>
            <span>Logged in as {user?.username}</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes spinReverse { to { transform: rotate(-360deg); } }
        @keyframes slideRight { to { transform: translateX(80px); } }
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-30px) translateX(30px); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @keyframes shimmer {
          to { background-position: 200% center; }
        }
        @keyframes ping {
          75%, 100% {
            transform: scale(1.1);
            opacity: 0;
          }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(-10px); }
        }
        @keyframes toastPopIn {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.5);
          }
          100% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }
      `}</style>
    </div>
  );
}

// Quick Stat Card Component
function QuickStatCard({ icon, label, value, color }: any) {
  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.3)',
      border: `1px solid ${color}30`,
      borderRadius: '16px',
      padding: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      transition: 'all 0.3s ease'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-4px)';
      e.currentTarget.style.boxShadow = `0 8px 30px ${color}40`;
      e.currentTarget.style.borderColor = `${color}60`;
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'translateY(0)';
      e.currentTarget.style.boxShadow = 'none';
      e.currentTarget.style.borderColor = `${color}30`;
    }}>
      <div style={{
        width: '50px',
        height: '50px',
        background: `${color}20`,
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color
      }}>
        {icon}
      </div>
      <div>
        <div style={{ color: '#9ca3af', fontSize: '0.85rem' }}>{label}</div>
        <div style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 'bold' }}>{value}</div>
      </div>
    </div>
  );
}

// Admin Card Component
function AdminCard({ title, description, icon, color, gradient, stats, onClick, delay }: any) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: 'rgba(24, 24, 27, 0.6)',
        border: `2px solid ${hovered ? `${color}60` : 'rgba(132, 204, 22, 0.2)'}`,
        borderRadius: '20px',
        padding: '2rem',
        cursor: 'pointer',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        backdropFilter: 'blur(20px)',
        boxShadow: hovered 
          ? `0 12px 50px ${color}40, inset 0 1px 0 rgba(255, 255, 255, 0.1)`
          : '0 4px 20px rgba(0, 0, 0, 0.3)',
        transform: hovered ? 'translateY(-8px) scale(1.02)' : 'translateY(0) scale(1)',
        animation: `slideIn 0.5s ease-out ${delay}s both`,
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Hover glow effect */}
      {hovered && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: gradient,
          animation: 'slideRight 1.5s linear infinite'
        }}></div>
      )}

      {/* Icon */}
      <div style={{
        width: '80px',
        height: '80px',
        background: hovered ? gradient : `${color}15`,
        borderRadius: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '1.5rem',
        transition: 'all 0.4s ease',
        boxShadow: hovered ? `0 10px 40px ${color}50` : 'none',
        color: hovered ? '#000' : color,
        transform: hovered ? 'scale(1.1) rotate(5deg)' : 'scale(1) rotate(0deg)'
      }}>
        {icon}
      </div>

      {/* Content */}
      <h3 style={{
        fontSize: '1.5rem',
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: '0.75rem',
        letterSpacing: '-0.01em'
      }}>
        {title}
      </h3>

      <p style={{
        color: '#9ca3af',
        fontSize: '0.95rem',
        lineHeight: '1.6',
        marginBottom: '1.25rem'
      }}>
        {description}
      </p>

      {/* Stats badge */}
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        background: `${color}15`,
        border: `1px solid ${color}30`,
        padding: '0.5rem 1rem',
        borderRadius: '8px',
        fontSize: '0.85rem',
        color,
        fontWeight: '600'
      }}>
        <Zap size={14} />
        {stats}
      </div>

      {/* Arrow indicator */}
      <div style={{
        position: 'absolute',
        bottom: '2rem',
        right: '2rem',
        width: '40px',
        height: '40px',
        background: hovered ? gradient : 'rgba(132, 204, 22, 0.1)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all 0.4s ease',
        transform: hovered ? 'translateX(4px)' : 'translateX(0)'
      }}>
        <span style={{
          fontSize: '1.5rem',
          color: hovered ? '#000' : '#FFD700',
          fontWeight: 'bold'
        }}>→</span>
      </div>
    </div>
  );
}
