'use client';

import { useEffect, useRef, ReactNode } from 'react';
import { gsap } from 'gsap';

interface AnimatedCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
}

export default function AnimatedCard({ 
  children, 
  className = '', 
  delay = 0,
  direction = 'up' 
}: AnimatedCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cardRef.current) {
      const offsets = {
        up: { y: 50, x: 0 },
        down: { y: -50, x: 0 },
        left: { x: 50, y: 0 },
        right: { x: -50, y: 0 }
      };

      gsap.fromTo(
        cardRef.current,
        {
          opacity: 0,
          ...offsets[direction],
          scale: 0.95
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.8,
          delay,
          ease: "power3.out",
          force3D: true
        }
      );
    }
  }, [delay, direction]);

  return (
    <div ref={cardRef} className={className}>
      {children}
    </div>
  );
}
