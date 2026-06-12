'use client';

import { useState } from 'react';
import axios from 'axios';
import { apiUrl } from '../../lib/api';

interface TwoFactorVerifyProps {
  username: string;
  onSuccess: (token: string, user: any) => void;
  onCancel: () => void;
}

export default function TwoFactorVerify({ username, onSuccess, onCancel }: TwoFactorVerifyProps) {
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    if (!code || (useRecovery ? code.length < 8 : code.length !== 6)) {
      setError(useRecovery ? 'Please enter a valid recovery code' : 'Please enter a 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(apiUrl('/api/auth/2fa/verify'), {
        username,
        code: useRecovery ? code.toUpperCase() : code,
        is_recovery: useRecovery
      });

      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      onSuccess(response.data.access_token, response.data.user);

      if (useRecovery && response.data.recovery_codes_remaining !== undefined) {
        alert(`Recovery code accepted. You have ${response.data.recovery_codes_remaining} codes remaining.`);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleKeypadClick = (digit: string) => {
    if (code.length < 6) {
      setCode(code + digit);
      setError('');
      
      if (code.length === 5) {
        setTimeout(() => {
          const fullCode = code + digit;
          verifyCode(fullCode);
        }, 300);
      }
    }
  };

  const verifyCode = async (fullCode: string) => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(apiUrl('/api/auth/2fa/verify'), {
        username,
        code: fullCode,
        is_recovery: false
      });

      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      onSuccess(response.data.access_token, response.data.user);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Verification failed');
      setLoading(false);
    }
  };

  const handleDelete = () => {
    setCode(code.slice(0, -1));
    setError('');
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div 
        className="modal-content max-w-md w-full mx-4"
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: '#1c1c1e', borderRadius: '20px' }}
      >
        <div className="flex justify-between items-center mb-8 px-6 pt-6">
          <h2 className="text-2xl font-bold text-white">🔐 Authentication</h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-white text-2xl w-10 h-10 flex items-center justify-center rounded-full bg-white bg-opacity-20"
          >
            ×
          </button>
        </div>

        <div className="px-6 pb-8">
          {!useRecovery ? (
            <>
              <div className="text-center mb-8">
                <p className="text-gray-400 text-sm">
                  Enter your 6-digit authenticator code
                </p>
              </div>

              {/* PIN Display */}
              <div className="flex justify-center gap-3 mb-10">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <div
                    key={index}
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: code[index] ? '#F0B90B' : 'rgba(255, 255, 255, 0.2)',
                      boxShadow: code[index] ? '0 0 10px rgba(240, 185, 11, 0.6)' : 'none',
                      transition: 'all 0.2s'
                    }}
                  />
                ))}
              </div>

              {/* Hidden input for keyboard entry */}
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={code}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^0-9]/g, '');
                  if (value.length <= 6) {
                    setCode(value);
                    setError('');
                    
                    if (value.length === 6) {
                      setTimeout(() => verifyCode(value), 300);
                    }
                  }
                }}
                style={{ opacity: 0, position: 'absolute', pointerEvents: 'none' }}
                autoFocus
                maxLength={6}
              />

              {/* Circular Keypad - 3 numbers per row */}
              <div style={{ maxWidth: '280px', margin: '0 auto' }}>
                {/* Row 1: 1 2 3 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                  {[1, 2, 3].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadClick(num.toString())}
                      disabled={loading}
                      style={{
                        width: '75px',
                        height: '75px',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '28px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: loading ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                      }}
                      onMouseDown={(e) => {
                        e.currentTarget.style.transform = 'scale(0.95)';
                      }}
                      onMouseUp={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                {/* Row 2: 4 5 6 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                  {[4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadClick(num.toString())}
                      disabled={loading}
                      style={{
                        width: '75px',
                        height: '75px',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '28px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: loading ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                      }}
                      onMouseDown={(e) => {
                        e.currentTarget.style.transform = 'scale(0.95)';
                      }}
                      onMouseUp={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                {/* Row 3: 7 8 9 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                  {[7, 8, 9].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadClick(num.toString())}
                      disabled={loading}
                      style={{
                        width: '75px',
                        height: '75px',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '28px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: loading ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                      }}
                      onMouseDown={(e) => {
                        e.currentTarget.style.transform = 'scale(0.95)';
                      }}
                      onMouseUp={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                {/* Row 4: empty 0 delete */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ width: '75px' }}></div>
                  
                  <button
                    type="button"
                    onClick={() => handleKeypadClick('0')}
                    disabled={loading}
                    style={{
                      width: '75px',
                      height: '75px',
                      borderRadius: '50%',
                      background: 'rgba(60, 60, 67, 0.9)',
                      border: 'none',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                      fontSize: '28px',
                      fontWeight: '300',
                      color: '#fff',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      opacity: loading ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                    }}
                    onMouseDown={(e) => {
                      e.currentTarget.style.transform = 'scale(0.95)';
                    }}
                    onMouseUp={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    0
                  </button>
                  
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading || code.length === 0}
                    style={{
                      width: '75px',
                      height: '75px',
                      borderRadius: '50%',
                      background: 'rgba(60, 60, 67, 0.9)',
                      border: 'none',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      opacity: (loading || code.length === 0) ? 0.3 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading && code.length > 0) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                    }}
                    onMouseDown={(e) => {
                      if (!loading && code.length > 0) e.currentTarget.style.transform = 'scale(0.95)';
                    }}
                    onMouseUp={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    <svg style={{ width: '28px', height: '28px', color: '#fff' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                    </svg>
                  </button>
                </div>
              </div>

              {error && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  borderRadius: '12px',
                  padding: '12px',
                  marginTop: '24px'
                }}>
                  <p style={{ color: '#f87171', fontSize: '14px', textAlign: 'center', margin: 0 }}>{error}</p>
                </div>
              )}

              {loading && (
                <div style={{ textAlign: 'center', marginTop: '24px' }}>
                  <div style={{
                    display: 'inline-block',
                    width: '32px',
                    height: '32px',
                    border: '2px solid rgba(240, 185, 11, 0.3)',
                    borderTopColor: '#F0B90B',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <p style={{ color: '#9ca3af', fontSize: '14px', marginTop: '8px' }}>Verifying...</p>
                </div>
              )}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: '32px', paddingBottom: '32px' }}>
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <p style={{ color: '#9ca3af', fontSize: '14px' }}>
                  Enter your 8-character recovery code
                </p>
              </div>
              
              <div style={{ width: '100%', maxWidth: '384px' }}>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
                    setCode(value);
                    setError('');
                  }}
                  placeholder="XXXX-XXXX"
                  style={{
                    width: '100%',
                    textAlign: 'center',
                    fontSize: '24px',
                    letterSpacing: '0.5em',
                    fontFamily: 'monospace',
                    padding: '16px 24px',
                    borderRadius: '12px',
                    background: 'rgba(60, 60, 67, 0.6)',
                    border: '2px solid rgba(255, 255, 255, 0.1)',
                    color: '#fff',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(240, 185, 11, 0.5)';
                    e.currentTarget.style.boxShadow = '0 0 20px rgba(240, 185, 11, 0.2)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                  maxLength={9}
                  autoFocus
                />
              </div>
              
              {error && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  borderRadius: '12px',
                  padding: '12px',
                  marginTop: '24px',
                  width: '100%',
                  maxWidth: '384px'
                }}>
                  <p style={{ color: '#f87171', fontSize: '14px', textAlign: 'center', margin: 0 }}>{error}</p>
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', paddingTop: '32px', width: '100%', maxWidth: '384px' }}>
                <button
                  type="button"
                  onClick={onCancel}
                  style={{
                    flex: 1,
                    padding: '12px 24px',
                    borderRadius: '12px',
                    fontWeight: '600',
                    background: 'rgba(75, 85, 99, 0.3)',
                    border: '1px solid rgba(75, 85, 99, 0.5)',
                    color: '#9CA3AF',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleVerify}
                  disabled={loading || !code || code.length < 8}
                  style={{
                    flex: 1,
                    padding: '12px 24px',
                    borderRadius: '12px',
                    fontWeight: '600',
                    background: (loading || !code || code.length < 8)
                      ? 'rgba(75, 85, 99, 0.3)' 
                      : 'linear-gradient(135deg, #F0B90B 0%, #D4A000 100%)',
                    border: '1px solid rgba(240, 185, 11, 0.3)',
                    color: (loading || !code || code.length < 8) ? '#6B7280' : '#000',
                    boxShadow: (loading || !code || code.length < 8)
                      ? 'none' 
                      : '0 4px 15px rgba(240, 185, 11, 0.3)',
                    cursor: (loading || !code || code.length < 8) ? 'not-allowed' : 'pointer',
                    opacity: (loading || !code || code.length < 8) ? 0.5 : 1,
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!(loading || !code || code.length < 8)) e.currentTarget.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setUseRecovery(!useRecovery);
              setCode('');
              setError('');
            }}
            style={{
              width: '100%',
              marginTop: '32px',
              padding: '12px 24px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.05)',
              color: '#007AFF',
              border: 'none',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'}
          >
            {useRecovery ? '← Use authenticator code' : 'Use recovery code instead'}
          </button>
        </div>
      </div>
    </div>
  );
}
