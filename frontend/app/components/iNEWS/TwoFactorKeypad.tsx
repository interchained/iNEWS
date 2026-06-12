'use client';

import { useState } from 'react';
import { getApiUrl } from '@/lib/api';

interface TwoFactorKeypadProps {
  username: string;
  password: string;
  onSuccess: (user: any) => void;
  onBack: () => void;
}

export default function TwoFactorKeypad({ username, password, onSuccess, onBack }: TwoFactorKeypadProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleKeypadClick = (digit: string) => {
    if (code.length < 6) {
      const newCode = code + digit;
      setCode(newCode);
      setError('');
      
      if (newCode.length === 6) {
        setTimeout(() => verifyCode(newCode), 300);
      }
    }
  };

  const verifyCode = async (fullCode: string) => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          username,
          password,
          two_factor_code: fullCode
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Verification failed');
      }

      if (data.success && data.user) {
        onSuccess(data.user);
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err: any) {
      setError(err.message || 'Verification failed');
      setLoading(false);
    }
  };

  const handleDelete = () => {
    setCode(code.slice(0, -1));
    setError('');
  };

  return (
    <>
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-lime-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-lime-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">Two-Factor Authentication</h2>
        <p className="text-sm text-gray-400">
          Enter the 6-digit code from your authenticator app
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
              backgroundColor: code[index] ? '#84cc16' : 'rgba(255, 255, 255, 0.2)',
              boxShadow: code[index] ? '0 0 10px #84cc1699' : 'none',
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

      {/* Circular Keypad */}
      <div style={{ maxWidth: '280px', margin: '0 auto' }}>
        {/* Row 1: 1 2 3 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          {[1, 2, 3].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleKeypadClick(num.toString())}
              disabled={loading}
              className="keypad-btn"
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
              className="keypad-btn"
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
              className="keypad-btn"
            >
              {num}
            </button>
          ))}
        </div>

        {/* Row 4: back 0 delete */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onBack}
            className="keypad-btn-small"
          >
            ← Back
          </button>
          
          <button
            type="button"
            onClick={() => handleKeypadClick('0')}
            disabled={loading}
            className="keypad-btn"
          >
            0
          </button>
          
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading || code.length === 0}
            style={{ opacity: (loading || code.length === 0) ? 0.3 : 1 }}
            className="keypad-btn-icon"
          >
            <svg style={{ width: '28px', height: '28px', color: '#fff' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
            </svg>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg text-sm mt-6 text-center">
          {error}
        </div>
      )}

      {loading && (
        <div className="text-center mt-6">
          <div className="inline-block w-8 h-8 border-2 border-lime-500/30 border-t-lime-500 rounded-full animate-spin"></div>
          <p className="text-gray-400 text-sm mt-2">Verifying...</p>
        </div>
      )}

      <style jsx>{`
        .keypad-btn {
          width: 75px;
          height: 75px;
          border-radius: 50%;
          background: rgba(60, 60, 67, 0.9);
          border: none;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          font-size: 28px;
          font-weight: 300;
          color: #fff;
          cursor: pointer;
          transition: all 0.15s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
        }
        
        .keypad-btn:disabled {
          opacity: 0.5;
        }
        
        .keypad-btn:hover:not(:disabled) {
          background: rgba(70, 70, 77, 1);
        }
        
        .keypad-btn:active:not(:disabled) {
          transform: scale(0.95);
        }

        .keypad-btn-small {
          width: 75px;
          height: 75px;
          border-radius: 50%;
          background: rgba(60, 60, 67, 0.9);
          border: none;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          font-size: 11px;
          color: #fff;
          cursor: pointer;
          transition: all 0.15s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
        }
        
        .keypad-btn-small:hover {
          background: rgba(70, 70, 77, 1);
        }
        
        .keypad-btn-small:active {
          transform: scale(0.95);
        }

        .keypad-btn-icon {
          width: 75px;
          height: 75px;
          border-radius: 50%;
          background: rgba(60, 60, 67, 0.9);
          border: none;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
        }
        
        .keypad-btn-icon:hover:not(:disabled) {
          background: rgba(70, 70, 77, 1);
        }
        
        .keypad-btn-icon:active:not(:disabled) {
          transform: scale(0.95);
        }
      `}</style>
    </>
  );
}
