'use client';

import { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, LineStyle, ColorType } from 'lightweight-charts';

interface DepthChartProps {
  asks: [number, number][];
  bids: [number, number][];
  theme?: 'dark' | 'light';
}

export default function DepthChart({ asks, bids, theme = 'dark' }: DepthChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const bidSeriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const askSeriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const [isGlowing, setIsGlowing] = useState(false);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: theme === 'dark' ? '#1a1a1a' : '#ffffff' },
        textColor: theme === 'dark' ? '#999999' : '#333333',
      },
      grid: {
        vertLines: { color: theme === 'dark' ? '#2a2a2a' : '#e0e0e0' },
        horzLines: { color: theme === 'dark' ? '#2a2a2a' : '#e0e0e0' },
      },
      rightPriceScale: {
        borderColor: theme === 'dark' ? '#333333' : '#cccccc',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: theme === 'dark' ? '#333333' : '#cccccc',
        visible: false,
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: '#fef08a',
          width: 1,
          style: LineStyle.Solid,
          labelBackgroundColor: '#fef08a',
        },
        horzLine: {
          color: '#fef08a',
          width: 1,
          style: LineStyle.Solid,
          labelBackgroundColor: '#fef08a',
        },
      },
      handleScroll: false,
      handleScale: false,
    });

    chartRef.current = chart;

    // Add bid series (green)
    const bidSeries = chart.addSeries('Area' as any, {
      topColor: 'rgba(132, 204, 22, 0.4)',
      bottomColor: 'rgba(132, 204, 22, 0.0)',
      lineColor: '#84cc16',
      lineWidth: 2,
      priceFormat: {
        type: 'volume',
      },
    });
    bidSeriesRef.current = bidSeries as any;

    // Add ask series (red)
    const askSeries = chart.addSeries('Area' as any, {
      topColor: 'rgba(220, 38, 38, 0.4)',
      bottomColor: 'rgba(220, 38, 38, 0.0)',
      lineColor: '#dc2626',
      lineWidth: 2,
      priceFormat: {
        type: 'volume',
      },
    });
    askSeriesRef.current = askSeries as any;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.resize(
          chartContainerRef.current.clientWidth,
          chartContainerRef.current.clientHeight
        );
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [theme]);

  useEffect(() => {
    if (!bidSeriesRef.current || !askSeriesRef.current || !bids?.length || !asks?.length) return;

    try {
      // Trigger glow on data update
      setIsGlowing(true);
      const timer = setTimeout(() => setIsGlowing(false), 400);

      // Process bids (cumulative from highest to lowest price)
      const sortedBids = [...bids].sort((a, b) => b[0] - a[0]).slice(0, 50);
      let cumulativeBidVolume = 0;
      const bidData = sortedBids.map(([price, volume]) => {
        cumulativeBidVolume += volume;
        return {
          time: price as any,
          value: cumulativeBidVolume,
        };
      }).reverse();

      // Process asks (cumulative from lowest to highest price)
      const sortedAsks = [...asks].sort((a, b) => a[0] - b[0]).slice(0, 50);
      let cumulativeAskVolume = 0;
      const askData = sortedAsks.map(([price, volume]) => {
        cumulativeAskVolume += volume;
        return {
          time: price as any,
          value: cumulativeAskVolume,
        };
      });

      // Update series
      bidSeriesRef.current.setData(bidData);
      askSeriesRef.current.setData(askData);

      // Fit content
      if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
      }

      return () => clearTimeout(timer);
    } catch (error) {
      console.error('Error updating depth chart:', error);
    }
  }, [bids, asks]);

  if (!bids?.length || !asks?.length) {
    return (
      <div style={{
        height: 350,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: theme === 'dark' ? '#1a1a1a' : '#f5f5f5',
        color: theme === 'dark' ? '#666666' : '#999999',
        fontSize: 14,
        fontWeight: 600,
      }}>
        No depth data available
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: 400,
        padding: '10px',
        borderRadius: 12,
        background: theme === 'dark' ? '#0d0d0d' : '#f8f8f8',
        boxShadow:
          theme === 'dark'
            ? isGlowing
              ? '0 0 24px rgba(132, 204, 22, 0.6)'
              : '0 0 12px rgba(0,0,0,0.6)'
            : isGlowing
              ? '0 0 20px rgba(132, 204, 22, 0.4)'
              : '0 0 10px rgba(0,0,0,0.1)',
        overflow: 'hidden',
        position: 'relative',
        transition: 'box-shadow 0.3s ease-in-out',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: 20,
          justifyContent: 'center',
          marginBottom: 15,
          marginTop: -10,
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 20, height: 3, background: '#84cc16' }}></div>
          <span style={{ color: theme === 'dark' ? '#84cc16' : '#666666' }}>BIDS</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 20, height: 3, background: '#dc2626' }}></div>
          <span style={{ color: theme === 'dark' ? '#999999' : '#666666' }}>ASKS</span>
        </div>
      </div>
      <div
        ref={chartContainerRef}
        style={{
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: 10,
          top: 'calc(10px + 25px)',
          minHeight: 350,
        }}
      />
    </div>
  );
}
