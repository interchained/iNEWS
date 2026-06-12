'use client';

import { useEffect, useRef } from 'react';

export default function DataMatrixBackground() {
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

    interface DataStream {
      x: number;
      y: number;
      speed: number;
      chars: string[];
      length: number;
      hue: number;
    }

    interface GridNode {
      x: number;
      y: number;
      connections: number[];
      pulse: number;
      active: boolean;
    }

    const streams: DataStream[] = [];
    const nodes: GridNode[] = [];
    const charSet = '01アイウエオカキクケコサシスセソ$€£¥₿ΑΒΓΔ∑∏∫√∂∞';
    
    const initStreams = () => {
      streams.length = 0;
      const count = Math.floor(canvas.width / 25);
      for (let i = 0; i < count; i++) {
        streams.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height - canvas.height,
          speed: 1 + Math.random() * 3,
          chars: Array(20).fill(0).map(() => charSet[Math.floor(Math.random() * charSet.length)]),
          length: 10 + Math.floor(Math.random() * 15),
          hue: 180 + Math.random() * 40
        });
      }
    };

    const initNodes = () => {
      nodes.length = 0;
      const spacing = 120;
      const cols = Math.ceil(canvas.width / spacing) + 1;
      const rows = Math.ceil(canvas.height / spacing) + 1;
      
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          nodes.push({
            x: col * spacing + (row % 2 === 0 ? 0 : spacing / 2),
            y: row * spacing,
            connections: [],
            pulse: Math.random() * Math.PI * 2,
            active: Math.random() > 0.7
          });
        }
      }
      
      nodes.forEach((node, i) => {
        nodes.forEach((other, j) => {
          if (i !== j) {
            const dist = Math.hypot(node.x - other.x, node.y - other.y);
            if (dist < spacing * 1.5 && node.connections.length < 3) {
              node.connections.push(j);
            }
          }
        });
      });
    };

    initStreams();
    initNodes();

    const drawGrid = () => {
      nodes.forEach((node, i) => {
        const pulseIntensity = (Math.sin(time * 2 + node.pulse) + 1) / 2;
        
        node.connections.forEach(j => {
          const other = nodes[j];
          if (other) {
            const gradient = ctx.createLinearGradient(node.x, node.y, other.x, other.y);
            const alpha = 0.05 + pulseIntensity * 0.1;
            gradient.addColorStop(0, `rgba(0, 212, 255, ${alpha})`);
            gradient.addColorStop(0.5, `rgba(124, 58, 237, ${alpha * 0.5})`);
            gradient.addColorStop(1, `rgba(0, 212, 255, ${alpha})`);
            
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        });
        
        if (node.active) {
          const glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 8 + pulseIntensity * 4);
          glow.addColorStop(0, `rgba(0, 212, 255, ${0.6 + pulseIntensity * 0.4})`);
          glow.addColorStop(0.5, `rgba(0, 212, 255, ${0.2 + pulseIntensity * 0.2})`);
          glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
          
          ctx.beginPath();
          ctx.arc(node.x, node.y, 8 + pulseIntensity * 4, 0, Math.PI * 2);
          ctx.fillStyle = glow;
          ctx.fill();
          
          ctx.beginPath();
          ctx.arc(node.x, node.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.8 + pulseIntensity * 0.2})`;
          ctx.fill();
        }
      });
    };

    const drawStreams = () => {
      ctx.font = '14px monospace';
      
      streams.forEach(stream => {
        stream.y += stream.speed;
        if (stream.y > canvas.height + 300) {
          stream.y = -300;
          stream.x = Math.random() * canvas.width;
        }
        
        for (let i = 0; i < stream.length; i++) {
          const y = stream.y - i * 20;
          if (y < 0 || y > canvas.height) continue;
          
          const alpha = 1 - (i / stream.length);
          const char = stream.chars[i % stream.chars.length];
          
          if (i === 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.shadowColor = `hsl(${stream.hue}, 100%, 70%)`;
            ctx.shadowBlur = 10;
          } else {
            ctx.fillStyle = `hsla(${stream.hue}, 80%, 60%, ${alpha * 0.6})`;
            ctx.shadowBlur = 0;
          }
          
          ctx.fillText(char, stream.x, y);
        }
        ctx.shadowBlur = 0;
        
        if (Math.random() > 0.98) {
          const changeIdx = Math.floor(Math.random() * stream.chars.length);
          stream.chars[changeIdx] = charSet[Math.floor(Math.random() * charSet.length)];
        }
      });
    };

    const drawHexOverlay = () => {
      const hexSize = 60;
      const hexHeight = hexSize * Math.sqrt(3);
      const hexWidth = hexSize * 2;
      const cols = Math.ceil(canvas.width / (hexWidth * 0.75)) + 2;
      const rows = Math.ceil(canvas.height / hexHeight) + 2;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * hexWidth * 0.75;
          const y = row * hexHeight + (col % 2 === 0 ? 0 : hexHeight / 2);
          
          const wave = Math.sin(time * 0.5 + col * 0.2 + row * 0.15) * 0.5 + 0.5;
          const alpha = wave * 0.03;
          
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const hx = x + hexSize * Math.cos(angle);
            const hy = y + hexSize * Math.sin(angle);
            if (i === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.strokeStyle = `rgba(0, 212, 255, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    };

    const drawScanLine = () => {
      const scanY = (time * 100) % (canvas.height + 200) - 100;
      const gradient = ctx.createLinearGradient(0, scanY - 50, 0, scanY + 50);
      gradient.addColorStop(0, 'rgba(0, 212, 255, 0)');
      gradient.addColorStop(0.5, 'rgba(0, 212, 255, 0.1)');
      gradient.addColorStop(1, 'rgba(0, 212, 255, 0)');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, scanY - 50, canvas.width, 100);
    };

    const animate = () => {
      time += 0.016;
      
      ctx.fillStyle = 'rgba(10, 22, 40, 0.92)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      drawHexOverlay();
      drawGrid();
      drawStreams();
      drawScanLine();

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
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none'
      }}
    />
  );
}
