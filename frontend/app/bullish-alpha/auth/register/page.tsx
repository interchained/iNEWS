'use client';

import { getApiUrl } from '@/lib/api';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import NewsTwoFactorSetup from '../../components/NewsTwoFactorSetup';
import Link from 'next/link';



export default function NewsRegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    inviteCode: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrationData, setRegistrationData] = useState<{
    qrCode: string;
    secret: string;
    recoveryCodes: string[];
    tempToken: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${getApiUrl()}/api/inews/auth/register`, {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        invite_code: formData.inviteCode || undefined
      });
      
      setRegistrationData({
        qrCode: response.data.qr_code,
        secret: response.data.secret,
        recoveryCodes: response.data.recovery_codes,
        tempToken: response.data.temp_token
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete2FASetup = () => {
    // Use redirect parameter if provided, otherwise go to dashboard
    const redirectTo = searchParams.get('redirect') || '/news/dashboard';
    router.push(redirectTo);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000000 0%, #0a0a0a 50%, #0d1117 100%)',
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
        backgroundSize: '60px 60px',
        opacity: 0.4,
        pointerEvents: 'none',
      }} />

      {/* Glowing Orbs */}
      <div style={{
        position: 'absolute',
        top: '15%',
        right: '15%',
        width: '450px',
        height: '450px',
        background: 'radial-gradient(circle, rgba(34, 197, 94, 0.12) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(90px)',
        animation: 'pulse 9s ease-in-out infinite',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '15%',
        left: '15%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(132, 204, 22, 0.1) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(90px)',
        animation: 'pulse 11s ease-in-out infinite reverse',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'relative',
        zIndex: 10,
        width: '100%',
        maxWidth: '520px',
      }}>
        {/* Terminal Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '40px',
        }}>
          <div style={{
            fontSize: '52px',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #22c55e 0%, #FFD700 50%, #10b981 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
            marginBottom: '14px',
            textShadow: '0 0 50px rgba(34, 197, 94, 0.4)',
          }}>
            iNEWS
          </div>
          <div style={{
            fontSize: '17px',
            color: '#22c55e',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            marginBottom: '8px',
          }}>
            OPERATOR REGISTRATION
          </div>
          <div style={{
            fontSize: '13px',
            color: 'rgba(34, 197, 94, 0.6)',
            fontFamily: 'monospace',
          }}>
            {'>'} Initialize new terminal account
          </div>
        </div>

        {/* Main Terminal Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(13, 17, 23, 0.98) 0%, rgba(10, 10, 10, 0.95) 100%)',
          backdropFilter: 'blur(25px)',
          border: '1px solid rgba(34, 197, 94, 0.25)',
          borderRadius: '24px',
          padding: '44px',
          boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 0.9), 0 0 60px rgba(34, 197, 94, 0.12), inset 0 1px 0 rgba(34, 197, 94, 0.15)',
          position: 'relative',
        }}>
          {/* Terminal Top Bar */}
          <div style={{
            position: 'absolute',
            top: '18px',
            left: '24px',
            display: 'flex',
            gap: '8px',
          }}>
            <div style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 10px rgba(16, 185, 129, 0.6)',
            }} />
            <div style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 10px rgba(34, 197, 94, 0.6)',
            }} />
            <div style={{
              width: '13px',
              height: '13px',
              borderRadius: '50%',
              background: '#FFD700',
              boxShadow: '0 0 10px rgba(132, 204, 22, 0.6)',
            }} />
          </div>

          <div style={{ marginTop: '28px' }}>
            {error && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.18) 0%, rgba(220, 38, 38, 0.12) 100%)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                borderRadius: '14px',
                padding: '16px 18px',
                marginBottom: '24px',
                color: '#fca5a5',
                fontSize: '14px',
                fontFamily: 'monospace',
                boxShadow: '0 0 25px rgba(239, 68, 68, 0.15)',
              }}>
                <strong>SYSTEM ERROR:</strong> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#22c55e',
                  marginBottom: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontFamily: 'monospace',
                }}>
                  {'>'} Terminal ID
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '16px 18px',
                    background: 'rgba(0, 0, 0, 0.6)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    borderRadius: '12px',
                    color: '#ffffff',
                    fontSize: '15px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    transition: 'all 0.3s ease',
                    boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.4)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#22c55e';
                    e.target.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.12), inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(34, 197, 94, 0.3)';
                    e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  placeholder="operator_username"
                  required
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#22c55e',
                  marginBottom: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontFamily: 'monospace',
                }}>
                  {'>'} Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '16px 18px',
                    background: 'rgba(0, 0, 0, 0.6)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    borderRadius: '12px',
                    color: '#ffffff',
                    fontSize: '15px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    transition: 'all 0.3s ease',
                    boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.4)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#22c55e';
                    e.target.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.12), inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(34, 197, 94, 0.3)';
                    e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  placeholder="operator@inews.network"
                  required
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#22c55e',
                  marginBottom: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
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
                    background: 'rgba(0, 0, 0, 0.6)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    borderRadius: '12px',
                    color: '#ffffff',
                    fontSize: '15px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    transition: 'all 0.3s ease',
                    boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.4)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#22c55e';
                    e.target.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.12), inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(34, 197, 94, 0.3)';
                    e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.4)';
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
                  color: '#22c55e',
                  marginBottom: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontFamily: 'monospace',
                }}>
                  {'>'} Confirm Key
                </label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '16px 18px',
                    background: 'rgba(0, 0, 0, 0.6)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    borderRadius: '12px',
                    color: '#ffffff',
                    fontSize: '15px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    transition: 'all 0.3s ease',
                    boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.4)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#22c55e';
                    e.target.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.12), inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(34, 197, 94, 0.3)';
                    e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  placeholder="confirm password"
                  required
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#22c55e',
                  marginBottom: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontFamily: 'monospace',
                }}>
                  {'>'} Invite Code <span style={{ color: 'rgba(34, 197, 94, 0.5)', fontWeight: 400 }}>(optional)</span>
                </label>
                <input
                  type="text"
                  value={formData.inviteCode}
                  onChange={(e) => setFormData({ ...formData, inviteCode: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '16px 18px',
                    background: 'rgba(0, 0, 0, 0.6)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    borderRadius: '12px',
                    color: '#ffffff',
                    fontSize: '15px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    transition: 'all 0.3s ease',
                    boxShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.4)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#22c55e';
                    e.target.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.12), inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(34, 197, 94, 0.3)';
                    e.target.style.boxShadow = 'inset 0 2px 5px rgba(0, 0, 0, 0.4)';
                  }}
                  placeholder="XXXX-XXXX-XXXX (optional)"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '20px',
                  background: loading 
                    ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.3) 0%, rgba(132, 204, 22, 0.3) 100%)'
                    : 'linear-gradient(135deg, #22c55e 0%, #FFD700 100%)',
                  border: 'none',
                  borderRadius: '14px',
                  color: '#000000',
                  fontSize: '17px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: loading 
                    ? 'none'
                    : '0 12px 30px rgba(34, 197, 94, 0.35), 0 0 25px rgba(34, 197, 94, 0.25)',
                  opacity: loading ? 0.6 : 1,
                  marginTop: '8px',
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 18px 40px rgba(34, 197, 94, 0.45), 0 0 35px rgba(34, 197, 94, 0.35)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 12px 30px rgba(34, 197, 94, 0.35), 0 0 25px rgba(34, 197, 94, 0.25)';
                  }
                }}
              >
                {loading ? '⟳ INITIALIZING...' : '→ CREATE ACCOUNT'}
              </button>
            </form>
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
            Already registered?{' '}
            <Link href="/bullish-alpha/auth/login" style={{
              color: '#22c55e',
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
            ← Exit Terminal
          </Link>
        </div>
      </div>

      {/* 2FA Setup Modal */}
      {registrationData && (
        <NewsTwoFactorSetup
          registrationData={registrationData}
          onComplete={handleComplete2FASetup}
        />
      )}

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.08);
          }
        }
      `}</style>
    </div>
  );
}
