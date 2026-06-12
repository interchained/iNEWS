"use client";

import React from "react";

interface BullishAlphaLogoProps {
  size?: "small" | "medium" | "large" | "xlarge";
  className?: string;
  style?: React.CSSProperties;
  showGlow?: boolean;
}

export default function INewsLogo({
  size = "large",
  className = "",
  style = {},
  showGlow = true,
}: BullishAlphaLogoProps) {
  const sizeMap = {
    small: 45,
    medium: 60,
    large: 75,
    xlarge: 100,
  };

  const height = sizeMap[size];

  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: '10px', ...style }}>
      <img
        src="/bullish-alpha-logo.png"
        alt="BullishAlpha"
        style={{
          height: `${height}px`,
          objectFit: "contain",
          filter: showGlow ? "drop-shadow(0 0 15px rgba(212, 160, 23, 0.6))" : "none",
        }}
      />
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '2px'
      }}>
        <span style={{
          fontSize: size === 'small' ? '14px' : size === 'medium' ? '18px' : size === 'large' ? '22px' : '28px',
          fontWeight: '900',
          background: 'linear-gradient(135deg, #FFD700 0%, #D4A017 50%, #B8860B 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          letterSpacing: '-0.5px',
          textShadow: showGlow ? '0 0 20px rgba(212, 160, 23, 0.4)' : 'none',
        }}>
          BULLISH<span style={{ color: '#8B5CF6', WebkitTextFillColor: '#8B5CF6' }}>ALPHA</span>
        </span>
        {size !== 'small' && (
          <span style={{
            fontSize: '8px',
            color: '#888888',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontWeight: '600'
          }}>
            MARKET INTELLIGENCE
          </span>
        )}
      </div>
    </div>
  );
}
