'use client';

import { useEffect, useRef } from 'react';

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
  multiplierColor
}: CrashChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Dynamically import lightweight-charts to avoid SSR issues
    import('lightweight-charts').then((LightweightCharts) => {
      if (!chartContainerRef.current) return;

      const chart = LightweightCharts.createChart(chartContainerRef.current, {
        layout: {
          background: { type: LightweightCharts.ColorType.Solid, color: 'transparent' },
          textColor: '#9ca3af',
        },
        grid: {
          vertLines: { color: 'rgba(107, 114, 128, 0.1)' },
          horzLines: { color: 'rgba(107, 114, 128, 0.1)' },
        },
        crosshair: {
          mode: 0 as any,
        },
        rightPriceScale: {
          borderColor: 'rgba(107, 114, 128, 0.2)',
        },
        timeScale: {
          borderColor: 'rgba(107, 114, 128, 0.2)',
          timeVisible: false,
          secondsVisible: false,
        },
        handleScroll: false,
        handleScale: false,
        width: chartContainerRef.current.clientWidth,
        height: chartContainerRef.current.clientHeight,
      });

      chartRef.current = chart;

      // Use the v5.x API: chart.addSeries(SeriesType, options)
      const areaSeries = chart.addSeries(LightweightCharts.AreaSeries, {
        lineColor: '#eab308',
        topColor: 'rgba(234, 179, 8, 0.4)',
        bottomColor: 'rgba(234, 179, 8, 0.0)',
        lineWidth: 3,
      });

      seriesRef.current = areaSeries;

      // Handle resize
      const handleResize = () => {
        if (chartContainerRef.current && chartRef.current) {
          chartRef.current.applyOptions({
            width: chartContainerRef.current.clientWidth,
            height: chartContainerRef.current.clientHeight,
          });
        }
      };

      window.addEventListener('resize', handleResize);

      // Cleanup function
      return () => {
        window.removeEventListener('resize', handleResize);
        chart.remove();
      };
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.remove();
      }
    };
  }, []);

  // Update chart colors based on state
  useEffect(() => {
    if (seriesRef.current) {
      seriesRef.current.applyOptions({
        lineColor: isCrashed ? '#ef4444' : '#eab308',
        topColor: isCrashed ? 'rgba(239, 68, 68, 0.4)' : 'rgba(234, 179, 8, 0.4)',
        bottomColor: isCrashed ? 'rgba(239, 68, 68, 0.0)' : 'rgba(234, 179, 8, 0.0)',
      });
    }
  }, [isCrashed]);

  // Update chart data
  useEffect(() => {
    if (!seriesRef.current || !data.length) return;

    const chartData = data.map((point) => ({
      time: point.time,
      value: point.multiplier,
    }));

    seriesRef.current.setData(chartData);
    if (chartRef.current?.timeScale) {
      chartRef.current.timeScale().fitContent();
    }
  }, [data]);

  return (
    <div
      ref={chartContainerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '250px',
      }}
    >
      {/* Live Multiplier Display - Inside Chart (always visible) */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 200,
          pointerEvents: 'none',
          textAlign: 'center',
        }}
      >
        {/* Show crash point when crashed, otherwise show live multiplier */}
        {isCrashed && crashPoint ? (
          <>
            <div
              style={{
                fontSize: 'clamp(32px, 8vw, 64px)',
                fontWeight: 900,
                color: '#ef4444',
                textShadow: '0 0 40px rgba(239, 68, 68, 0.8), 0 0 80px rgba(239, 68, 68, 0.4)',
                marginBottom: '8px',
                animation: 'crashPulse 0.5s ease-out',
              }}
            >
              💥 {crashPoint.toFixed(2)}x
            </div>
            <div
              style={{
                fontSize: 'clamp(14px, 3vw, 18px)',
                fontWeight: 700,
                color: '#fca5a5',
                textTransform: 'uppercase',
                letterSpacing: '2px',
              }}
            >
              CRASHED
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                fontSize: 'clamp(60px, 15vw, 120px)',
                fontWeight: 900,
                lineHeight: 1,
                color: multiplierColor || '#22c55e',
                textShadow: `0 0 40px ${multiplierColor || '#22c55e'}80`,
                transition: 'color 0.3s',
              }}
            >
              {currentMultiplier.toFixed(2)}x
            </div>
            {statusMessage && (
              <div
                style={{
                  fontSize: 'clamp(14px, 3vw, 18px)',
                  color: '#9ca3af',
                  marginTop: '12px',
                  fontWeight: 700,
                  letterSpacing: '2px',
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
            position: 'absolute',
            left: `calc(${(userCashoutPoint.time / Math.max(data.length - 1, 1)) * 100}% - 30px)`,
            bottom: `calc(${((userCashoutPoint.multiplier - 1) / Math.max((crashPoint || currentMultiplier) - 1, 0.1)) * 100}% - 30px)`,
            zIndex: 100,
            pointerEvents: 'none',
          }}
        >
          {/* Pulsing ring */}
          <div
            style={{
              position: 'absolute',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              border: '3px solid #22c55e',
              animation: 'pulseRing 2s infinite',
              opacity: 0.6,
            }}
          />
          {/* Dot */}
          <div
            style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              boxShadow:
                '0 0 20px rgba(34, 197, 94, 0.8), 0 0 40px rgba(34, 197, 94, 0.4), inset 0 2px 8px rgba(255, 255, 255, 0.3)',
              border: '4px solid white',
            }}
          />
          {/* Label */}
          <div
            style={{
              position: 'absolute',
              bottom: '50px',
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '8px 16px',
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: 'white',
              fontSize: '18px',
              fontWeight: 900,
              borderRadius: '12px',
              whiteSpace: 'nowrap',
              boxShadow: '0 6px 20px rgba(34, 197, 94, 0.5), 0 0 0 3px white',
              border: '2px solid rgba(255, 255, 255, 0.3)',
            }}
          >
            💰 {userCashoutPoint.multiplier.toFixed(2)}x
          </div>
        </div>
      )}
    </div>
  );
}
