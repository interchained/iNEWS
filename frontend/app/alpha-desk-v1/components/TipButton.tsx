'use client';

import { getApiUrl } from '@/lib/api';

import { useState } from 'react';
import { DollarSign, Heart, Zap, X } from 'lucide-react';



interface TipButtonProps {
  recipientUsername: string;
  postId?: string;
  variant?: 'profile' | 'post' | 'compact';
}

export function TipButton({ recipientUsername, postId, variant = 'profile' }: TipButtonProps) {
  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const quickAmounts = [1, 5, 10, 25, 50];

  const handleSendTip = async () => {
    const tipAmount = parseFloat(amount);
    
    if (isNaN(tipAmount) || tipAmount <= 0) {
      setError('Enter a valid amount');
      return;
    }

    if (tipAmount > 1000) {
      setError('Maximum tip is $1000');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/tips/send`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          recipient_username: recipientUsername,
          amount: tipAmount,
          message: message.trim(),
          post_id: postId || null
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          setShowModal(false);
          setSuccess(false);
          setAmount('');
          setMessage('');
        }, 2000);
      } else {
        setError(data.detail || 'Failed to send tip');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setShowModal(true)}
        style={{
          padding: variant === 'profile' ? '12px 24px' : '8px 16px',
          background: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
          border: 'none',
          borderRadius: '8px',
          color: 'white',
          fontWeight: 'bold',
          fontSize: variant === 'profile' ? '14px' : '12px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          transition: 'all 0.3s',
          boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(245, 158, 11, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(245, 158, 11, 0.3)';
        }}
      >
        <Heart style={{ width: variant === 'profile' ? '18px' : '14px', height: variant === 'profile' ? '18px' : '14px' }} />
        <span>Tip Creator</span>
      </button>

      {/* Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          animation: 'fadeIn 0.2s ease-out'
        }} onClick={() => setShowModal(false)}>
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              backdropFilter: 'blur(16px)',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '480px',
              width: '90%',
              position: 'relative',
              animation: 'slideUp 0.3s ease-out'
            }}
          >
            {/* Close Button */}
            <button
              onClick={() => setShowModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              <X style={{ width: '18px', height: '18px', color: 'white' }} />
            </button>

            {success ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  background: 'linear-gradient(135deg, #C9B896 0%, #22c55e 100%)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                  animation: 'scaleIn 0.3s ease-out'
                }}>
                  <Heart style={{ width: '32px', height: '32px', color: 'white', fill: 'white' }} />
                </div>
                <h2 style={{
                  fontSize: '24px',
                  fontWeight: 'bold',
                  color: 'white',
                  marginBottom: '8px'
                }}>
                  Tip Sent!
                </h2>
                <p style={{ color: '#a1a1aa' }}>
                  ${amount} sent to @{recipientUsername}
                </p>
              </div>
            ) : (
              <>
                {/* Header */}
                <div style={{ marginBottom: '24px' }}>
                  <h2 style={{
                    fontSize: '24px',
                    fontWeight: 'bold',
                    background: 'linear-gradient(90deg, white 0%, #f59e0b 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginBottom: '8px'
                  }}>
                    Send a Tip
                  </h2>
                  <p style={{ color: '#a1a1aa', fontSize: '14px' }}>
                    Support @{recipientUsername} with USDx
                  </p>
                </div>

                {/* Quick Amounts */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', color: 'white', fontSize: '14px', fontWeight: 'bold', marginBottom: '12px' }}>
                    Quick Amount
                  </label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {quickAmounts.map((amt) => (
                      <button
                        key={amt}
                        onClick={() => setAmount(amt.toString())}
                        style={{
                          padding: '8px 16px',
                          background: amount === amt.toString() 
                            ? 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)'
                            : 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid ' + (amount === amt.toString() ? '#f59e0b' : 'rgba(255, 255, 255, 0.2)'),
                          borderRadius: '8px',
                          color: 'white',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Amount */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', color: 'white', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
                    Custom Amount
                  </label>
                  <div style={{ position: 'relative' }}>
                    <DollarSign style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '20px',
                      height: '20px',
                      color: '#71717a'
                    }} />
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Enter amount"
                      min="0.01"
                      max="1000"
                      step="0.01"
                      style={{
                        width: '100%',
                        padding: '12px 12px 12px 40px',
                        background: 'rgba(0, 0, 0, 0.3)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '16px',
                        outline: 'none'
                      }}
                    />
                  </div>
                </div>

                {/* Message */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', color: 'white', fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
                    Message (Optional)
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Add a message..."
                    maxLength={200}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '14px',
                      outline: 'none',
                      resize: 'none'
                    }}
                  />
                </div>

                {/* Error */}
                {error && (
                  <div style={{
                    padding: '12px',
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '8px',
                    color: '#ef4444',
                    fontSize: '14px',
                    marginBottom: '16px'
                  }}>
                    {error}
                  </div>
                )}

                {/* Send Button */}
                <button
                  onClick={handleSendTip}
                  disabled={loading || !amount || parseFloat(amount) <= 0}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: loading || !amount || parseFloat(amount) <= 0
                      ? 'rgba(255, 255, 255, 0.1)'
                      : 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '16px',
                    cursor: loading || !amount || parseFloat(amount) <= 0 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    opacity: loading || !amount || parseFloat(amount) <= 0 ? 0.5 : 1,
                    transition: 'all 0.2s'
                  }}
                >
                  {loading ? (
                    <>
                      <div style={{
                        width: '16px',
                        height: '16px',
                        border: '2px solid rgba(255, 255, 255, 0.3)',
                        borderTop: '2px solid white',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite'
                      }}></div>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Zap style={{ width: '18px', height: '18px' }} />
                      <span>Send ${amount || '0'} Tip</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes scaleIn {
          from {
            transform: scale(0);
          }
          to {
            transform: scale(1);
          }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
