'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function SupportWidget() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div
      style={{
        padding: '1.5rem',
        borderRadius: '32px',
        WebkitBackdropFilter: 'blur(50px)',
        backdropFilter: 'blur(50px)',
        background:
          'linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(51, 65, 85, 0.9) 100%)',
        border: '2px solid rgba(250, 204, 21, 0.3)',
        boxShadow:
          '0 0 60px rgba(250, 204, 21, 0.2), 0 25px 50px -12px rgba(0, 0, 0, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
      }}
    >
      {/* Header - Compact with emoji inline */}
      <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <div style={{ fontSize: '40px', lineHeight: '1' }}>💬</div>
          <h2
            style={{
              fontSize: '28px',
              fontWeight: '800',
              margin: '0',
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              letterSpacing: '-0.02em',
            }}
          >
            Need Help?
          </h2>
        </div>
        <p
          style={{
            color: 'rgba(255, 255, 255, 0.7)',
            fontSize: '14px',
            fontWeight: '500',
            margin: '0',
          }}
        >
          We're here for you 24/7 🌟
        </p>
      </div>

      {/* Feature Cards - Compact */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div
          style={{
            padding: '1rem',
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(250, 204, 21, 0.2)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <div style={{ fontSize: '28px', flexShrink: 0, lineHeight: '1' }}>🎯</div>
          <div>
            <h3
              style={{
                color: 'white',
                fontWeight: '700',
                fontSize: '14px',
                marginBottom: '0.25rem',
                margin: '0',
              }}
            >
              Quick Support
            </h3>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px', lineHeight: '1.4', margin: '0.25rem 0 0' }}>
              Get help with node operations, payouts & technical issues
            </p>
          </div>
        </div>

        <div
          style={{
            padding: '1rem',
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(250, 204, 21, 0.2)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <div style={{ fontSize: '28px', flexShrink: 0, lineHeight: '1' }}>⚡</div>
          <div>
            <h3
              style={{
                color: 'white',
                fontWeight: '700',
                fontSize: '14px',
                marginBottom: '0.25rem',
                margin: '0',
              }}
            >
              Fast Response
            </h3>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px', lineHeight: '1.4', margin: '0.25rem 0 0' }}>
              Our team typically responds within{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  fontWeight: '700',
                }}
              >
                24-48 hours
              </span>
            </p>
          </div>
        </div>

        <div
          style={{
            padding: '1rem',
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(250, 204, 21, 0.2)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <div style={{ fontSize: '28px', flexShrink: 0, lineHeight: '1' }}>📧</div>
          <div>
            <h3
              style={{
                color: 'white',
                fontWeight: '700',
                fontSize: '14px',
                marginBottom: '0.25rem',
                margin: '0',
              }}
            >
              Email Threading
            </h3>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px', lineHeight: '1.4', margin: '0.25rem 0 0' }}>
              All conversations in one thread - just reply to continue
            </p>
          </div>
        </div>
      </div>

      {/* CTA Button */}
      <button
        onClick={() => router.push('/support')}
        style={{
          width: '100%',
          padding: '1rem',
          borderRadius: '14px',
          fontWeight: '700',
          fontSize: '16px',
          color: '#0f172a',
          background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 10px 40px -10px rgba(250, 204, 21, 0.6), 0 0 20px rgba(250, 204, 21, 0.3)',
          transition: 'all 0.3s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
          e.currentTarget.style.boxShadow =
            '0 20px 60px -10px rgba(250, 204, 21, 0.7), 0 0 30px rgba(250, 204, 21, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translateY(0) scale(1)';
          e.currentTarget.style.boxShadow =
            '0 10px 40px -10px rgba(250, 204, 21, 0.6), 0 0 20px rgba(250, 204, 21, 0.3)';
        }}
      >
        Contact Support 🚀
      </button>

      {/* Footer Stats - Compact */}
      <div
        style={{
          marginTop: '1rem',
          padding: '0.75rem',
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(147, 51, 234, 0.1) 100%)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '12px',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '20px',
              fontWeight: '800',
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            24h
          </div>
          <div style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.5)', fontWeight: '600' }}>
            Avg Response
          </div>
        </div>
        <div style={{ width: '1px', height: '32px', background: 'rgba(255, 255, 255, 0.1)' }} />
        <div>
          <div
            style={{
              fontSize: '20px',
              fontWeight: '800',
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            24/7
          </div>
          <div style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.5)', fontWeight: '600' }}>
            Available
          </div>
        </div>
        <div style={{ width: '1px', height: '32px', background: 'rgba(255, 255, 255, 0.1)' }} />
        <div>
          <div
            style={{
              fontSize: '20px',
              fontWeight: '800',
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            💯
          </div>
          <div style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.5)', fontWeight: '600' }}>
            Satisfaction
          </div>
        </div>
      </div>
    </div>
  );
}
