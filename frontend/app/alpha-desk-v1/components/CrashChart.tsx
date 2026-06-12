"use client";

import { useEffect, useRef, useState } from "react";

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
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  const [isGlowing, setIsGlowing] = useState(false);

  // Initialize chart (similar to VWAPChart pattern)
  useEffect(() => {
    if (!chartContainerRef.current) return;

    import("lightweight-charts").then((LWC) => {
      const lib: any = (LWC as any).default || LWC;
      if (!chartContainerRef.current) return;

      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }

      const chart = lib.createChart(chartContainerRef.current, {
        layout: {
          background: {
            type: lib.ColorType.Solid,
            color: "transparent",
          },
          textColor: "#9ca3af",
        },
        grid: {
          vertLines: { color: "rgba(107, 114, 128, 0.1)" },
          horzLines: { color: "rgba(107, 114, 128, 0.1)" },
        },
        crosshair: { mode: 0 as any },
        rightPriceScale: {
          borderColor: "rgba(107, 114, 128, 0.2)",
          scaleMargins: { top: 0.1, bottom: 0.1 },
        },
        timeScale: {
          borderColor: "rgba(107, 114, 128, 0.2)",
          visible: false,
        },
        handleScroll: false,
        handleScale: false,
        autoSize: true,
      });

      chartRef.current = chart;

      const areaSeries = chart.addSeries(LWC.AreaSeries, {
        lineColor: "#eab308",
        topColor: "rgba(234, 179, 8, 0.4)",
        bottomColor: "rgba(234, 179, 8, 0.0)",
        lineWidth: 3,
        priceFormat: { type: "price", precision: 2, minMove: 0.01 },
      });

      seriesRef.current = areaSeries;

      const handleResize = () =>
        chart.resize(
          chartContainerRef.current!.clientWidth,
          chartContainerRef.current!.clientHeight,
        );
      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        chart.remove();
      };
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.remove();
      }
    };
  }, []);

  // Update chart colors based on crash state
  useEffect(() => {
    if (!seriesRef.current) return;

    seriesRef.current.applyOptions({
      lineColor: isCrashed ? "#ef4444" : "#eab308",
      topColor: isCrashed
        ? "rgba(239, 68, 68, 0.4)"
        : "rgba(234, 179, 8, 0.4)",
      bottomColor: isCrashed
        ? "rgba(239, 68, 68, 0.0)"
        : "rgba(234, 179, 8, 0.0)",
    });
  }, [isCrashed]);

  // Update chart data
  useEffect(() => {
    if (!seriesRef.current || data.length === 0) return;

    try {
      // Trigger glow on data update
      setIsGlowing(true);
      const timer = setTimeout(() => setIsGlowing(false), 400);

      // Convert sequential time to chart timestamps
      const baseTime = Math.floor(Date.now() / 1000);
      const chartData = data.map((point) => ({
        time: (baseTime + point.time) as any,
        value: point.multiplier,
      }));

      seriesRef.current.setData(chartData);
      chartRef.current?.timeScale().fitContent();

      return () => clearTimeout(timer);
    } catch (error) {
      console.error("❌ [CrashChart] Error updating data:", error);
    }
  }, [data]);

  return (
    <div
      style={{
        width: "100%",
        height: 400,
        padding: "10px",
        borderRadius: 12,
        background: "#0d0d0d",
        boxShadow: isGlowing
          ? isCrashed
            ? "0 0 24px rgba(239, 68, 68, 0.6)"
            : "0 0 24px rgba(234, 179, 8, 0.6)"
          : "0 0 12px rgba(0,0,0,0.6)",
        overflow: "hidden",
        position: "relative",
        transition: "box-shadow 0.3s ease-in-out",
      }}
    >
      {/* Chart Title */}
      <div
        style={{
          fontSize: 11,
          color: "#C9B896",
          marginBottom: 15,
          marginTop: -10,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "1px",
        }}
      >
        🎲 CRASH GAME • LIVE MULTIPLIER CHART
      </div>

      {/* Chart Container */}
      <div
        ref={chartContainerRef}
        style={{
          position: "absolute",
          left: 10,
          right: 10,
          bottom: 10,
          top: "calc(10px + 25px)",
          minHeight: 350,
        }}
      />

      {/* Live Multiplier Display - Overlay */}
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
