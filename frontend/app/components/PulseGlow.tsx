'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

interface PulseGlowProps {
  color?: string;
  size?: number;
}

export default function PulseGlow({ color = '#f0b90b', size = 200 }: PulseGlowProps) {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (glowRef.current) {
      gsap.to(glowRef.current, {
        scale: 1.5,
        opacity: 0,
        duration: 2,
        repeat: -1,
        ease: "power1.out"
      });
    }
  }, []);

  return (
    <div 
      ref={glowRef}
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle, ${color}40 0%, transparent 70%)`,
        opacity: 0.6
      }}
    />
  );
}
