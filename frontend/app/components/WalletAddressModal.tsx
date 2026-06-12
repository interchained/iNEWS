'use client';

import { useState } from 'react';

interface WalletAddressModalProps {
  isOpen: boolean;
  tierName: string;
  price: number;
  isUpgrade: boolean;
  onConfirm: (walletAddress: string) => void;
  onCancel: () => void;
  loading?: boolean;
}

export default function WalletAddressModal({
  isOpen,
  tierName,
  price,
  isUpgrade,
  onConfirm,
  onCancel,
  loading = false
}: WalletAddressModalProps) {
  const [walletAddress, setWalletAddress] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (walletAddress.trim()) {
      onConfirm(walletAddress.trim());
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => {
      if (e.target === e.currentTarget && !loading) {
        onCancel();
      }
    }}>
      <div 
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '90vw',
          width: '500px',
          position: 'relative'
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid rgba(234, 179, 8, 0.3)', paddingBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <h2 style={{ 
              fontSize: '24px', 
              fontWeight: 900, 
              background: 'linear-gradient(to right, #eab308, #ca8a04)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              {isUpgrade ? '⬆️ Upgrade Subscription' : '🎯 Subscribe to ' + tierName}
            </h2>
            <button
              onClick={onCancel}
              disabled={loading}
              style={{
                color: loading ? '#6b7280' : '#9ca3af',
                fontSize: '24px',
                background: 'none',
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                padding: '4px 8px'
              }}
            >
              ✕
            </button>
          </div>
          <p style={{ color: '#9ca3af', fontSize: '14px' }}>
            {isUpgrade ? `Extend your subscription and upgrade to ${tierName}` : `Get started with ${tierName} membership`}
          </p>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Price Badge */}
          <div style={{
            textAlign: 'center',
            padding: '1rem',
            background: 'linear-gradient(to right, rgba(234, 179, 8, 0.1), rgba(202, 138, 4, 0.1))',
            borderRadius: '12px',
            border: '1px solid rgba(234, 179, 8, 0.3)'
          }}>
            <div style={{ fontSize: '32px', fontWeight: 900, color: '#eab308', marginBottom: '0.25rem' }}>${price}</div>
            <div style={{ fontSize: '14px', color: '#9ca3af' }}>
              {isUpgrade ? 'Upgrade + 30 Days Extension' : '30 Days Access'}
            </div>
          </div>

          {/* Wallet Address Input */}
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: '#d1d5db', marginBottom: '0.5rem' }}>
              ITC Wallet Address (Optional)
            </label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'rgba(17, 24, 39, 0.5)',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: 'white',
                fontFamily: 'monospace',
                fontSize: '14px',
                outline: 'none'
              }}
              placeholder="Enter your ITC wallet address..."
              disabled={loading}
              autoFocus
              onFocus={(e) => e.target.style.borderColor = '#eab308'}
              onBlur={(e) => e.target.style.borderColor = '#374151'}
            />
            <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '0.5rem' }}>
              💡 <strong style={{ color: '#eab308' }}>Pro Tip:</strong> Add your wallet to enable automatic node registration for managed VPS hosting!
            </p>
          </div>

          {/* Benefits */}
          <div style={{
            background: 'rgba(30, 58, 138, 0.2)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '8px',
            padding: '1rem'
          }}>
            <div style={{ fontSize: '14px', color: '#93c5fd', fontWeight: 700, marginBottom: '0.5rem' }}>✨ Why add your wallet?</div>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '12px', color: '#d1d5db', listStyle: 'none', padding: 0 }}>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <span style={{ color: '#4ade80', marginTop: '0.125rem' }}>✓</span>
                <span>Auto-register managed nodes when provisioned</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <span style={{ color: '#4ade80', marginTop: '0.125rem' }}>✓</span>
                <span>Seamless VPS deployment with zero manual setup</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <span style={{ color: '#4ade80', marginTop: '0.125rem' }}>✓</span>
                <span>Start earning rewards immediately</span>
              </li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => onConfirm('')}
              disabled={loading}
              style={{
                flex: 1,
                padding: '12px 24px',
                background: loading ? '#4b5563' : '#374151',
                borderRadius: '8px',
                fontWeight: 700,
                border: 'none',
                color: 'white',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.5 : 1,
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => !loading && (e.currentTarget.style.background = '#4b5563')}
              onMouseLeave={(e) => !loading && (e.currentTarget.style.background = '#374151')}
            >
              Skip for Now
            </button>
            <button
              type="submit"
              disabled={loading || !walletAddress.trim()}
              style={{
                flex: 1,
                padding: '12px 24px',
                background: (loading || !walletAddress.trim()) 
                  ? 'linear-gradient(to right, #374151, #1f2937)' 
                  : 'linear-gradient(to right, #eab308, #ca8a04)',
                borderRadius: '8px',
                fontWeight: 700,
                border: 'none',
                color: 'white',
                cursor: (loading || !walletAddress.trim()) ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                boxShadow: (loading || !walletAddress.trim()) ? 'none' : '0 10px 15px -3px rgba(234, 179, 8, 0.3)'
              }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid white',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  Creating...
                </span>
              ) : (
                'Continue with Wallet'
              )}
            </button>
          </div>
        </form>

        {/* Footer */}
        <div style={{ 
          padding: '1rem 1.5rem', 
          background: 'rgba(17, 24, 39, 0.5)', 
          borderTop: '1px solid rgba(234, 179, 8, 0.2)',
          marginTop: '1rem'
        }}>
          <p style={{ fontSize: '12px', textAlign: 'center', color: '#6b7280' }}>
            🔒 Your wallet address will be used for managed node auto-registration only
          </p>
        </div>

        {/* Spinner Animation */}
        <style jsx>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}
