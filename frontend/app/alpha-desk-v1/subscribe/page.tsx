'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Crown, Check, Sparkles, X, TrendingUp, Zap, Lock, Unlock, Brain, PenTool, DollarSign, ArrowRight, Star, Award, Rocket, Infinity } from 'lucide-react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { getApiUrl } from '@/lib/api';

export default function SubscribePage() {
  const router = useRouter();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userBalance, setUserBalance] = useState<number>(0);
  const [tierPricing, setTierPricing] = useState({ monthly: 9.99, annual: 99.99 }); // Dynamic pricing from API

  // Calculate savings dynamically
  const annualSavings = tierPricing.monthly * 12 - tierPricing.annual;
  const annualSavingsPercent = Math.round((annualSavings / (tierPricing.monthly * 12)) * 100);
  const hasSavings = annualSavings > 0;

  useEffect(() => {
    fetchUserData();
    fetchTierPricing();
  }, []);

  const fetchUserData = async () => {
    try {
      const apiUrl = getApiUrl();
      const [userRes, balanceRes] = await Promise.all([
        axios.get(`${apiUrl}/api/inews/auth/me`, {
          withCredentials: true
        }),
        axios.get(`${apiUrl}/api/inews/wallet/balance`, {
          withCredentials: true
        })
      ]);

      setCurrentUser(userRes.data);
      const availableBalance = balanceRes.data?.balance?.available ?? 0;
      setUserBalance(Number(availableBalance) || 0);
    } catch (err) {
      console.error('Failed to fetch user data:', err);
      router.push('/news/signin?redirect=/news/subscribe');
    }
  };

  const fetchTierPricing = async () => {
    try {
      const apiUrl = getApiUrl();
      const response = await axios.get(`${apiUrl}/api/inews/subscription/tier`);
      if (response.data?.tier) {
        setTierPricing({
          monthly: response.data.tier.monthly_price,
          annual: response.data.tier.annual_price
        });
      }
    } catch (err) {
      console.error('Failed to fetch tier pricing:', err);
      // Keep default fallback pricing if API fails
    }
  };

  const handleSubscribe = async () => {
    if (!currentUser) {
      router.push('/news/signin?redirect=/news/subscribe');
      return;
    }

    const price = billingCycle === 'monthly' ? tierPricing.monthly : tierPricing.annual;
    
    if (userBalance < price) {
      setError(`Insufficient USDx balance. You need $${price.toFixed(2)} USDx but only have $${userBalance.toFixed(2)} USDx.`);
      setTimeout(() => router.push('/news/wallet'), 2000);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const apiUrl = getApiUrl();
      await axios.post(
        `${apiUrl}/api/inews/subscription/subscribe`,
        {
          tier: 'premium',
          billing_period: billingCycle
        },
        {
          withCredentials: true
        }
      );

      // Set flag so dashboard knows to close premium upsell modal and refresh user data
      localStorage.setItem('just_subscribed', 'true');
      router.push('/news/wallet?success=subscription');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to subscribe. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#000',
      color: '#fff',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Premium Grid Background */}
      <div style={{
        position: 'absolute',
        inset: '0',
        pointerEvents: 'none',
        opacity: '0.1',
        backgroundImage: `
          linear-gradient(rgba(16, 185, 129, 0.15) 1px, transparent 1px),
          linear-gradient(90deg, rgba(16, 185, 129, 0.15) 1px, transparent 1px)
        `,
        backgroundSize: '30px 30px'
      }} />

      {/* Animated Gradient Orbs */}
      <div style={{
        position: 'absolute',
        top: '0',
        left: '25%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(16, 185, 129, 0.25) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'pulse 4s ease-in-out infinite'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '0',
        right: '25%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(251, 191, 36, 0.25) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'pulse 4s ease-in-out infinite 1s'
      }} />

      {/* Header */}
      <div style={{
        position: 'sticky',
        top: '0',
        zIndex: 50,
        background: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(16, 185, 129, 0.2)',
        boxShadow: '0 4px 20px rgba(16, 185, 129, 0.1)'
      }}>
        <div style={{
          maxWidth: '1024px',
          margin: '0 auto',
          padding: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <button 
            onClick={() => router.back()}
            style={{
              padding: '0.5rem',
              background: 'transparent',
              border: 'none',
              borderRadius: '9999px',
              cursor: 'pointer',
              transition: 'all 0.3s',
              color: '#10b981'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
              e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <X style={{ width: '1.25rem', height: '1.25rem' }} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Crown style={{ width: '1.25rem', height: '1.25rem', color: '#fbbf24' }} />
            <h1 style={{
              fontSize: '1.125rem',
              fontWeight: '700',
              background: 'linear-gradient(90deg, #10b981 0%, #fbbf24 50%, #10b981 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Premium Subscription
            </h1>
          </div>
          <div style={{ width: '36px' }} />
        </div>
      </div>

      <div style={{
        maxWidth: '1024px',
        margin: '0 auto',
        padding: '2rem 1rem',
        position: 'relative',
        zIndex: 10
      }}>
        {/* Hero Premium Badge */}
        <div style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '1.5rem',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3) 0%, rgba(251, 191, 36, 0.2) 50%, rgba(16, 185, 129, 0.3) 100%)',
          border: '2px solid rgba(16, 185, 129, 0.5)',
          padding: '2rem',
          boxShadow: '0 20px 60px rgba(16, 185, 129, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          marginBottom: '1.5rem'
        }}>
          <div style={{
            position: 'absolute',
            inset: '0',
            backgroundImage: `url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJyZ2JhKDE2LDE4NSwxMjksMC4xKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')`,
            opacity: '0.4'
          }} />
          <div style={{ position: 'relative' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{
                padding: '0.75rem',
                background: 'rgba(251, 191, 36, 0.2)',
                borderRadius: '1rem',
                border: '1px solid rgba(251, 191, 36, 0.3)',
                boxShadow: '0 8px 32px rgba(251, 191, 36, 0.3)'
              }}>
                <Crown style={{ width: '2.5rem', height: '2.5rem', color: '#fbbf24' }} />
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '2.5rem',
                  fontWeight: '900',
                  background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 50%, #fbbf24 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 0 30px rgba(251, 191, 36, 0.6))',
                  letterSpacing: '0.05em'
                }}>
                  PREMIUM+
                </div>
                <p style={{
                  color: '#10b981',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  marginTop: '0.25rem',
                  letterSpacing: '0.1em'
                }}>
                  CREATOR ECONOMY ELITE
                </p>
              </div>
            </div>
            <p style={{
              textAlign: 'center',
              color: '#cbd5e1',
              fontSize: '0.875rem',
              maxWidth: '48rem',
              margin: '0 auto',
              lineHeight: '1.6'
            }}>
              Join the elite tier of crypto creators. Amplify your earnings, unlock unlimited AI assistance, 
              and access professional tools that transform your content into sustainable income. This is your competitive edge.
            </p>
          </div>
        </div>

        {/* Key Benefits Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}>
          {/* 1.5x Earnings Multiplier */}
          <BenefitCard
            icon={<TrendingUp style={{ width: '1.5rem', height: '1.5rem', color: '#10b981' }} />}
            title="1.5x Earnings Boost"
            titleColor="#10b981"
            description={
              <>
                Automatically earn <span style={{ color: '#10b981', fontWeight: '700' }}>50% more</span> on every view, like, and interaction. 
                Your content works harder. Premium members see significantly higher monthly payouts.
              </>
            }
            badge={{ icon: <Zap style={{ width: '1rem', height: '1rem' }} />, text: 'Always Active' }}
            badgeColor="#10b981"
            gradientFrom="rgba(16, 185, 129, 0.4)"
            gradientTo="rgba(5, 150, 105, 0.4)"
          />

          {/* Withdrawals Unlocked */}
          <BenefitCard
            icon={<Unlock style={{ width: '1.5rem', height: '1.5rem', color: '#fbbf24' }} />}
            title="Unlock Withdrawals"
            titleColor="#fbbf24"
            description={
              <>
                <span style={{ color: '#fbbf24', fontWeight: '700' }}>Cash out instantly.</span> Premium membership unlocks full withdrawal access 
                for your USDx earnings. Convert your content into real money, on your terms.
              </>
            }
            badge={{ icon: <DollarSign style={{ width: '1rem', height: '1rem' }} />, text: 'Instant Payouts' }}
            badgeColor="#fbbf24"
            gradientFrom="rgba(251, 191, 36, 0.4)"
            gradientTo="rgba(245, 158, 11, 0.4)"
          />

          {/* Oracle + Guardian AI */}
          <BenefitCard
            icon={<Brain style={{ width: '1.5rem', height: '1.5rem', color: '#a855f7' }} />}
            title="Premium AI Access"
            titleColor="#a855f7"
            description={
              <>
                Get <span style={{ color: '#a855f7', fontWeight: '700' }}>unlimited Oracle AI</span> (Gemini 2.0 + Groq fallback) for market insights and 
                <span style={{ color: '#a855f7', fontWeight: '700' }}> 5 daily AI blog posts</span> (Groq-powered). Your 24/7 AI assistants with enhanced limits.
              </>
            }
            badge={{ icon: <Zap style={{ width: '1rem', height: '1rem' }} />, text: 'Higher Limits' }}
            badgeColor="#a855f7"
            gradientFrom="rgba(168, 85, 247, 0.4)"
            gradientTo="rgba(147, 51, 234, 0.4)"
          />

          {/* Professional Content Tools */}
          <BenefitCard
            icon={<PenTool style={{ width: '1.5rem', height: '1.5rem', color: '#3b82f6' }} />}
            title="AI Content Generation"
            titleColor="#3b82f6"
            description={
              <>
                Generate <span style={{ color: '#3b82f6', fontWeight: '700' }}>5 AI blog posts daily</span> with Guardian AI powered by Groq. 
                Multi-paragraph, SEO-optimized content created in seconds. Premium-exclusive feature.
              </>
            }
            badge={{ icon: <Rocket style={{ width: '1rem', height: '1rem' }} />, text: 'Premium Only' }}
            badgeColor="#3b82f6"
            gradientFrom="rgba(59, 130, 246, 0.4)"
            gradientTo="rgba(37, 99, 235, 0.4)"
          />
        </div>

        {/* Additional Features */}
        <div style={{
          borderRadius: '1rem',
          background: 'rgba(15, 23, 42, 0.6)',
          border: '1px solid rgba(71, 85, 105, 0.5)',
          backdropFilter: 'blur(10px)',
          padding: '1.5rem',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Award style={{ width: '1.5rem', height: '1.5rem', color: '#10b981' }} />
            <span>Everything Premium Includes</span>
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem'
          }}>
            <FeatureRow label="1.5x earnings multiplier" value="Automatic" />
            <FeatureRow label="Withdrawal access" value="Unlimited" />
            <FeatureRow label="Oracle AI queries" value="Unlimited" />
            <FeatureRow label="AI blog generation" value="5 per day" />
            <FeatureRow label="Real-time market data" value="65+ exchanges" />
            <FeatureRow label="Live WebSocket updates" value="50 coins tracked" />
            <FeatureRow label="VWAP pricing engine" value="Institutional" />
            <FeatureRow label="Premium content feed" value="Exclusive" />
            <FeatureRow label="Advanced analytics" value="Full access" />
            <FeatureRow label="Priority support" value="24/7" />
            <FeatureRow label="Ad-free experience" value="Zero ads" />
            <FeatureRow label="Early feature access" value="Beta programs" />
          </div>
        </div>

        {/* Pricing Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}>
          <PricingCard
            title="MONTHLY"
            price={tierPricing.monthly.toFixed(2)}
            period="/month"
            description="Billed monthly • Cancel anytime"
            selected={billingCycle === 'monthly'}
            onClick={() => setBillingCycle('monthly')}
          />
          
          <PricingCard
            title="ANNUAL"
            price={tierPricing.annual.toFixed(2)}
            period="/year"
            description="One payment • Full year access"
            badge={hasSavings ? `BEST VALUE • SAVE ${annualSavingsPercent}%` : undefined}
            monthlyEquivalent={
              hasSavings 
                ? `$${(tierPricing.annual / 12).toFixed(2)}/month • Save $${annualSavings.toFixed(0)}/year`
                : `$${(tierPricing.annual / 12).toFixed(2)}/month`
            }
            selected={billingCycle === 'annual'}
            onClick={() => setBillingCycle('annual')}
          />
        </div>

        {/* Subscribe Button */}
        <button
          onClick={handleSubscribe}
          disabled={loading}
          style={{
            width: '100%',
            padding: '1.25rem 2rem',
            borderRadius: '1rem',
            background: loading ? 'rgba(16, 185, 129, 0.5)' : 'linear-gradient(90deg, #10b981 0%, #059669 50%, #10b981 100%)',
            color: '#fff',
            fontWeight: '700',
            fontSize: '1.125rem',
            border: 'none',
            boxShadow: '0 20px 60px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            opacity: loading ? '0.6' : '1',
            marginBottom: '1.5rem'
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 25px 70px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 20px 60px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
          }}
        >
          {loading ? (
            <>
              <div style={{
                width: '1.25rem',
                height: '1.25rem',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                borderTop: '2px solid #fff',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              Processing...
            </>
          ) : (
            <>
              <Crown style={{ width: '1.5rem', height: '1.5rem' }} />
              <span>{currentUser ? 'Upgrade to Premium+ Now' : 'Sign in to subscribe'}</span>
              <ArrowRight style={{ width: '1.25rem', height: '1.25rem' }} />
            </>
          )}
        </button>

        {error && (
          <div style={{
            padding: '1.25rem',
            borderRadius: '1rem',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '2px solid rgba(239, 68, 68, 0.3)',
            color: '#f87171',
            fontSize: '0.875rem',
            boxShadow: '0 8px 32px rgba(239, 68, 68, 0.15)',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <X style={{ width: '1.25rem', height: '1.25rem', flexShrink: 0, marginTop: '0.125rem' }} />
              <div>{error}</div>
            </div>
          </div>
        )}

        {currentUser && (
          <div style={{
            textAlign: 'center',
            padding: '1rem',
            borderRadius: '0.75rem',
            background: 'rgba(15, 23, 42, 0.5)',
            border: '1px solid rgba(71, 85, 105, 1)',
            marginBottom: '1.5rem'
          }}>
            <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              Your USDx Balance
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#fff' }}>
              ${userBalance.toFixed(2)} <span style={{ color: '#94a3b8', fontSize: '1.125rem' }}>USDx</span>
            </div>
            {userBalance < (billingCycle === 'monthly' ? tierPricing.monthly : tierPricing.annual) && (
              <button 
                onClick={() => router.push('/news/wallet')}
                style={{
                  marginTop: '0.75rem',
                  color: '#10b981',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#059669';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#10b981';
                }}
              >
                <span>Add funds to continue</span>
                <ArrowRight style={{ width: '1rem', height: '1rem' }} />
              </button>
            )}
          </div>
        )}

        {/* Terms */}
        <div style={{
          fontSize: '0.75rem',
          color: '#64748b',
          lineHeight: '1.6',
          padding: '0 0.5rem 2rem',
          textAlign: 'center',
          maxWidth: '48rem',
          margin: '0 auto'
        }}>
          By subscribing, you agree to our{' '}
          <Link href="/terms" style={{ textDecoration: 'underline', color: '#10b981' }}>
            Terms of Service
          </Link>
          . Subscriptions auto-renew until canceled. Cancel anytime at least 24 hours prior to renewal to avoid additional charges. 
          Manage your subscription through the wallet page.
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function BenefitCard({ icon, title, titleColor, description, badge, badgeColor, gradientFrom, gradientTo }: any) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '1rem',
        background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
        border: `1px solid ${isHovered ? titleColor : `${titleColor}80`}`,
        padding: '1.5rem',
        transition: 'all 0.3s',
        boxShadow: isHovered 
          ? `0 20px 60px ${titleColor}40, inset 0 1px 0 rgba(255, 255, 255, 0.1)`
          : '0 8px 32px rgba(0, 0, 0, 0.2)',
        transform: isHovered ? 'translateY(-2px)' : 'translateY(0)'
      }}
    >
      <div style={{
        position: 'absolute',
        top: '0',
        right: '0',
        width: '8rem',
        height: '8rem',
        background: `radial-gradient(circle, ${titleColor}20 0%, transparent 70%)`,
        borderRadius: '50%',
        filter: 'blur(50px)',
        opacity: isHovered ? '0.4' : '0.2',
        transition: 'opacity 0.3s'
      }} />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <div style={{
            padding: '0.625rem',
            background: `${titleColor}33`,
            borderRadius: '0.75rem',
            border: `1px solid ${titleColor}4D`
          }}>
            {icon}
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: titleColor }}>{title}</h3>
        </div>
        <p style={{ color: '#cbd5e1', fontSize: '0.875rem', marginBottom: '0.75rem', lineHeight: '1.6' }}>
          {description}
        </p>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.75rem',
          color: titleColor,
          fontWeight: '600'
        }}>
          {badge.icon}
          <span>{badge.text}</span>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ label, value }: { label: string; value: string }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '0.875rem',
        padding: '0.5rem 0.75rem',
        borderRadius: '0.5rem',
        background: isHovered ? 'rgba(30, 41, 59, 0.3)' : 'transparent',
        transition: 'all 0.2s'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Check style={{ width: '1.25rem', height: '1.25rem', color: '#10b981' }} />
        <span style={{ color: '#e2e8f0', fontWeight: '500' }}>{label}</span>
      </div>
      <span style={{ color: '#10b981', fontWeight: '600', fontSize: '0.75rem' }}>{value}</span>
    </div>
  );
}

