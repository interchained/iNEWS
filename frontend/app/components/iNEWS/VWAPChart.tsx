"use client";

import { useEffect, useRef, useState } from "react";

interface VWAPChartProps {
  symbol: string;
  color: string;
  theme?: "dark" | "light";
  vwap: number | null;
  exchangesCount: number;
  history?: Array<{ time: number; value: number }>;
}

export default function VWAPChart({
  symbol,
  color,
  theme = "dark",
  vwap,
  exchangesCount,
  history = [],
}: VWAPChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  const [priceHistory, setPriceHistory] = useState<
    { time: number; value: number }[]
  >([]);
  const priceHistoryRef = useRef<{ time: number; value: number }[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [isGlowing, setIsGlowing] = useState(false);
  const safeColor = color || "#00ff99";

  // Null safety: Return early if critical props are missing
  if (!symbol || !color) {
    return (
      <div
        ref={chartContainerRef}
        style={{
          width: "100%",
          height: "300px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1a1a1a",
          borderRadius: "8px",
        }}
      >
        <p style={{ color: "#666", fontSize: "14px" }}>Loading chart...</p>
      </div>
    );
  }

  // Helper function to calculate dynamic precision based on price
  const getPricePrecision = (
    price: number | null,
  ): { precision: number; minMove: number } => {
    if (!price || price <= 0) return { precision: 2, minMove: 0.01 };

    if (price >= 1) {
      return { precision: 2, minMove: 0.01 };
    } else if (price >= 0.01) {
      return { precision: 4, minMove: 0.0001 };
    } else if (price >= 0.0001) {
      return { precision: 6, minMove: 0.000001 };
    } else {
      return { precision: 8, minMove: 0.00000001 };
    }
  };

  // --- Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    import("lightweight-charts").then((LWC: any) => {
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
            color: theme === "dark" ? "#1a1a1a" : "#ffffff",
          },
          textColor: theme === "dark" ? "#999999" : "#333333",
        },
        grid: {
          vertLines: { color: theme === "dark" ? "#2a2a2a" : "#e0e0e0" },
          horzLines: { color: theme === "dark" ? "#2a2a2a" : "#e0e0e0" },
        },
        crosshair: { mode: 0 as any },
        rightPriceScale: {
          borderColor: theme === "dark" ? "#333333" : "#cccccc",
          scaleMargins: { top: 0.1, bottom: 0.1 },
        },
        timeScale: {
          borderColor: theme === "dark" ? "#333333" : "#cccccc",
          timeVisible: true,
          secondsVisible: true,
        },
        handleScroll: false,
        handleScale: false,
        autoSize: true,
      });

      chartRef.current = chart;

      const { precision, minMove } = getPricePrecision(vwap);
      const areaSeries = chart.addSeries(LWC.AreaSeries, {
        lineColor: safeColor,
        topColor: `${safeColor}40`,
        bottomColor: `${safeColor}00`,
        lineWidth: 2,
        priceFormat: { type: "price", precision, minMove },
      });

      seriesRef.current = areaSeries;

      // Apply cached history immediately if available
      if (priceHistoryRef.current.length > 0) {
        areaSeries.setData(priceHistoryRef.current);
        chart.timeScale().fitContent();
      }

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
  }, [theme, vwap, safeColor]);

  // --- Load history once (with deduplication and sorting)
  useEffect(() => {
    if (history.length > 0 && !historyLoaded) {
      // Deduplicate and sort by timestamp
      const deduped = Array.from(
        new Map(history.map((item) => [item.time, item])).values(),
      ).sort((a, b) => a.time - b.time);

      setPriceHistory(deduped);
      priceHistoryRef.current = deduped;
      setHistoryLoaded(true);
    }
  }, [history, historyLoaded]);

  // --- Append live VWAP
  useEffect(() => {
    if (!vwap || vwap <= 0) return;
    const now = Math.floor(Date.now() / 1000);

    // Trigger glow when new tick arrives
    setIsGlowing(true);
    const timer = setTimeout(() => setIsGlowing(false), 400);

    setPriceHistory((prev) => {
      const last = prev[prev.length - 1];
      if (!last || last.time !== now) {
        const newData = [...prev, { time: now, value: Number(vwap) }];
        const trimmed = newData.slice(-600);
        priceHistoryRef.current = trimmed;
        return trimmed;
      }
      return prev;
    });

    return () => clearTimeout(timer);
  }, [vwap]);

  // --- Push data to chart (with final deduplication/sort safeguard)
  useEffect(() => {
    if (!seriesRef.current || priceHistory.length === 0) return;

    // Final safeguard: deduplicate and sort before pushing to chart
    const cleanData = Array.from(
      new Map(priceHistory.map((item) => [item.time, item])).values(),
    ).sort((a, b) => a.time - b.time);

    seriesRef.current.setData(cleanData);
    chartRef.current?.timeScale().fitContent();
  }, [priceHistory]);

  return (
    <div
      style={{
        width: "100%",
        height: 400,
        padding: "10px",
        borderRadius: 12,
        background: theme === "dark" ? "#0d0d0d" : "#f8f8f8",
        boxShadow:
          theme === "dark"
            ? isGlowing
              ? `0 0 24px ${safeColor}99`
              : "0 0 12px rgba(0,0,0,0.6)"
            : isGlowing
              ? `0 0 20px ${safeColor}66`
              : "0 0 10px rgba(0,0,0,0.1)",
        overflow: "hidden",
        position: "relative",
        transition: "box-shadow 0.3s ease-in-out",
      }}
    >
      <div
        style={{
          fontSize: 11,
          color: theme === "dark" ? "#84cc16" : "#777",
          marginBottom: 8,
          fontWeight: 700,
        }}
      >
        {symbol}/USDT VWAP • LIVE • {exchangesCount}+ EXCHANGES
      </div>
      <div
        ref={chartContainerRef}
        style={{
          width: "100%",
          height: 360,
        }}
      />
    </div>
  );
}
