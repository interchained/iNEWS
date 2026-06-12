'use client';

import { useEffect, useRef } from 'react';

export default function GlowingBook3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let pulsePhase = 0;
    let shimmerPhase = 0;

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (container) {
        const width = container.clientWidth;
        const height = container.clientHeight;
        canvas.width = width;
        canvas.height = height;
      }
    };

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // Animate phases
      pulsePhase += 0.03;
      shimmerPhase += 0.02;

      const centerX = width / 2;
      const centerY = height / 2;

      // Responsive book dimensions
      const scale = Math.min(width, height) / 400;
      const bookWidth = 140 * scale;
      const bookHeight = 180 * scale;
      const bookDepth = 35 * scale;

      // Static 3D angle (not rotating, just angled to show depth)
      const fixedRotation = 0.4; // Fixed angle showing the right side
      const cos = Math.cos(fixedRotation);
      const sin = Math.sin(fixedRotation);

      // Pulsing glow intensity
      const pulseAmount = Math.sin(pulsePhase) * 3;
      const breathAmount = Math.sin(pulsePhase * 0.5) * 2;

      // Define book vertices
      const vertices = [
        // Front cover
        { x: -bookWidth / 2, y: -bookHeight / 2 + breathAmount, z: bookDepth / 2 },
        { x: bookWidth / 2, y: -bookHeight / 2 + breathAmount, z: bookDepth / 2 },
        { x: bookWidth / 2, y: bookHeight / 2 - breathAmount, z: bookDepth / 2 },
        { x: -bookWidth / 2, y: bookHeight / 2 - breathAmount, z: bookDepth / 2 },
        // Back cover
        { x: -bookWidth / 2, y: -bookHeight / 2 + breathAmount, z: -bookDepth / 2 },
        { x: bookWidth / 2, y: -bookHeight / 2 + breathAmount, z: -bookDepth / 2 },
        { x: bookWidth / 2, y: bookHeight / 2 - breathAmount, z: -bookDepth / 2 },
        { x: -bookWidth / 2, y: bookHeight / 2 - breathAmount, z: -bookDepth / 2 },
      ];

      // Apply fixed rotation
      const rotated = vertices.map(v => {
        const x1 = v.x * cos - v.z * sin;
        const z1 = v.x * sin + v.z * cos;
        return { x: x1, y: v.y, z: z1 };
      });

      // Project to 2D
      const perspective = 600;
      const projected = rotated.map(v => {
        const scale = perspective / (perspective - v.z);
        return {
          x: centerX + v.x * scale,
          y: centerY + v.y * scale,
          z: v.z,
          scale: scale
        };
      });

      // Draw left spine
      ctx.beginPath();
      ctx.moveTo(projected[0].x, projected[0].y);
      ctx.lineTo(projected[4].x, projected[4].y);
      ctx.lineTo(projected[7].x, projected[7].y);
      ctx.lineTo(projected[3].x, projected[3].y);
      ctx.closePath();

      const spineGradient = ctx.createLinearGradient(projected[0].x, 0, projected[4].x, 0);
      spineGradient.addColorStop(0, 'rgba(245, 158, 11, 0.9)');
      spineGradient.addColorStop(0.5, 'rgba(202, 138, 4, 0.7)');
      spineGradient.addColorStop(1, 'rgba(161, 98, 7, 0.6)');

      ctx.fillStyle = spineGradient;
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw right spine (pages edge)
      ctx.beginPath();
      ctx.moveTo(projected[1].x, projected[1].y);
      ctx.lineTo(projected[5].x, projected[5].y);
      ctx.lineTo(projected[6].x, projected[6].y);
      ctx.lineTo(projected[2].x, projected[2].y);
      ctx.closePath();

      const rightSpineGradient = ctx.createLinearGradient(projected[1].x, 0, projected[5].x, 0);
      rightSpineGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      rightSpineGradient.addColorStop(0.3, 'rgba(254, 243, 199, 0.8)');
      rightSpineGradient.addColorStop(1, 'rgba(245, 158, 11, 0.7)');

      ctx.fillStyle = rightSpineGradient;
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw individual pages
      const pageCount = 15;
      for (let i = 0; i < pageCount; i++) {
        const offset = i * 0.5 * scale;
        ctx.beginPath();
        ctx.moveTo(projected[1].x + offset, projected[1].y);
        ctx.lineTo(projected[2].x + offset, projected[2].y);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 + i * 0.02})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw front cover
      ctx.beginPath();
      ctx.moveTo(projected[0].x, projected[0].y);
      ctx.lineTo(projected[1].x, projected[1].y);
      ctx.lineTo(projected[2].x, projected[2].y);
      ctx.lineTo(projected[3].x, projected[3].y);
      ctx.closePath();

      // Premium gold gradient for cover
      const coverGradient = ctx.createLinearGradient(
        projected[0].x, projected[0].y,
        projected[2].x, projected[2].y
      );
      coverGradient.addColorStop(0, 'rgba(254, 243, 199, 1.0)');
      coverGradient.addColorStop(0.2, 'rgba(251, 191, 36, 1.0)');
      coverGradient.addColorStop(0.5, 'rgba(245, 158, 11, 0.95)');
      coverGradient.addColorStop(0.8, 'rgba(217, 119, 6, 0.9)');
      coverGradient.addColorStop(1, 'rgba(202, 138, 4, 0.85)');

      ctx.fillStyle = coverGradient;
      ctx.shadowBlur = 25 + pulseAmount;
      ctx.shadowColor = 'rgba(251, 191, 36, 0.9)';
      ctx.fill();
      ctx.shadowBlur = 0;

      // Book outline with glow
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Shimmer light sweep effect across cover
      const shimmerX = (Math.sin(shimmerPhase) + 1) / 2; // 0 to 1
      const shimmerGradient = ctx.createLinearGradient(
        projected[0].x + (projected[1].x - projected[0].x) * shimmerX - 50,
        projected[0].y,
        projected[0].x + (projected[1].x - projected[0].x) * shimmerX + 50,
        projected[0].y
      );
      shimmerGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
      shimmerGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.4)');
      shimmerGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(projected[0].x, projected[0].y);
      ctx.lineTo(projected[1].x, projected[1].y);
      ctx.lineTo(projected[2].x, projected[2].y);
      ctx.lineTo(projected[3].x, projected[3].y);
      ctx.closePath();
      ctx.clip();

      ctx.fillStyle = shimmerGradient;
      ctx.fillRect(
        projected[0].x - 100,
        projected[0].y,
        projected[1].x - projected[0].x + 200,
        projected[3].y - projected[0].y
      );
      ctx.restore();

      // Decorative book title frame
      const decorCenterX = (projected[0].x + projected[1].x) / 2;
      const decorCenterY = (projected[0].y + projected[3].y) / 2;
      const frameWidth = bookWidth * 0.55 * projected[0].scale;
      const frameHeight = bookHeight * 0.55 * projected[0].scale;

      // Outer frame with pulse
      const framePulse = 1 + Math.sin(pulsePhase * 1.5) * 0.1;
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.9)';
      ctx.lineWidth = 4 * framePulse;
      ctx.strokeRect(
        decorCenterX - frameWidth / 2,
        decorCenterY - frameHeight / 2,
        frameWidth,
        frameHeight
      );

      // Inner frame
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.7)';
      ctx.lineWidth = 2;
      const innerPadding = 8 * scale;
      ctx.strokeRect(
        decorCenterX - frameWidth / 2 + innerPadding,
        decorCenterY - frameHeight / 2 + innerPadding,
        frameWidth - innerPadding * 2,
        frameHeight - innerPadding * 2
      );

      // Book title text with subtle pulse
      const textPulse = 1 + Math.sin(pulsePhase * 2) * 0.05;
      ctx.fillStyle = 'rgba(120, 53, 15, 0.8)';
      ctx.font = `bold ${Math.floor(16 * scale * textPulse)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('INOP', decorCenterX, decorCenterY - 20 * scale);
      
      ctx.font = `${Math.floor(12 * scale * textPulse)}px serif`;
      ctx.fillText('PROTOCOL', decorCenterX, decorCenterY + 10 * scale);

      // Floating sparkles with orbital motion
      const sparkleCount = 16;
      for (let i = 0; i < sparkleCount; i++) {
        const angle = (i / sparkleCount) * Math.PI * 2 + pulsePhase * 0.3;
        const orbitRadius = 150 * scale;
        const radialPulse = Math.sin(pulsePhase * 2 + i * 0.5) * 15 * scale;
        const sx = centerX + Math.cos(angle) * (orbitRadius + radialPulse);
        const sy = centerY + Math.sin(angle) * (orbitRadius + radialPulse) * 0.6;
        const sparkleSize = (2 + Math.sin(pulsePhase * 3 + i) * 1.5) * scale;
        const sparkleOpacity = 0.5 + Math.sin(pulsePhase * 2 + i) * 0.3;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(pulsePhase * 4 + i);

        // Draw 4-pointed star sparkle
        ctx.beginPath();
        for (let j = 0; j < 4; j++) {
          const starAngle = (j * Math.PI) / 2;
          const x = Math.cos(starAngle) * sparkleSize;
          const y = Math.sin(starAngle) * sparkleSize;
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        ctx.fillStyle = `rgba(254, 243, 199, ${sparkleOpacity})`;
        ctx.shadowBlur = 8 * scale;
        ctx.shadowColor = 'rgba(251, 191, 36, 1.0)';
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
      }

      // Pulsing glow rings
      const ringCount = 3;
      for (let i = 0; i < ringCount; i++) {
        const ringRadius = (170 + i * 30) * scale + Math.sin(pulsePhase + i * 0.5) * 5;
        const ringOpacity = (0.18 - i * 0.05) * (1 + Math.sin(pulsePhase * 1.2) * 0.3);

        ctx.beginPath();
        ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(251, 191, 36, ${ringOpacity})`;
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
      }

      // Add radial particles drifting outward
      const particleCount = 8;
      for (let i = 0; i < particleCount; i++) {
        const particleAngle = (i / particleCount) * Math.PI * 2;
        const driftDistance = ((pulsePhase * 20 + i * 30) % 120) * scale;
        const px = centerX + Math.cos(particleAngle) * driftDistance;
        const py = centerY + Math.sin(particleAngle) * driftDistance * 0.6;
        const particleSize = 2 * scale;
        const particleOpacity = Math.max(0, 1 - (driftDistance / (120 * scale)));

        ctx.beginPath();
        ctx.arc(px, py, particleSize, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${particleOpacity * 0.6})`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(draw);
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
