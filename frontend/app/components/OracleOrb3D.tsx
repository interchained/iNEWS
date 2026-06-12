'use client';

import { useEffect, useRef } from 'react';

export default function OracleOrb3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let rotation = 0;
    let pulsePhase = 0;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      rotation += 0.008;
      pulsePhase += 0.03;

      // Orb parameters
      const centerX = width / 2;
      const centerY = height / 2;
      const baseRadius = 80;
      const pulseRadius = baseRadius + Math.sin(pulsePhase) * 5;

      // Create particles orbiting the sphere
      const particleCount = 60;
      const particles: Array<{ x: number; y: number; z: number; size: number }> = [];

      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2 + rotation * 2;
        const verticalAngle = Math.sin(rotation + i * 0.5) * Math.PI;
        const orbitRadius = pulseRadius + 40;

        const x = Math.cos(angle) * orbitRadius * Math.cos(verticalAngle);
        const z = Math.sin(angle) * orbitRadius * Math.cos(verticalAngle);
        const y = Math.sin(verticalAngle) * orbitRadius * 0.5;

        particles.push({ x, y, z, size: 2 + Math.sin(rotation * 3 + i) * 1 });
      }

      // Sort particles by depth
      particles.sort((a, b) => a.z - b.z);

      // Draw back particles
      particles.filter(p => p.z < 0).forEach(p => {
        const perspective = 400;
        const scale = perspective / (perspective - p.z);
        const px = centerX + p.x * scale;
        const py = centerY + p.y * scale;
        const opacity = 0.3 + (p.z + 100) / 200 * 0.4;

        ctx.beginPath();
        ctx.arc(px, py, p.size * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${opacity})`;
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Create 3D sphere using latitude/longitude grid
      const latSegments = 16;
      const lonSegments = 24;
      const vertices: Array<{ x: number; y: number; z: number }> = [];

      for (let lat = 0; lat <= latSegments; lat++) {
        const theta = (lat * Math.PI) / latSegments;
        const sinTheta = Math.sin(theta);
        const cosTheta = Math.cos(theta);

        for (let lon = 0; lon <= lonSegments; lon++) {
          const phi = (lon * 2 * Math.PI) / lonSegments;
          const sinPhi = Math.sin(phi);
          const cosPhi = Math.cos(phi);

          const x = cosPhi * sinTheta * pulseRadius;
          const y = cosTheta * pulseRadius;
          const z = sinPhi * sinTheta * pulseRadius;

          vertices.push({ x, y, z });
        }
      }

      // Rotate vertices
      const rotated = vertices.map(v => {
        // Rotate around Y axis
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        const x1 = v.x * cos - v.z * sin;
        const z1 = v.x * sin + v.z * cos;

        // Rotate around X axis
        const cos2 = Math.cos(rotation * 0.7);
        const sin2 = Math.sin(rotation * 0.7);
        const y1 = v.y * cos2 - z1 * sin2;
        const z2 = v.y * sin2 + z1 * cos2;

        return { x: x1, y: y1, z: z2 };
      });

      // Draw sphere grid lines with depth-based opacity
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;

      // Latitude lines
      for (let lat = 0; lat < latSegments; lat++) {
        ctx.beginPath();
        let firstPoint = true;

        for (let lon = 0; lon <= lonSegments; lon++) {
          const idx = lat * (lonSegments + 1) + lon;
          const v = rotated[idx];
          
          const perspective = 400;
          const scale = perspective / (perspective - v.z);
          const px = centerX + v.x * scale;
          const py = centerY + v.y * scale;

          if (firstPoint) {
            ctx.moveTo(px, py);
            firstPoint = false;
          } else {
            ctx.lineTo(px, py);
          }
        }

        const avgZ = rotated.slice(lat * (lonSegments + 1), (lat + 1) * (lonSegments + 1))
          .reduce((sum, v) => sum + v.z, 0) / (lonSegments + 1);
        const opacity = avgZ < 0 ? 0.15 : 0.4 + (avgZ / pulseRadius) * 0.4;
        
        ctx.strokeStyle = `rgba(251, 191, 36, ${opacity})`;
        ctx.stroke();
      }

      // Longitude lines
      for (let lon = 0; lon < lonSegments; lon++) {
        ctx.beginPath();
        let firstPoint = true;

        for (let lat = 0; lat <= latSegments; lat++) {
          const idx = lat * (lonSegments + 1) + lon;
          const v = rotated[idx];
          
          const perspective = 400;
          const scale = perspective / (perspective - v.z);
          const px = centerX + v.x * scale;
          const py = centerY + v.y * scale;

          if (firstPoint) {
            ctx.moveTo(px, py);
            firstPoint = false;
          } else {
            ctx.lineTo(px, py);
          }
        }

        const avgZ = Array.from({ length: latSegments + 1 }, (_, i) => 
          rotated[i * (lonSegments + 1) + lon].z
        ).reduce((sum, z) => sum + z, 0) / (latSegments + 1);
        const opacity = avgZ < 0 ? 0.15 : 0.4 + (avgZ / pulseRadius) * 0.4;
        
        ctx.strokeStyle = `rgba(251, 191, 36, ${opacity})`;
        ctx.stroke();
      }

      // Draw glowing core
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, pulseRadius * 0.6);
      gradient.addColorStop(0, 'rgba(254, 243, 199, 0.9)');
      gradient.addColorStop(0.4, 'rgba(251, 191, 36, 0.6)');
      gradient.addColorStop(0.7, 'rgba(245, 158, 11, 0.3)');
      gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');

      ctx.beginPath();
      ctx.arc(centerX, centerY, pulseRadius * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Draw energy rings
      const ringCount = 3;
      for (let i = 0; i < ringCount; i++) {
        const ringRadius = pulseRadius + 20 + i * 15;
        const ringRotation = rotation * (1 + i * 0.3);
        
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          centerY,
          ringRadius,
          ringRadius * 0.3,
          ringRotation + (i * Math.PI / 3),
          0,
          Math.PI * 2
        );
        
        const ringOpacity = 0.3 - i * 0.08;
        ctx.strokeStyle = `rgba(251, 191, 36, ${ringOpacity})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw front particles
      particles.filter(p => p.z >= 0).forEach(p => {
        const perspective = 400;
        const scale = perspective / (perspective - p.z);
        const px = centerX + p.x * scale;
        const py = centerY + p.y * scale;
        const opacity = 0.5 + (p.z / 100) * 0.5;

        ctx.beginPath();
        ctx.arc(px, py, p.size * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${opacity})`;
        ctx.shadowBlur = 12;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.8)';
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Add sparkle effects
      const sparkleCount = 8;
      for (let i = 0; i < sparkleCount; i++) {
        const angle = (i / sparkleCount) * Math.PI * 2 + rotation * 2;
        const distance = pulseRadius + 30 + Math.sin(pulsePhase + i) * 10;
        const sx = centerX + Math.cos(angle) * distance;
        const sy = centerY + Math.sin(angle) * distance * 0.5;
        const sparkleSize = 2 + Math.sin(pulsePhase * 2 + i) * 1.5;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rotation * 3);
        
        // Draw star
        ctx.beginPath();
        for (let j = 0; j < 4; j++) {
          const starAngle = (j * Math.PI) / 2;
          const x = Math.cos(starAngle) * sparkleSize;
          const y = Math.sin(starAngle) * sparkleSize;
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        
        ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(251, 191, 36, 1)';
        ctx.fill();
        ctx.shadowBlur = 0;
        
        ctx.restore();
      }

      animationId = requestAnimationFrame(draw);
    };

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (container) {
        const width = container.clientWidth;
        const height = container.clientHeight;
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ background: 'transparent' }}
    />
  );
}
