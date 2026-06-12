'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import axios from 'axios';
import {
  Bot, Zap, Users, DollarSign, FileText, Play, Plus, Wallet,
  Trash2, Shield, Sparkles, TrendingUp, Activity, Crown
} from 'lucide-react';



interface GuardianBalance {
  username: string;
  balance: number;
  total_earned: number;
  total_sent: number;
}

interface GuardianStatus {
  guardians: {
    total_count: number;
    expected_count: number;
    all_created: boolean;
    premium_count: number;
  };
  financials: {
    total_balance: number;
    average_balance: number;
    guardian_balances: GuardianBalance[];
  };
  activity: {
    total_posts: number;
    average_posts: number;
  };
}

const GUARDIAN_NAMES = [
  'guardian1', 'guardian2', 'guardian3', 'guardian4', 'guardian5',
  'guardian6', 'guardian7', 'guardian8', 'guardian9', 'guardian10',
  'satoshi', 'vitalik', 'nakamoto', 'hodler', 'degen',
  'whale', 'moonboy', 'cryptopunk', 'bitcoiner', 'etherean'
];

const GUARDIAN_AVATARS: Record<string, string> = {
  'guardian1': '🤖', 'guardian2': '🦾', 'guardian3': '🧠', 'guardian4': '⚡', 'guardian5': '🔮',
  'guardian6': '🎯', 'guardian7': '🚀', 'guardian8': '💎', 'guardian9': '🌟', 'guardian10': '🔥',
  'satoshi': '₿', 'vitalik': 'Ξ', 'nakamoto': '🏛️', 'hodler': '💪', 'degen': '🎰',
  'whale': '🐋', 'moonboy': '🌙', 'cryptopunk': '😎', 'bitcoiner': '🟠', 'etherean': '⬢'
};

