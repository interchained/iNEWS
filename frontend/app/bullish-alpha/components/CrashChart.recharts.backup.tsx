"use client";

import { useEffect, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, CartesianGrid } from "recharts";

interface CrashChartProps {
  data: { time: number; multiplier: number }[];
  currentMultiplier: number;
  isRunning: boolean;
  isCrashed: boolean;
  crashPoint?: number;
  userCashoutPoint?: { time: number; multiplier: number } | null;
  gameStatus?: string;
  statusMessage?: string;
  multiplierColor?: string;
}

export default function CrashChart({
  data,
  currentMultiplier,
  isRunning,
  isCrashed,
  crashPoint,
  userCashoutPoint,
  gameStatus,
  statusMessage,
  multiplierColor,
}: CrashChartProps) {
  
  // Prepare chart data for Recharts
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    return data.map((point) => ({
      time: point.time,
      multiplier: point.multiplier,
    }));
  }, [data]);

  useEffect(() => {
    console.log("🎨 [CrashChart] Recharts component mounted");
    console.log("📊 [CrashChart] Data points:", chartData.length);
  }, [chartData.length]);

  const lineColor = isCrashed ? "#ef4444" : "#eab308";
  const gradientColor = isCrashed ? "rgba(239, 68, 68, 0.4)" : "rgba(234, 179, 8, 0.4)";

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: "250px",
      }}
    >
      {/* Chart */}
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="crashGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={lineColor} stopOpacity={0.4} />
              <stop offset="95%" stopColor={lineColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(107, 114, 128, 0.1)"
            vertical={false}
          />
          <XAxis
            dataKey="time"
            hide={true}
            domain={['dataMin', 'dataMax']}
          />
          <YAxis
            domain={[1, 'dataMax']}
            hide={false}
            tick={{ fill: '#9ca3af', fontSize: 12 }}
            tickFormatter={(value) => `${value.toFixed(1)}x`}
            width={50}
          />
          <Area
            type="monotone"
            dataKey="multiplier"
            stroke={lineColor}
            strokeWidth={3}
            fill="url(#crashGradient)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>

      {/* Live Multiplier Display - Inside Chart (always visible) */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 200,
          pointerEvents: "none",
          textAlign: "center",
        }}
      >
        {/* Show crash point when crashed, otherwise show live multiplier */}
        {isCrashed && crashPoint ? (
          <>
            <div
              style={{
                fontSize: "clamp(32px, 8vw, 64px)",
                fontWeight: 900,
                color: "#ef4444",
                textShadow:
                  "0 0 40px rgba(239, 68, 68, 0.8), 0 0 80px rgba(239, 68, 68, 0.4)",
                marginBottom: "8px",
                animation: "crashPulse 0.5s ease-out",
              }}
            >
              💥 {crashPoint.toFixed(2)}x
            </div>
            <div
              style={{
                fontSize: "clamp(14px, 3vw, 18px)",
                fontWeight: 700,
                color: "#fca5a5",
                textTransform: "uppercase",
                letterSpacing: "2px",
              }}
            >
              CRASHED
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                fontSize: "clamp(60px, 15vw, 120px)",
                fontWeight: 900,
                lineHeight: 1,
                color: multiplierColor || "#22c55e",
                textShadow: `0 0 40px ${multiplierColor || "#22c55e"}80`,
                transition: "color 0.3s",
              }}
            >
              {currentMultiplier.toFixed(2)}x
            </div>
            {statusMessage && (
              <div
                style={{
                  fontSize: "clamp(14px, 3vw, 18px)",
                  color: "#9ca3af",
                  marginTop: "12px",
                  fontWeight: 700,
                  letterSpacing: "2px",
                }}
              >
                {statusMessage}
              </div>
            )}
          </>
        )}
      </div>

      {/* Cashout marker overlay */}
      {userCashoutPoint && data.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: `calc(${(userCashoutPoint.time / Math.max(data.length - 1, 1)) * 100}% - 30px)`,
            bottom: `calc(${((userCashoutPoint.multiplier - 1) / Math.max((crashPoint || currentMultiplier) - 1, 0.1)) * 100}% - 30px)`,
            zIndex: 100,
            pointerEvents: "none",
          }}
        >
          {/* Pulsing ring */}
          <div
            style={{
              position: "absolute",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "3px solid #22c55e",
              animation: "pulseRing 2s infinite",
              opacity: 0.6,
            }}
          />
          {/* Dot */}
          <div
            style={{
              position: "absolute",
              top: "8px",
              left: "8px",
              width: "24px",
              height: "24px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
              boxShadow:
                "0 0 20px rgba(34, 197, 94, 0.8), 0 0 40px rgba(34, 197, 94, 0.4), inset 0 2px 8px rgba(255, 255, 255, 0.3)",
              border: "4px solid white",
            }}
          />
          {/* Label */}
          <div
            style={{
              position: "absolute",
              bottom: "50px",
              left: "50%",
              transform: "translateX(-50%)",
              padding: "8px 16px",
              background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
              color: "white",
              fontSize: "18px",
              fontWeight: 900,
              borderRadius: "12px",
              whiteSpace: "nowrap",
              boxShadow: "0 6px 20px rgba(34, 197, 94, 0.5), 0 0 0 3px white",
              border: "2px solid rgba(255, 255, 255, 0.3)",
            }}
          >
            💰 {userCashoutPoint.multiplier.toFixed(2)}x
          </div>
        </div>
      )}
    </div>
  );
}
