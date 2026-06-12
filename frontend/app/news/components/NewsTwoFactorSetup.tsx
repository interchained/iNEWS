'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl } from '../../../lib/api';

interface TwoFactorSetupProps {
  onComplete: () => void;
  onSkip?: () => void;
  // Registration flow props
  registrationData?: {
    qrCode: string;
    secret: string;
    recoveryCodes: string[];
    tempToken: string;
  };
}

export default function NewsTwoFactorSetup({ onComplete, onSkip, registrationData }: TwoFactorSetupProps) {
  const [step, setStep] = useState<'qr' | 'verify' | 'recovery'>('qr');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (registrationData) {
      // Use data from registration
      setQrCode(registrationData.qrCode);
      setSecret(registrationData.secret);
      setRecoveryCodes(registrationData.recoveryCodes);
    } else {
      // Fetch for logged-in users
      fetchSetupData();
    }
  }, [registrationData]);

  const fetchSetupData = async () => {
    try {
      const response = await axios.post(apiUrl('/api/inews/auth/2fa/setup'), {}, {
        withCredentials: true
      });

      setQrCode(response.data.qr_code);
      setSecret(response.data.manual_entry_key);
      setRecoveryCodes(response.data.recovery_codes);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate 2FA setup');
    }
  };

  const handleVerify = async (code?: string) => {
    const codeToVerify = code || verificationCode;
    
    if (!codeToVerify || codeToVerify.length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (registrationData) {
        // Registration flow - backend sets HttpOnly cookie automatically
        await axios.post(apiUrl('/api/inews/auth/register/verify-2fa'), {
          temp_token: registrationData.tempToken,
          totp_code: codeToVerify
        }, {
          withCredentials: true
        });
      } else {
        // Settings flow (logged-in user)
        await axios.post(apiUrl('/api/inews/auth/2fa/enable'), 
          { code: codeToVerify },
          { withCredentials: true }
        );
      }

      setStep('recovery');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleKeypadClick = (digit: string) => {
    if (verificationCode.length < 6) {
      const newCode = verificationCode + digit;
      setVerificationCode(newCode);
      setError('');
      
      if (newCode.length === 6) {
        setTimeout(() => handleVerify(newCode), 300);
      }
    }
  };

  const handleDelete = () => {
    setVerificationCode(verificationCode.slice(0, -1));
    setError('');
  };

  const handleDownloadRecoveryCodes = () => {
    const blob = new Blob([recoveryCodes.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyRecoveryCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
  };

  console.log('[HostingTwoFactorSetup] Rendering modal, step:', step, 'error:', error);
  
  return (
    <div className="modal-backdrop">
      <div 
        className="modal-content max-w-2xl w-full mx-3 sm:mx-4 max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col"
        style={{ backgroundColor: '#1c1c1e', borderRadius: '20px' }}
      >
        <div className="flex justify-between items-center mb-4 sm:mb-6 px-4 sm:px-6 pt-4 sm:pt-6 flex-shrink-0">
          <h2 className="text-base sm:text-xl md:text-2xl font-bold text-white leading-tight">🔐 Two-Factor Authentication</h2>
          {onSkip && (
            <button
              onClick={onSkip}
              className="text-gray-400 hover:text-white text-2xl sm:text-3xl w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-white bg-opacity-20 flex-shrink-0 ml-2"
            >
              ×
            </button>
          )}
        </div>

        <div className="px-4 sm:px-6 pb-6 sm:pb-8 overflow-y-auto flex-1">
          {step === 'qr' && (
            <div className="space-y-3 sm:space-y-4">
              <div className="text-center mb-2 sm:mb-3">
                <p className="text-gray-400 text-xs sm:text-sm">
                  Add an extra layer of security to your account
                </p>
              </div>

              <div className="text-center">
                <p className="text-white text-sm sm:text-base mb-3 sm:mb-4">
                  Scan this QR code with your authenticator app
                </p>
                {qrCode && (
                  <div className="inline-block p-2 sm:p-3 bg-white rounded-xl sm:rounded-2xl" style={{ maxWidth: '200px', width: '100%' }}>
                    <img src={qrCode} alt="2FA QR Code" style={{ width: '100%', height: 'auto', display: 'block' }} />
                  </div>
                )}
              </div>

              <div className="mt-3 sm:mt-4">
                <p className="text-xs sm:text-sm text-gray-400 mb-2">Or enter this key manually:</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={secret}
                    readOnly
                    className="flex-1 min-w-0"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(60, 60, 67, 0.6)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#fff',
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      outline: 'none',
                      WebkitAppearance: 'none'
                    }}
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(secret)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'rgba(75, 85, 99, 0.3)',
                      border: '1px solid rgba(75, 85, 99, 0.5)',
                      color: '#9CA3AF',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      whiteSpace: 'nowrap',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.5)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.3)'}
                  >
                    📋 Copy
                  </button>
                </div>
              </div>

              <button
                onClick={() => setStep('verify')}
                className="w-full mt-4 sm:mt-6"
                style={{
                  padding: '13px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)',
                  border: 'none',
                  color: '#000',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(132, 204, 22, 0.3)',
                  transition: 'all 0.2s',
                  WebkitTapHighlightColor: 'transparent',
                  touchAction: 'manipulation'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                Continue
              </button>

              {onSkip && (
                <button
                  onClick={onSkip}
                  className="w-full mt-2"
                  style={{
                    padding: '13px',
                    borderRadius: '10px',
                    background: 'rgba(75, 85, 99, 0.3)',
                    border: '1px solid rgba(75, 85, 99, 0.5)',
                    color: '#9CA3AF',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    WebkitTapHighlightColor: 'transparent',
                    touchAction: 'manipulation'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.5)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.3)'}
                >
                  Skip for now
                </button>
              )}
            </div>
          )}

          {step === 'verify' && (
            <>
              <div className="text-center mb-4 sm:mb-6">
                <p className="text-gray-400 text-xs sm:text-sm">
                  Enter the 6-digit code from your authenticator app
                </p>
              </div>

              {/* PIN Display - Circular dots */}
              <div className="flex justify-center gap-2 sm:gap-3 mb-10 sm:mb-12">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <div
                    key={index}
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: verificationCode[index] ? '#84cc16' : 'rgba(255, 255, 255, 0.2)',
                      boxShadow: verificationCode[index] ? '0 0 10px rgba(132, 204, 22, 0.6)' : 'none',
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
                value={verificationCode}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^0-9]/g, '');
                  if (value.length <= 6) {
                    setVerificationCode(value);
                    setError('');
                    
                    if (value.length === 6) {
                      setTimeout(() => handleVerify(value), 300);
                    }
                  }
                }}
                style={{ opacity: 0, position: 'absolute', pointerEvents: 'none' }}
                autoFocus
                maxLength={6}
              />

              {/* iPhone-Style Circular Keypad */}
              <div style={{ maxWidth: '260px', margin: '0 auto' }}>
                {/* Row 1: 1 2 3 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                  {[1, 2, 3].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadClick(num.toString())}
                      disabled={loading}
                      style={{
                        width: '68px',
                        height: '68px',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '26px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: loading ? 0.5 : 1,
                        WebkitTapHighlightColor: 'transparent',
                        touchAction: 'manipulation',
                        userSelect: 'none'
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
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                  {[4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadClick(num.toString())}
                      disabled={loading}
                      style={{
                        width: '68px',
                        height: '68px',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '26px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: loading ? 0.5 : 1,
                        WebkitTapHighlightColor: 'transparent',
                        touchAction: 'manipulation',
                        userSelect: 'none'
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
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                  {[7, 8, 9].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleKeypadClick(num.toString())}
                      disabled={loading}
                      style={{
                        width: '68px',
                        height: '68px',
                        borderRadius: '50%',
                        background: 'rgba(60, 60, 67, 0.9)',
                        border: 'none',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                        fontSize: '26px',
                        fontWeight: '300',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: loading ? 0.5 : 1,
                        WebkitTapHighlightColor: 'transparent',
                        touchAction: 'manipulation',
                        userSelect: 'none'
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

                {/* Row 4: back 0 delete */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setStep('qr')}
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      background: 'rgba(60, 60, 67, 0.9)',
                      border: 'none',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                      fontSize: '11px',
                      color: '#fff',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                      userSelect: 'none'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(70, 70, 77, 1)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)'}
                    onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.95)'}
                    onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    ← Back
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => handleKeypadClick('0')}
                    disabled={loading}
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      background: 'rgba(60, 60, 67, 0.9)',
                      border: 'none',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                      fontSize: '26px',
                      fontWeight: '300',
                      color: '#fff',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      opacity: loading ? 0.5 : 1,
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                      userSelect: 'none'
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
                    disabled={loading || verificationCode.length === 0}
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '50%',
                      background: 'rgba(60, 60, 67, 0.9)',
                      border: 'none',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      opacity: (loading || verificationCode.length === 0) ? 0.3 : 1,
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                      userSelect: 'none'
                    }}
                    onMouseEnter={(e) => {
                      if (!loading && verificationCode.length > 0) e.currentTarget.style.background = 'rgba(70, 70, 77, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(60, 60, 67, 0.9)';
                    }}
                    onMouseDown={(e) => {
                      if (!loading && verificationCode.length > 0) e.currentTarget.style.transform = 'scale(0.95)';
                    }}
                    onMouseUp={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    <svg style={{ width: '24px', height: '24px', color: '#fff' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                    </svg>
                  </button>
                </div>
              </div>

              {error && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  marginTop: '16px'
                }}>
                  <p style={{ color: '#f87171', fontSize: '13px', textAlign: 'center', margin: 0 }}>{error}</p>
                </div>
              )}

              {loading && (
                <div style={{ textAlign: 'center', marginTop: '16px' }}>
                  <div style={{
                    display: 'inline-block',
                    width: '28px',
                    height: '28px',
                    border: '2px solid rgba(132, 204, 22, 0.3)',
                    borderTopColor: '#84cc16',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <p style={{ color: '#9ca3af', fontSize: '13px', marginTop: '6px' }}>Verifying...</p>
                </div>
              )}
            </>
          )}

          {step === 'recovery' && (
            <div className="space-y-4 sm:space-y-5">
              <div style={{
                background: 'rgba(132, 204, 22, 0.1)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '10px',
                padding: '12px 14px'
              }}>
                <h3 style={{ color: '#84cc16', fontWeight: '700', marginBottom: '6px', fontSize: '14px' }}>
                  ⚠️ Save Your Recovery Codes
                </h3>
                <p style={{ fontSize: '12px', color: '#d1d5db', margin: 0, lineHeight: '1.5' }}>
                  Store these codes in a safe place. You can use them to access your account if you lose your authenticator device.
                </p>
              </div>

              <div style={{
                background: 'rgba(30, 30, 30, 0.6)',
                borderRadius: '10px',
                padding: '12px'
              }}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '6px',
                  marginBottom: '12px'
                }}>
                  {recoveryCodes.map((code, index) => (
                    <div
                      key={index}
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '10px',
                        background: 'rgba(60, 60, 67, 0.9)',
                        padding: '7px 5px',
                        borderRadius: '6px',
                        textAlign: 'center',
                        color: '#fff',
                        letterSpacing: '0.3px'
                      }}
                    >
                      {code}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={handleCopyRecoveryCodes}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '10px',
                      background: 'rgba(75, 85, 99, 0.3)',
                      border: '1px solid rgba(75, 85, 99, 0.5)',
                      color: '#9CA3AF',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.5)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.3)'}
                  >
                    📋 Copy
                  </button>
                  <button
                    onClick={handleDownloadRecoveryCodes}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '10px',
                      background: 'rgba(75, 85, 99, 0.3)',
                      border: '1px solid rgba(75, 85, 99, 0.5)',
                      color: '#9CA3AF',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.5)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(75, 85, 99, 0.3)'}
                  >
                    💾 Download
                  </button>
                </div>
              </div>

              <button
                onClick={onComplete}
                className="w-full"
                style={{
                  padding: '13px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)',
                  border: 'none',
                  color: '#000',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(132, 204, 22, 0.3)',
                  transition: 'all 0.2s',
                  WebkitTapHighlightColor: 'transparent',
                  touchAction: 'manipulation'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                ✓ I've Saved My Codes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