function PricingCard({ title, price, period, description, badge, monthlyEquivalent, selected, onClick }: any) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        borderRadius: '1rem',
        padding: '1.5rem',
        border: selected ? '2px solid #10b981' : '2px solid #475569',
        background: selected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(15, 23, 42, 0.4)',
        boxShadow: selected 
          ? '0 20px 60px rgba(16, 185, 129, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
          : isHovered ? '0 8px 32px rgba(71, 85, 105, 0.3)' : 'none',
        cursor: 'pointer',
        transition: 'all 0.3s',
        textAlign: 'left'
      }}
    >
      {badge && (
        <div style={{
          position: 'absolute',
          top: '-0.75rem',
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '0.25rem 1rem',
          background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)',
          color: '#fff',
          fontSize: '0.75rem',
          fontWeight: '700',
          borderRadius: '9999px',
          boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)',
          whiteSpace: 'nowrap'
        }}>
          {badge}
        </div>
      )}
      <div style={{ fontSize: '0.875rem', color: '#94a3b8', marginBottom: '0.5rem', fontWeight: '600', letterSpacing: '0.05em' }}>
        {title}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '2.5rem', fontWeight: '900' }}>$</span>
        <span style={{ fontSize: '2.5rem', fontWeight: '900' }}>{price.split('.')[0]}</span>
        <span style={{ fontSize: '1.5rem', fontWeight: '700' }}>.{price.split('.')[1]}</span>
        <span style={{ fontSize: '0.875rem', color: '#64748b', marginLeft: '0.25rem' }}>{period}</span>
      </div>
      {monthlyEquivalent && (
        <div style={{ color: '#10b981', fontWeight: '700', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
          {monthlyEquivalent}
        </div>
      )}
      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
        {description}
      </div>
      {selected && (
        <div style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          width: '1.5rem',
          height: '1.5rem',
          borderRadius: '50%',
          background: '#10b981',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Check style={{ width: '1rem', height: '1rem', color: '#fff' }} />
        </div>
      )}
    </button>
  );
}
