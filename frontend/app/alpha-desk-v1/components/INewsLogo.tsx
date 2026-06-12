"use client";

import React from "react";

interface AlphaDeskLogoProps {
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
}: AlphaDeskLogoProps) {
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
        src="/alpha-desk-logo.png"
        alt="AlphaDesk"
        style={{
          height: `${height}px`,
          objectFit: "contain",
          filter: showGlow ? "drop-shadow(0 0 12px rgba(201, 184, 150, 0.5))" : "none",
        }}
      />
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '2px'
      }}>
        <span style={{
          fontSize: size === 'small' ? '14px' : size === 'medium' ? '18px' : size === 'large' ? '22px' : '28px',
          fontWeight: '800',
          background: 'linear-gradient(135deg, #E8DCC8 0%, #C9B896 50%, #A89670 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          letterSpacing: '1px',
        }}>
          ALPHA<span style={{ color: '#7C3AED', WebkitTextFillColor: '#7C3AED' }}>DESK</span>
        </span>
        {size !== 'small' && (
          <span style={{
            fontSize: '8px',
            color: '#6B7280',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontWeight: '500'
          }}>
            PROFESSIONAL TRADING
          </span>
        )}
      </div>
    </div>
  );
}
