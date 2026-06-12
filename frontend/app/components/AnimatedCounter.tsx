'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  duration?: number;
  className?: string;
  prefix?: string;
  suffix?: string;
}

export default function AnimatedCounter({ 
  value, 
  decimals = 0, 
  duration = 1.5,
  className = '',
  prefix = '',
  suffix = ''
}: AnimatedCounterProps) {
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (counterRef.current) {
      const obj = { val: 0 };
      
      gsap.to(obj, {
        val: value,
        duration,
        ease: "power2.out",
        onUpdate: () => {
          if (counterRef.current) {
            counterRef.current.textContent = `${prefix}${obj.val.toFixed(decimals)}${suffix}`;
          }
        }
      });
    }
  }, [value, decimals, duration, prefix, suffix]);

  return <span ref={counterRef} className={className}>0</span>;
}
