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
        alt="Alpha Desk"
        style={{
          height: `${height}px`,
          objectFit: "contain",
          filter: showGlow ? "drop-shadow(0 0 15px rgba(34, 197, 94, 0.6)) drop-shadow(0 0 10px rgba(212, 175, 100, 0.4))" : "none",
          borderRadius: '12px',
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
          background: 'linear-gradient(135deg, #22c55e 0%, #D4AF63 50%, #ef4444 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          letterSpacing: '-0.5px',
          textShadow: showGlow ? '0 0 20px rgba(34, 197, 94, 0.4)' : 'none',
        }}>
          ALPHA<span style={{ color: '#D4AF63', WebkitTextFillColor: '#D4AF63' }}>DESK</span>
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
