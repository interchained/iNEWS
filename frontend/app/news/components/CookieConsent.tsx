'use client';

import { useState, useEffect } from 'react';
import { Shield, Check, X, Cookie } from 'lucide-react';

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [onlyNecessary, setOnlyNecessary] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('inews_cookie_consent');
    if (!consent) {
      setTimeout(() => setShowBanner(true), 1000);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('inews_cookie_consent', 'accepted');
    localStorage.setItem('inews_cookie_preference', onlyNecessary ? 'necessary' : 'all');
    setShowBanner(false);
  };

  const handleDeny = () => {
    window.location.href = 'https://google.com';
  };

  if (!showBanner) return null;

  return (
    <>
      {/* Backdrop */}
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        zIndex: 9998,
        animation: 'fadeIn 0.3s ease-out'
      }} />

      {/* EPIC Modal */}
      <div style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 9999,
        width: '90%',
        maxWidth: '600px',
        animation: 'slideUpFade 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <div style={{
          background: 'linear-gradient(135deg, #000 0%, #0a0a0a 50%, #000 100%)',
          border: '2px solid #ef4444',
          borderRadius: '24px',
          padding: '40px',
          boxShadow: '0 0 80px rgba(239, 68, 68, 0.4), 0 20px 60px rgba(0, 0, 0, 0.9)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Glow Effect */}
          <div style={{
            position: 'absolute',
            top: '-50%',
            left: '-50%',
            width: '200%',
            height: '200%',
            background: 'radial-gradient(circle, rgba(239, 68, 68, 0.15) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />

          {/* Header */}
          <div style={{ position: 'relative', zIndex: 1, marginBottom: '24px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              marginBottom: '16px'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(239, 68, 68, 0.4)'
              }}>
                <Cookie style={{ width: '32px', height: '32px', color: '#000' }} />
              </div>
              <div>
                <h2 style={{
                  fontSize: '28px',
                  fontWeight: '900',
                  background: 'linear-gradient(90deg, #ef4444 0%, #fca5a5 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  margin: 0,
                  letterSpacing: '-0.5px'
                }}>
                  Cookie Notice
                </h2>
                <p style={{
                  fontSize: '14px',
                  color: '#ef4444',
                  margin: '4px 0 0 0',
                  fontWeight: '600'
                }}>
                  We value your privacy
                </p>
              </div>
            </div>

            {/* Legal Text */}
            <div style={{
              background: 'rgba(239, 68, 68, 0.05)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '24px'
            }}>
              <p style={{
                fontSize: '14px',
                lineHeight: '1.6',
                color: '#d4d4d8',
                margin: 0
              }}>
                We use <strong style={{ color: '#ef4444' }}>essential HttpOnly cookies</strong> to keep you securely logged in and provide core functionality. These cookies are <strong style={{ color: '#ef4444' }}>necessary for authentication</strong> and cannot be disabled.
              </p>
              <p style={{
                fontSize: '14px',
                lineHeight: '1.6',
                color: '#d4d4d8',
                margin: '12px 0 0 0'
              }}>
                We also use localStorage for preferences and non-sensitive data. By continuing, you consent to our use of cookies as described in our Privacy Policy.
              </p>
            </div>

            {/* Checkbox Option */}
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '16px',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              marginBottom: '24px'
            }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.2)';
              }}
            >
              <input
                type="checkbox"
                checked={onlyNecessary}
                onChange={(e) => setOnlyNecessary(e.target.checked)}
                style={{
                  width: '20px',
                  height: '20px',
                  accentColor: '#ef4444',
                  cursor: 'pointer'
                }}
              />
              <div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: '#fff', marginBottom: '4px' }}>
                  <Shield style={{ width: '16px', height: '16px', display: 'inline', marginRight: '6px', color: '#ef4444' }} />
                  Necessary cookies only
                </div>
                <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
                  Authentication & essential functionality
                </div>
              </div>
            </label>
          </div>

          {/* Action Buttons */}
          <div style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap'
          }}>
            <button
              onClick={handleAccept}
              style={{
                flex: 1,
                minWidth: '200px',
                padding: '16px 32px',
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                border: 'none',
                borderRadius: '12px',
                color: '#fff',
                fontSize: '16px',
                fontWeight: '900',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 16px rgba(239, 68, 68, 0.4)',
                transition: 'all 0.2s ease',
                letterSpacing: '0.5px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(239, 68, 68, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(239, 68, 68, 0.4)';
              }}
            >
              <Check style={{ width: '20px', height: '20px' }} />
              ACCEPT & CONTINUE
            </button>

            <button
              onClick={handleDeny}
              style={{
                flex: 1,
                minWidth: '150px',
                padding: '16px 32px',
                background: 'transparent',
                border: '2px solid #ef4444',
                borderRadius: '12px',
                color: '#ef4444',
                fontSize: '16px',
                fontWeight: '900',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                letterSpacing: '0.5px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <X style={{ width: '20px', height: '20px' }} />
              DENY
            </button>
          </div>

          {/* Footer Note */}
          <p style={{
            fontSize: '11px',
            color: '#71717a',
            textAlign: 'center',
            margin: '16px 0 0 0',
            position: 'relative',
            zIndex: 1
          }}>
            By clicking "Accept", you agree to our use of cookies.
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUpFade {
          from {
            opacity: 0;
            transform: translate(-50%, -45%) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }
      `}</style>
    </>
  );
}
