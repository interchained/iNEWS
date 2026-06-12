'use client';

import { useEffect } from 'react';

interface NewsEpicModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  details?: string;
}

export default function NewsEpicModal({ isOpen, onClose, type, title, message, details }: NewsEpicModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const typeConfig = {
    success: {
      icon: '✨',
      color: '#22c55e',
      gradient: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2) 0%, rgba(22, 163, 74, 0.1) 100%)',
      borderColor: 'rgba(34, 197, 94, 0.5)',
      glowColor: 'rgba(34, 197, 94, 0.4)',
      buttonGradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
    },
    error: {
      icon: '❌',
      color: '#ef4444',
      gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(220, 38, 38, 0.1) 100%)',
      borderColor: 'rgba(239, 68, 68, 0.5)',
      glowColor: 'rgba(239, 68, 68, 0.4)',
      buttonGradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
    },
    info: {
      icon: '💡',
      color: '#06b6d4',
      gradient: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(8, 145, 178, 0.1) 100%)',
      borderColor: 'rgba(6, 182, 212, 0.5)',
      glowColor: 'rgba(6, 182, 212, 0.4)',
      buttonGradient: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
    },
    warning: {
      icon: '⚠️',
      color: '#f59e0b',
      gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(217, 119, 6, 0.1) 100%)',
      borderColor: 'rgba(245, 158, 11, 0.5)',
      glowColor: 'rgba(245, 158, 11, 0.4)',
      buttonGradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    },
  };

  const config = typeConfig[type];

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(13, 13, 13, 0.95) 0%, rgba(0, 0, 0, 0.98) 100%)',
          borderRadius: '24px',
          border: `2px solid ${config.borderColor}`,
          boxShadow: `0 0 60px ${config.glowColor}, 0 20px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)`,
          maxWidth: '550px',
          width: '100%',
          position: 'relative',
          overflow: 'hidden',
          animation: 'modalSlideIn 0.3s ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Shimmer effect */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: `linear-gradient(90deg, transparent 0%, ${config.borderColor.replace('0.5', '0.3')} 50%, transparent 100%)`,
            animation: 'shimmer 3s infinite',
            pointerEvents: 'none',
          }}
        />

        {/* Gradient orb background */}
        <div
          style={{
            position: 'absolute',
            top: '-50%',
            right: '-20%',
            width: '300px',
            height: '300px',
            background: `radial-gradient(circle, ${config.glowColor} 0%, transparent 70%)`,
            borderRadius: '50%',
            filter: 'blur(60px)',
            opacity: 0.3,
            pointerEvents: 'none',
            animation: 'float 6s ease-in-out infinite',
          }}
        />

        {/* Content */}
        <div style={{ position: 'relative', zIndex: 1, padding: '40px' }}>
          {/* Icon */}
          <div
            style={{
              fontSize: '80px',
              textAlign: 'center',
              marginBottom: '24px',
              filter: `drop-shadow(0 0 30px ${config.glowColor})`,
              animation: 'pulse 2s infinite',
            }}
          >
            {config.icon}
          </div>

          {/* Title */}
          <h2
            style={{
              fontSize: '32px',
              fontWeight: 'bold',
              textAlign: 'center',
              marginBottom: '16px',
              color: config.color,
              textShadow: `0 0 30px ${config.glowColor}, 0 0 10px ${config.glowColor}`,
              letterSpacing: '-0.5px',
            }}
          >
            {title}
          </h2>

          {/* Message */}
          <p
            style={{
              fontSize: '17px',
              textAlign: 'center',
              color: '#d1d5db',
              marginBottom: details ? '16px' : '32px',
              lineHeight: '1.7',
            }}
          >
            {message}
          </p>

          {/* Details */}
          {details && (
            <div
              style={{
                fontSize: '15px',
                textAlign: 'center',
                color: '#9ca3af',
                marginBottom: '32px',
                padding: '16px',
                background: 'rgba(0, 0, 0, 0.4)',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                lineHeight: '1.6',
              }}
            >
              {details}
            </div>
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              width: '100%',
              padding: '16px 32px',
              fontSize: '17px',
              fontWeight: 'bold',
              color: '#fff',
              background: config.buttonGradient,
              border: 'none',
              borderRadius: '14px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: `0 6px 25px ${config.glowColor}`,
              textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.03) translateY(-2px)';
              e.currentTarget.style.boxShadow = `0 8px 35px ${config.glowColor}`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1) translateY(0)';
              e.currentTarget.style.boxShadow = `0 6px 25px ${config.glowColor}`;
            }}
          >
            GOT IT! 🚀
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes modalSlideIn {
          from {
            transform: translateY(-30px) scale(0.95);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }
        @keyframes shimmer {
          0%, 100% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(100%);
          }
        }
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.15);
          }
        }
        @keyframes float {
          0%, 100% {
            transform: translate(0, 0);
          }
          33% {
            transform: translate(20px, -20px);
          }
          66% {
            transform: translate(-20px, 10px);
          }
        }
      `}</style>
    </div>
  );
}
