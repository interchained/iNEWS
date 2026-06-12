"use client";

import { useEffect, useState } from "react";

export default function MaintenancePage() {
  const [dots, setDots] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Financial Terminal Grid Background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(168, 85, 247, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(168, 85, 247, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: "50px 50px",
          animation: "gridPulse 8s ease-in-out infinite",
        }}
      />

      {/* Data Stream Effect */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "10%",
          width: "2px",
          height: "100%",
          background: "linear-gradient(to bottom, transparent, #a855f7, transparent)",
          animation: "dataStream1 3s linear infinite",
          opacity: 0.3,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "30%",
          width: "2px",
          height: "100%",
          background: "linear-gradient(to bottom, transparent, #6366f1, transparent)",
          animation: "dataStream2 4s linear infinite",
          opacity: 0.3,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "70%",
          width: "2px",
          height: "100%",
          background: "linear-gradient(to bottom, transparent, #10b981, transparent)",
          animation: "dataStream3 3.5s linear infinite",
          opacity: 0.3,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "90%",
          width: "2px",
          height: "100%",
          background: "linear-gradient(to bottom, transparent, #f59e0b, transparent)",
          animation: "dataStream1 4.5s linear infinite",
          opacity: 0.3,
        }}
      />

      {/* Scanning Line Effect */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "2px",
          background: "linear-gradient(to right, transparent, #a855f7, transparent)",
          boxShadow: "0 0 20px rgba(168, 85, 247, 0.8)",
          animation: "scanLine 5s linear infinite",
        }}
      />

      {/* Animated Background Gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 20% 50%, rgba(168, 85, 247, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.15) 0%, transparent 50%)",
          animation: "pulse 4s ease-in-out infinite",
        }}
      />

      {/* Content Card */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)",
          backdropFilter: "blur(20px)",
          border: "2px solid rgba(168, 85, 247, 0.3)",
          borderRadius: "32px",
          padding: "60px 40px",
          maxWidth: "600px",
          width: "100%",
          boxShadow:
            "0 25px 60px rgba(0, 0, 0, 0.5), 0 0 80px rgba(168, 85, 247, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
          position: "relative",
          textAlign: "center" as const,
          zIndex: 1,
        }}
      >
        {/* Glow Effect */}
        <div
          style={{
            position: "absolute",
            top: "-50%",
            left: "50%",
            transform: "translateX(-50%)",
            width: "200px",
            height: "200px",
            background: "radial-gradient(circle, rgba(168, 85, 247, 0.3) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(40px)",
            pointerEvents: "none",
          }}
        />

        {/* Spinning Loader */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: "30px",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100px",
              height: "100px",
            }}
          >
            {/* Outer rotating ring */}
            <div
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                border: "4px solid transparent",
                borderTopColor: "#a855f7",
                borderRightColor: "#a855f7",
                animation: "spin 1.5s linear infinite",
                boxShadow: "0 0 20px rgba(168, 85, 247, 0.4)",
              }}
            />
            {/* Pulse heartbeat logo in center */}
            <img
              src="/inews-pulse-logo.png"
              alt="iNEWS"
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "65px",
                height: "65px",
                objectFit: "contain",
                filter: "drop-shadow(0 0 20px rgba(132, 204, 22, 0.6)) drop-shadow(0 0 30px rgba(220, 38, 38, 0.4))",
                animation: "breathe 2s ease-in-out infinite",
              }}
            />
          </div>
        </div>

        {/* Title */}
        <h1
          style={{
            fontSize: "36px",
            fontWeight: "800",
            background: "linear-gradient(135deg, #a855f7 0%, #ec4899 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            marginBottom: "16px",
            letterSpacing: "-0.5px",
          }}
        >
          We'll Be Back Soon!
        </h1>

        {/* Subtitle */}
        <p
          style={{
            color: "#94a3b8",
            fontSize: "18px",
            lineHeight: "1.6",
            marginBottom: "24px",
          }}
        >
          Our platform is currently undergoing maintenance to bring you an even better experience.
        </p>

        {/* Status Message */}
        <div
          style={{
            background: "rgba(168, 85, 247, 0.1)",
            border: "1px solid rgba(168, 85, 247, 0.3)",
            borderRadius: "16px",
            padding: "20px",
            marginBottom: "24px",
          }}
        >
          <p
            style={{
              color: "#cbd5e1",
              fontSize: "15px",
              margin: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <span
              style={{
                width: "8px",
                height: "8px",
                background: "#a855f7",
                borderRadius: "50%",
                animation: "pulse 2s ease-in-out infinite",
                boxShadow: "0 0 10px rgba(168, 85, 247, 0.8)",
              }}
            />
            Reconnecting{dots}
          </p>
        </div>

        {/* Info Text */}
        <p
          style={{
            color: "#64748b",
            fontSize: "14px",
            margin: 0,
          }}
        >
          Thank you for your patience. This page will automatically refresh once we're back online.
        </p>
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes dataStream1 {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateY(100vh);
            opacity: 0;
          }
        }

        @keyframes dataStream2 {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            transform: translateY(100vh);
            opacity: 0;
          }
        }

        @keyframes dataStream3 {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          88% {
            opacity: 1;
          }
          100% {
            transform: translateY(100vh);
            opacity: 0;
          }
        }

        @keyframes scanLine {
          0% {
            transform: translateY(0);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateY(100vh);
            opacity: 0;
          }
        }

        @keyframes gridPulse {
          0%,
          100% {
            opacity: 0.5;
          }
          50% {
            opacity: 1;
          }
        }

        @keyframes breathe {
          0%,
          100% {
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            transform: translate(-50%, -50%) scale(1.05);
          }
        }
      `}</style>
    </div>
  );
}
