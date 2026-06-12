'use client';

import { useState, useEffect, ReactNode } from 'react';
import { X, Info } from 'lucide-react';

interface ContextualTooltipProps {
  id: string;
  title: string;
  message: string;
  children: ReactNode;
  badge?: 'new' | 'try' | 'hot';
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export default function ContextualTooltip({
  id,
  title,
  message,
  children,
  badge,
  position = 'bottom'
}: ContextualTooltipProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [hasSeenTooltip, setHasSeenTooltip] = useState(true);

  useEffect(() => {
    const seenKey = `inews_tooltip_${id}_seen`;
    const hasSeen = localStorage.getItem(seenKey) === 'true';
    setHasSeenTooltip(hasSeen);
  }, [id]);

  const handleDismiss = () => {
    const seenKey = `inews_tooltip_${id}_seen`;
    localStorage.setItem(seenKey, 'true');
    setHasSeenTooltip(true);
    setShowTooltip(false);
  };

  const getBadgeStyles = () => {
    switch (badge) {
      case 'new':
        return {
          background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
          text: 'NEW!'
        };
      case 'try':
        return {
          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
          text: 'TRY'
        };
      case 'hot':
        return {
          background: 'linear-gradient(135deg, #ef4444, #dc2626)',
          text: 'HOT'
        };
      default:
        return null;
    }
  };

  const badgeStyles = getBadgeStyles();

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div
        onMouseEnter={() => !hasSeenTooltip && setShowTooltip(true)}
        onClick={() => !hasSeenTooltip && setShowTooltip(true)}
      >
        {children}
      </div>

      {/* Smart Badge */}
      {badge && !hasSeenTooltip && badgeStyles && (
        <div
          style={{
            position: 'absolute',
            top: '-8px',
            right: '-8px',
            background: badgeStyles.background,
            color: '#000',
            fontSize: '9px',
            fontWeight: '900',
            padding: '3px 6px',
            borderRadius: '6px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
            zIndex: 10,
            pointerEvents: 'none',
            animation: 'pulse 2s ease-in-out infinite'
          }}
        >
          <style>{`
            @keyframes pulse {
              0%, 100% {
                transform: scale(1);
                opacity: 1;
              }
              50% {
                transform: scale(1.05);
                opacity: 0.9;
              }
            }
          `}</style>
          {badgeStyles.text}
        </div>
      )}

      {/* Tooltip Popup */}
      {showTooltip && !hasSeenTooltip && (
        <div
          style={{
            position: 'absolute',
            zIndex: 1000,
            ...(position === 'bottom' && { top: 'calc(100% + 12px)', left: '50%', transform: 'translateX(-50%)' }),
            ...(position === 'top' && { bottom: 'calc(100% + 12px)', left: '50%', transform: 'translateX(-50%)' }),
            ...(position === 'right' && { left: 'calc(100% + 12px)', top: '50%', transform: 'translateY(-50%)' }),
            ...(position === 'left' && { right: 'calc(100% + 12px)', top: '50%', transform: 'translateY(-50%)' }),
            minWidth: '280px',
            maxWidth: '320px',
            background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.98))',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 12px 24px rgba(0, 0, 0, 0.5), 0 0 20px rgba(16, 185, 129, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
            animation: 'tooltipSlideIn 0.2s ease-out'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <style>{`
            @keyframes tooltipSlideIn {
              from {
                opacity: 0;
                transform: translateX(-50%) translateY(-10px);
              }
              to {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
              }
            }
          `}</style>

          {/* Close Button */}
          <button
            onClick={handleDismiss}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              width: '24px',
              height: '24px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '6px',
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
            <X size={14} />
          </button>

          {/* Icon */}
          <div
            style={{
              display: 'inline-flex',
              padding: '8px',
              background: 'rgba(16, 185, 129, 0.15)',
              borderRadius: '10px',
              marginBottom: '12px'
            }}
          >
            <Info size={20} style={{ color: '#10b981' }} />
          </div>

          {/* Title */}
          <h4
            style={{
              fontSize: '14px',
              fontWeight: '800',
              color: '#10b981',
              marginBottom: '8px',
              marginTop: 0,
              paddingRight: '20px'
            }}
          >
            {title}
          </h4>

          {/* Message */}
          <p
            style={{
              fontSize: '13px',
              color: 'rgba(255, 255, 255, 0.8)',
              lineHeight: '1.6',
              margin: 0
            }}
          >
            {message}
          </p>

          {/* Arrow */}
          <div
            style={{
              position: 'absolute',
              ...(position === 'bottom' && { top: '-6px', left: '50%', transform: 'translateX(-50%)' }),
              ...(position === 'top' && { bottom: '-6px', left: '50%', transform: 'translateX(-50%) rotate(180deg)' }),
              ...(position === 'right' && { left: '-6px', top: '50%', transform: 'translateY(-50%) rotate(-90deg)' }),
              ...(position === 'left' && { right: '-6px', top: '50%', transform: 'translateY(-50%) rotate(90deg)' }),
              width: 0,
              height: 0,
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderBottom: '6px solid rgba(16, 185, 129, 0.4)'
            }}
          />
        </div>
      )}
    </div>
  );
}

export function resetAllTooltips() {
  if (typeof window === 'undefined') return;
  
  const keys = Object.keys(localStorage);
  keys.forEach(key => {
    if (key.startsWith('inews_tooltip_') && key.endsWith('_seen')) {
      localStorage.removeItem(key);
    }
  });
}
