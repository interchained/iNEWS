"use client";

import { useState, useEffect } from 'react';

export default function AnimatedPatternBackground() {
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  useEffect(() => {
    // Check theme on mount
    const htmlElement = document.documentElement;
    const currentTheme = htmlElement.getAttribute('data-theme') || 'dark';
    setIsDarkTheme(currentTheme === 'dark');

    // Watch for theme changes
    const observer = new MutationObserver(() => {
      const theme = htmlElement.getAttribute('data-theme') || 'dark';
      setIsDarkTheme(theme === 'dark');
    });

    observer.observe(htmlElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Background Layer */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100vw",
          height: "100vh",
          zIndex: -1,
          background: isDarkTheme ? '#000000' : '#FFFFFF',
          transition: 'background 0.3s ease',
        }}
      />
      
      {/* Pattern Layer */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 0,
          opacity: 0.6,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
      <svg style={{ width: "100%", height: "100%" }}>
        <defs>
          {/* Honeycomb Pattern */}
          <pattern
            id="honeycomb"
            x="0"
            y="0"
            width="56"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100"
              fill="none"
              stroke="#FFD700"
              strokeWidth="0.5"
              opacity="0.48"
            />
            <path
              d="M28 0L28 34L0 50L0 84L28 100L56 84L56 50L28 34"
              fill="none"
              stroke="#C0C0C0"
              strokeWidth="0.5"
              opacity="0.36"
            />
          </pattern>

          {/* Grid Pattern */}
          <pattern
            id="grid"
            x="0"
            y="0"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#B8860B"
              strokeWidth="0.5"
              opacity="0.3"
            />
          </pattern>

          {/* Dots Pattern */}
          <pattern
            id="dots"
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="10" cy="10" r="1" fill="#FFD700" opacity="0.4" />
            <circle cx="2" cy="2" r="0.5" fill="#C0C0C0" opacity="0.3" />
          </pattern>

          {/* Circuit Pattern */}
          <pattern
            id="circuit"
            x="0"
            y="0"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0 50 L 50 50 L 50 0 M 50 50 L 100 50 M 50 50 L 50 100"
              stroke="#FDB931"
              strokeWidth="0.5"
              fill="none"
              opacity="0.35"
            />
            <circle cx="50" cy="50" r="2" fill="#FFD700" opacity="0.5" />
            <circle cx="0" cy="50" r="1.5" fill="#C0C0C0" opacity="0.4" />
            <circle cx="100" cy="50" r="1.5" fill="#E5E4E2" opacity="0.4" />
          </pattern>
        </defs>

        {/* Animated pattern layers */}
        <rect
          width="100%"
          height="100%"
          fill="url(#honeycomb)"
          className="animate-pattern-slow"
        />
        <rect
          width="100%"
          height="100%"
          fill="url(#grid)"
          className="animate-pattern-medium"
        />
        <rect
          width="100%"
          height="100%"
          fill="url(#dots)"
          className="animate-pattern-fast"
        />
        <rect
          width="100%"
          height="100%"
          fill="url(#circuit)"
          className="animate-pattern-slow-reverse"
        />
      </svg>
    </div>
    </>
  );
}
