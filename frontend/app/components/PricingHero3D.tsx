"use client";

import { useEffect, useRef } from "react";

type Shape3D = "cube" | "diamond";

interface PricingHero3DProps {
  shape?: Shape3D;
}

export default function PricingHero3D({ shape = "diamond" }: PricingHero3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let rotation = 0;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.clearRect(0, 0, width, height);
      
      rotation += 0.008;

      // Define vertices based on shape
      let vertices: number[][];
      let faces: number[][];
      const size = 60;

      if (shape === "diamond") {
        // Diamond/Gem vertices (octahedron-like with stretched top)
        vertices = [
          [0, -2, 0],      // 0: Top point (stretched)
          [-1, -0.3, -1],  // 1: Upper ring
          [1, -0.3, -1],   // 2
          [1, -0.3, 1],    // 3
          [-1, -0.3, 1],   // 4
          [-0.7, 0.3, -0.7], // 5: Lower ring (slightly smaller)
          [0.7, 0.3, -0.7],  // 6
          [0.7, 0.3, 0.7],   // 7
          [-0.7, 0.3, 0.7],  // 8
          [0, 1.2, 0]       // 9: Bottom point
        ].map(([x, y, z]) => [x * size, y * size, z * size]);

        faces = [
          // Top pyramid (4 faces)
          [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
          // Upper belt (4 faces)
          [1, 2, 6, 5], [2, 3, 7, 6], [3, 4, 8, 7], [4, 1, 5, 8],
          // Lower belt (4 faces)
          [5, 6, 9], [6, 7, 9], [7, 8, 9], [8, 5, 9]
        ];
      } else {
        // Cube vertices
        vertices = [
          [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
          [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
        ].map(([x, y, z]) => [x * size, y * size, z * size]);

        faces = [
          [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
          [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5]
        ];
      }

      // Rotate vertices
      const rotated = vertices.map(([x, y, z]) => {
        // Rotate around Y axis
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        const x1 = x * cos - z * sin;
        const z1 = x * sin + z * cos;
        
        // Rotate around X axis
        const cos2 = Math.cos(rotation * 0.7);
        const sin2 = Math.sin(rotation * 0.7);
        const y1 = y * cos2 - z1 * sin2;
        const z2 = y * sin2 + z1 * cos2;
        
        return [x1, y1, z2];
      });

      // Project to 2D with perspective
      const perspective = 400;
      const projected = rotated.map(([x, y, z]) => {
        const scale = perspective / (perspective + z);
        return [
          width / 2 + x * scale,
          height / 2 + y * scale,
          z
        ];
      });

      // Calculate face centers for depth sorting
      const facesWithDepth = faces.map((face, idx) => {
        const avgZ = face.reduce((sum, i) => sum + rotated[i][2], 0) / face.length;
        return { face, depth: avgZ, index: idx };
      });

      // Sort faces back to front
      facesWithDepth.sort((a, b) => a.depth - b.depth);

      // Color palettes based on shape
      const getColor = (index: number, faceDepth: number) => {
        if (shape === "diamond") {
          // Diamond colors - more vibrant, gem-like with cyan/yellow highlights
          const intensity = Math.max(0.3, Math.min(0.95, (faceDepth + 200) / 400));
          const hue = index % 3 === 0 ? 'rgba(240, 185, 11' : 
                      index % 3 === 1 ? 'rgba(255, 215, 0' : 
                      'rgba(180, 230, 255';
          return `${hue}, ${intensity})`;
        } else {
          // Cube colors
          const baseColors = [
            'rgba(240, 185, 11, 0.4)', 'rgba(240, 185, 11, 0.5)',
            'rgba(240, 185, 11, 0.6)', 'rgba(240, 185, 11, 0.7)',
            'rgba(240, 185, 11, 0.8)', 'rgba(240, 185, 11, 0.9)'
          ];
          return baseColors[index % baseColors.length];
        }
      };

      // Draw faces
      facesWithDepth.forEach(({ face, index, depth }) => {
        ctx.beginPath();
        ctx.moveTo(projected[face[0]][0], projected[face[0]][1]);
        for (let i = 1; i < face.length; i++) {
          ctx.lineTo(projected[face[i]][0], projected[face[i]][1]);
        }
        ctx.closePath();

        // Fill with color
        ctx.fillStyle = getColor(index, depth);
        ctx.fill();

        // Edge glow - brighter for diamond
        if (shape === "diamond") {
          ctx.strokeStyle = index % 2 === 0 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 215, 0, 0.9)';
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
          ctx.lineWidth = 2;
        }
        ctx.stroke();
      });

      // Add glow effect
      ctx.shadowBlur = 30;
      ctx.shadowColor = 'rgba(240, 185, 11, 0.5)';

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [shape]);

  return (
    <div className="flex justify-center my-8">
      <canvas
        ref={canvasRef}
        width={300}
        height={300}
        className="max-w-full"
        style={{ filter: 'drop-shadow(0 0 40px rgba(240, 185, 11, 0.3))' }}
      />
    </div>
  );
}
