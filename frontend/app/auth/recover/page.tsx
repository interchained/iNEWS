'use client';

import { apiUrl } from '../../../lib/api';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import AuthNavLinks from '../../components/AuthNavLinks';

export default function PasswordRecoveryPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isRecoveryCode, setIsRecoveryCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!username || !code || !newPassword || !confirmPassword) {
      setError('All fields are required');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(apiUrl('/api/auth/password-recovery'), {
        username: username.trim(),
        code: code.trim(),
        new_password: newPassword,
        is_recovery: isRecoveryCode
      });

      setSuccess(response.data.message || 'Password reset successfully!');
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push('/auth/login');
      }, 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || 'Failed to reset password';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      <AnimatedPatternBackground />

      <div className="mining-card max-w-md w-full p-4 md:p-8 relative z-20">
        <div className="text-center mb-6 md:mb-8">
          <div className="inline-block p-2 md:p-3 bg-yellow-500 rounded-xl mb-3 md:mb-4 shadow-xl">
            <img 
              src="/images/interchained-logo.png" 
              alt="Interchained Logo" 
              className="w-12 h-12 md:w-16 md:h-16 object-contain"
              style={{ imageRendering: 'crisp-edges' }}
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold gradient-text mb-2">Password Recovery</h1>
          <p className="text-gray-400 text-xs md:text-sm">
            Reset your password using your 2FA code
          </p>
        </div>

        {success && (
          <div className="mb-6 p-4 bg-green-500/10 border border-green-500/50 rounded-lg">
            <p className="text-green-400 text-center">{success}</p>
            <p className="text-gray-400 text-xs text-center mt-2">Redirecting to login...</p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg">
            <p className="text-red-400 text-center">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 md:space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mining-input w-full"
              placeholder="Enter your username"
              disabled={loading || !!success}
              required
              style={{
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              {isRecoveryCode ? 'Recovery Code' : '2FA Code'}
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mining-input font-mono w-full"
              placeholder={isRecoveryCode ? "XXXX-XXXX" : "123456"}
              disabled={loading || !!success}
              required
              style={{
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
              }}
            />
            <button
              type="button"
              onClick={() => setIsRecoveryCode(!isRecoveryCode)}
              className="text-xs text-yellow-500 hover:text-yellow-400 active:text-yellow-300 mt-2 py-1"
              disabled={loading || !!success}
              style={{
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
                userSelect: 'none',
              }}
            >
              {isRecoveryCode ? 'Use 2FA Code instead' : 'Use Recovery Code instead'}
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mining-input w-full"
              placeholder="At least 8 characters"
              disabled={loading || !!success}
              required
              minLength={8}
              style={{
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mining-input w-full"
              placeholder="Re-enter new password"
              disabled={loading || !!success}
              required
              minLength={8}
              style={{
                WebkitTapHighlightColor: 'transparent',
                touchAction: 'manipulation',
              }}
            />
          </div>

          <button
            type="submit"
            className="mining-btn w-full py-3 md:py-3"
            disabled={loading || !!success}
            style={{
              WebkitTapHighlightColor: 'transparent',
              touchAction: 'manipulation',
              userSelect: 'none',
            }}
          >
            {loading ? 'Resetting Password...' : 'Reset Password'}
          </button>

          <AuthNavLinks
            links={[
              { label: 'Sign In', href: '/auth/login', icon: '🔐', variant: 'primary' },
              { label: 'Register Here', href: '/auth/register', icon: '🎯', variant: 'secondary' },
              { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
              { label: 'Back to Home', href: '/', icon: '🏠', variant: 'secondary' },
            ]}
          />
        </form>

        <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <p className="text-xs text-gray-400 leading-relaxed">
            <strong className="text-blue-400">📌 Note:</strong> Password recovery requires 2FA to be enabled on your account. 
            If you don't have access to your 2FA codes, please contact support via{' '}
            <a href="https://t.me/interchained_itc" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 transition-colors">
              Telegram
            </a>.
          </p>
        </div>
      </div>
    </div>
  );
}
