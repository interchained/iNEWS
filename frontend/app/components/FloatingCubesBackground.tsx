'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function FloatingCubesBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cubesRef = useRef<any[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const cubes: any[] = [];
    let isRunning = true;

    // Configuration  
    const CUBE_COUNT = 30; // More cubes for richer effect
    const DEPTH_LAYERS = [
      { name: 'far', count: 10, size: [50, 80], opacity: [0.4, 0.65], speed: 0.3, color: 'blue' },
      { name: 'mid', count: 12, size: [70, 110], opacity: [0.5, 0.75], speed: 0.5, color: 'purple' },
      { name: 'near', count: 8, size: [90, 140], opacity: [0.6, 0.9], speed: 0.7, color: 'gold' },
    ];

    // Create cube element
    function createCube(layer: any) {
      const cube = document.createElement('div');
      cube.style.position = 'absolute';
      cube.style.transformStyle = 'preserve-3d';
      cube.style.pointerEvents = 'none';
      
      const size = layer.size[0] + Math.random() * (layer.size[1] - layer.size[0]);
      
      // Create 6 faces for 3D effect
      const faces = ['front', 'back', 'right', 'left', 'top', 'bottom'];
      const colors = {
        blue: ['rgba(59, 130, 246, ', 'rgba(37, 99, 235, ', 'rgba(29, 78, 216, '],
        purple: ['rgba(139, 92, 246, ', 'rgba(124, 58, 237, ', 'rgba(109, 40, 217, '],
        gold: ['rgba(250, 204, 21, ', 'rgba(234, 179, 8, ', 'rgba(202, 138, 4, '],
      };
      
      const colorSet = colors[layer.color as keyof typeof colors];
      const baseOpacity = layer.opacity[0] + Math.random() * (layer.opacity[1] - layer.opacity[0]);
      
      faces.forEach((face, i) => {
        const faceDiv = document.createElement('div');
        faceDiv.className = `cube-face cube-${face}`;
        faceDiv.style.position = 'absolute';
        faceDiv.style.width = `${size}px`;
        faceDiv.style.height = `${size}px`;
        faceDiv.style.border = `2px solid ${colorSet[i % colorSet.length]}0.8)`;
        faceDiv.style.background = `linear-gradient(135deg, ${colorSet[i % colorSet.length]}${baseOpacity}), ${colorSet[(i + 1) % colorSet.length]}${baseOpacity * 0.7}))`;
        faceDiv.style.backdropFilter = 'blur(2px)';
        faceDiv.style.boxShadow = `0 0 20px ${colorSet[i % colorSet.length]}0.3)`;
        
        // Position faces in 3D space
        const half = size / 2;
        if (face === 'front') faceDiv.style.transform = `rotateY(0deg) translateZ(${half}px)`;
        if (face === 'back') faceDiv.style.transform = `rotateY(180deg) translateZ(${half}px)`;
        if (face === 'right') faceDiv.style.transform = `rotateY(90deg) translateZ(${half}px)`;
        if (face === 'left') faceDiv.style.transform = `rotateY(-90deg) translateZ(${half}px)`;
        if (face === 'top') faceDiv.style.transform = `rotateX(90deg) translateZ(${half}px)`;
        if (face === 'bottom') faceDiv.style.transform = `rotateX(-90deg) translateZ(${half}px)`;
        
        cube.appendChild(faceDiv);
      });
      
      container.appendChild(cube);
      
      // Random starting position
      const startX = Math.random() * window.innerWidth;
      const startY = Math.random() * window.innerHeight;
      
      // Movement parameters
      const cubeData = {
        element: cube,
        size,
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * layer.speed * 2,
        vy: (Math.random() - 0.5) * layer.speed * 2,
        rotX: Math.random() * 360,
        rotY: Math.random() * 360,
        rotZ: Math.random() * 360,
        rotSpeedX: (Math.random() - 0.5) * 0.5,
        rotSpeedY: (Math.random() - 0.5) * 0.5,
        rotSpeedZ: (Math.random() - 0.5) * 0.3,
        wobblePhase: Math.random() * Math.PI * 2,
        layer: layer.name,
      };
      
      cubes.push(cubeData);
      return cubeData;
    }

    // Initialize cubes
    DEPTH_LAYERS.forEach(layer => {
      for (let i = 0; i < layer.count; i++) {
        createCube(layer);
      }
    });

    cubesRef.current = cubes;

    // Animation loop
    let lastTime = Date.now();
    
    function animate() {
      if (!isRunning) return;
      
      const now = Date.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      
      const w = window.innerWidth;
      const h = window.innerHeight;
      
      cubes.forEach(cube => {
        // Update position with physics
        cube.x += cube.vx;
        cube.y += cube.vy;
        
        // Bounce off edges with damping
        const margin = cube.size;
        if (cube.x < margin || cube.x > w - margin) {
          cube.vx *= -0.95;
          cube.x = Math.max(margin, Math.min(w - margin, cube.x));
        }
        if (cube.y < margin || cube.y > h - margin) {
          cube.vy *= -0.95;
          cube.y = Math.max(margin, Math.min(h - margin, cube.y));
        }
        
        // Update rotation
        cube.rotX += cube.rotSpeedX;
        cube.rotY += cube.rotSpeedY;
        cube.rotZ += cube.rotSpeedZ;
        
        // Add wobble effect
        cube.wobblePhase += delta * 2;
        const wobbleX = Math.sin(cube.wobblePhase) * 3;
        const wobbleY = Math.cos(cube.wobblePhase * 1.3) * 3;
        
        // Apply transforms
        cube.element.style.transform = `
          translate3d(${cube.x + wobbleX}px, ${cube.y + wobbleY}px, 0)
          rotateX(${cube.rotX}deg)
          rotateY(${cube.rotY}deg)
          rotateZ(${cube.rotZ}deg)
        `;
      });
      
      animationFrameRef.current = requestAnimationFrame(animate);
    }

    // Add subtle pulsing effect to some cubes
    cubes.forEach((cube, i) => {
      if (i % 3 === 0) {
        gsap.to(cube.element, {
          scale: 1.1,
          duration: 2 + Math.random() * 2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: Math.random() * 2,
        });
      }
    });

    // Start animation
    animate();

    // Cleanup
    return () => {
      isRunning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      cubes.forEach(cube => {
        gsap.killTweensOf(cube.element);
        cube.element.remove();
      });
    };
  }, []);

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{
        zIndex: 1,
        perspective: '1200px',
        perspectiveOrigin: '50% 50%',
      }}
    />
  );
}
