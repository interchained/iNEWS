"use client";

import { useEffect, useRef, useState } from 'react';

interface Planet {
  x: number;
  y: number;
  size: number;
  zDepth: number;
  type: 'rocky' | 'gas' | 'ice';
  baseColor: string;
  secondaryColor: string;
  cloudColor?: string;
  glowColor: string;
  floatOffset: { x: number; y: number };
  floatSpeed: number;
  rotationSpeed: number;
  driftSpeed: { x: number; y: number };
}

interface Lightning {
  startTime: number;
  duration: number;
  planetIndex: number;
  angle: number;
  length: number;
  branches: { angle: number; length: number }[];
}

interface EnergyConnection {
  from: number;
  to: number;
  pulseOffset: number;
  color: string;
}

export default function MultiPlanetaryScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const timeRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const lightningRef = useRef<Lightning[]>([]);
  const noiseCache = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
    if (!ctx) return;

    const updateSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    updateSize();
    window.addEventListener('resize', updateSize);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2
      };
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Simple noise function for textures
    const noise2D = (x: number, y: number, seed: number = 0): number => {
      const key = `${Math.floor(x * 100)}_${Math.floor(y * 100)}_${seed}`;
      if (noiseCache.current.has(key)) return noiseCache.current.get(key)!;
      
      const angle = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
      const value = (Math.sin(angle) + 1) * 0.5;
      noiseCache.current.set(key, value);
      return value;
    };

    const planets: Planet[] = [
      {
        x: 0.15, y: 0.25, size: 140, zDepth: 0.7,
        type: 'rocky',
        baseColor: '#4d7c0f',
        secondaryColor: '#65a30d',
        glowColor: 'rgba(132, 204, 22, 0.6)',
        floatOffset: { x: 12, y: -8 },
        floatSpeed: 25000,
        rotationSpeed: 120000,
        driftSpeed: { x: 0.00004, y: 0.00003 }
      },
      {
        x: 0.82, y: 0.55, size: 160, zDepth: 0.9,
        type: 'gas',
        baseColor: '#7f1d1d',
        secondaryColor: '#991b1b',
        cloudColor: '#dc2626',
        glowColor: 'rgba(220, 38, 38, 0.7)',
        floatOffset: { x: -10, y: 14 },
        floatSpeed: 28000,
        rotationSpeed: 140000,
        driftSpeed: { x: -0.00003, y: 0.00004 }
      },
      {
        x: 0.45, y: 0.50, size: 120, zDepth: 0.6,
        type: 'gas',
        baseColor: '#5b21b6',
        secondaryColor: '#6b21a8',
        cloudColor: '#a855f7',
        glowColor: 'rgba(168, 85, 247, 0.65)',
        floatOffset: { x: 10, y: 7 },
        floatSpeed: 30000,
        rotationSpeed: 150000,
        driftSpeed: { x: 0.00005, y: -0.00003 }
      },
      {
        x: 0.75, y: 0.20, size: 90, zDepth: 0.4,
        type: 'rocky',
        baseColor: '#92400e',
        secondaryColor: '#b45309',
        glowColor: 'rgba(245, 158, 11, 0.5)',
        floatOffset: { x: -12, y: -8 },
        floatSpeed: 24000,
        rotationSpeed: 110000,
        driftSpeed: { x: -0.00004, y: -0.00003 }
      },
      {
        x: 0.18, y: 0.75, size: 100, zDepth: 0.5,
        type: 'ice',
        baseColor: '#1e3a8a',
        secondaryColor: '#1e40af',
        cloudColor: '#3b82f6',
        glowColor: 'rgba(59, 130, 246, 0.6)',
        floatOffset: { x: 11, y: 10 },
        floatSpeed: 26000,
        rotationSpeed: 130000,
        driftSpeed: { x: 0.00003, y: 0.00004 }
      },
      {
        x: 0.48, y: 0.12, size: 60, zDepth: 0.3,
        type: 'rocky',
        baseColor: '#065f46',
        secondaryColor: '#047857',
        glowColor: 'rgba(16, 185, 129, 0.5)',
        floatOffset: { x: 9, y: -6 },
        floatSpeed: 22000,
        rotationSpeed: 100000,
        driftSpeed: { x: 0.00002, y: -0.00002 }
      }
    ];

    const energyConnections: EnergyConnection[] = [
      { from: 0, to: 2, pulseOffset: 0, color: '#84cc16' },
      { from: 1, to: 2, pulseOffset: 1000, color: '#dc2626' },
      { from: 2, to: 3, pulseOffset: 2000, color: '#a855f7' },
      { from: 4, to: 0, pulseOffset: 3000, color: '#3b82f6' },
      { from: 5, to: 3, pulseOffset: 1500, color: '#10b981' },
    ];

    const generateLightning = () => {
      if (Math.random() < 0.015) {
        const planetIndex = Math.floor(Math.random() * planets.length);
        const angle = Math.random() * Math.PI * 2;
        const length = 80 + Math.random() * 150;
        const branches: { angle: number; length: number }[] = [];
        
        const branchCount = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < branchCount; i++) {
          branches.push({
            angle: angle + (Math.random() - 0.5) * Math.PI * 0.8,
            length: length * (0.3 + Math.random() * 0.4)
          });
        }

        lightningRef.current.push({
          startTime: timeRef.current,
          duration: 200 + Math.random() * 300,
          planetIndex,
          angle,
          length,
          branches
        });
      }

      lightningRef.current = lightningRef.current.filter(
        l => timeRef.current - l.startTime < l.duration
      );
    };

    const getPlanetPosition = (planet: Planet, time: number, width: number, height: number) => {
      const scale = 0.4 + (planet.zDepth * 0.6);
      const size = planet.size * scale;
      
      const parallaxX = mouseRef.current.x * 30 * planet.zDepth;
      const parallaxY = mouseRef.current.y * 30 * planet.zDepth;
      const driftX = Math.sin(time * planet.driftSpeed.x) * width * 0.03;
      const driftY = Math.cos(time * planet.driftSpeed.y) * height * 0.03;
      const floatX = Math.sin(time / planet.floatSpeed) * planet.floatOffset.x * scale;
      const floatY = Math.cos(time / planet.floatSpeed) * planet.floatOffset.y * scale;

      return {
        x: (planet.x * width) + floatX + parallaxX + driftX,
        y: (planet.y * height) + floatY + parallaxY + driftY,
        size,
        scale,
        opacity: 0.6 + (planet.zDepth * 0.4)
      };
    };

    const drawEnergyConnections = (time: number, width: number, height: number) => {
      ctx.save();

      energyConnections.forEach(connection => {
        const fromPos = getPlanetPosition(planets[connection.from], time, width, height);
        const toPos = getPlanetPosition(planets[connection.to], time, width, height);

        const midX = (fromPos.x + toPos.x) / 2;
        const midY = (fromPos.y + toPos.y) / 2;
        const dx = toPos.x - fromPos.x;
        const dy = toPos.y - fromPos.y;
        const offset = Math.sqrt(dx * dx + dy * dy) * 0.15;
        const controlX = midX + (Math.sin(time / 4000) * offset);
        const controlY = midY + (Math.cos(time / 3500) * offset);

        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(fromPos.x, fromPos.y);
          ctx.quadraticCurveTo(controlX, controlY, toPos.x, toPos.y);
          
          const gradient = ctx.createLinearGradient(fromPos.x, fromPos.y, toPos.x, toPos.y);
          const pulse = Math.sin((time + connection.pulseOffset) / 1000) * 0.5 + 0.5;
          
          if (i === 0) {
            gradient.addColorStop(0, connection.color + '60');
            gradient.addColorStop(pulse, connection.color + 'CC');
            gradient.addColorStop(1, connection.color + '60');
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 1.5;
            ctx.shadowBlur = 12;
            ctx.shadowColor = connection.color;
          } else {
            gradient.addColorStop(0, connection.color + '15');
            gradient.addColorStop(pulse, connection.color + '30');
            gradient.addColorStop(1, connection.color + '15');
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 6 + (i * 3);
            ctx.shadowBlur = 20 + (i * 8);
            ctx.shadowColor = connection.color;
          }
          
          ctx.stroke();
        }

        const particleCount = 4;
        for (let i = 0; i < particleCount; i++) {
          const t = ((time / 2500 + i / particleCount + connection.pulseOffset / 3000) % 1);
          const px = fromPos.x + (controlX - fromPos.x) * t * 2 + (toPos.x - controlX) * Math.max(0, (t - 0.5) * 2);
          const py = fromPos.y + (controlY - fromPos.y) * t * 2 + (toPos.y - controlY) * Math.max(0, (t - 0.5) * 2);
          
          const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, 5);
          particleGradient.addColorStop(0, connection.color + 'DD');
          particleGradient.addColorStop(1, connection.color + '00');
          
          ctx.fillStyle = particleGradient;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ctx.restore();
    };

    const drawLightning = (time: number, width: number, height: number) => {
      ctx.save();

      lightningRef.current.forEach(lightning => {
        const planet = planets[lightning.planetIndex];
        const pos = getPlanetPosition(planet, time, width, height);
        const age = time - lightning.startTime;
        const progress = age / lightning.duration;
        const opacity = Math.sin(progress * Math.PI) * (0.6 + Math.random() * 0.3);

        ctx.globalAlpha = opacity;

        const endX = pos.x + Math.cos(lightning.angle) * lightning.length;
        const endY = pos.y + Math.sin(lightning.angle) * lightning.length;

        const segments = 8;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        
        for (let i = 1; i <= segments; i++) {
          const t = i / segments;
          const jitter = (Math.random() - 0.5) * 12;
          const x = pos.x + (endX - pos.x) * t + Math.cos(lightning.angle + Math.PI / 2) * jitter;
          const y = pos.y + (endY - pos.y) * t + Math.sin(lightning.angle + Math.PI / 2) * jitter;
          ctx.lineTo(x, y);
        }

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 15;
        ctx.shadowColor = planet.glowColor;
        ctx.stroke();

        ctx.strokeStyle = planet.glowColor;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 30;
        ctx.stroke();

        lightning.branches.forEach(branch => {
          const branchStartT = 0.3 + Math.random() * 0.4;
          const branchStartX = pos.x + (endX - pos.x) * branchStartT;
          const branchStartY = pos.y + (endY - pos.y) * branchStartT;
          const branchEndX = branchStartX + Math.cos(branch.angle) * branch.length;
          const branchEndY = branchStartY + Math.sin(branch.angle) * branch.length;

          ctx.beginPath();
          ctx.moveTo(branchStartX, branchStartY);
          ctx.lineTo(branchEndX, branchEndY);
          ctx.strokeStyle = planet.glowColor;
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 20;
          ctx.stroke();
        });
      });

      ctx.restore();
    };

    const drawPlanet = (planet: Planet, time: number, width: number, height: number) => {
      const { x, y, size, scale, opacity } = getPlanetPosition(planet, time, width, height);
      const rotation = (time / planet.rotationSpeed) * Math.PI * 2;

      ctx.save();
      ctx.globalAlpha = opacity * 1.2; // Increase visibility

      // Atmospheric glow
      const glowSize = size * 1.25;
      const glowGradient = ctx.createRadialGradient(x, y, size * 0.8, x, y, glowSize);
      glowGradient.addColorStop(0, planet.glowColor.replace(/[\d.]+\)/, '0)'));
      glowGradient.addColorStop(0.7, planet.glowColor);
      glowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(x, y, glowSize, 0, Math.PI * 2);
      ctx.fill();

      // Base planet sphere with realistic gradient
      const baseGradient = ctx.createRadialGradient(
        x - size * 0.25,
        y - size * 0.25,
        size * 0.1,
        x,
        y,
        size * 1.2
      );
      
      // Multi-stop gradient for depth
      baseGradient.addColorStop(0, planet.secondaryColor);
      baseGradient.addColorStop(0.3, planet.baseColor);
      baseGradient.addColorStop(0.7, planet.baseColor);
      baseGradient.addColorStop(1, '#000000');

      ctx.fillStyle = baseGradient;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      // Surface texture using procedural noise (optimized)
      if (planet.type === 'rocky') {
        ctx.globalCompositeOperation = 'multiply';
        const textureResolution = 8; // Reduced for performance
        for (let i = 0; i < textureResolution; i++) {
          for (let j = 0; j < textureResolution; j++) {
            const angle = (i / textureResolution) * Math.PI * 2 + rotation;
            const lat = (j / textureResolution - 0.5) * Math.PI;
            
            const noiseVal = noise2D(
              Math.cos(angle) * Math.cos(lat),
              Math.sin(angle) * Math.cos(lat),
              planets.indexOf(planet)
            );
            
            const px = x + Math.cos(angle) * Math.cos(lat) * size * 0.85;
            const py = y + Math.sin(lat) * size * 0.85;
            
            const darkness = 0.75 + (noiseVal * 0.25);
            const texSize = size / textureResolution * 1.8;
            
            const texGrad = ctx.createRadialGradient(px, py, 0, px, py, texSize);
            texGrad.addColorStop(0, `rgba(0, 0, 0, ${1 - darkness})`);
            texGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            
            ctx.fillStyle = texGrad;
            ctx.beginPath();
            ctx.arc(px, py, texSize, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // Cloud layer for gas giants
      if (planet.type === 'gas' && planet.cloudColor) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = opacity * 0.4;
        
        for (let band = 0; band < 5; band++) {
          const bandY = y + (band - 2) * size * 0.3;
          const bandWidth = size * 1.8;
          const bandHeight = size * 0.25;
          const waveOffset = Math.sin(rotation * 2 + band) * size * 0.1;
          
          const cloudGrad = ctx.createLinearGradient(
            x - bandWidth / 2,
            bandY,
            x + bandWidth / 2,
            bandY
          );
          cloudGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          cloudGrad.addColorStop(0.3, planet.cloudColor + '80');
          cloudGrad.addColorStop(0.7, planet.cloudColor + '80');
          cloudGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          
          ctx.fillStyle = cloudGrad;
          ctx.beginPath();
          ctx.ellipse(x + waveOffset, bandY, bandWidth / 2, bandHeight / 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = opacity;
      }

      // Specular highlight (sunlight reflection)
      const highlightGrad = ctx.createRadialGradient(
        x - size * 0.3,
        y - size * 0.3,
        0,
        x - size * 0.3,
        y - size * 0.3,
        size * 0.4
      );
      highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
      highlightGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.2)');
      highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = highlightGrad;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      // Terminator shadow (day/night boundary)
      const shadowGrad = ctx.createRadialGradient(
        x + size * 0.4,
        y + size * 0.4,
        0,
        x,
        y,
        size * 1.1
      );
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
      shadowGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.5)');
      shadowGrad.addColorStop(0.8, 'rgba(0, 0, 0, 0.1)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      // Atmospheric rim light
      ctx.globalCompositeOperation = 'screen';
      const rimGrad = ctx.createRadialGradient(x, y, size * 0.88, x, y, size * 1.05);
      rimGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rimGrad.addColorStop(0.85, planet.glowColor);
      rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(x, y, size * 1.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      timeRef.current += 16;
      
      generateLightning();
      
      const sortedPlanets = [...planets].sort((a, b) => a.zDepth - b.zDepth);
      
      drawEnergyConnections(timeRef.current, canvas.width, canvas.height);
      sortedPlanets.forEach(planet => drawPlanet(planet, timeRef.current, canvas.width, canvas.height));
      drawLightning(timeRef.current, canvas.width, canvas.height);
      
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 2
      }}
    />
  );
}
