'use client';

import { getApiUrl } from '@/lib/api';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Shield, ArrowLeft, CheckCircle } from 'lucide-react';



export default function AccountRecoveryPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [twoFaCode, setTwoFaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [recoveredUsername, setRecoveredUsername] = useState('');

  const handleRecover = async () => {
    if (!email || !twoFaCode) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/auth/recover-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email,
          two_fa_code: twoFaCode
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setRecoveredUsername(data.username);
        
        setTimeout(() => {
          router.push('/news/auth/login');
        }, 3000);
      } else {
        setError(data.detail || 'Account recovery failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000 0%, #0a0a0a 50%, #000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <div style={{
          maxWidth: '480px',
          width: '100%',
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(16px)',
          border: '2px solid rgba(34, 197, 94, 0.5)',
          borderRadius: '24px',
          padding: '48px',
          textAlign: 'center',
          boxShadow: '0 0 40px rgba(34, 197, 94, 0.3)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            boxShadow: '0 0 30px rgba(34, 197, 94, 0.6)'
          }}>
            <CheckCircle style={{ width: '48px', height: '48px', color: '#000' }} />
          </div>
          
          <h1 style={{
            fontSize: '32px',
            fontWeight: 'bold',
            background: 'linear-gradient(90deg, #22c55e 0%, #FFD700 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '16px'
          }}>
            Account Verified!
          </h1>
          
          <p style={{ color: '#a1a1aa', fontSize: '16px', marginBottom: '24px', lineHeight: '1.6' }}>
            Your account has been successfully verified.<br />
            Your username is: <span style={{ color: '#22c55e', fontWeight: 'bold', fontSize: '18px' }}>@{recoveredUsername}</span>
          </p>
          
          <p style={{ color: '#71717a', fontSize: '14px' }}>
            Redirecting to login page...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000 0%, #0a0a0a 50%, #000 100%)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Effects */}
      <div style={{
        position: 'fixed',
        top: '20%',
        left: '-10%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(239, 68, 68, 0.1) 0%, transparent 70%)',
        filter: 'blur(60px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'fixed',
        bottom: '10%',
        right: '-5%',
        width: '500px',
        height: '500px',
        background: 'radial-gradient(circle, rgba(132, 204, 22, 0.08) 0%, transparent 70%)',
        filter: 'blur(80px)',
        pointerEvents: 'none'
      }} />

      <div style={{
        position: 'relative',
        zIndex: 1,
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <div style={{
          maxWidth: '480px',
          width: '100%'
        }}>
          {/* Back to Login Link */}
          <Link
            href="/bullish-alpha/auth/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: '#a1a1aa',
              textDecoration: 'none',
              fontSize: '14px',
              marginBottom: '24px',
              transition: 'color 0.2s'
            }}
          >
            <ArrowLeft style={{ width: '16px', height: '16px' }} />
            Back to Login
          </Link>

          {/* Recovery Card */}
          <div style={{
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(16px)',
            border: '2px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '24px',
            padding: '48px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              background: 'linear-gradient(135deg, #ef4444 0%, #D4A017 100%)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '24px',
              boxShadow: '0 0 25px rgba(239, 68, 68, 0.5)'
            }}>
              <Shield style={{ width: '32px', height: '32px', color: '#000' }} />
            </div>

            <h1 style={{
              fontSize: '32px',
              fontWeight: 'bold',
              color: 'white',
              marginBottom: '12px'
            }}>
              Account Recovery
            </h1>
            
            <p style={{
              color: '#a1a1aa',
              fontSize: '15px',
              marginBottom: '32px',
              lineHeight: '1.6'
            }}>
              Verify your account with your email and 2FA code to recover access. This only works for accounts with 2FA enabled.
            </p>

            {/* Form */}
            <div style={{ display: 'grid', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', color: 'white', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px',
                    color: '#71717a'
                  }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    style={{
                      width: '100%',
                      padding: '14px 14px 14px 48px',
                      background: 'rgba(0, 0, 0, 0.5)',
                      border: '2px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: 'white',
                      fontSize: '15px',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'white', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
                  2FA Code
                </label>
                <div style={{ position: 'relative' }}>
                  <Shield style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px',
                    color: '#71717a'
                  }} />
                  <input
                    type="text"
                    value={twoFaCode}
                    onChange={(e) => setTwoFaCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    style={{
                      width: '100%',
                      padding: '14px 14px 14px 48px',
                      background: 'rgba(0, 0, 0, 0.5)',
                      border: '2px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: 'white',
                      fontSize: '15px',
                      outline: 'none',
                      fontFamily: 'monospace'
                    }}
                  />
                </div>
              </div>

              {error && (
                <div style={{
                  padding: '12px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  borderRadius: '10px',
                  color: '#ef4444',
                  fontSize: '14px'
                }}>
                  {error}
                </div>
              )}

              <button
                onClick={handleRecover}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '16px',
                  background: loading
                    ? 'rgba(239, 68, 68, 0.5)'
                    : 'linear-gradient(135deg, #ef4444 0%, #D4A017 100%)',
                  border: 'none',
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 16px rgba(239, 68, 68, 0.4)',
                  transition: 'all 0.3s'
                }}
              >
                {loading ? 'Verifying...' : 'Verify Account'}
              </button>
            </div>

            <div style={{
              marginTop: '24px',
              padding: '16px',
              background: 'rgba(132, 204, 22, 0.1)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              borderRadius: '12px'
            }}>
              <p style={{ color: '#FFD700', fontSize: '13px', lineHeight: '1.6', margin: 0 }}>
                <strong>Note:</strong> This recovery method only works for accounts with 2FA enabled. If you don't have 2FA enabled, please contact support.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
