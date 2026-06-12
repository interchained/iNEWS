'use client';

import { useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, X, Sparkles } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'warning';
  onClose: () => void;
  duration?: number;
}

export default function Toast({ message, type, onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const icons = {
    success: <CheckCircle className="w-7 h-7 text-green-400" />,
    error: <XCircle className="w-7 h-7 text-red-400" />,
    warning: <AlertCircle className="w-7 h-7 text-yellow-400" />
  };

  const styles = {
    success: {
      bg: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(5, 150, 105, 0.15))',
      border: '2px solid rgba(16, 185, 129, 0.4)',
      glow: '0 0 40px rgba(16, 185, 129, 0.3), 0 8px 32px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
    },
    error: {
      bg: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(220, 38, 38, 0.15))',
      border: '2px solid rgba(239, 68, 68, 0.4)',
      glow: '0 0 40px rgba(239, 68, 68, 0.3), 0 8px 32px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
    },
    warning: {
      bg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.15))',
      border: '2px solid rgba(245, 158, 11, 0.4)',
      glow: '0 0 40px rgba(245, 158, 11, 0.3), 0 8px 32px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
    }
  };

  return (
    <div 
      className="fixed top-4 right-4 z-[9999] rounded-2xl p-5 min-w-[320px] max-w-md animate-elite-slide"
      style={{
        background: styles[type].bg,
        border: styles[type].border,
        boxShadow: styles[type].glow,
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)'
      }}
    >
      {/* Shimmer overlay */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
        <div className="shimmer-effect" />
      </div>

      <div className="flex items-start gap-4 relative z-10">
        <div className="flex-shrink-0 mt-0.5">
          {icons[type]}
        </div>
        <div className="flex-1">
          <p className="text-white font-semibold text-base tracking-wide">{message}</p>
        </div>
        <button
          onClick={onClose}
          className="flex-shrink-0 text-gray-400 hover:text-white transition-all duration-200 hover:scale-110 hover:rotate-90"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <style jsx>{`
        @keyframes eliteSlide {
          0% {
            transform: translateX(120%) scale(0.8);
            opacity: 0;
          }
          60% {
            transform: translateX(-8px) scale(1.02);
          }
          100% {
            transform: translateX(0) scale(1);
            opacity: 1;
          }
        }

        @keyframes shimmer {
          0% {
            transform: translateX(-100%) translateY(-100%) rotate(45deg);
          }
          100% {
            transform: translateX(100%) translateY(100%) rotate(45deg);
          }
        }

        .animate-elite-slide {
          animation: eliteSlide 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .shimmer-effect {
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: linear-gradient(
            45deg,
            transparent 30%,
            rgba(255, 255, 255, 0.1) 50%,
            transparent 70%
          );
          animation: shimmer 3s infinite;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
}
