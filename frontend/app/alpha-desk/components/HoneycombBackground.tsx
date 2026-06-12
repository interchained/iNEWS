'use client';

import { useEffect, useRef } from 'react';

export default function HoneycombBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    const hexSize = 40;
    const hexHeight = hexSize * Math.sqrt(3);
    const hexWidth = hexSize * 2;

    const drawHexagon = (x: number, y: number, size: number, alpha: number, hue: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const hx = x + size * Math.cos(angle);
        const hy = y + size * Math.sin(angle);
        if (i === 0) {
          ctx.moveTo(hx, hy);
        } else {
          ctx.lineTo(hx, hy);
        }
      }
      ctx.closePath();
      
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, `hsla(${hue}, 80%, 50%, ${alpha * 0.3})`);
      gradient.addColorStop(0.5, `hsla(${hue}, 70%, 40%, ${alpha * 0.15})`);
      gradient.addColorStop(1, `hsla(${hue}, 60%, 30%, 0)`);
      
      ctx.fillStyle = gradient;
      ctx.fill();
      
      ctx.strokeStyle = `hsla(${hue}, 80%, 60%, ${alpha * 0.4})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const animate = () => {
      time += 0.008;
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.95)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cols = Math.ceil(canvas.width / (hexWidth * 0.75)) + 2;
      const rows = Math.ceil(canvas.height / hexHeight) + 2;

      for (let row = -1; row < rows; row++) {
        for (let col = -1; col < cols; col++) {
          const x = col * hexWidth * 0.75;
          const y = row * hexHeight + (col % 2 === 0 ? 0 : hexHeight / 2);
          
          const wave1 = Math.sin(time + col * 0.3 + row * 0.2) * 0.5 + 0.5;
          const wave2 = Math.sin(time * 0.7 + col * 0.2 - row * 0.3) * 0.5 + 0.5;
          const wave3 = Math.sin(time * 1.3 + (col + row) * 0.15) * 0.5 + 0.5;
          
          const combinedWave = (wave1 + wave2 + wave3) / 3;
          
          const hue = 35 + combinedWave * 20;
          
          const alpha = combinedWave * 0.6 + 0.1;
          
          if (alpha > 0.15) {
            drawHexagon(x, y, hexSize * (0.85 + combinedWave * 0.15), alpha, hue);
          }
        }
      }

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
        zIndex: -1,
        pointerEvents: 'none',
      }}
    />
  );
}
