'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function ElectricBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Fade out after 8 seconds
    gsap.to(containerRef.current, {
      opacity: 0,
      duration: 2,
      delay: 8,
      ease: 'power2.inOut'
    });

    const particles: HTMLDivElement[] = [];
    const particleCount = 40;

    // Create electric particles
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.className = 'electric-particle';
      particle.style.cssText = `
        position: absolute;
        width: ${Math.random() * 6 + 3}px;
        height: ${Math.random() * 6 + 3}px;
        background: ${i % 3 === 0 ? '#f0b90b' : i % 3 === 1 ? '#ffd700' : '#ffeb3b'};
        border-radius: 50%;
        pointer-events: none;
        opacity: 0;
        box-shadow: 0 0 ${Math.random() * 30 + 15}px currentColor;
        z-index: 1;
        will-change: transform, opacity;
      `;
      containerRef.current.appendChild(particle);
      particles.push(particle);

      // Random starting position
      const startX = Math.random() * window.innerWidth;
      const startY = Math.random() * window.innerHeight;

      gsap.set(particle, { x: startX, y: startY });

      // Animate particle
      const animateParticle = () => {
        const duration = Math.random() * 4 + 2;
        const targetX = Math.random() * window.innerWidth;
        const targetY = Math.random() * window.innerHeight;

        gsap.to(particle, {
          x: targetX,
          y: targetY,
          opacity: Math.random() * 0.8 + 0.4,
          duration: duration,
          ease: 'power1.inOut',
          force3D: true,
          onComplete: animateParticle
        });

        // Intense flicker effect
        gsap.to(particle, {
          opacity: 0.2,
          duration: 0.15,
          repeat: Math.random() * 5,
          yoyo: true,
          delay: Math.random() * duration,
          ease: 'power2.inOut'
        });
      };

      gsap.delayedCall(Math.random() * 1, animateParticle);
    }

    // Intense lightning bolt effect
    const createLightning = () => {
      const bolt = document.createElement('div');
      const height = Math.random() * 300 + 150;
      bolt.style.cssText = `
        position: absolute;
        width: 4px;
        height: ${height}px;
        background: linear-gradient(180deg, #fff, #f0b90b 30%, transparent);
        opacity: 0;
        pointer-events: none;
        top: ${Math.random() * 40}%;
        left: ${Math.random() * 100}%;
        transform: rotate(${Math.random() * 40 - 20}deg);
        box-shadow: 0 0 40px #f0b90b, 0 0 80px rgba(240, 185, 11, 0.6);
        z-index: 1;
      `;
      containerRef.current?.appendChild(bolt);

      gsap.to(bolt, {
        opacity: 1,
        duration: 0.05,
        yoyo: true,
        repeat: 3,
        onComplete: () => bolt.remove()
      });

      // Create flash effect
      const flash = document.createElement('div');
      flash.style.cssText = `
        position: absolute;
        width: 100%;
        height: 100%;
        background: radial-gradient(circle at ${Math.random() * 100}% ${Math.random() * 100}%, rgba(240, 185, 11, 0.3), transparent 50%);
        opacity: 0;
        pointer-events: none;
        z-index: 1;
      `;
      containerRef.current?.appendChild(flash);
      
      gsap.to(flash, {
        opacity: 1,
        duration: 0.1,
        yoyo: true,
        repeat: 1,
        onComplete: () => flash.remove()
      });
    };

    // Frequent lightning strikes
    const lightningInterval = setInterval(() => {
      if (Math.random() > 0.5) {
        createLightning();
      }
    }, 1500);

    return () => {
      particles.forEach(p => p.remove());
      clearInterval(lightningInterval);
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
        overflow: 'hidden'
      }}
    />
  );
}
