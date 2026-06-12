"use client";

import { apiUrl } from '../../lib/api';
import { useEffect, useRef, useState } from "react";
import {
  Wrench,
  Clock,
  Home,
  Construction,
  HardHat,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import gsap from "gsap";

interface MaintenanceData {
  enabled: boolean;
  message: string;
  estimated_end: string;
  started_at: string;
}

export default function MaintenancePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceData | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  useEffect(() => {
    // Fetch maintenance status
    fetch(apiUrl('/api/monitoring/public/maintenance'))
      .then((res) => res.json())
      .then(setMaintenance)
      .catch(console.error);

    // Animations
    if (containerRef.current) {
      gsap.fromTo(
        ".maintenance-icon",
        { opacity: 0, rotation: -45, scale: 0 },
        {
          opacity: 1,
          rotation: 0,
          scale: 1,
          duration: 1.2,
          ease: "elastic.out(1, 0.5)",
        },
      );

      gsap.fromTo(
        ".maintenance-content",
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.8, delay: 0.4, ease: "power3.out" },
      );

      // Rotating gears animation
      gsap.to(".gear-rotate", {
        rotation: 360,
        duration: 8,
        repeat: -1,
        ease: "none",
      });

      // Pulsing glow
      gsap.to(".glow-pulse", {
        scale: 1.2,
        opacity: 0.6,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Floating construction barriers
      gsap.to(".barrier-float", {
        y: "+=15",
        rotation: "+=5",
        duration: 3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.5,
      });

      // Cone bobbing
      gsap.to(".cone-bob", {
        y: "+=10",
        scale: 0.95,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: 0.3,
      });

      // Hard hat rotation
      gsap.to(".hardhat-spin", {
        rotationY: 360,
        duration: 8,
        repeat: -1,
        ease: "none",
      });

      // Warning flash
      gsap.to(".warning-flash", {
        opacity: 0.3,
        duration: 0.8,
        repeat: -1,
        yoyo: true,
        ease: "steps(2)",
      });
    }
  }, []);

  useEffect(() => {
    if (!maintenance?.estimated_end) return;

    const interval = setInterval(() => {
      const now = Date.now();
      // Append 'Z' to parse as UTC time
      const endTime = new Date(maintenance.estimated_end + "Z").getTime();
      const distance = endTime - now;

      if (distance < 0 || isNaN(distance)) {
        setTimeRemaining("Soon");
        clearInterval(interval);
        return;
      }

      const hours = Math.floor(distance / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

      if (hours > 0) {
        setTimeRemaining(`~${hours}h ${minutes}m`);
      } else {
        setTimeRemaining(`~${minutes}m`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [maintenance]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center p-4 relative overflow-hidden center-3d">
      {/* Animated Background Grid */}
      <div className="absolute inset-0 opacity-10">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
            linear-gradient(rgba(240, 185, 11, 0.15) 1px, transparent 1px),
            linear-gradient(90deg, rgba(240, 185, 11, 0.15) 1px, transparent 1px)
          `,
            backgroundSize: "60px 60px",
            animation: "gridFloat 20s linear infinite",
          }}
        />
      </div>

      {/* Glowing Orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="glow-pulse absolute top-1/4 left-1/4 w-96 h-96 bg-yellow-500/20 rounded-full blur-3xl" />
        <div
          className="glow-pulse absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl"
          style={{ animationDelay: "1s" }}
        />
      </div>

      {/* 3D Construction Elements */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{ perspective: "1000px", minWidth: "88.8px" }}
      >
        {/* Floating Construction Barriers */}
        <div
          className="barrier-float absolute top-20 left-10 opacity-20"
          style={{ transformStyle: "preserve-3d" }}
        >
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-3 h-12 bg-gradient-to-b from-yellow-400 to-black rounded-sm"
                style={{ boxShadow: "0 0 20px rgba(240, 185, 11, 0.5)" }}
              />
            ))}
          </div>
        </div>

        <div
          className="barrier-float absolute top-32 right-16 opacity-20"
          style={{ transformStyle: "preserve-3d" }}
        >
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-3 h-12 bg-gradient-to-b from-yellow-400 to-black rounded-sm"
                style={{ boxShadow: "0 0 20px rgba(240, 185, 11, 0.5)" }}
              />
            ))}
          </div>
        </div>

        {/* Traffic Cones */}
        <div
          className="cone-bob absolute bottom-32 left-20 opacity-30"
          style={{ transformStyle: "preserve-3d" }}
        >
          <div className="relative w-8 h-12">
            <div className="absolute bottom-0 w-8 h-2 bg-gray-800 rounded-full" />
            <div
              className="absolute bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[14px] border-r-[14px] border-b-[40px] border-l-transparent border-r-transparent border-b-yellow-500"
              style={{
                filter: "drop-shadow(0 0 15px rgba(240, 185, 11, 0.6))",
              }}
            />
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-6 h-1 bg-white rounded-full" />
          </div>
        </div>

        <div
          className="cone-bob absolute bottom-40 right-24 opacity-25"
          style={{ transformStyle: "preserve-3d" }}
        >
          <div className="relative w-8 h-12">
            <div className="absolute bottom-0 w-8 h-2 bg-gray-800 rounded-full" />
            <div
              className="absolute bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[14px] border-r-[14px] border-b-[40px] border-l-transparent border-r-transparent border-b-yellow-500"
              style={{
                filter: "drop-shadow(0 0 15px rgba(240, 185, 11, 0.6))",
              }}
            />
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-6 h-1 bg-white rounded-full" />
          </div>
        </div>

        {/* Hard Hats */}
        <div
          className="hardhat-spin absolute top-16 right-32 opacity-20"
          style={{ transformStyle: "preserve-3d" }}
        >
          <HardHat
            className="w-12 h-12 text-yellow-400"
            style={{ filter: "drop-shadow(0 0 20px rgba(240, 185, 11, 0.7))" }}
          />
        </div>

        <div
          className="hardhat-spin absolute bottom-24 left-32 opacity-15"
          style={{ transformStyle: "preserve-3d", animationDelay: "2s" }}
        >
          <HardHat
            className="w-10 h-10 text-yellow-400"
            style={{ filter: "drop-shadow(0 0 20px rgba(240, 185, 11, 0.7))" }}
          />
        </div>

        {/* Construction Icons */}
        <Construction className="absolute top-1/3 left-8 w-16 h-16 text-yellow-500/10 barrier-float" />
        <Construction
          className="absolute top-2/3 right-12 w-20 h-20 text-yellow-500/10 barrier-float"
          style={{ animationDelay: "1s" }}
        />

        {/* Warning Triangles */}
        <div className="warning-flash absolute top-40 left-1/4 opacity-40">
          <AlertTriangle
            className="w-8 h-8 text-yellow-400"
            style={{ filter: "drop-shadow(0 0 10px rgba(240, 185, 11, 0.8))" }}
          />
        </div>
        <div
          className="warning-flash absolute bottom-48 right-1/3 opacity-40"
          style={{ animationDelay: "0.4s" }}
        >
          <AlertTriangle
            className="w-8 h-8 text-yellow-400"
            style={{ filter: "drop-shadow(0 0 10px rgba(240, 185, 11, 0.8))" }}
          />
        </div>
      </div>

      {/* Main Content */}
      <div
        ref={containerRef}
        className="relative z-10 text-center max-w-3xl mx-auto px-4"
      >
        {/* Maintenance Icon with Rotating Gears and 🚧 */}
        <div className="maintenance-icon mb-8 relative flex justify-center">
          <div className="relative">
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-6xl animate-pulse">
              🚧
            </div>
            <div
              className="w-40 h-40 overflow-visible flex items-center justify-center rounded-full bg-gradient-to-br from-yellow-500/20 to-yellow-600/10 border-4 border-yellow-500/40 relative"
              style={{
                boxShadow:
                  "0 0 80px rgba(240, 185, 11, 0.4), inset 0 0 40px rgba(240, 185, 11, 0.1)",
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative">
                  <Wrench
                    className="w-20 h-20 text-yellow-400 gear-rotate"
                    strokeWidth={2}
                    style={{
                      transform: "translate(-50%, 40px)",
                      position: "absolute",
                      left: "50%",
                      top: "5%",
                    }}
                  />
                </div>
              </div>

              {/* Additional rotating gear elements */}
              <div
                className="absolute -top-8 -right-8 w-16 h-16 rounded-full border-4 border-yellow-500/30 gear-rotate"
                style={{ animation: "gearRotate 6s linear infinite reverse" }}
              >
                <div className="absolute inset-2 border-2 border-yellow-500/20 rounded-full" />
              </div>
            </div>
            <div
              className="absolute -bottom-12 left-1/2 -translate-x-1/2 text-6xl animate-pulse"
              style={{ animationDelay: "0.5s" }}
            >
              🚧
            </div>
          </div>
        </div>

        {/* Message Content */}
        <div className="maintenance-content space-y-6 mb-12">
          <h1
            className="text-5xl sm:text-6xl font-black text-transparent bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text"
            style={{
              textShadow: "0 0 60px rgba(240, 185, 11, 0.3)",
              WebkitTextStroke: "1px rgba(240, 185, 11, 0.2)",
            }}
          >
            Under Maintenance
          </h1>

          <p className="text-xl sm:text-2xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
            {maintenance?.message ||
              "We're currently upgrading our infrastructure to serve you better. The platform will be back online shortly."}
          </p>

          {/* Estimated Time */}
          {maintenance?.estimated_end && (
            <div
              className="flex items-center justify-center gap-3 mt-8 bg-black/40 border border-yellow-500/30 rounded-2xl p-6 max-w-md mx-auto"
              style={{ boxShadow: "0 0 30px rgba(240, 185, 11, 0.15)" }}
            >
              <Clock className="w-6 h-6 text-yellow-400" />
              <div className="text-left">
                <div className="text-sm text-gray-400">Estimated Return</div>
                <div className="text-2xl font-bold text-yellow-400">
                  {timeRemaining || "Soon"}
                </div>
              </div>
            </div>
          )}

          {/* Status Updates */}
          <div className="mt-12 space-y-4">
            <div className="text-gray-500 text-sm">What we're working on:</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
              <div className="bg-black/40 border border-gray-700/50 rounded-xl p-4">
                <div className="text-yellow-400 font-semibold mb-2">
                  Infrastructure
                </div>
                <div className="text-gray-400 text-sm">Upgrading servers</div>
              </div>
              <div className="bg-black/40 border border-gray-700/50 rounded-xl p-4">
                <div className="text-yellow-400 font-semibold mb-2">
                  Performance
                </div>
                <div className="text-gray-400 text-sm">Optimizing network</div>
              </div>
              <div className="bg-black/40 border border-gray-700/50 rounded-xl p-4">
                <div className="text-yellow-400 font-semibold mb-2">
                  Security
                </div>
                <div className="text-gray-400 text-sm">
                  Enhancing protection
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="maintenance-content flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-3 bg-gradient-to-br from-yellow-500 to-yellow-600 text-black font-bold px-8 py-4 rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
            style={{ boxShadow: "0 0 40px rgba(240, 185, 11, 0.4)" }}
          >
            <Home className="w-5 h-5" />
            Back to Home
          </Link>
          <Link
            href="/status"
            className="inline-flex items-center gap-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white font-bold px-8 py-4 rounded-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 border border-blue-500/30"
            style={{ boxShadow: "0 0 40px rgba(59, 130, 246, 0.3)" }}
          >
            <Clock className="w-5 h-5" />
            System Status
          </Link>
        </div>

        {/* Footer Note */}
        <div className="mt-16 text-gray-600 text-sm">
          Thank you for your patience. Follow us on social media for real-time
          updates.
        </div>
      </div>

      <style jsx>{`
        @keyframes gridFloat {
          0% {
            transform: translate(0, 0);
          }
          100% {
            transform: translate(60px, 60px);
          }
        }
        @keyframes gearRotate {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        .center-3d {
          perspective: 1000px;
          transform-style: preserve-3d;
          transform-origin: center center;
        }
      `}</style>
    </div>
  );
}
