'use client';

import { getApiUrl } from '@/lib/api';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';



export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'username' | 'verify' | 'reset'>('username');
  const [username, setUsername] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await axios.post(`${getApiUrl()}/api/inews/auth/verify-username`, {
        username
      });
      
      setMessage('Terminal ID verified! Enter 2FA authorization code.');
      setStep('verify');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Terminal ID not found');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (twoFactorCode.length !== 6 && twoFactorCode.length !== 8) {
      setError('Invalid authorization code format');
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${getApiUrl()}/api/inews/auth/verify-2fa-recovery`, {
        username,
        two_factor_code: twoFactorCode
      });
      
      setMessage('Authorization verified! Reset access key.');
      setStep('reset');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid authorization code');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Access keys do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('Access key must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${getApiUrl()}/api/inews/auth/reset-password`, {
        username,
        two_factor_code: twoFactorCode,
        new_password: newPassword
      });
      
      setMessage('Access key reset complete! Redirecting...');
      setTimeout(() => {
        router.push('/news/auth/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Reset operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0d1117 0%, #000000 50%, #0a0a0a 100%)',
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
        backgroundImage: 'linear-gradient(rgba(239, 68, 68, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(239, 68, 68, 0.04) 1px, transparent 1px)',
        backgroundSize: '55px 55px',
        opacity: 0.3,
        pointerEvents: 'none',
      }} />

      {/* Glowing Orbs - Red/Orange theme for recovery */}
      <div style={{
        position: 'absolute',
        top: '20%',
        left: '20%',
        width: '420px',
        height: '420px',
        background: 'radial-gradient(circle, rgba(239, 68, 68, 0.1) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(85px)',
        animation: 'pulse 10s ease-in-out infinite',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '20%',
        right: '20%',
        width: '380px',
        height: '380px',
        background: 'radial-gradient(circle, rgba(249, 115, 22, 0.08) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(85px)',
        animation: 'pulse 12s ease-in-out infinite reverse',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'relative',
        zIndex: 10,
        width: '100%',
        maxWidth: '500px',
      }}>
        {/* Terminal Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '38px',
        }}>
          <div style={{
            fontSize: '50px',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #ef4444 0%, #f97316 50%, #f59e0b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
            marginBottom: '12px',
            textShadow: '0 0 45px rgba(239, 68, 68, 0.35)',
          }}>
            iNEWS
          </div>
          <div style={{
            fontSize: '16px',
            color: '#ef4444',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            marginBottom: '8px',
          }}>
            RECOVERY MODE
          </div>
          <div style={{
            fontSize: '13px',
            color: 'rgba(239, 68, 68, 0.6)',
            fontFamily: 'monospace',
          }}>
            {'>'} Access key recovery sequence
          </div>
        </div>

        {/* Main Terminal Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(13, 17, 23, 0.97) 0%, rgba(10, 10, 10, 0.94) 100%)',
          backdropFilter: 'blur(22px)',
          border: '1px solid rgba(239, 68, 68, 0.22)',
          borderRadius: '24px',
          padding: '42px',
          boxShadow: '0 28px 56px -14px rgba(0, 0, 0, 0.85), 0 0 55px rgba(239, 68, 68, 0.1), inset 0 1px 0 rgba(239, 68, 68, 0.12)',
          position: 'relative',
        }}>
          {/* Terminal Top Bar */}
          <div style={{
            position: 'absolute',
            top: '17px',
            left: '22px',
            display: 'flex',
            gap: '8px',
          }}>
            <div style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              background: '#f59e0b',
              boxShadow: '0 0 9px rgba(245, 158, 11, 0.55)',
            }} />
            <div style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              background: '#f97316',
              boxShadow: '0 0 9px rgba(249, 115, 22, 0.55)',
            }} />
            <div style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              background: '#ef4444',
              boxShadow: '0 0 9px rgba(239, 68, 68, 0.55)',
            }} />
          </div>

          {/* Progress Indicator */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '12px',
            marginTop: '28px',
            marginBottom: '32px',
          }}>
            {['username', 'verify', 'reset'].map((s, idx) => (
              <div key={s} style={{
                width: step === s ? '40px' : '28px',
                height: '4px',
                borderRadius: '2px',
                background: step === s
                  ? 'linear-gradient(90deg, #ef4444 0%, #f97316 100%)'
                  : 'rgba(239, 68, 68, 0.15)',
                transition: 'all 0.3s ease',
                boxShadow: step === s ? '0 0 12px rgba(239, 68, 68, 0.4)' : 'none',
              }} />
            ))}
          </div>

          <div>
            {error && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(220, 38, 38, 0.15) 100%)',
                border: '1px solid rgba(239, 68, 68, 0.5)',
                borderRadius: '13px',
                padding: '15px 18px',
                marginBottom: '22px',
                color: '#fca5a5',
                fontSize: '14px',
                fontFamily: 'monospace',
                boxShadow: '0 0 22px rgba(239, 68, 68, 0.12)',
              }}>
                <strong>ERROR:</strong> {error}
              </div>
            )}

            {message && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.18) 0%, rgba(22, 163, 74, 0.12) 100%)',
                border: '1px solid rgba(34, 197, 94, 0.45)',
                borderRadius: '13px',
                padding: '15px 18px',
                marginBottom: '22px',
                color: '#86efac',
                fontSize: '14px',
                fontFamily: 'monospace',
                boxShadow: '0 0 22px rgba(34, 197, 94, 0.12)',
              }}>
                <strong>SUCCESS:</strong> {message}
              </div>
            )}

            {/* Step 1: Enter Username */}
            {step === 'username' && (
              <form onSubmit={handleUsernameSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#ef4444',
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    fontFamily: 'monospace',
                  }}>
                    {'>'} Terminal ID
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '17px 19px',
                      background: 'rgba(0, 0, 0, 0.6)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '16px',
                      fontFamily: 'monospace',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.45)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#ef4444';
                      e.target.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.15), inset 0 2px 5px rgba(0, 0, 0, 0.45)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                      e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.45)';
                    }}
                    placeholder="Enter your terminal ID"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '19px',
                    background: loading 
                      ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.3) 0%, rgba(249, 115, 22, 0.3) 100%)'
                      : 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
                    border: 'none',
                    borderRadius: '13px',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: loading 
                      ? 'none'
                      : '0 11px 28px rgba(239, 68, 68, 0.32), 0 0 23px rgba(239, 68, 68, 0.22)',
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 16px 36px rgba(239, 68, 68, 0.42), 0 0 32px rgba(239, 68, 68, 0.32)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 11px 28px rgba(239, 68, 68, 0.32), 0 0 23px rgba(239, 68, 68, 0.22)';
                    }
                  }}
                >
                  {loading ? '⟳ VERIFYING...' : '→ VERIFY ID'}
                </button>
              </form>
            )}

            {/* Step 2: Verify 2FA */}
            {step === 'verify' && (
              <form onSubmit={handleVerifySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div style={{
                  textAlign: 'center',
                  marginBottom: '6px',
                  padding: '16px',
                  background: 'rgba(239, 68, 68, 0.08)',
                  borderRadius: '12px',
                  border: '1px solid rgba(239, 68, 68, 0.15)',
                }}>
                  <div style={{
                    fontSize: '13px',
                    color: 'rgba(239, 68, 68, 0.8)',
                    fontFamily: 'monospace',
                    marginBottom: '6px',
                  }}>
                    6-digit authorization code
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'rgba(239, 68, 68, 0.5)',
                    fontFamily: 'monospace',
                  }}>
                    or 8-character recovery code
                  </div>
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#ef4444',
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    fontFamily: 'monospace',
                  }}>
                    {'>'} Authorization Code
                  </label>
                  <input
                    type="text"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.toUpperCase())}
                    style={{
                      width: '100%',
                      padding: '18px',
                      background: 'rgba(0, 0, 0, 0.7)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '22px',
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      letterSpacing: '0.15em',
                      textAlign: 'center',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.5)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#ef4444';
                      e.target.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.15), inset 0 2px 5px rgba(0, 0, 0, 0.5)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                      e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.5)';
                    }}
                    placeholder="000000"
                    maxLength={8}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '19px',
                    background: loading 
                      ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.3) 0%, rgba(249, 115, 22, 0.3) 100%)'
                      : 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
                    border: 'none',
                    borderRadius: '13px',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: loading 
                      ? 'none'
                      : '0 11px 28px rgba(239, 68, 68, 0.32), 0 0 23px rgba(239, 68, 68, 0.22)',
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 16px 36px rgba(239, 68, 68, 0.42), 0 0 32px rgba(239, 68, 68, 0.32)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 11px 28px rgba(239, 68, 68, 0.32), 0 0 23px rgba(239, 68, 68, 0.22)';
                    }
                  }}
                >
                  {loading ? '⟳ AUTHORIZING...' : '→ VERIFY CODE'}
                </button>

                <button
                  type="button"
                  onClick={() => setStep('username')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'rgba(239, 68, 68, 0.5)',
                    fontSize: '13px',
                    cursor: 'pointer',
                    fontFamily: 'monospace',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'rgba(239, 68, 68, 0.8)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'rgba(239, 68, 68, 0.5)';
                  }}
                >
                  ← Back
                </button>
              </form>
            )}

            {/* Step 3: Set New Password */}
            {step === 'reset' && (
              <form onSubmit={handleResetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#ef4444',
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    fontFamily: 'monospace',
                  }}>
                    {'>'} New Access Key
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '17px 19px',
                      background: 'rgba(0, 0, 0, 0.6)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.45)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#ef4444';
                      e.target.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.15), inset 0 2px 5px rgba(0, 0, 0, 0.45)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                      e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.45)';
                    }}
                    placeholder="min. 8 characters"
                    required
                  />
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#ef4444',
                    marginBottom: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    fontFamily: 'monospace',
                  }}>
                    {'>'} Confirm Key
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '17px 19px',
                      background: 'rgba(0, 0, 0, 0.6)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.45)',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#ef4444';
                      e.target.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.15), inset 0 2px 5px rgba(0, 0, 0, 0.45)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                      e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.45)';
                    }}
                    placeholder="confirm password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '19px',
                    background: loading 
                      ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.3) 0%, rgba(249, 115, 22, 0.3) 100%)'
                      : 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
                    border: 'none',
                    borderRadius: '13px',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: loading 
                      ? 'none'
                      : '0 11px 28px rgba(239, 68, 68, 0.32), 0 0 23px rgba(239, 68, 68, 0.22)',
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 16px 36px rgba(239, 68, 68, 0.42), 0 0 32px rgba(239, 68, 68, 0.32)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 11px 28px rgba(239, 68, 68, 0.32), 0 0 23px rgba(239, 68, 68, 0.22)';
                    }
                  }}
                >
                  {loading ? '⟳ RESETTING...' : '→ RESET KEY'}
                </button>
              </form>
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
            Access restored?{' '}
            <Link href="/bullish-alpha/auth/login" style={{
              color: '#ef4444',
              fontWeight: 700,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
            }}>
              Sign In →
            </Link>
          </div>
          <Link href="/bullish-alpha" style={{
            fontSize: '13px',
            color: 'rgba(255, 255, 255, 0.3)',
            textDecoration: 'none',
            transition: 'all 0.2s ease',
            fontFamily: 'monospace',
          }}>
            ← Exit Recovery
          </Link>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.3;
            transform: scale(1);
          }
          50% {
            opacity: 0.6;
            transform: scale(1.06);
          }
        }
      `}</style>
    </div>
  );
}
