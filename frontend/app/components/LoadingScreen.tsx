'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

interface LoadingScreenProps {
  onDismiss?: () => void;
}

export default function LoadingScreen({ onDismiss }: LoadingScreenProps = {}) {
  const logoRef = useRef<HTMLImageElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const [showDismissHint, setShowDismissHint] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    if (!logoRef.current || !glowRef.current) return;

    // Initial states with mobile optimization
    gsap.set(logoRef.current, {
      scale: 0,
      rotation: -180,
      opacity: 0,
      force3D: true
    });

    gsap.set(glowRef.current, {
      scale: 0,
      opacity: 0,
      force3D: true
    });

    // Animation sequence (3.5s total)
    const tl = gsap.timeline();
    
    tl
      // Glow appears
      .to(glowRef.current, {
        scale: 2.5,
        opacity: 0.6,
        duration: 1.5,
        ease: 'power2.out',
        force3D: true
      }, 0)
      
      // Logo spins in
      .to(logoRef.current, {
        scale: 1.2,
        rotation: 0,
        opacity: 1,
        duration: 1.2,
        ease: 'back.out(1.7)',
        force3D: true
      }, 0.3)
      
      // Logo settles
      .to(logoRef.current, {
        scale: 1,
        duration: 0.4,
        ease: 'elastic.out(1, 0.5)',
        force3D: true
      }, 1.5);

    // Show "tap to continue" hint after 3 seconds
    const hintTimer = setTimeout(() => {
      setShowDismissHint(true);
    }, 3000);

    // Auto-dismiss after 10 seconds (safety timeout)
    const autoTimeout = setTimeout(() => {
      handleDismiss();
    }, 10000);

    return () => {
      clearTimeout(hintTimer);
      clearTimeout(autoTimeout);
    };
  }, []);

  const handleDismiss = () => {
    if (isDismissed) return;
    setIsDismissed(true);
    
    // Fade out animation
    const container = document.getElementById('loading-screen-container');
    if (container) {
      gsap.to(container, {
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        onComplete: () => {
          if (onDismiss) {
            onDismiss();
          }
        }
      });
    }
  };

  const handleTap = () => {
    if (showDismissHint) {
      handleDismiss();
    }
  };

  return (
    <div 
      id="loading-screen-container"
      onClick={handleTap}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'radial-gradient(ellipse at center, #2a2a2a 0%, #000000 100%)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        margin: 0,
        padding: 0,
        overflow: 'hidden',
        cursor: showDismissHint ? 'pointer' : 'default',
        touchAction: showDismissHint ? 'manipulation' : 'none'
      }}
      suppressHydrationWarning
    >
      {/* Glow - Mobile Optimized */}
      <div 
        ref={glowRef}
        style={{
          position: 'absolute',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(251, 185, 36, 0.5) 0%, rgba(245, 158, 11, 0.3) 30%, rgba(245, 158, 11, 0.1) 50%, transparent 70%)',
          filter: 'blur(40px)',
          WebkitFilter: 'blur(40px)',
          pointerEvents: 'none',
          willChange: 'transform, opacity',
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden' as const,
          WebkitBackfaceVisibility: 'hidden' as const
        }}
      />

      {/* Logo */}
      <img
        ref={logoRef}
        src="/images/interchained-logo.png"
        alt="Interchained"
        style={{
          position: 'relative',
          width: '200px',
          height: '200px',
          objectFit: 'contain',
          filter: 'drop-shadow(0 0 30px rgba(251, 185, 36, 0.9)) drop-shadow(0 0 60px rgba(245, 158, 11, 0.6))',
          WebkitFilter: 'drop-shadow(0 0 30px rgba(251, 185, 36, 0.9)) drop-shadow(0 0 60px rgba(245, 158, 11, 0.6))',
          imageRendering: 'crisp-edges',
          zIndex: 10,
          willChange: 'transform, opacity',
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden' as const,
          WebkitBackfaceVisibility: 'hidden' as const,
          pointerEvents: 'none'
        }}
      />

      {/* Tap to Continue Hint */}
      {showDismissHint && (
        <div
          style={{
            position: 'absolute',
            bottom: '80px',
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'rgba(251, 185, 36, 0.8)',
            fontSize: '14px',
            fontWeight: 500,
            textAlign: 'center',
            animation: 'pulse 2s ease-in-out infinite',
            zIndex: 11,
            padding: '12px 24px',
            borderRadius: '24px',
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(251, 185, 36, 0.3)',
            pointerEvents: 'none'
          }}
        >
          Tap to continue
        </div>
      )}

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.6;
          }
          50% {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
