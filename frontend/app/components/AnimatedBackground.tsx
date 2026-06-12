'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      const particles = 30;
      const particleElements: HTMLDivElement[] = [];

      for (let i = 0; i < particles; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.cssText = `
          position: absolute;
          width: ${Math.random() * 4 + 2}px;
          height: ${Math.random() * 4 + 2}px;
          background: radial-gradient(circle, rgba(240, 185, 11, 0.8), rgba(240, 185, 11, 0));
          border-radius: 50%;
          pointer-events: none;
          left: ${Math.random() * 100}%;
          top: ${Math.random() * 100}%;
          will-change: transform, opacity;
        `;
        canvasRef.current.appendChild(particle);
        particleElements.push(particle);

        gsap.to(particle, {
          x: () => Math.random() * 200 - 100,
          y: () => Math.random() * 200 - 100,
          opacity: () => Math.random() * 0.5 + 0.2,
          duration: () => Math.random() * 3 + 2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: Math.random() * 2,
          force3D: true
        });
      }

      return () => {
        particleElements.forEach(p => p.remove());
      };
    }
  }, []);

  return (
    <div 
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      style={{
        background: 'radial-gradient(ellipse at top, rgba(240, 185, 11, 0.05) 0%, transparent 50%)',
      }}
    />
  );
}
