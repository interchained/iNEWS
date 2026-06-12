'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl } from '@/lib/api';

interface CustomizeInviteCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCode: string;
  isCustomized: boolean;
  onSuccess: (newCode: string) => void;
}

export default function CustomizeInviteCodeModal({
  isOpen,
  onClose,
  currentCode,
  isCustomized,
  onSuccess
}: CustomizeInviteCodeModalProps) {
  const [customText, setCustomText] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [previewCode, setPreviewCode] = useState('');

  const baseCode = currentCode.includes('-') ? currentCode.split('-')[0] : currentCode;

  useEffect(() => {
    if (customText) {
      const sanitized = customText.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      setPreviewCode(`${baseCode}-${sanitized}`);
    } else {
      setPreviewCode(baseCode);
    }
  }, [customText, baseCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customText.trim()) {
      setError('Please enter custom text');
      return;
    }

    if (customText.length > 15) {
      setError('Custom text must be 15 characters or less');
      return;
    }

    const sanitized = customText.replace(/[^A-Za-z0-9_-]/g, '');
    if (sanitized.length !== customText.length) {
      setError('Only letters, numbers, hyphens, and underscores are allowed');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        apiUrl('/api/auth/customize-invite-code'),
        { custom_text: customText },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      onSuccess(response.data.invite_code);
      onClose();
      
      setTimeout(() => {
        alert(`✅ ${response.data.message}\n\nYour new code: ${response.data.invite_code}`);
      }, 100);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to customize invite code');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  if (isCustomized) {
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
            <h2 className="text-2xl font-bold">🎁 Customize Invite Code</h2>
            <p className="text-gray-400 mt-2">Code customization status</p>
          </div>

          <div className="binance-card-body text-center space-y-4">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
              <p className="text-lg text-gray-300 mb-2">
                You have already customized your invite code!
              </p>
              <p className="text-yellow-500 font-mono text-2xl font-bold tracking-wider mb-2">{currentCode}</p>
              <p className="text-sm text-gray-400">
                Each account can only customize their code once to maintain authenticity.
              </p>
            </div>

            <button
              onClick={onClose}
              className="binance-btn-secondary w-full"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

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
          <h2 className="text-2xl font-bold">✨ Customize Your Invite Code</h2>
          <p className="text-gray-400 mt-2">Make your code memorable and unique</p>
          
          <div className="mt-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
            <p className="text-yellow-500 text-sm font-semibold mb-2">⚠️ Important</p>
            <ul className="text-xs text-gray-300 space-y-1 text-left">
              <li>• You can only customize your code <strong>once</strong></li>
              <li>• Maximum 15 characters</li>
              <li>• Letters, numbers, hyphens, and underscores only</li>
              <li>• Choose wisely - this cannot be changed later!</li>
            </ul>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="binance-card-body space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Current Code
              </label>
              <div className="binance-input text-center bg-gray-800/50 cursor-not-allowed">
                <p className="font-mono text-xl text-gray-400">{baseCode}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Add Custom Text
              </label>
              <input
                type="text"
                value={customText}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  if (val.length <= 15) {
                    setCustomText(val);
                    setError('');
                  }
                }}
                placeholder="NODEMASTER"
                className="binance-input w-full text-center font-mono text-xl"
                maxLength={15}
                disabled={isLoading}
                autoFocus
              />
              <p className="text-xs text-gray-400 mt-1 text-right">
                {customText.length}/15 characters
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Preview
              </label>
              <div className="binance-input text-center bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border-yellow-500/50">
                <p className="font-mono text-2xl text-yellow-500 font-bold tracking-wider">
                  {previewCode}
                </p>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="binance-btn-secondary flex-1"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="binance-btn flex-1"
                disabled={isLoading || !customText.trim()}
              >
                {isLoading ? 'Customizing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
