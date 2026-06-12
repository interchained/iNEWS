'use client';

import { useEffect, useRef } from 'react';

export default function LuxuryGradientBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    interface Particle {
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      opacity: number;
      hue: number;
    }

    const particles: Particle[] = [];
    const particleCount = 40;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speedX: (Math.random() - 0.5) * 0.2,
        speedY: (Math.random() - 0.5) * 0.2,
        opacity: Math.random() * 0.3 + 0.05,
        hue: Math.random() > 0.5 ? 35 : 280
      });
    }

    const animate = () => {
      time += 0.002;

      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, '#0a0a12');
      gradient.addColorStop(0.3, '#0f0d15');
      gradient.addColorStop(0.5, '#12101a');
      gradient.addColorStop(0.7, '#0d0b12');
      gradient.addColorStop(1, '#080810');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const wave1X = Math.sin(time) * 200 + canvas.width * 0.3;
      const wave1Y = Math.cos(time * 0.7) * 100 + canvas.height * 0.4;
      const glow1 = ctx.createRadialGradient(wave1X, wave1Y, 0, wave1X, wave1Y, 400);
      glow1.addColorStop(0, 'rgba(212, 175, 100, 0.05)');
      glow1.addColorStop(0.5, 'rgba(180, 140, 80, 0.025)');
      glow1.addColorStop(1, 'transparent');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const wave2X = Math.cos(time * 0.8) * 250 + canvas.width * 0.7;
      const wave2Y = Math.sin(time * 0.6) * 150 + canvas.height * 0.6;
      const glow2 = ctx.createRadialGradient(wave2X, wave2Y, 0, wave2X, wave2Y, 350);
      glow2.addColorStop(0, 'rgba(139, 92, 180, 0.04)');
      glow2.addColorStop(0.5, 'rgba(100, 60, 140, 0.02)');
      glow2.addColorStop(1, 'transparent');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const wave3X = Math.sin(time * 1.2) * 180 + canvas.width * 0.5;
      const wave3Y = Math.cos(time * 0.9) * 120 + canvas.height * 0.3;
      const glow3 = ctx.createRadialGradient(wave3X, wave3Y, 0, wave3X, wave3Y, 300);
      glow3.addColorStop(0, 'rgba(120, 80, 50, 0.03)');
      glow3.addColorStop(0.5, 'rgba(90, 60, 40, 0.015)');
      glow3.addColorStop(1, 'transparent');
      ctx.fillStyle = glow3;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      particles.forEach(particle => {
        particle.x += particle.speedX;
        particle.y += particle.speedY;

        if (particle.x < 0) particle.x = canvas.width;
        if (particle.x > canvas.width) particle.x = 0;
        if (particle.y < 0) particle.y = canvas.height;
        if (particle.y > canvas.height) particle.y = 0;

        const shimmer = Math.sin(time * 2 + particle.x * 0.01) * 0.3 + 0.7;
        
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        
        if (particle.hue === 35) {
          ctx.fillStyle = `rgba(212, 175, 100, ${particle.opacity * shimmer})`;
        } else {
          ctx.fillStyle = `rgba(160, 120, 200, ${particle.opacity * shimmer * 0.6})`;
        }
        
        ctx.fill();

        if (particle.size > 1.5) {
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(212, 175, 100, ${particle.opacity * 0.08 * shimmer})`;
          ctx.fill();
        }
      });

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
