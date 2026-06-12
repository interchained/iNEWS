'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { gsap } from 'gsap';
import Footer from '../../components/Footer';
import TwoFactorSetup from '../../components/TwoFactorSetup';
import AuthNavLinks from '../../components/AuthNavLinks';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import { apiUrl } from '../../../lib/api';

export default function RegisterForm() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [subscriptionToken, setSubscriptionToken] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [registeredUsername, setRegisteredUsername] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check maintenance mode - allow subscription registration, block regular registration
    const checkMaintenanceAndAuth = async () => {
      // Get subscription token from URL first
      const token = searchParams.get('token');
      const refCode = searchParams.get('ref');
      
      if (token) {
        setSubscriptionToken(token);
      }
      if (refCode) {
        setReferralCode(refCode);
      }

      try {
        // Check maintenance mode
        const maintenanceResponse = await axios.get(apiUrl('/api/monitoring/public/maintenance'));
        
        // If maintenance is active and no subscription token, block registration
        if (maintenanceResponse.data.enabled && !token) {
          router.push('/maintenance');
          return;
        }
      } catch (err) {
        console.error('Failed to check maintenance mode:', err);
      }

      // Check if already logged in
      const existingToken = localStorage.getItem('token');
      if (existingToken) {
        router.push('/dashboard');
        return;
      }
    };

    checkMaintenanceAndAuth();
  }, [searchParams, router]);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 50, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" }
      );
    }
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload: any = {
        username,
        email,
        password,
        role: 'operator',
      };

      if (subscriptionToken) {
        payload.subscription_token = subscriptionToken;
        if (walletAddress.trim()) {
          payload.wallet_address = walletAddress.trim();
        }
      } else if (referralCode) {
        payload.referral_code = referralCode;
      }

      const response = await axios.post(apiUrl('/api/auth/register'), payload);

      // Auto-login after registration
      const loginResponse = await axios.post(apiUrl('/api/auth/login'), {
        username,
        password
      });

      if (loginResponse.data.access_token) {
        localStorage.setItem('token', loginResponse.data.access_token);
        localStorage.setItem('user', JSON.stringify(loginResponse.data.user));
        
        setRegisteredUsername(response.data.username);
        alert(`Welcome! Your invite code: ${response.data.invite_code}\n\nLet's set up 2FA to secure your account!`);
        
        // Show 2FA setup modal
        setShow2FASetup(true);
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed. Please try again.');
      console.error('Registration error:', err);
      setLoading(false);
    }
  };

  const handle2FASetupComplete = () => {
    setShow2FASetup(false);
    window.location.href = '/dashboard';
  };

  const handle2FASetupSkip = () => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    localStorage.setItem(`2fa_setup_skipped_${userData.username}`, 'true');
    setShow2FASetup(false);
    window.location.href = '/dashboard';
  };

  return (
    <>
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
            Join Node Operators Protocol
          </h1>
          <p className="text-gray-400 text-sm md:text-base">Start earning rewards for running nodes</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4 md:space-y-6">
          {subscriptionToken ? (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 mb-4">
              <p className="text-xs text-green-500 flex items-center gap-2">
                <span>✅</span>
                <span><strong>Subscription Detected:</strong> You can register without an invite code!</span>
              </p>
            </div>
          ) : (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-4">
              <p className="text-xs text-yellow-500 flex items-center gap-2">
                <span>🔒</span>
                <span><strong>Invite-Only:</strong> Registration requires a referral code or <Link href="/subscribe" className="text-yellow-500 hover:text-yellow-400 underline font-medium transition-colors">subscription purchase</Link>.</span>
              </p>
            </div>
          )}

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
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mining-input w-full"
              placeholder="Enter your email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mining-input w-full"
              placeholder="Enter your password"
              required
            />
          </div>

          {subscriptionToken ? (
            <>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Subscription Token <span className="text-green-500">✓</span> (Verified)
                </label>
                <input
                  type="text"
                  value={subscriptionToken}
                  readOnly
                  className="mining-input w-full bg-gray-800/50 font-mono text-sm"
                />
                <p className="text-xs text-green-500 mt-2 flex items-center gap-1">
                  <span>✓</span> Subscription active - you'll get premium benefits immediately!
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  ITC Wallet Address <span className="text-gray-500">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  className="mining-input w-full font-mono text-sm"
                  placeholder="Enter your ITC wallet address..."
                />
                <div className="mt-2 bg-blue-950/30 border border-blue-500/20 rounded-lg p-3">
                  <p className="text-xs text-blue-300 font-bold mb-2">✨ Enable Auto-Registration</p>
                  <ul className="space-y-1 text-xs text-gray-300">
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <span>Automatically register managed nodes</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <span>Zero manual setup required</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <span>Start earning rewards instantly</span>
                    </li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2">
                    💡 Without a wallet, you'll receive a one-click registration link via email
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Referral Code <span className="text-red-400">*</span> {searchParams.get('ref') ? '(Auto-filled)' : '(Required)'}
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                className="mining-input w-full"
                placeholder="Enter referral code"
                required={!subscriptionToken}
              />
              {searchParams.get('ref') ? (
                <p className="text-xs text-green-500 mt-2 flex items-center gap-1">
                  <span>✓</span> Referral code applied - you'll earn bonus rewards!
                </p>
              ) : (
                <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                  <span>🔒</span> Need a code? <Link href="/subscribe" className="text-yellow-500 hover:text-yellow-400 underline font-medium transition-colors">Purchase a subscription</Link> or ask a friend!
                </p>
              )}
            </div>
          )}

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
                Creating account...
              </span>
            ) : (
              '🎯 Create Account'
            )}
          </button>

          <AuthNavLinks
            links={subscriptionToken ? [
              { label: 'Sign In', href: '/auth/login', icon: '🔐', variant: 'primary' },
              { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
              { label: 'Back to Home', href: '/', icon: '🏠', variant: 'secondary' },
            ] : [
              { label: 'Subscribe Now', href: '/subscribe', icon: '💎', variant: 'accent' },
              { label: 'Recover Purchase', href: '/recover-purchase', icon: '🔍', variant: 'secondary' },
              { label: 'Sign In', href: '/auth/login', icon: '🔐', variant: 'primary' },
              { label: 'Docs', href: '/docs/node-setup', icon: '📄', variant: 'secondary' },
            ]}
          />
        </form>
      </div>

      <Footer />
      </div>
    </>
  );
}
