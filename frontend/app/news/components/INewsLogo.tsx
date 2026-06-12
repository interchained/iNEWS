"use client";

import React from "react";

interface INewsLogoProps {
  size?: "small" | "medium" | "large" | "xlarge";
  className?: string;
  style?: React.CSSProperties;
  showGlow?: boolean;
}

export default function INewsLogo({
  size = "large",
  className = "",
  style = {},
  showGlow = true,
}: INewsLogoProps) {
  const sizeMap = {
    small: 65,
    medium: 90,
    large: 110,
    xlarge: 150,
  };

  const paddingMap = {
    small: "6px",
    medium: "8px",
    large: "8px",
    xlarge: "10px",
  };

  const height = sizeMap[size];
  const padding = paddingMap[size];

  return (
    <div className={className}>
      <img
        src="/inews-full-logo.png"
        alt="iNEWS"
        style={{
          height: `${height}px`,
          objectFit: "contain",
          filter: "brightness(1.1)",
        }}
      />
    </div>
  );
}