export default function GuardianCommandCenter() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<GuardianStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [operating, setOperating] = useState(false);
  const [operationLogs, setOperationLogs] = useState<string>('');
  const [selectedGuardian, setSelectedGuardian] = useState<GuardianBalance | null>(null);
  const [fundAmount, setFundAmount] = useState('10');
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1920);

  // Handle window resize for responsive design
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    // Set initial width on mount
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      router.push('/news');
      return;
    }
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, [user, authLoading, router]);

  const fetchStatus = async () => {
    try {
      const response = await axios.get(
        `${getApiUrl()}/api/inews/admin/guardians/status`,
        { withCredentials: true }
      );

      if (response.data.success) {
        setStatus(response.data);
      }
    } catch (err: any) {
      if (err?.response?.status !== 401) {
        console.error('Failed to load Guardian status:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    setOperating(true);
    setOperationLogs('🚀 Initiating Guardian creation sequence...\n\n');
    
    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/guardians/create`,
        {},
        { withCredentials: true }
      );

      setOperationLogs(prev => prev + response.data.output + '\n' + (response.data.errors || ''));
      
      if (response.data.success) {
        setOperationLogs(prev => prev + '\n\n✅ ALL GUARDIANS CREATED SUCCESSFULLY!\n');
        await fetchStatus();
      } else {
        setOperationLogs(prev => prev + '\n\n❌ Guardian creation failed. Check logs above.\n');
      }
    } catch (err: any) {
      setOperationLogs(prev => prev + `\n\n❌ ERROR: ${err.response?.data?.detail || err.message}\n`);
    } finally {
      setOperating(false);
    }
  };

  const handleRun = async () => {
    setOperating(true);
    setOperationLogs('🎬 Starting Guardian AI simulation...\n\n');
    
    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/guardians/run`,
        {},
        { withCredentials: true }
      );

      setOperationLogs(prev => prev + response.data.output + '\n' + (response.data.errors || ''));
      
      if (response.data.success) {
        setOperationLogs(prev => prev + '\n\n🚀 GUARDIAN SIMULATION COMPLETED!\n');
        await fetchStatus();
      } else {
        setOperationLogs(prev => prev + '\n\n❌ Simulation failed. Check logs above.\n');
      }
    } catch (err: any) {
      setOperationLogs(prev => prev + `\n\n❌ ERROR: ${err.response?.data?.detail || err.message}\n`);
    } finally {
      setOperating(false);
    }
  };

  const handleFund = async () => {
    setOperating(true);
    setOperationLogs(`💰 Funding all Guardians with $${fundAmount} each...\n\n`);
    
    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/admin/guardians/fund`,
        { amount: parseFloat(fundAmount) },
        { withCredentials: true }
      );

      if (response.data.success) {
        setOperationLogs(prev => prev + `✅ ${response.data.message}\n\n`);
        setOperationLogs(prev => prev + `Total distributed: $${response.data.total_amount_distributed}\n`);
        setOperationLogs(prev => prev + `Guardians funded: ${response.data.guardians_funded}\n`);
        await fetchStatus();
      }
    } catch (err: any) {
      setOperationLogs(prev => prev + `\n❌ ERROR: ${err.response?.data?.detail || err.message}\n`);
    } finally {
      setOperating(false);
    }
  };

  const handleReset = async () => {
    if (!confirm('⚠️ DANGER: This will DELETE all 20 Guardians and their data. Continue?')) {
      return;
    }
    
    setOperating(true);
    setOperationLogs('🗑️ Resetting all Guardians...\n\n');
    
    try {
      const response = await axios.delete(
        `${getApiUrl()}/api/inews/admin/guardians/reset`,
        { withCredentials: true }
      );

      if (response.data.success) {
        setOperationLogs(prev => prev + `✅ ${response.data.message}\n\n`);
        setOperationLogs(prev => prev + `Deleted: ${response.data.deleted_count} Guardians\n`);
        await fetchStatus();
      }
    } catch (err: any) {
      setOperationLogs(prev => prev + `\n❌ ERROR: ${err.response?.data?.detail || err.message}\n`);
    } finally {
      setOperating(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'radial-gradient(ellipse at top, #18181b 0%, #000 50%, #18181b 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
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
        </div>
        
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #18181b 0%, #000 50%, #18181b 100%)',
      padding: 'clamp(1rem, 4vw, 2rem)',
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

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: '1800px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <button
            onClick={() => router.push('/news/admin')}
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
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.05)';
            }}
          >
            ← Back to Admin Hub
          </button>

          <div style={{
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
            border: '2px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '24px',
            padding: 'clamp(1.5rem, 5vw, 3rem)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 8px 40px rgba(132, 204, 22, 0.2)',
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(1rem, 3vw, 1.5rem)', marginBottom: 'clamp(1rem, 4vw, 2rem)', flexWrap: 'wrap' }}>
              <div style={{
                width: 'clamp(60px, 15vw, 80px)',
                height: 'clamp(60px, 15vw, 80px)',
                background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                borderRadius: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 10px 40px rgba(132, 204, 22, 0.5)',
                animation: 'pulse 2s ease-in-out infinite',
                position: 'relative',
                flexShrink: 0
              }}>
                <Bot size={windowWidth < 640 ? 32 : 44} style={{ color: '#000' }} />
                <div style={{
                  position: 'absolute',
                  inset: '-4px',
                  border: '2px solid rgba(132, 204, 22, 0.3)',
                  borderRadius: '22px',
                  animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite'
                }}></div>
              </div>
              
              <div style={{ flex: '1', minWidth: '200px' }}>
                <h1 style={{
                  fontSize: 'clamp(1.5rem, 6vw, 3.5rem)',
                  fontWeight: '900',
                  background: 'linear-gradient(to right, #FFD700, #22c55e, #FFD700)',
                  backgroundSize: '200% auto',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  animation: 'shimmer 3s linear infinite',
                  letterSpacing: '-0.02em',
                  marginBottom: '0.5rem',
                  lineHeight: '1.1'
                }}>
                  GUARDIAN COMMAND CENTER
                </h1>
                <p style={{
                  color: '#9ca3af',
                  fontSize: 'clamp(0.875rem, 2.5vw, 1.25rem)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap'
                }}>
                  <Sparkles size={windowWidth < 640 ? 16 : 20} style={{ color: '#FFD700' }} />
                  <span>20 AI-Powered Premium Users • Bootstrapping Platform Activity</span>
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            {status && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1.5rem',
                marginTop: '2rem'
              }}>
                <QuickStatCard
                  icon={<Users size={24} />}
                  label="Guardians Active"
                  value={`${status.guardians.total_count} / 20`}
                  color={status.guardians.all_created ? '#22c55e' : '#f59e0b'}
                  pulse={!status.guardians.all_created}
                />
                <QuickStatCard
                  icon={<DollarSign size={24} />}
                  label="Total Balance"
                  value={`$${status.financials.total_balance.toFixed(2)}`}
                  color="#FFD700"
                />
                <QuickStatCard
                  icon={<FileText size={24} />}
                  label="Posts Created"
                  value={status.activity.total_posts.toString()}
                  color="#10b981"
                />
                <QuickStatCard
                  icon={<Crown size={24} />}
                  label="Premium Status"
                  value={`${status.guardians.premium_count} Active`}
                  color="#a855f7"
                />
              </div>
            )}
          </div>
        </div>

        {/* Main Grid */}
        <div className="guardian-main-grid" style={{
          display: 'grid',
          gridTemplateColumns: windowWidth < 1024 ? '1fr' : '2fr 1fr',
          gap: 'clamp(1rem, 3vw, 2rem)',
          marginBottom: 'clamp(1rem, 3vw, 2rem)'
        }}>
          
          {/* Guardian Avatar Grid */}
          <div style={{
            background: 'rgba(24, 24, 27, 0.6)',
            border: '2px solid rgba(132, 204, 22, 0.2)',
            borderRadius: '20px',
            padding: '2rem',
            backdropFilter: 'blur(20px)'
          }}>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              color: '#fff',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <Bot size={24} style={{ color: '#FFD700' }} />
              Guardian Network ({status?.guardians.total_count || 0}/20)
            </h2>

            <div className="guardian-avatar-grid" style={{
              display: 'grid',
              gridTemplateColumns: windowWidth < 480 ? 'repeat(2, 1fr)' : windowWidth < 640 ? 'repeat(3, 1fr)' : windowWidth < 1024 ? 'repeat(4, 1fr)' : 'repeat(5, 1fr)',
              gap: 'clamp(0.75rem, 2vw, 1rem)'
            }}>
              {GUARDIAN_NAMES.map((name, index) => {
                const guardianData = status?.financials.guardian_balances.find(g => g.username === name);
                const isActive = !!guardianData;
                
                return (
                  <GuardianAvatar
                    key={name}
                    name={name}
                    emoji={GUARDIAN_AVATARS[name]}
                    isActive={isActive}
                    balance={guardianData?.balance || 0}
                    onClick={() => guardianData && setSelectedGuardian(guardianData)}
                    delay={index * 0.05}
                  />
                );
              })}
            </div>
          </div>

          {/* Command Control Panel */}
          <div style={{
            background: 'rgba(24, 24, 27, 0.6)',
            border: '2px solid rgba(132, 204, 22, 0.2)',
            borderRadius: '20px',
            padding: '2rem',
            backdropFilter: 'blur(20px)'
          }}>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              color: '#fff',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <Shield size={24} style={{ color: '#FFD700' }} />
              Command Center
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <CommandButton
                icon={<Plus size={20} />}
                label="Create All Guardians"
                description="Deploy all 20 AI users"
                color="#22c55e"
                onClick={handleCreate}
                disabled={operating || status?.guardians.all_created}
              />

              <CommandButton
                icon={<Play size={20} />}
                label="Run Simulation"
                description="Generate AI content"
                color="#FFD700"
                onClick={handleRun}
                disabled={operating || !status?.guardians.all_created}
              />

              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                borderRadius: '12px',
                padding: '1rem'
              }}>
                <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '0.5rem' }}>
                  Fund Amount per Guardian ($)
                </label>
                <input
                  type="number"
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  min="0"
                  step="0.01"
                  disabled={operating}
                  style={{
                    width: '100%',
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '1px solid rgba(132, 204, 22, 0.3)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    color: '#fff',
                    fontSize: '1rem',
                    marginBottom: '0.75rem'
                  }}
                />
                <CommandButton
                  icon={<Wallet size={20} />}
                  label="Fund Guardians"
                  description={`Add $${fundAmount} to each`}
                  color="#10b981"
                  onClick={handleFund}
                  disabled={operating || !status?.guardians.all_created}
                />
              </div>

              <CommandButton
                icon={<Trash2 size={20} />}
                label="Reset All"
                description="⚠️ Delete all Guardians"
                color="#ef4444"
                onClick={handleReset}
                disabled={operating || status?.guardians.total_count === 0}
              />
            </div>
          </div>
        </div>

        {/* Terminal Logs */}
        <div style={{
          background: 'rgba(0, 0, 0, 0.8)',
          border: '2px solid rgba(132, 204, 22, 0.3)',
          borderRadius: '20px',
          padding: '2rem',
          backdropFilter: 'blur(20px)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {operating && (
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '3px',
              background: 'linear-gradient(90deg, transparent, #FFD700, #22c55e, transparent)',
              animation: 'slideRight 1.5s linear infinite'
            }}></div>
          )}

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            <Activity size={20} style={{ color: '#FFD700' }} />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#fff' }}>
              Operation Logs
            </h3>
            {operating && (
              <div style={{
                width: '12px',
                height: '12px',
                background: '#22c55e',
                borderRadius: '50%',
                animation: 'pulse 1s ease-in-out infinite',
                boxShadow: '0 0 20px #22c55e'
              }}></div>
            )}
          </div>

          <pre style={{
            fontFamily: 'monospace',
            fontSize: '0.9rem',
            color: '#FFD700',
            whiteSpace: 'pre-wrap',
            wordWrap: 'break-word',
            maxHeight: '400px',
            overflowY: 'auto',
            background: 'rgba(0, 0, 0, 0.5)',
            padding: '1.5rem',
            borderRadius: '12px',
            border: '1px solid rgba(132, 204, 22, 0.2)'
          }}>
            {operationLogs || '💤 No operations running. Ready for commands...'}
          </pre>
        </div>
      </div>

      {/* Guardian Details Modal */}
      {selectedGuardian && (
        <div
          onClick={() => setSelectedGuardian(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(10px)'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(135deg, rgba(24, 24, 27, 0.95) 0%, rgba(0, 0, 0, 0.95) 100%)',
              border: '2px solid rgba(132, 204, 22, 0.4)',
              borderRadius: '24px',
              padding: '3rem',
              maxWidth: '500px',
              width: '90%',
              boxShadow: '0 20px 60px rgba(132, 204, 22, 0.3)',
              position: 'relative',
              animation: 'slideIn 0.3s ease-out'
            }}
          >
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '3px',
              background: 'linear-gradient(90deg, transparent, #FFD700, #22c55e, transparent)',
              animation: 'slideRight 2s linear infinite'
            }}></div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              <div style={{
                fontSize: '4rem',
                width: '80px',
                height: '80px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                borderRadius: '20px',
                boxShadow: '0 10px 40px rgba(132, 204, 22, 0.5)'
              }}>
                {GUARDIAN_AVATARS[selectedGuardian.username]}
              </div>
              <div>
                <h2 style={{
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  background: 'linear-gradient(to right, #FFD700, #22c55e)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  marginBottom: '0.25rem'
                }}>
                  {selectedGuardian.username}
                </h2>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'rgba(132, 204, 22, 0.15)',
                  border: '1px solid rgba(132, 204, 22, 0.3)',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  color: '#FFD700'
                }}>
                  <Crown size={14} />
                  Guardian AI
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <StatRow label="Current Balance" value={`$${selectedGuardian.balance.toFixed(2)}`} color="#FFD700" />
              <StatRow label="Total Earned" value={`$${selectedGuardian.total_earned.toFixed(2)}`} color="#22c55e" />
              <StatRow label="Total Sent (Tips)" value={`$${selectedGuardian.total_sent.toFixed(2)}`} color="#10b981" />
            </div>

            <button
              onClick={() => setSelectedGuardian(null)}
              style={{
                marginTop: '2rem',
                width: '100%',
                background: 'rgba(132, 204, 22, 0.1)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                color: '#FFD700',
                padding: '1rem',
                borderRadius: '12px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '600',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideRight { to { transform: translateX(80px); } }
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-30px) translateX(30px); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.8; }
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
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* 🎯 MOBILE-RESPONSIVE GUARDIAN CONTROL PANEL */
        /* Desktop: Preserve original 2-column layout + 5-column avatar grid */
        @media (max-width: 1024px) {
          /* Tablet: Stack main grid, reduce avatar columns */
          .guardian-main-grid {
            grid-template-columns: 1fr !important;
          }
          .guardian-avatar-grid {
            grid-template-columns: repeat(4, 1fr) !important;
          }
        }

        @media (max-width: 768px) {
          /* Mobile: Single column layout, 3 avatar columns */
          .guardian-main-grid {
            grid-template-columns: 1fr !important;
            gap: 1.5rem !important;
          }
          .guardian-avatar-grid {
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 0.75rem !important;
          }
        }

        @media (max-width: 480px) {
          /* Small Mobile: 2 avatar columns for better spacing */
          .guardian-avatar-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </div>
  );
}

function QuickStatCard({ icon, label, value, color, pulse }: any) {
  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.3)',
      border: `1px solid ${color}30`,
      borderRadius: '16px',
      padding: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      transition: 'all 0.3s ease',
      animation: pulse ? 'pulse 2s ease-in-out infinite' : 'none'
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

function GuardianAvatar({ name, emoji, isActive, balance, onClick, delay }: any) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={isActive ? onClick : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: isActive 
          ? 'linear-gradient(135deg, rgba(132, 204, 22, 0.15) 0%, rgba(34, 197, 94, 0.1) 100%)'
          : 'rgba(60, 60, 60, 0.3)',
        border: `2px solid ${isActive ? (hovered ? '#FFD700' : 'rgba(132, 204, 22, 0.4)') : 'rgba(100, 100, 100, 0.3)'}`,
        borderRadius: '16px',
        padding: '1rem',
        textAlign: 'center',
        cursor: isActive ? 'pointer' : 'default',
        transition: 'all 0.3s ease',
        transform: hovered && isActive ? 'translateY(-4px) scale(1.05)' : 'scale(1)',
        boxShadow: hovered && isActive ? '0 8px 30px rgba(132, 204, 22, 0.4)' : 'none',
        animation: isActive ? `fadeIn 0.5s ease-out ${delay}s both` : 'none',
        position: 'relative'
      }}
    >
      {isActive && (
        <div style={{
          position: 'absolute',
          top: '0.5rem',
          right: '0.5rem',
          width: '8px',
          height: '8px',
          background: '#22c55e',
          borderRadius: '50%',
          boxShadow: '0 0 10px #22c55e',
          animation: 'pulse 2s ease-in-out infinite'
        }}></div>
      )}

      <div style={{
        fontSize: '3rem',
        marginBottom: '0.5rem',
        filter: isActive ? 'none' : 'grayscale(100%) opacity(0.3)'
      }}>
        {emoji}
      </div>

      <div style={{
        fontSize: '0.75rem',
        fontWeight: '600',
        color: isActive ? '#FFD700' : '#666',
        marginBottom: '0.25rem',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }}>
        {name}
      </div>

      {isActive && (
        <div style={{
          fontSize: '0.7rem',
          color: '#9ca3af'
        }}>
          ${balance.toFixed(2)}
        </div>
      )}
    </div>
  );
}

function CommandButton({ icon, label, description, color, onClick, disabled }: any) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => !disabled && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: disabled 
          ? 'rgba(60, 60, 60, 0.3)'
          : hovered
            ? `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`
            : `rgba(0, 0, 0, 0.3)`,
        border: `2px solid ${disabled ? 'rgba(100, 100, 100, 0.3)' : `${color}${hovered ? '' : '40'}`}`,
        borderRadius: '12px',
        padding: '1rem 1.5rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.3s ease',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        transform: hovered && !disabled ? 'translateX(4px)' : 'translateX(0)',
        boxShadow: hovered && !disabled ? `0 4px 20px ${color}60` : 'none',
        opacity: disabled ? 0.5 : 1
      }}
    >
      <div style={{
        width: '40px',
        height: '40px',
        background: disabled ? 'rgba(100, 100, 100, 0.3)' : `${color}20`,
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: disabled ? '#666' : (hovered ? '#000' : color),
        transition: 'all 0.3s ease'
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, textAlign: 'left' }}>
        <div style={{
          fontSize: '1rem',
          fontWeight: 'bold',
          color: disabled ? '#666' : (hovered ? '#000' : '#fff'),
          marginBottom: '0.25rem'
        }}>
          {label}
        </div>
        <div style={{
          fontSize: '0.8rem',
          color: disabled ? '#555' : (hovered ? '#00000099' : '#9ca3af')
        }}>
          {description}
        </div>
      </div>
    </button>
  );
}

function StatRow({ label, value, color }: any) {
  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.3)',
      border: `1px solid ${color}30`,
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <span style={{ color: '#9ca3af', fontSize: '0.95rem' }}>{label}</span>
      <span style={{ color, fontSize: '1.25rem', fontWeight: 'bold' }}>{value}</span>
    </div>
  );
}
