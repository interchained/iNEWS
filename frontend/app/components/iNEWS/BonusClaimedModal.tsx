'use client';

import { useEffect, useState } from 'react';

interface BonusClaimedModalProps {
  isOpen: boolean;
  onClose: () => void;
  bonusAmount: number;
}

export default function BonusClaimedModal({ isOpen, onClose, bonusAmount }: BonusClaimedModalProps) {
  const [animationStage, setAnimationStage] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setAnimationStage(0);
      const timer1 = setTimeout(() => setAnimationStage(1), 100);
      const timer2 = setTimeout(() => setAnimationStage(2), 600);
      const timer3 = setTimeout(() => setAnimationStage(3), 1200);
      
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
        clearTimeout(timer3);
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.95)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'fadeIn 0.3s ease-out',
          backdropFilter: 'blur(8px)'
        }}
      >
        {/* Confetti Effect */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: 'hidden',
          pointerEvents: 'none'
        }}>
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: '-10px',
                left: `${Math.random() * 100}%`,
                width: '10px',
                height: '10px',
                background: ['#10b981', '#fef08a', '#dc2626', '#3b82f6'][Math.floor(Math.random() * 4)],
                animation: `confettiFall ${2 + Math.random() * 3}s linear ${Math.random() * 0.5}s infinite`,
                transform: `rotate(${Math.random() * 360}deg)`,
                opacity: 0.8
              }}
            />
          ))}
        </div>

        {/* Modal Content */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'relative',
            maxWidth: '600px',
            width: '90%',
            background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)',
            border: '3px solid #10b981',
            borderRadius: '20px',
            padding: '60px 40px',
            boxShadow: '0 20px 60px rgba(16, 185, 129, 0.4), 0 0 100px rgba(16, 185, 129, 0.2)',
            transform: animationStage >= 1 ? 'scale(1)' : 'scale(0.5)',
            opacity: animationStage >= 1 ? 1 : 0,
            transition: 'all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
            textAlign: 'center',
            overflow: 'hidden'
          }}
        >
          {/* Glow Effect */}
          <div style={{
            position: 'absolute',
            top: '-50%',
            left: '-50%',
            width: '200%',
            height: '200%',
            background: 'radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 70%)',
            animation: 'pulse 2s ease-in-out infinite',
            pointerEvents: 'none'
          }} />

          {/* Success Icon */}
          <div style={{
            fontSize: '120px',
            marginBottom: '30px',
            transform: animationStage >= 2 ? 'rotate(0deg) scale(1)' : 'rotate(-180deg) scale(0)',
            transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
            filter: 'drop-shadow(0 0 20px rgba(16, 185, 129, 0.6))'
          }}>
            🎉
          </div>

          {/* Title */}
          <h1 style={{
            fontSize: '48px',
            fontWeight: '900',
            background: 'linear-gradient(135deg, #10b981 0%, #fef08a 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: '20px',
            letterSpacing: '-1px',
            transform: animationStage >= 2 ? 'translateY(0)' : 'translateY(20px)',
            opacity: animationStage >= 2 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.2s'
          }}>
            QUEST COMPLETED!
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: '18px',
            color: '#999',
            marginBottom: '40px',
            fontWeight: '600',
            transform: animationStage >= 2 ? 'translateY(0)' : 'translateY(20px)',
            opacity: animationStage >= 2 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.3s'
          }}>
            You've earned your welcome bonus!
          </p>

          {/* Bonus Amount */}
          <div style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            borderRadius: '15px',
            padding: '30px',
            marginBottom: '40px',
            boxShadow: '0 10px 40px rgba(16, 185, 129, 0.3)',
            transform: animationStage >= 3 ? 'scale(1)' : 'scale(0.8)',
            opacity: animationStage >= 3 ? 1 : 0,
            transition: 'all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.4s'
          }}>
            <div style={{
              fontSize: '72px',
              fontWeight: '900',
              color: '#000',
              lineHeight: '1',
              textShadow: '0 2px 10px rgba(0, 0, 0, 0.2)'
            }}>
              ${bonusAmount.toFixed(2)}
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: '800',
              color: '#000',
              marginTop: '10px',
              letterSpacing: '2px',
              opacity: 0.8
            }}>
              USDx CREDITED TO YOUR WALLET
            </div>
          </div>

          {/* Features Unlocked */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '15px',
            marginBottom: '40px',
            transform: animationStage >= 3 ? 'translateY(0)' : 'translateY(20px)',
            opacity: animationStage >= 3 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.6s'
          }}>
            <div style={{
              padding: '15px',
              background: '#1a1a1a',
              border: '2px solid #333',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#10b981'
            }}>
              ✨ Full Platform Access
            </div>
            <div style={{
              padding: '15px',
              background: '#1a1a1a',
              border: '2px solid #333',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#10b981'
            }}>
              💰 Withdraw Anytime
            </div>
            <div style={{
              padding: '15px',
              background: '#1a1a1a',
              border: '2px solid #333',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#10b981'
            }}>
              🚀 Start Earning
            </div>
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            style={{
              padding: '18px 50px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              borderRadius: '10px',
              color: '#000',
              fontSize: '16px',
              fontWeight: '900',
              cursor: 'pointer',
              letterSpacing: '1px',
              boxShadow: '0 10px 30px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.3s',
              transform: animationStage >= 3 ? 'translateY(0)' : 'translateY(20px)',
              opacity: animationStage >= 3 ? 1 : 0
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = '0 15px 40px rgba(16, 185, 129, 0.6)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(16, 185, 129, 0.4)';
            }}
          >
            LET'S GO! 🎯
          </button>
        </div>
      </div>

      {/* Animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes confettiFall {
          to {
            transform: translateY(100vh) rotate(720deg);
          }
        }

        @keyframes pulse {
          0%, 100% { 
            transform: scale(1);
            opacity: 0.5;
          }
          50% { 
            transform: scale(1.1);
            opacity: 0.8;
          }
        }
      `}</style>
    </>
  );
}
