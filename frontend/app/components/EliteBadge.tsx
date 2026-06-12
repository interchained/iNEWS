'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface EliteBadgeProps {
  tierName: string;
  expiresAt: string;
}

export default function EliteBadge({ tierName, expiresAt }: EliteBadgeProps) {
  const badgeRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!badgeRef.current || !glowRef.current || !shimmerRef.current) return;

    const ctx = gsap.context(() => {
      // Floating animation
      gsap.to(badgeRef.current, {
        y: -10,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut'
      });

      // Rotating glow
      gsap.to(glowRef.current, {
        rotation: 360,
        duration: 8,
        repeat: -1,
        ease: 'none'
      });

      // Pulsing glow
      gsap.to(glowRef.current, {
        opacity: 0.5,
        scale: 1.2,
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

      // Shimmer effect
      gsap.fromTo(shimmerRef.current,
        { x: '-100%', opacity: 0 },
        {
          x: '200%',
          opacity: 1,
          duration: 2.5,
          repeat: -1,
          repeatDelay: 3,
          ease: 'power2.inOut'
        }
      );

      // Particle animation
      const particles = particlesRef.current?.children;
      if (particles) {
        Array.from(particles).forEach((particle, i) => {
          gsap.to(particle, {
            y: -100,
            opacity: 0,
            duration: 2 + Math.random() * 2,
            repeat: -1,
            delay: i * 0.3,
            ease: 'power1.out'
          });
        });
      }
    });

    return () => ctx.revert();
  }, []);

  const expiryDate = new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="relative w-full overflow-visible" ref={badgeRef}>
      {/* Rotating glow background */}
      <div 
        ref={glowRef}
        className="absolute inset-0 -z-10 blur-3xl opacity-70"
        style={{
          background: 'conic-gradient(from 0deg, #FFD700 0%, #FFA500 25%, #FFD700 50%, #DAA520 75%, #FFD700 100%)',
          transform: 'scale(1.5)'
        }}
      />

      {/* Main badge container */}
      <div className="relative overflow-hidden rounded-2xl p-[2px]">
        {/* Animated border gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 via-amber-300 to-yellow-500 animate-gradient-xy" />
        
        {/* Badge content */}
        <div className="relative bg-gradient-to-br from-gray-900 via-black to-gray-900 rounded-2xl p-6 overflow-hidden">
          {/* Shimmer overlay */}
          <div 
            ref={shimmerRef}
            className="absolute inset-0 w-1/3 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 pointer-events-none"
          />

          {/* Particles */}
          <div ref={particlesRef} className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="absolute w-1 h-1 bg-yellow-400 rounded-full"
                style={{
                  left: `${10 + i * 12}%`,
                  bottom: '10%',
                  boxShadow: '0 0 10px 2px rgba(255, 215, 0, 0.8)'
                }}
              />
            ))}
          </div>

          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              {/* Elite crown icon with animation */}
              <div className="relative">
                <div className="absolute inset-0 bg-yellow-400 blur-lg opacity-50 animate-pulse" />
                <svg 
                  className="w-8 h-8 relative z-10" 
                  viewBox="0 0 24 24" 
                  fill="none"
                >
                  <path 
                    d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" 
                    fill="url(#gold-gradient)"
                    stroke="url(#gold-stroke)"
                    strokeWidth="0.5"
                  />
                  <defs>
                    <linearGradient id="gold-gradient" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFD700" />
                      <stop offset="50%" stopColor="#FFA500" />
                      <stop offset="100%" stopColor="#FFD700" />
                    </linearGradient>
                    <linearGradient id="gold-stroke" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#DAA520" />
                      <stop offset="100%" stopColor="#B8860B" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-2xl font-bold bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 bg-clip-text text-transparent">
                    Elite Member
                  </h3>
                  <span className="px-2 py-0.5 text-xs font-bold bg-gradient-to-r from-yellow-500 to-amber-500 text-black rounded-full animate-pulse">
                    ACTIVE
                  </span>
                </div>
                <p className="text-sm text-gray-400 mt-0.5">
                  {tierName} Subscription
                </p>
              </div>
            </div>

            {/* Benefits */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-green-400">✓</span>
                <span className="text-gray-300">5% IGP Boost</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-green-400">✓</span>
                <span className="text-gray-300">Daily Airdrops</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-green-400">✓</span>
                <span className="text-gray-300">Priority Support</span>
              </div>
            </div>

            {/* Expiry date */}
            <div className="mt-4 pt-3 border-t border-gray-800/50">
              <p className="text-xs text-gray-500">
                Active until{' '}
                <span className="text-yellow-400 font-semibold">{expiryDate}</span>
              </p>
            </div>
          </div>

          {/* Corner accent */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-radial from-yellow-500/20 to-transparent rounded-full blur-2xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-radial from-amber-500/20 to-transparent rounded-full blur-2xl" />
        </div>
      </div>

      <style jsx>{`
        @keyframes gradient-xy {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }
        .animate-gradient-xy {
          background-size: 200% 200%;
          animation: gradient-xy 3s ease infinite;
        }
      `}</style>
    </div>
  );
}
