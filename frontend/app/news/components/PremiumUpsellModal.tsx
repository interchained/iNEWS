'use client';

import { useState, useEffect } from 'react';
import { X, Crown, TrendingUp, Unlock, Brain, PenTool, Sparkles, Zap, ArrowRight, Star, Infinity } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface PremiumUpsellModalProps {
  isOpen: boolean;
  onClose: () => void;
  username?: string;
}

export default function PremiumUpsellModal({ isOpen, onClose, username }: PremiumUpsellModalProps) {
  const router = useRouter();
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsAnimating(true);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUpgrade = () => {
    router.push('/news/subscribe');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: '0',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        animation: 'fadeIn 0.3s ease-out'
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '600px',
          background: '#000',
          borderRadius: '1.5rem',
          overflow: 'hidden',
          boxShadow: '0 25px 100px rgba(16, 185, 129, 0.4), 0 0 0 1px rgba(16, 185, 129, 0.3)',
          animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Animated Background */}
        <div style={{
          position: 'absolute',
          inset: '0',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(251, 191, 36, 0.1) 50%, rgba(16, 185, 129, 0.15) 100%)',
          opacity: '0.6'
        }} />
        <div style={{
          position: 'absolute',
          top: '-50%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          height: '100%',
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%)',
          filter: 'blur(60px)',
          animation: 'pulse 3s ease-in-out infinite'
        }} />

        {/* Header */}
        <div style={{
          position: 'relative',
          padding: '2rem',
          textAlign: 'center',
          borderBottom: '1px solid rgba(16, 185, 129, 0.2)'
        }}>
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              width: '2.5rem',
              height: '2.5rem',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
              e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
              e.currentTarget.style.color = '#ef4444';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
              e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <X style={{ width: '1.25rem', height: '1.25rem' }} />
          </button>

          {/* Premium Crown Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '5rem',
            height: '5rem',
            background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.3) 0%, rgba(245, 158, 11, 0.3) 100%)',
            borderRadius: '50%',
            border: '2px solid rgba(251, 191, 36, 0.5)',
            marginBottom: '1rem',
            boxShadow: '0 0 60px rgba(251, 191, 36, 0.4), inset 0 2px 0 rgba(255, 255, 255, 0.2)',
            animation: 'float 3s ease-in-out infinite'
          }}>
            <Crown style={{ width: '2.5rem', height: '2.5rem', color: '#fbbf24' }} />
          </div>

          {/* Greeting */}
          <h2 style={{
            fontSize: '1.875rem',
            fontWeight: '900',
            background: 'linear-gradient(135deg, #10b981 0%, #fbbf24 50%, #10b981 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: '0.5rem',
            filter: 'drop-shadow(0 0 30px rgba(16, 185, 129, 0.6))'
          }}>
            {username ? `Hey ${username}! 👋` : 'Ready to Level Up? 🚀'}
          </h2>
          <p style={{
            color: '#cbd5e1',
            fontSize: '1rem',
            lineHeight: '1.6',
            maxWidth: '400px',
            margin: '0 auto'
          }}>
            You're creating great content! Imagine earning <span style={{ color: '#10b981', fontWeight: '700' }}>50% more</span> on 
            everything you publish. Premium+ is your competitive edge in the creator economy.
          </p>
        </div>

        {/* Content */}
        <div style={{
          position: 'relative',
          padding: '1.5rem',
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          {/* Key Benefits */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{
              fontSize: '0.875rem',
              fontWeight: '700',
              color: '#94a3b8',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <Sparkles style={{ width: '1rem', height: '1rem', color: '#10b981' }} />
              What Premium+ Unlocks
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <BenefitItem
                icon={<TrendingUp style={{ width: '1.25rem', height: '1.25rem', color: '#10b981' }} />}
                title="1.5x Earnings Boost"
                description="Automatically earn 50% more on every view, like, and interaction"
                highlight="Always On"
                highlightColor="#10b981"
              />
              
              <BenefitItem
                icon={<Unlock style={{ width: '1.25rem', height: '1.25rem', color: '#fbbf24' }} />}
                title="Unlock Withdrawals"
                description="Cash out your USDx earnings instantly, anytime you want"
                highlight="💰 Instant"
                highlightColor="#fbbf24"
              />
              
              <BenefitItem
                icon={<Brain style={{ width: '1.25rem', height: '1.25rem', color: '#a855f7' }} />}
                title="Premium AI Access"
                description="Unlimited Oracle AI (Gemini 2.0 + Groq fallback) for market insights"
                highlight="Higher Limits"
                highlightColor="#a855f7"
              />
              
              <BenefitItem
                icon={<PenTool style={{ width: '1.25rem', height: '1.25rem', color: '#3b82f6' }} />}
                title="5 AI Blog Posts Daily"
                description="Groq-powered Guardian AI generates SEO content in seconds"
                highlight="5x Daily"
                highlightColor="#3b82f6"
              />
            </div>
          </div>

          {/* Social Proof */}
          <div style={{
            padding: '1rem',
            background: 'rgba(16, 185, 129, 0.05)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: '0.75rem',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} style={{ width: '1rem', height: '1rem', fill: '#fbbf24', color: '#fbbf24' }} />
              ))}
            </div>
            <p style={{
              color: '#cbd5e1',
              fontSize: '0.875rem',
              fontStyle: 'italic',
              lineHeight: '1.5'
            }}>
              "The earnings multiplier changed my game completely. I went from <span style={{ color: '#10b981', fontWeight: '700' }}>$8/month to $120+</span> just 
              from the 1.5x boost. Best $10 I ever spent!" 
              <span style={{ display: 'block', marginTop: '0.25rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                — @cryptoking, Elite Creator
              </span>
            </p>
          </div>

          {/* Pricing Highlight */}
          <div style={{
            padding: '1rem',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(251, 191, 36, 0.05) 100%)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '0.75rem',
            textAlign: 'center',
            marginBottom: '1.5rem'
          }}>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
              Investment in your success
            </div>
            <div style={{
              fontSize: '2rem',
              fontWeight: '900',
              color: '#10b981',
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'center',
              gap: '0.25rem',
              marginBottom: '0.25rem'
            }}>
              <span style={{ fontSize: '1.5rem' }}>$</span>9.99
              <span style={{ fontSize: '0.875rem', color: '#64748b' }}>/month</span>
            </div>
            <div style={{
              fontSize: '0.75rem',
              color: '#10b981',
              fontWeight: '600'
            }}>
              <Zap style={{ width: '0.875rem', height: '0.875rem', display: 'inline', marginRight: '0.25rem' }} />
              Less than a coffee, infinite potential
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div style={{
          position: 'relative',
          padding: '1.5rem',
          borderTop: '1px solid rgba(16, 185, 129, 0.2)',
          background: 'rgba(0, 0, 0, 0.4)'
        }}>
          <button
            onClick={handleUpgrade}
            style={{
              width: '100%',
              padding: '1rem 1.5rem',
              background: 'linear-gradient(90deg, #10b981 0%, #059669 50%, #10b981 100%)',
              color: '#fff',
              fontWeight: '700',
              fontSize: '1.125rem',
              border: 'none',
              borderRadius: '0.75rem',
              cursor: 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 20px 60px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              marginBottom: '0.75rem'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 25px 70px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 20px 60px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
            }}
          >
            <Crown style={{ width: '1.25rem', height: '1.25rem' }} />
            <span>Upgrade to Premium+ Now</span>
            <ArrowRight style={{ width: '1.25rem', height: '1.25rem' }} />
          </button>
          
          <button
            onClick={onClose}
            style={{
              width: '100%',
              padding: '0.75rem',
              background: 'transparent',
              color: '#94a3b8',
              fontSize: '0.875rem',
              border: 'none',
              cursor: 'pointer',
              transition: 'color 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#cbd5e1';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
            }}
          >
            Maybe later
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to { 
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
      `}</style>
    </div>
  );
}

function BenefitItem({ icon, title, description, highlight, highlightColor }: any) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'flex',
        gap: '1rem',
        padding: '1rem',
        background: isHovered ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.01)',
        border: `1px solid ${isHovered ? highlightColor + '40' : 'rgba(255, 255, 255, 0.05)'}`,
        borderRadius: '0.75rem',
        transition: 'all 0.3s',
        boxShadow: isHovered ? `0 8px 24px ${highlightColor}20` : 'none'
      }}
    >
      <div style={{
        flexShrink: 0,
        width: '2.5rem',
        height: '2.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `${highlightColor}20`,
        borderRadius: '0.5rem',
        border: `1px solid ${highlightColor}40`
      }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{
          fontSize: '0.9375rem',
          fontWeight: '700',
          color: '#e2e8f0',
          marginBottom: '0.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          {title}
          <span style={{
            fontSize: '0.6875rem',
            fontWeight: '700',
            color: highlightColor,
            background: `${highlightColor}15`,
            padding: '0.125rem 0.5rem',
            borderRadius: '9999px',
            border: `1px solid ${highlightColor}30`
          }}>
            {highlight}
          </span>
        </div>
        <div style={{
          fontSize: '0.8125rem',
          color: '#94a3b8',
          lineHeight: '1.4'
        }}>
          {description}
        </div>
      </div>
    </div>
  );
}
