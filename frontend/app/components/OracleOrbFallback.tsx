'use client';

import { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import gsap from 'gsap';

export default function OracleOrbFallback() {
  const orbRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (orbRef.current) {
      // Floating animation
      gsap.to(orbRef.current, {
        y: -20,
        duration: 3,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
      
      // Rotation
      gsap.to('.orb-inner', {
        rotation: 360,
        duration: 20,
        repeat: -1,
        ease: 'none'
      });
      
      // Pulsing glow
      gsap.to('.orb-glow', {
        scale: 1.3,
        opacity: 0.3,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
      
      // Ring rotations
      gsap.to('.ring-1', {
        rotation: 360,
        duration: 15,
        repeat: -1,
        ease: 'none'
      });
      
      gsap.to('.ring-2', {
        rotation: -360,
        duration: 20,
        repeat: -1,
        ease: 'none'
      });
      
      gsap.to('.ring-3', {
        rotation: 360,
        duration: 25,
        repeat: -1,
        ease: 'none'
      });
    }
    
    // Animate particles
    if (particlesRef.current) {
      const particles = particlesRef.current.querySelectorAll('.particle');
      particles.forEach((particle, index) => {
        gsap.to(particle, {
          y: -100,
          opacity: 0,
          duration: 3 + Math.random() * 2,
          repeat: -1,
          delay: index * 0.2,
          ease: 'none'
        });
      });
    }
  }, []);
  
  return (
    <div className="w-full h-full flex items-center justify-center relative">
      {/* Particles */}
      <div ref={particlesRef} className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 30 }).map((_, i) => (
          <div
            key={i}
            className="particle absolute w-1 h-1 bg-yellow-400 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              bottom: '0%',
              opacity: 0.6
            }}
          />
        ))}
      </div>
      
      {/* Main Orb */}
      <div ref={orbRef} className="relative">
        {/* Outer glow */}
        <div className="orb-glow absolute inset-0 -m-32 bg-yellow-400 rounded-full blur-3xl opacity-20"></div>
        
        {/* Rotating rings */}
        <div className="absolute inset-0 -m-8">
          <div className="ring-1 absolute inset-0 border-2 border-yellow-400/30 rounded-full"></div>
        </div>
        <div className="absolute inset-0 -m-12">
          <div className="ring-2 absolute inset-0 border border-yellow-400/20 rounded-full"></div>
        </div>
        <div className="absolute inset-0 -m-16">
          <div className="ring-3 absolute inset-0 border border-yellow-400/10 rounded-full"></div>
        </div>
        
        {/* Main sphere */}
        <div className="orb-inner relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 shadow-2xl shadow-yellow-500/50 flex items-center justify-center">
          {/* Inner glow */}
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-yellow-300 to-transparent opacity-60"></div>
          
          {/* Shine effect */}
          <div className="absolute inset-0 rounded-full overflow-hidden">
            <div className="absolute top-4 left-4 w-16 h-16 bg-white/40 rounded-full blur-xl"></div>
          </div>
          
          {/* Center icon */}
          <div className="relative z-10">
            <Sparkles className="w-16 h-16 sm:w-20 sm:h-20 text-black animate-pulse" />
          </div>
          
          {/* Orbiting dots */}
          <div className="absolute inset-0">
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (i / 8) * Math.PI * 2;
              const radius = 85;
              return (
                <div
                  key={i}
                  className="absolute w-2 h-2 bg-yellow-200 rounded-full shadow-lg shadow-yellow-400"
                  style={{
                    left: `calc(50% + ${Math.cos(angle) * radius}px - 4px)`,
                    top: `calc(50% + ${Math.sin(angle) * radius}px - 4px)`,
                    animation: `orbit-${i} ${3 + i * 0.5}s linear infinite`
                  }}
                />
              );
            })}
          </div>
        </div>
        
        {/* Energy rays */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i / 12) * 360;
          return (
            <div
              key={i}
              className="absolute top-1/2 left-1/2 w-1 h-20 -ml-0.5 -mt-10 origin-bottom"
              style={{
                transform: `rotate(${angle}deg)`,
                opacity: 0.3
              }}
            >
              <div className="w-full h-full bg-gradient-to-t from-yellow-400 to-transparent blur-sm"></div>
            </div>
          );
        })}
      </div>
      
      <style jsx>{`
        @keyframes orbit-0 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-1 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-2 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-3 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-4 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-5 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-6 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
        @keyframes orbit-7 { 100% { transform: rotate(360deg) translateX(85px) rotate(-360deg); } }
      `}</style>
    </div>
  );
}
