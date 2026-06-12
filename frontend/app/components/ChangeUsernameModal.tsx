'use client';

import { apiUrl } from '../../lib/api';
import { useState, useEffect } from 'react';
import axios from 'axios';

interface ChangeUsernameModalProps {
  onClose: () => void;
  onSuccess: (newUsername: string, newToken: string) => void;
  currentUsername: string;
}

export default function ChangeUsernameModal({ onClose, onSuccess, currentUsername }: ChangeUsernameModalProps) {
  const [newUsername, setNewUsername] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'username' | '2fa'>('username');

  useEffect(() => {
    checkUserNeeds2FA();
  }, []);

  const checkUserNeeds2FA = async () => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.get(apiUrl('/api/auth/me'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const user = response.data;
      if (user.two_factor_enabled) {
        setRequires2FA(true);
      }
    } catch (err) {
      console.error('Failed to check 2FA status:', err);
    }
  };

  const handleContinueToKeypad = () => {
    setError('');

    if (!newUsername) {
      setError('New username is required');
      return;
    }

    if (newUsername.length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    if (newUsername.length > 20) {
      setError('Username must be at most 20 characters');
      return;
    }

    if (!newUsername.replace('_', '').replace('-', '').match(/^[a-zA-Z0-9]+$/)) {
      setError('Username can only contain letters, numbers, hyphens, and underscores');
      return;
    }

    if (newUsername.toLowerCase() === currentUsername.toLowerCase()) {
      setError('New username is the same as current username');
      return;
    }

    if (!requires2FA) {
      setError('You must enable 2FA before changing your username');
      return;
    }

    setStep('2fa');
  };

  const submitWithCode = async (code: string) => {
    setError('');

    if (code.length !== 6) {
      setError('Please enter a complete 6-digit code');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        apiUrl('/api/auth/change-username'),
        {
          new_username: newUsername,
          two_factor_code: code
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      // Call success handler (parent will handle logout and redirect)
      onSuccess(response.data.new_username, response.data.new_token);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to change username');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    submitWithCode(twoFactorCode);
  };

  const handleKeypadPress = (digit: string) => {
    if (twoFactorCode.length < 6) {
      const newCode = twoFactorCode + digit;
      setTwoFactorCode(newCode);
      setError('');
      
      // Auto-submit when 6 digits entered
      if (newCode.length === 6) {
        setTimeout(() => {
          submitWithCode(newCode);
        }, 300);
      }
    }
  };

  const handleKeypadDelete = () => {
    setTwoFactorCode(twoFactorCode.slice(0, -1));
    setError('');
  };

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease-out'
      }}
    >
      {/* Enhanced Backdrop */}
      <div 
        onClick={onClose}
        style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          zIndex: 1
        }}
      />
      
      {/* Modal Card */}
      <div 
        className="binance-card"
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '28rem',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 100px rgba(240, 185, 11, 0.15)',
          animation: 'scaleIn 0.2s ease-out'
        }}
      >
        <div className="binance-card-header">
          <h2 className="text-2xl font-bold">
            {step === 'username' ? '👤 Change Username' : '🔒 Enter 2FA Code'}
          </h2>
          <p className="text-gray-400 mt-2">
            {step === 'username' 
              ? 'Update your account username' 
              : 'Verify your identity with 2FA'}
          </p>
          {step === 'username' && !requires2FA && (
            <div className="mt-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
              <p className="text-yellow-500 text-sm">
                ⚠️ You must enable 2FA before changing your username. Please enable 2FA in Settings first.
              </p>
            </div>
          )}
        </div>

        <div className="binance-card-body space-y-4">
          {step === 'username' ? (
            // Step 1: Username Input
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Current Username
                </label>
                <input
                  type="text"
                  value={currentUsername}
                  disabled
                  className="binance-input w-full opacity-50 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  New Username
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => {
                    setNewUsername(e.target.value);
                    setError('');
                  }}
                  className="binance-input w-full"
                  placeholder="Enter new username"
                  autoFocus
                />
                <p className="text-xs text-gray-500 mt-1">
                  3-20 characters, letters, numbers, hyphens, and underscores only
                </p>
              </div>
            </>
          ) : (
            // Step 2: 2FA Keypad
            <>
              <div className="text-center mb-4">
                <p className="text-gray-400 text-sm mb-2">Changing username to:</p>
                <p className="text-yellow-500 font-bold text-xl">{newUsername}</p>
              </div>

              {/* PIN Display - Circular Dots */}
              <div className="flex justify-center gap-3 mb-10">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <div
                    key={index}
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: twoFactorCode[index] ? '#F0B90B' : 'rgba(255, 255, 255, 0.2)',
                      boxShadow: twoFactorCode[index] ? '0 0 10px rgba(240, 185, 11, 0.6)' : 'none',
                      transition: 'all 0.2s'
                    }}
                  />
                ))}
              </div>

              {/* Circular Keypad - Mobile Optimized */}
              <div style={{ maxWidth: '280px', margin: '0 auto', width: '100%' }}>
                {/* Row 1: 1 2 3 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                  {[1, 2, 3].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadPress(num.toString())}
                      disabled={loading || twoFactorCode.length >= 6}
                      style={{
                        width: 'calc(33% - 8px)',
                        maxWidth: '75px',
                        height: '70px',
                        aspectRatio: '1',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '28px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: (loading || twoFactorCode.length >= 6) ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!loading && twoFactorCode.length < 6) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                      }}
                      onMouseDown={(e) => {
                        if (!loading && twoFactorCode.length < 6) e.currentTarget.style.transform = 'scale(0.95)';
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
                      onClick={() => handleKeypadPress(num.toString())}
                      disabled={loading || twoFactorCode.length >= 6}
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
                        opacity: (loading || twoFactorCode.length >= 6) ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!loading && twoFactorCode.length < 6) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                      }}
                      onMouseDown={(e) => {
                        if (!loading && twoFactorCode.length < 6) e.currentTarget.style.transform = 'scale(0.95)';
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
                      onClick={() => handleKeypadPress(num.toString())}
                      disabled={loading || twoFactorCode.length >= 6}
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
                        opacity: (loading || twoFactorCode.length >= 6) ? 0.5 : 1
                      }}
                      onMouseEnter={(e) => {
                        if (!loading && twoFactorCode.length < 6) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                      }}
                      onMouseDown={(e) => {
                        if (!loading && twoFactorCode.length < 6) e.currentTarget.style.transform = 'scale(0.95)';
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
                    onClick={() => handleKeypadPress('0')}
                    disabled={loading || twoFactorCode.length >= 6}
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
                      opacity: (loading || twoFactorCode.length >= 6) ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading && twoFactorCode.length < 6) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                    }}
                    onMouseDown={(e) => {
                      if (!loading && twoFactorCode.length < 6) e.currentTarget.style.transform = 'scale(0.95)';
                    }}
                    onMouseUp={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    0
                  </button>
                  
                  <button
                    type="button"
                    onClick={handleKeypadDelete}
                    disabled={loading || twoFactorCode.length === 0}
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
                      opacity: (loading || twoFactorCode.length === 0) ? 0.3 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!loading && twoFactorCode.length > 0) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                    }}
                    onMouseDown={(e) => {
                      if (!loading && twoFactorCode.length > 0) e.currentTarget.style.transform = 'scale(0.95)';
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
            </>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            {step === 'username' ? (
              <>
                <button
                  onClick={onClose}
                  className="btn-secondary flex-1"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleContinueToKeypad}
                  disabled={loading || !requires2FA}
                  className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  title={!requires2FA ? 'You must enable 2FA first' : ''}
                >
                  {!requires2FA ? '🔒 2FA Required' : 'Continue →'}
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setStep('username');
                  setTwoFactorCode('');
                  setError('');
                }}
                className="btn-secondary w-full"
                disabled={loading}
              >
                ← Back
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
