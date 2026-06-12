'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { gsap } from 'gsap';
import Footer from '../../components/Footer';
import TwoFactorVerify from '../../components/TwoFactorVerify';
import TwoFactorSetup from '../../components/TwoFactorSetup';
import AuthNavLinks from '../../components/AuthNavLinks';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import { apiUrl } from '../../../lib/api';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [tempToken, setTempToken] = useState('');
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Allow login during maintenance - check if already logged in
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      
      if (token && userStr) {
        router.push('/dashboard');
        return;
      }

      // Show login form with animation
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 50, scale: 0.9 },
          { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" }
        );
      }
    };
    
    checkAuth();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(apiUrl('/api/auth/login'), {
        username,
        password
      });

      // Check if 2FA is required
      if (response.data.requires_2fa) {
        setTempUsername(response.data.username);
        setShow2FA(true);
        setLoading(false);
        return;
      }

      const token = response.data.access_token;
      const userData = response.data.user;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      
      // Check if user has 2FA enabled or has skipped setup
      const has2FASkipped = localStorage.getItem(`2fa_setup_skipped_${userData.username}`);
      
      // Check 2FA status
      try {
        const statusResponse = await axios.get(apiUrl('/api/auth/2fa/status'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        // If 2FA is not enabled and user hasn't skipped, show setup modal
        if (!statusResponse.data.enabled && !has2FASkipped) {
          setTempToken(token);
          setShow2FASetup(true);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Failed to check 2FA status:', err);
      }
      
      // Check maintenance mode before redirecting
      try {
        const maintenanceResponse = await axios.get(apiUrl('/api/monitoring/public/maintenance'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        // If maintenance is active and user is a regular operator, redirect to maintenance page
        if (maintenanceResponse.data.enabled && 
            userData.role !== 'super_admin' && 
            userData.role !== 'moderator') {
          window.location.href = '/maintenance';
          return;
        }
      } catch (err) {
        console.error('Failed to check maintenance mode:', err);
      }
      
      // Use window.location for hard redirect to avoid hydration errors
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed. Please check your credentials.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handle2FASuccess = async (token: string, user: any) => {
    setShow2FA(false);
    
    // Check maintenance mode before redirecting
    try {
      const maintenanceResponse = await axios.get(apiUrl('/api/monitoring/public/maintenance'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // If maintenance is active and user is a regular operator, redirect to maintenance page
      if (maintenanceResponse.data.enabled && 
          user.role !== 'super_admin' && 
          user.role !== 'moderator') {
        window.location.href = '/maintenance';
        return;
      }
    } catch (err) {
      console.error('Failed to check maintenance mode:', err);
    }
    
    window.location.href = '/dashboard';
  };

  const handle2FACancel = () => {
    setShow2FA(false);
    setPassword('');
    setError('');
  };

  const handle2FASetupComplete = async () => {
    setShow2FASetup(false);
    const token = localStorage.getItem('token');
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    
    // Check maintenance mode before redirecting
    if (token) {
      try {
        const maintenanceResponse = await axios.get(apiUrl('/api/monitoring/public/maintenance'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        // If maintenance is active and user is a regular operator, redirect to maintenance page
        if (maintenanceResponse.data.enabled && 
            userData.role !== 'super_admin' && 
            userData.role !== 'moderator') {
          window.location.href = '/maintenance';
          return;
        }
      } catch (err) {
        console.error('Failed to check maintenance mode:', err);
      }
    }
    
    window.location.href = '/dashboard';
  };

  const handle2FASetupSkip = async () => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    // Remember that user skipped 2FA setup
    localStorage.setItem(`2fa_setup_skipped_${userData.username}`, 'true');
    setShow2FASetup(false);
    
    // Check maintenance mode before redirecting
    if (token) {
      try {
        const maintenanceResponse = await axios.get(apiUrl('/api/monitoring/public/maintenance'), {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        // If maintenance is active and user is a regular operator, redirect to maintenance page
        if (maintenanceResponse.data.enabled && 
            userData.role !== 'super_admin' && 
            userData.role !== 'moderator') {
          window.location.href = '/maintenance';
          return;
        }
      } catch (err) {
        console.error('Failed to check maintenance mode:', err);
      }
    }
    
    window.location.href = '/dashboard';
  };

  return (
    <>
      {show2FA && (
        <TwoFactorVerify
          username={tempUsername}
          onSuccess={handle2FASuccess}
          onCancel={handle2FACancel}
        />
      )}
      
      {show2FASetup && (
        <TwoFactorSetup
          onComplete={handle2FASetupComplete}
          onSkip={handle2FASetupSkip}
        />
      )}
      
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      <AnimatedPatternBackground />
      <div ref={cardRef} className="mining-card w-full max-w-md p-6 md:p-8 shadow-2xl relative z-20 mb-6">
        <div className="text-center mb-6 md:mb-8">
          <div className="inline-block p-3 md:p-4 bg-yellow-500 rounded-xl mb-4 shadow-xl">
            <img 
              src="/images/interchained-logo.png" 
              alt="Interchained Logo" 
              className="w-16 h-16 md:w-20 md:h-20 object-contain"
              style={{ imageRendering: 'crisp-edges' }}
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold gradient-text mb-2">
            Interchained Node Operators Protocol
          </h1>
          <p className="text-gray-400 text-sm md:text-base">Professional Blockchain Infrastructure</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 md:space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mining-input w-full"
              placeholder="Enter your username"
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-300">
                Password
              </label>
              <a 
                href="/auth/recover" 
                className="text-xs text-yellow-500 hover:text-yellow-400"
              >
                Forgot password?
              </a>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mining-input w-full"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <div className="bg-red-900 bg-opacity-30 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mining-btn w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Signing in...
              </span>
            ) : (
              '🔐 Sign In'
            )}
          </button>

          <AuthNavLinks
            links={[
              { label: 'Register Here', href: '/auth/register', icon: '🎯', variant: 'primary' },
              { label: 'Subscribe Now', href: '/subscribe', icon: '💎', variant: 'accent' },
              { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
              { label: 'Back to Home', href: '/', icon: '🏠', variant: 'secondary' },
            ]}
          />
        </form>
      </div>

      <div className="w-full max-w-4xl mt-auto relative z-10">
        <div className="mining-card p-3 sm:p-4 backdrop-blur-lg bg-opacity-80">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-gray-400 text-xs sm:text-sm text-center sm:text-left">
              © 2025 Interchained • Professional Node Infrastructure
            </p>
            <div className="flex flex-wrap gap-2 sm:gap-3 justify-center">
              <a href="https://interchained.org" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-500 transition-colors text-xs sm:text-sm">
                🌐 Website
              </a>
              <a href="https://github.com/interchained" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-500 transition-colors text-xs sm:text-sm">
                💻 GitHub
              </a>
              <a href="https://x.com/interchained" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-500 transition-colors text-xs sm:text-sm">
                🐦 X
              </a>
              <a href="https://t.me/interchained_itc" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-500 transition-colors text-xs sm:text-sm">
                ✈️ Telegram
              </a>
            </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
