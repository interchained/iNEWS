'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import TwoFactorKeypad from '../../../components/iNEWS/TwoFactorKeypad';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import { getApiUrl } from '@/lib/api';

export default function NewsLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirectPath, setRedirectPath] = useState('/bullish-alpha/dashboard');

  useEffect(() => {
    const redirect = searchParams.get('redirect');
    if (redirect) {
      setRedirectPath(redirect);
    }
  }, [searchParams]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${getApiUrl()}/api/inews/auth/login`, {
        username: formData.username,
        password: formData.password
      }, {
        withCredentials: true
      });

      if (response.data.requires_2fa) {
        setStep('2fa');
      } else if (response.data.success && response.data.user) {
        login(response.data.user);
        router.push(redirectPath);
      }
    } catch (err: any) {
      if (err.response?.data?.detail && Array.isArray(err.response.data.detail)) {
        const errors = err.response.data.detail.map((e: any) => e.msg || e.message).join(', ');
        setError(errors);
      } else if (typeof err.response?.data?.detail === 'string') {
        setError(err.response.data.detail);
      } else {
        setError('Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTwoFactorSuccess = (user: any) => {
    login(user);
    router.push(redirectPath);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #000000 50%, #0d1117 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Animated Grid Background */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'linear-gradient(rgba(132, 204, 22, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(132, 204, 22, 0.03) 1px, transparent 1px)',
        backgroundSize: '50px 50px',
        opacity: 0.5,
        pointerEvents: 'none',
      }} />

      {/* Glowing Orbs */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '10%',
        width: '500px',
        height: '500px',
        background: 'radial-gradient(circle, rgba(132, 204, 22, 0.15) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'pulse 8s ease-in-out infinite',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '10%',
        right: '10%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(34, 197, 94, 0.12) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'pulse 10s ease-in-out infinite reverse',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'relative',
        zIndex: 10,
        width: '100%',
        maxWidth: '480px',
      }}>
        {/* Terminal Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '40px',
        }}>
          <div style={{
            fontSize: '48px',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 50%, #10b981 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
            marginBottom: '12px',
            textShadow: '0 0 40px rgba(132, 204, 22, 0.3)',
          }}>
            iNEWS
          </div>
          <div style={{
            fontSize: '16px',
            color: '#FFD700',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '8px',
          }}>
            TERMINAL ACCESS
          </div>
          <div style={{
            fontSize: '13px',
            color: 'rgba(132, 204, 22, 0.5)',
            fontFamily: 'monospace',
          }}>
            {'>'} Authenticate to continue
          </div>
        </div>

        {/* Main Terminal Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(10, 10, 10, 0.95) 0%, rgba(13, 17, 23, 0.98) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(132, 204, 22, 0.2)',
          borderRadius: '24px',
          padding: '40px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 50px rgba(132, 204, 22, 0.1), inset 0 1px 0 rgba(132, 204, 22, 0.1)',
          position: 'relative',
        }}>
          {/* Terminal Top Bar */}
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '20px',
            display: 'flex',
            gap: '8px',
          }}>
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: '#ef4444',
              boxShadow: '0 0 8px rgba(239, 68, 68, 0.5)',
            }} />
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: '#f59e0b',
              boxShadow: '0 0 8px rgba(245, 158, 11, 0.5)',
            }} />
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 8px rgba(34, 197, 94, 0.5)',
            }} />
          </div>

          <div style={{ marginTop: '24px' }}>
            {step === 'credentials' ? (
              <form onSubmit={handleCredentialsSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#FFD700',
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontFamily: 'monospace',
                  }}>
                    {'>'} Username
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '16px 18px',
                      background: 'rgba(0, 0, 0, 0.5)',
                      border: '1px solid rgba(132, 204, 22, 0.3)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#FFD700';
                      e.target.style.boxShadow = '0 0 0 3px rgba(132, 204, 22, 0.1), inset 0 2px 4px rgba(0, 0, 0, 0.3)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                      e.target.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.3)';
                    }}
                    placeholder="Enter terminal ID..."
                    required
                    autoComplete="username"
                  />
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#FFD700',
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontFamily: 'monospace',
                  }}>
                    {'>'} Access Key
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '16px 18px',
                      background: 'rgba(0, 0, 0, 0.5)',
                      border: '1px solid rgba(132, 204, 22, 0.3)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#FFD700';
                      e.target.style.boxShadow = '0 0 0 3px rgba(132, 204, 22, 0.1), inset 0 2px 4px rgba(0, 0, 0, 0.3)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                      e.target.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.3)';
                    }}
                    placeholder="••••••••••••"
                    required
                    autoComplete="current-password"
                  />
                </div>

                {error && (
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(220, 38, 38, 0.1) 100%)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#fca5a5',
                    fontSize: '14px',
                    fontFamily: 'monospace',
                    boxShadow: '0 0 20px rgba(239, 68, 68, 0.1)',
                  }}>
                    <strong>ERROR:</strong> {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '18px',
                    background: loading 
                      ? 'linear-gradient(135deg, rgba(132, 204, 22, 0.3) 0%, rgba(34, 197, 94, 0.3) 100%)'
                      : 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#000000',
                    fontSize: '16px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: loading 
                      ? 'none'
                      : '0 10px 25px rgba(132, 204, 22, 0.3), 0 0 20px rgba(132, 204, 22, 0.2)',
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 15px 35px rgba(132, 204, 22, 0.4), 0 0 30px rgba(132, 204, 22, 0.3)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 10px 25px rgba(132, 204, 22, 0.3), 0 0 20px rgba(132, 204, 22, 0.2)';
                    }
                  }}
                >
                  {loading ? '⟳ AUTHENTICATING...' : '→ ENTER TERMINAL'}
                </button>
              </form>
            ) : (
              <TwoFactorKeypad
                username={formData.username}
                password={formData.password}
                onSuccess={handleTwoFactorSuccess}
                onBack={() => {
                  setStep('credentials');
                  setError('');
                }}
              />
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <div style={{
          marginTop: '32px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}>
          <div style={{
            fontSize: '14px',
            color: 'rgba(255, 255, 255, 0.5)',
            fontFamily: 'monospace',
          }}>
            New to Bullish Alpha?{' '}
            <Link href={redirectPath !== '/bullish-alpha/dashboard' ? `/bullish-alpha/auth/register?redirect=${encodeURIComponent(redirectPath)}` : '/bullish-alpha/auth/register'} style={{
              color: '#FFD700',
              fontWeight: 700,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
            }}>
              Create Account →
            </Link>
          </div>
          <Link href="/bullish-alpha/auth/forgot-password" style={{
            fontSize: '13px',
            color: 'rgba(132, 204, 22, 0.6)',
            textDecoration: 'none',
            transition: 'all 0.2s ease',
            fontFamily: 'monospace',
          }}>
            {'>'} Recovery Mode
          </Link>
          <Link href="/bullish-alpha" style={{
            fontSize: '13px',
            color: 'rgba(255, 255, 255, 0.3)',
            textDecoration: 'none',
            transition: 'all 0.2s ease',
            fontFamily: 'monospace',
          }}>
            ← Exit Terminal
          </Link>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.05);
          }
        }
      `}</style>
    </div>
  );
}
