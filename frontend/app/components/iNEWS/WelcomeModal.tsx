'use client';

import { useState, useEffect } from 'react';
import { Sparkles, ChevronRight, X } from 'lucide-react';
import { startProductTour } from './ProductTour';

interface WelcomeModalProps {
  onStartTour?: () => void;
  onClose?: () => void;
}

export default function WelcomeModal({ onStartTour, onClose }: WelcomeModalProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('inews_welcome_seen');
    
    if (!hasSeenWelcome) {
      setTimeout(() => setIsVisible(true), 500);
    }
  }, []);

  const handleClose = () => {
    localStorage.setItem('inews_welcome_seen', 'true');
    setIsVisible(false);
    onClose?.();
  };

  const handleStartTour = () => {
    localStorage.setItem('inews_welcome_seen', 'true');
    setIsVisible(false);
    
    setTimeout(() => {
      startProductTour();
    }, 300);
    
    onStartTour?.();
  };

  if (!isVisible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        animation: 'fadeIn 0.3s ease-out'
      }}
      onClick={handleClose}
    >
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes glow {
          0%, 100% {
            box-shadow: 0 0 20px rgba(16, 185, 129, 0.3), 0 0 40px rgba(16, 185, 129, 0.1);
          }
          50% {
            box-shadow: 0 0 30px rgba(16, 185, 129, 0.5), 0 0 60px rgba(16, 185, 129, 0.2);
          }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '500px',
          width: '100%',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.98))',
          borderRadius: '20px',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          overflow: 'hidden',
          animation: 'slideUp 0.4s ease-out, glow 3s ease-in-out infinite'
        }}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            width: '32px',
            height: '32px',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255, 255, 255, 0.6)',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
            e.currentTarget.style.color = '#fff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
            e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)';
          }}
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div
          style={{
            padding: '40px 30px 30px',
            textAlign: 'center',
            background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.1), transparent)',
            borderBottom: '1px solid rgba(16, 185, 129, 0.2)'
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              padding: '12px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.1))',
              borderRadius: '16px',
              marginBottom: '20px'
            }}
          >
            <Sparkles size={40} style={{ color: '#10b981' }} />
          </div>

          <h2
            style={{
              fontSize: '28px',
              fontWeight: '800',
              color: '#fff',
              marginBottom: '12px',
              background: 'linear-gradient(135deg, #10b981, #84cc16)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}
          >
            Welcome to iNEWS
          </h2>

          <p
            style={{
              fontSize: '15px',
              color: 'rgba(255, 255, 255, 0.7)',
              lineHeight: '1.6',
              maxWidth: '400px',
              margin: '0 auto'
            }}
          >
            A Next-Level Social Media Experiment
          </p>
        </div>

        {/* Content */}
        <div style={{ padding: '30px' }}>
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.05)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '25px'
            }}
          >
            <p
              style={{
                fontSize: '14px',
                color: 'rgba(255, 255, 255, 0.8)',
                lineHeight: '1.8',
                margin: 0
              }}
            >
              We've combined <strong style={{ color: '#10b981' }}>enterprise-grade crypto indexing</strong> across 65+ exchanges 
              with a <strong style={{ color: '#10b981' }}>decentralized creator economy</strong>. 
              Real-time market data meets social media. This is the future of informed crypto discourse.
            </p>
          </div>

          {/* CTA Buttons */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <button
              onClick={handleStartTour}
              style={{
                width: '100%',
                padding: '16px 24px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '700',
                color: '#000',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                transition: 'all 0.2s ease',
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
              }}
            >
              <Sparkles size={18} />
              Take Interactive Tour
              <ChevronRight size={18} />
            </button>

            <button
              onClick={handleClose}
              style={{
                width: '100%',
                padding: '16px 24px',
                background: 'transparent',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '600',
                color: '#10b981',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
              }}
            >
              Explore on My Own
            </button>
          </div>

          <p
            style={{
              fontSize: '11px',
              color: 'rgba(255, 255, 255, 0.4)',
              textAlign: 'center',
              marginTop: '20px',
              marginBottom: 0
            }}
          >
            You can access the tour anytime from the Help menu
          </p>
        </div>
      </div>
    </div>
  );
}
