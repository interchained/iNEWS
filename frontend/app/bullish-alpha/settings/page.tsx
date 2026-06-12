'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import { Settings as SettingsIcon, ChevronLeft, Users, Share2, Code, Lock, User, Shield, Crown, Calendar, RefreshCw, XCircle } from 'lucide-react';



export default function SettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  
  const [referralStats, setReferralStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordTwoFa, setPasswordTwoFa] = useState('');
  const [passwordChanging, setPasswordChanging] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Username Change State
  const [newUsername, setNewUsername] = useState('');
  const [usernamePassword, setUsernamePassword] = useState('');
  const [usernameTwoFa, setUsernameTwoFa] = useState('');
  const [usernameChanging, setUsernameChanging] = useState(false);
  const [usernameSuccess, setUsernameSuccess] = useState('');
  const [usernameError, setUsernameError] = useState('');

  // Subscription State
  const [subscription, setSubscription] = useState<any>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState('');
  const [subSuccess, setSubSuccess] = useState('');

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      router.push('/news/auth/login');
      return;
    }
    
    fetchReferralStats();
    fetchSubscriptionStatus();
  }, [user, router, authLoading]);

  const fetchReferralStats = async () => {
    try {
      const response = await fetch(`${getApiUrl()}/api/inews/auth/referral-stats`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setReferralStats(data);
      }

      setLoading(false);
    } catch (err) {
      console.error('Failed to load referral stats:', err);
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !passwordTwoFa) {
      setPasswordError('All fields are required');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }

    setPasswordChanging(true);
    setPasswordError('');
    setPasswordSuccess('');

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/auth/change-password`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          two_fa_code: passwordTwoFa
        })
      });

      const data = await response.json();

      if (response.ok) {
        setPasswordSuccess('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setPasswordTwoFa('');
      } else {
        setPasswordError(data.detail || 'Failed to change password');
      }
    } catch (err) {
      setPasswordError('Network error. Please try again.');
    } finally {
      setPasswordChanging(false);
    }
  };

  const handleUsernameChange = async () => {
    if (!newUsername || !usernamePassword || !usernameTwoFa) {
      setUsernameError('All fields are required');
      return;
    }

    if (newUsername.length < 3) {
      setUsernameError('New username must be at least 3 characters');
      return;
    }

    setUsernameChanging(true);
    setUsernameError('');
    setUsernameSuccess('');

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/auth/change-username`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          new_username: newUsername,
          password: usernamePassword,
          two_fa_code: usernameTwoFa
        })
      });

      const data = await response.json();

      if (response.ok) {
        setUsernameSuccess(`Username changed to @${data.new_username}!`);
        // Backend sets new HttpOnly cookie automatically
        setNewUsername('');
        setUsernamePassword('');
        setUsernameTwoFa('');
        
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setUsernameError(data.detail || 'Failed to change username');
      }
    } catch (err) {
      setUsernameError('Network error. Please try again.');
    } finally {
      setUsernameChanging(false);
    }
  };

  const fetchSubscriptionStatus = async () => {
    try {
      const response = await fetch(`${getApiUrl()}/api/inews/subscription/status`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSubscription(data.status);
      }
    } catch (err) {
      console.error('Failed to load subscription:', err);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your premium subscription? You will retain access until the end of your billing period.')) {
      return;
    }

    setSubLoading(true);
    setSubError('');
    setSubSuccess('');

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/subscription/cancel`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        setSubSuccess('Subscription cancelled successfully. You will retain access until the end of your billing period.');
        fetchSubscriptionStatus();
      } else {
        setSubError(data.detail || 'Failed to cancel subscription');
      }
    } catch (err) {
      setSubError('Network error. Please try again.');
    } finally {
      setSubLoading(false);
    }
  };

  const handleReactivateSubscription = async () => {
    setSubLoading(true);
    setSubError('');
    setSubSuccess('');

    try {
      const token = localStorage.getItem('inews_token');
      const response = await fetch(`${getApiUrl()}/api/inews/subscription/reactivate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        setSubSuccess('Subscription reactivated successfully!');
        fetchSubscriptionStatus();
      } else {
        setSubError(data.detail || 'Failed to reactivate subscription');
      }
    } catch (err) {
      setSubError('Network error. Please try again.');
    } finally {
      setSubLoading(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ position: 'relative' }}>
          <div style={{
            width: '80px',
            height: '80px',
            border: '4px solid rgba(132, 204, 22, 0.2)',
            borderTop: '4px solid #FFD700',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}></div>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
      color: 'white'
    }}>
      {/* Navigation */}
      <nav style={{
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(16px)',
        background: 'rgba(0, 0, 0, 0.5)',
        position: 'sticky',
        top: 0,
        zIndex: 40
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
            <Link href="/bullish-alpha/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'white' }}>
              <ChevronLeft style={{ width: '20px', height: '20px' }} />
              <span>Back to Dashboard</span>
            </Link>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <SettingsIcon style={{ width: '20px', height: '20px', color: '#FFD700' }} />
              <h1 style={{ fontSize: '18px', fontWeight: 'bold' }}>Settings</h1>
            </div>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '48px 24px' }}>
        {/* PREMIUM SUBSCRIPTION SECTION */}
        {subscription && (
          <div style={{
            backdropFilter: 'blur(16px)',
            background: subscription.is_premium 
              ? 'linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)'
              : 'linear-gradient(135deg, rgba(100, 116, 139, 0.1) 0%, rgba(71, 85, 105, 0.05) 100%)',
            border: subscription.is_premium 
              ? '2px solid rgba(251, 191, 36, 0.3)'
              : '2px solid rgba(100, 116, 139, 0.3)',
            borderRadius: '20px',
            padding: '40px',
            marginBottom: '32px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                background: subscription.is_premium
                  ? 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)'
                  : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: subscription.is_premium 
                  ? '0 0 20px rgba(251, 191, 36, 0.5)'
                  : 'none'
              }}>
                <Crown style={{ width: '24px', height: '24px', color: '#000' }} />
              </div>
              <div>
                <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: subscription.is_premium ? '#fbbf24' : '#94a3b8' }}>
                  {subscription.is_premium ? 'Premium Subscription' : 'Free Plan'}
                </h2>
                {subscription.is_premium && (
                  <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.5)', marginTop: '4px' }}>
                    {subscription.billing_period === 'annual' ? 'Annual' : 'Monthly'} • {subscription.auto_renew ? 'Auto-renewing' : 'Cancelled'}
                  </p>
                )}
              </div>
            </div>

            {subscription.is_premium ? (
              <>
                {/* Premium Status Details */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '2px solid rgba(251, 191, 36, 0.3)',
                    borderRadius: '12px',
                    padding: '20px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <Calendar style={{ width: '16px', height: '16px', color: '#fbbf24' }} />
                      <p style={{ fontSize: '11px', color: 'rgba(251, 191, 36, 0.8)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>
                        Renewal Date
                      </p>
                    </div>
                    <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#fbbf24' }}>
                      {new Date(subscription.end_date).toLocaleDateString()}
                    </p>
                  </div>

                  <div style={{
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '2px solid rgba(251, 191, 36, 0.3)',
                    borderRadius: '12px',
                    padding: '20px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <Calendar style={{ width: '16px', height: '16px', color: '#fbbf24' }} />
                      <p style={{ fontSize: '11px', color: 'rgba(251, 191, 36, 0.8)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>
                        Days Remaining
                      </p>
                    </div>
                    <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#fbbf24' }}>
                      {subscription.days_remaining} days
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {subscription.auto_renew ? (
                    <button
                      onClick={handleCancelSubscription}
                      disabled={subLoading}
                      style={{
                        padding: '14px 24px',
                        background: subLoading ? 'rgba(239, 68, 68, 0.5)' : 'linear-gradient(135deg, #ef4444 0%, #D4A017 100%)',
                        border: 'none',
                        borderRadius: '12px',
                        color: 'white',
                        fontSize: '15px',
                        fontWeight: 'bold',
                        cursor: subLoading ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <XCircle style={{ width: '18px', height: '18px' }} />
                      {subLoading ? 'Cancelling...' : 'Cancel Subscription'}
                    </button>
                  ) : (
                    <button
                      onClick={handleReactivateSubscription}
                      disabled={subLoading}
                      style={{
                        padding: '14px 24px',
                        background: subLoading ? 'rgba(34, 197, 94, 0.5)' : 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                        border: 'none',
                        borderRadius: '12px',
                        color: 'white',
                        fontSize: '15px',
                        fontWeight: 'bold',
                        cursor: subLoading ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <RefreshCw style={{ width: '18px', height: '18px' }} />
                      {subLoading ? 'Reactivating...' : 'Reactivate Subscription'}
                    </button>
                  )}

                  <Link 
                    href="/bullish-alpha/wallet" 
                    style={{
                      padding: '14px 24px',
                      background: 'rgba(251, 191, 36, 0.1)',
                      border: '2px solid rgba(251, 191, 36, 0.3)',
                      borderRadius: '12px',
                      color: '#fbbf24',
                      fontSize: '15px',
                      fontWeight: 'bold',
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    View Wallet
                  </Link>
                </div>

                {/* Success/Error Messages */}
                {subError && (
                  <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '10px', color: '#ef4444', fontSize: '14px' }}>
                    {subError}
                  </div>
                )}
                {subSuccess && (
                  <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.4)', borderRadius: '10px', color: '#22c55e', fontSize: '14px' }}>
                    {subSuccess}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Free Plan - Upgrade CTA */}
                <p style={{ fontSize: '15px', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '20px', lineHeight: '1.6' }}>
                  Upgrade to Premium to unlock advanced features, higher earnings, and priority support.
                </p>
                <Link 
                  href="/bullish-alpha/subscribe" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '14px 24px',
                    background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#000',
                    fontSize: '15px',
                    fontWeight: 'bold',
                    textDecoration: 'none',
                    boxShadow: '0 4px 16px rgba(251, 191, 36, 0.4)'
                  }}
                >
                  <Crown style={{ width: '18px', height: '18px' }} />
                  Upgrade to Premium
                </Link>
              </>
            )}
          </div>
        )}

        {/* SECURITY SECTION - PASSWORD CHANGE */}
        <div style={{
          backdropFilter: 'blur(16px)',
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.05) 100%)',
          border: '2px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '20px',
          padding: '40px',
          marginBottom: '32px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              background: 'linear-gradient(135deg, #ef4444 0%, #D4A017 100%)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(239, 68, 68, 0.5)'
            }}>
              <Lock style={{ width: '24px', height: '24px', color: '#000' }} />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#ef4444' }}>
              Change Password
            </h2>
          </div>

          <div style={{ display: 'grid', gap: '16px', marginBottom: '20px' }}>
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              style={{
                padding: '14px 18px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '2px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '12px',
                color: 'white',
                fontSize: '15px',
                outline: 'none'
              }}
            />
            <input
              type="password"
              placeholder="New Password (min 6 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{
                padding: '14px 18px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '2px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '12px',
                color: 'white',
                fontSize: '15px',
                outline: 'none'
              }}
            />
            <div style={{ position: 'relative' }}>
              <Shield style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: '20px', height: '20px', color: '#ef4444', opacity: 0.6 }} />
              <input
                type="text"
                placeholder="2FA Code"
                value={passwordTwoFa}
                onChange={(e) => setPasswordTwoFa(e.target.value)}
                style={{
                  padding: '14px 18px 14px 48px',
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: '15px',
                  outline: 'none',
                  width: '100%'
                }}
              />
            </div>
          </div>

          {passwordError && (
            <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '10px', color: '#ef4444', fontSize: '14px', marginBottom: '16px' }}>
              {passwordError}
            </div>
          )}

          {passwordSuccess && (
            <div style={{ padding: '12px', background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.4)', borderRadius: '10px', color: '#22c55e', fontSize: '14px', marginBottom: '16px' }}>
              {passwordSuccess}
            </div>
          )}

          <button
            onClick={handlePasswordChange}
            disabled={passwordChanging}
            style={{
              width: '100%',
              padding: '16px',
              background: passwordChanging ? 'rgba(239, 68, 68, 0.5)' : 'linear-gradient(135deg, #ef4444 0%, #D4A017 100%)',
              border: 'none',
              borderRadius: '12px',
              color: 'white',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: passwordChanging ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 16px rgba(239, 68, 68, 0.4)',
              transition: 'all 0.3s'
            }}
          >
            {passwordChanging ? 'Changing Password...' : 'Change Password'}
          </button>
        </div>

        {/* SECURITY SECTION - USERNAME CHANGE */}
        <div style={{
          backdropFilter: 'blur(16px)',
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(37, 99, 235, 0.05) 100%)',
          border: '2px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '20px',
          padding: '40px',
          marginBottom: '32px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)'
            }}>
              <User style={{ width: '24px', height: '24px', color: '#000' }} />
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#3b82f6' }}>
              Change Username
            </h2>
          </div>

          <div style={{ display: 'grid', gap: '16px', marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="New Username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              style={{
                padding: '14px 18px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '2px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px',
                color: 'white',
                fontSize: '15px',
                outline: 'none'
              }}
            />
            <input
              type="password"
              placeholder="Your Password"
              value={usernamePassword}
              onChange={(e) => setUsernamePassword(e.target.value)}
              style={{
                padding: '14px 18px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '2px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px',
                color: 'white',
                fontSize: '15px',
                outline: 'none'
              }}
            />
            <div style={{ position: 'relative' }}>
              <Shield style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', width: '20px', height: '20px', color: '#3b82f6', opacity: 0.6 }} />
              <input
                type="text"
                placeholder="2FA Code"
                value={usernameTwoFa}
                onChange={(e) => setUsernameTwoFa(e.target.value)}
                style={{
                  padding: '14px 18px 14px 48px',
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: '15px',
                  outline: 'none',
                  width: '100%'
                }}
              />
            </div>
          </div>

          {usernameError && (
            <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '10px', color: '#ef4444', fontSize: '14px', marginBottom: '16px' }}>
              {usernameError}
            </div>
          )}

          {usernameSuccess && (
            <div style={{ padding: '12px', background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.4)', borderRadius: '10px', color: '#22c55e', fontSize: '14px', marginBottom: '16px' }}>
              {usernameSuccess}
            </div>
          )}

          <button
            onClick={handleUsernameChange}
            disabled={usernameChanging}
            style={{
              width: '100%',
              padding: '16px',
              background: usernameChanging ? 'rgba(59, 130, 246, 0.5)' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
              border: 'none',
              borderRadius: '12px',
              color: 'white',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: usernameChanging ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 16px rgba(59, 130, 246, 0.4)',
              transition: 'all 0.3s'
            }}
          >
            {usernameChanging ? 'Changing Username...' : 'Change Username'}
          </button>
        </div>

        {/* Referral Program Section - ELECTRIC CYBER STYLE ⚡ */}
        {referralStats && (
          <div style={{
            backdropFilter: 'blur(16px)',
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
            border: '2px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '20px',
            padding: '40px',
            marginBottom: '32px',
            position: 'relative',
            overflow: 'hidden',
            animation: 'fadeInUp 0.6s ease-out'
          }}>
            {/* Electric Border Glow */}
            <div style={{
              position: 'absolute',
              inset: '-2px',
              background: 'linear-gradient(90deg, #FFD700 0%, #22c55e 50%, #FFD700 100%)',
              borderRadius: '20px',
              opacity: 0.15,
              filter: 'blur(12px)',
              animation: 'pulse 2s ease-in-out infinite'
            }} />

            <div style={{ position: 'relative', zIndex: 1 }}>
              {/* Header */}
              <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                    borderRadius: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 25px rgba(132, 204, 22, 0.6)'
                  }}>
                    <Users style={{ width: '28px', height: '28px', color: '#000' }} />
                  </div>
                  <div>
                    <h2 style={{ 
                      fontSize: '28px', 
                      fontWeight: 'black',
                      background: 'linear-gradient(90deg, #a3e635 0%, #22c55e 100%)', 
                      WebkitBackgroundClip: 'text', 
                      WebkitTextFillColor: 'transparent',
                      marginBottom: '4px'
                    }}>
                      REFERRAL PROGRAM
                    </h2>
                    <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.5)', fontFamily: 'monospace', letterSpacing: '1px' }}>
                      {'>'} GROW YOUR NETWORK • EARN REWARDS
                    </p>
                  </div>
                </div>
                <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)', lineHeight: '1.6' }}>
                  Invite creators to join iNEWS and grow your referral network. Share your unique code with friends and earn rewards when they join and create content.
                </p>
              </div>

              {/* Stats Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                {/* Invite Code */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid rgba(132, 204, 22, 0.4)',
                  borderRadius: '16px',
                  padding: '28px',
                  textAlign: 'center',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.15) 0%, transparent 100%)',
                    pointerEvents: 'none'
                  }} />
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px' }}>
                      <Code style={{ width: '16px', height: '16px', color: '#FFD700' }} />
                      <p style={{ fontSize: '11px', color: 'rgba(132, 204, 22, 0.8)', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold' }}>
                        Your Invite Code
                      </p>
                    </div>
                    <p style={{ 
                      fontSize: '32px', 
                      fontWeight: 'black', 
                      color: '#FFD700', 
                      fontFamily: 'monospace', 
                      letterSpacing: '6px',
                      textShadow: '0 0 20px rgba(132, 204, 22, 0.5)'
                    }}>
                      {referralStats.invite_code}
                    </p>
                  </div>
                </div>

                {/* Total Referrals */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid rgba(34, 197, 94, 0.3)',
                  borderRadius: '16px',
                  padding: '28px',
                  textAlign: 'center'
                }}>
                  <p style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold' }}>
                    Total Referrals
                  </p>
                  <p style={{ fontSize: '40px', fontWeight: 'black', color: '#22c55e', lineHeight: '1' }}>
                    {referralStats.total_referrals}
                  </p>
                </div>

                {/* Active Referrals */}
                <div style={{
                  background: 'rgba(0, 0, 0, 0.5)',
                  border: '2px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '16px',
                  padding: '28px',
                  textAlign: 'center'
                }}>
                  <p style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold' }}>
                    Active Referrals
                  </p>
                  <p style={{ fontSize: '40px', fontWeight: 'black', color: '#10b981', lineHeight: '1' }}>
                    {referralStats.active_referrals}
                  </p>
                </div>
              </div>

              {/* Share Link */}
              <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <Share2 style={{ width: '18px', height: '18px', color: '#FFD700' }} />
                  <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#FFD700', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                    Share Your Referral Link
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '12px', flexDirection: 'column' }}>
                  <input
                    type="text"
                    value={referralStats.referral_link}
                    readOnly
                    style={{
                      flex: 1,
                      padding: '16px 20px',
                      background: 'rgba(0, 0, 0, 0.7)',
                      border: '2px solid rgba(132, 204, 22, 0.4)',
                      borderRadius: '12px',
                      color: '#FFD700',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      outline: 'none'
                    }}
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(referralStats.referral_link);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    style={{
                      padding: '16px 32px',
                      background: copied ? 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)' : 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#000',
                      fontSize: '15px',
                      fontWeight: 'black',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      boxShadow: '0 4px 16px rgba(132, 204, 22, 0.4)',
                      textTransform: 'uppercase',
                      letterSpacing: '1px'
                    }}
                  >
                    {copied ? '✅ COPIED!' : '📋 COPY LINK'}
                  </button>
                </div>
              </div>

              {/* Referred Users List */}
              {referralStats.referred_users && referralStats.referred_users.length > 0 && (
                <div style={{ paddingTop: '32px', borderTop: '1px solid rgba(132, 204, 22, 0.2)' }}>
                  <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#FFD700', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '2px' }}>
                    YOUR NETWORK ({referralStats.referred_users.length})
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
                    {referralStats.referred_users.map((username: string, index: number) => (
                      <div
                        key={index}
                        style={{
                          padding: '12px 16px',
                          background: 'rgba(132, 204, 22, 0.1)',
                          border: '2px solid rgba(132, 204, 22, 0.3)',
                          borderRadius: '10px',
                          fontSize: '14px',
                          color: '#a3e635',
                          fontFamily: 'monospace',
                          fontWeight: 'bold',
                          textAlign: 'center',
                          transition: 'all 0.3s',
                          cursor: 'default'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
                          e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.5)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                          e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        @{username}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.25; }
        }
      `}</style>
    </div>
  );
}
