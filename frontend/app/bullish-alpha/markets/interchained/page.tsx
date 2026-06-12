'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { getApiUrl } from '@/lib/api';
import Sparkline from '@/app/components/iNEWS/Sparkline';

interface ITCSource {
  price: number;
  volume: number;
}

interface AssetData {
  vwap: number;
  source_count: number;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  change_24h: number;
  sources: string[];
  github?: string;
  contract?: string;
  chain?: string;
}

interface ITCData {
  vwap: number;
  source_count: number;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  change_24h: number;
  sources: Record<string, ITCSource>;
  itc: AssetData;
  witc: AssetData;
}

export default function ITCPage() {
  const router = useRouter();
  const [itcData, setItcData] = useState<ITCData | null>(null);
  const [historyData, setHistoryData] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTimespan, setSelectedTimespan] = useState<string>('24H');
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  
  // NEW: Mobile-first responsive controls
  const [selectedTab, setSelectedTab] = useState<'ITC' | 'WITC'>('ITC'); // Tab switching on mobile
  const [chartFullscreen, setChartFullscreen] = useState(false); // Fullscreen chart mode
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [chartContainerWidth, setChartContainerWidth] = useState(900); // Measured container width
  const chartContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadITCData();
    loadHistoryData();
    
    const interval = setInterval(() => {
      loadITCData();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadHistoryData();
  }, [selectedTimespan]);
  
  // NEW: Responsive window resize detection
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // NEW: Measure chart container width dynamically
  useEffect(() => {
    const measureContainerWidth = () => {
      if (chartContainerRef.current) {
        const width = chartContainerRef.current.offsetWidth;
        setChartContainerWidth(width > 0 ? width : 900);
      }
    };
    
    measureContainerWidth();
    window.addEventListener('resize', measureContainerWidth);
    return () => window.removeEventListener('resize', measureContainerWidth);
  }, [chartFullscreen]);
  
  // Responsive breakpoints
  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const isDesktop = windowWidth >= 1024;
  
  // Dynamic sparkline dimensions - use measured container width
  const getSparklineDimensions = () => {
    if (chartFullscreen) {
      return { width: chartContainerWidth, height: 450 };
    }
    if (isMobile) {
      return { width: chartContainerWidth, height: 180 };
    }
    if (isTablet) {
      return { width: chartContainerWidth, height: 280 };
    }
    return { width: chartContainerWidth, height: 320 };
  };
  const sparklineDims = getSparklineDimensions();

  const loadITCData = async () => {
    try {
      console.log('[ITC PAGE] Fetching ITC data...');
      const response = await axios.get(`${getApiUrl()}/api/inews/aggregator/ticker/itc`);
      console.log('[ITC PAGE] Response received:', response.data);
      if (response.data) {
        console.log('[ITC PAGE] Setting ITC data...');
        setItcData(response.data);
        console.log('[ITC PAGE] ITC data set successfully');
      }
    } catch (error) {
      console.error('[ITC PAGE] Error loading ITC data:', error);
    } finally {
      console.log('[ITC PAGE] Setting loading to false');
      setLoading(false);
    }
  };

  const loadHistoryData = async () => {
    try {
      const response = await axios.get(
        `${getApiUrl()}/api/inews/aggregator/vwap/history/itc?timespan=${selectedTimespan}`
      );
      if (response.data && Array.isArray(response.data.data)) {
        const points = response.data.data.map((point: any) => point.value || 0);
        setHistoryData(points);
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const timespans = [
    { label: '1H', value: '1H' },
    { label: '6H', value: '6H' },
    { label: '24H', value: '24H' },
    { label: '7D', value: '7D' },
    { label: '30D', value: '30D' },
    { label: 'ALL', value: 'ALL' }
  ];

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ fontSize: '1.125rem' }}>Loading ITC & WITC data...</div>
      </div>
    );
  }

  const itcChange = itcData?.itc?.change_24h || 0;
  const witcChange = itcData?.witc?.change_24h || 0;
  const itcIsPositive = itcChange >= 0;
  const witcIsPositive = witcChange >= 0;
  
  // Calculate arbitrage opportunity (spread between ITC and WITC)
  const itcVwap = itcData?.itc?.vwap || 0;
  const witcVwap = itcData?.witc?.vwap || 0;
  const spreadPercentage = itcVwap && witcVwap ? ((Math.abs(itcVwap - witcVwap) / Math.min(itcVwap, witcVwap)) * 100) : 0;
  const hasArbitrage = spreadPercentage > 0.5;

  return (
    <div style={{
      minHeight: '100vh',
      color: '#ffffff',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #0f1419 50%, #0a0a0a 100%)'
    }}>
      {/* Header */}
      <div style={{
        borderBottom: '1px solid rgba(0, 212, 106, 0.2)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
        background: 'rgba(10, 10, 10, 0.85)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 4px 20px rgba(0, 212, 106, 0.1)'
      }}>
        <div style={{
          maxWidth: '80rem',
          margin: '0 auto',
          padding: '1rem 1.5rem'
        }}>
          <button
            onClick={() => router.back()}
            style={{
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: '#9ca3af',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1rem',
              transition: 'all 0.3s',
              textShadow: '0 0 10px rgba(0, 212, 106, 0)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.textShadow = '0 0 10px rgba(0, 212, 106, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#9ca3af';
              e.currentTarget.style.textShadow = '0 0 10px rgba(0, 212, 106, 0)';
            }}
          >
            ← Back to Markets
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '4rem',
              height: '4rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              fontWeight: 'bold',
              background: 'linear-gradient(135deg, #00D46A 0%, #00a854 100%)',
              boxShadow: '0 0 30px rgba(0, 212, 106, 0.5), 0 0 60px rgba(0, 212, 106, 0.3), inset 0 0 20px rgba(255, 255, 255, 0.1)'
            }}>
              ITC
            </div>
            <div>
              <h1 style={{
                fontSize: '1.875rem',
                fontWeight: 'bold',
                backgroundImage: 'linear-gradient(90deg, #00D46A 0%, #00ff88 50%, #00D46A 100%)',
                backgroundSize: '200% 100%',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                animation: 'shimmer 3s infinite',
                textShadow: '0 0 20px rgba(0, 212, 106, 0.3)'
              }}>
                Interchained (ITC)
              </h1>
              <p style={{
                marginTop: '0.25rem',
                color: '#9ca3af',
                textShadow: '0 0 5px rgba(0, 212, 106, 0.2)'
              }}>Native & Wrapped Token Comparison</p>
            </div>
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: '80rem',
        margin: '0 auto',
        padding: '2rem 1.5rem'
      }}>
        {/* Educational Banner */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(0, 212, 106, 0.1) 0%, rgba(0, 160, 212, 0.1) 100%)',
          border: '2px solid rgba(0, 212, 106, 0.4)',
          borderRadius: '0.75rem',
          padding: '1.5rem',
          marginBottom: '2rem',
          boxShadow: '0 0 30px rgba(0, 212, 106, 0.2), inset 0 0 40px rgba(0, 212, 106, 0.05)'
        }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{
              fontSize: '2rem',
              flexShrink: 0
            }}>💡</div>
            <div>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: 'bold',
                color: '#00D46A',
                marginBottom: '0.5rem',
                textShadow: '0 0 15px rgba(0, 212, 106, 0.5)'
              }}>Understanding ITC vs WITC</h3>
              <p style={{
                color: '#d1d5db',
                lineHeight: '1.6',
                fontSize: '0.95rem'
              }}>
                <strong style={{ color: '#00D46A' }}>ITC (Interchained)</strong> is the native coin running on its own blockchain. 
                <strong style={{ color: '#00a0d4', marginLeft: '0.5rem' }}>WITC (Wrapped ITC)</strong> is the wrapped version that trades on BSC and other chains for cross-chain compatibility. 
                Price differences between them create arbitrage opportunities for traders.
              </p>
            </div>
          </div>
        </div>

        {/* Arbitrage Alert */}
        {hasArbitrage && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(245, 158, 11, 0.05) 100%)',
            border: '2px solid rgba(251, 191, 36, 0.4)',
            borderRadius: '0.75rem',
            padding: '1rem 1.5rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: '0 0 25px rgba(251, 191, 36, 0.2)'
          }}>
            <div style={{ fontSize: '1.5rem' }}>⚡</div>
            <div>
              <span style={{
                fontWeight: 'bold',
                color: '#fbbf24',
                textShadow: '0 0 15px rgba(251, 191, 36, 0.5)'
              }}>Arbitrage Opportunity Detected!</span>
              <span style={{ color: '#d1d5db', marginLeft: '0.75rem' }}>
                {spreadPercentage.toFixed(2)}% spread between ITC (${itcVwap.toFixed(6)}) and WITC (${witcVwap.toFixed(6)})
              </span>
            </div>
          </div>
        )}

        {/* NEW: Mobile Tab Switcher (only on mobile) */}
        {isMobile && (
          <div style={{
            display: 'flex',
            gap: '0.75rem',
            marginBottom: '1.5rem',
            background: 'rgba(0, 0, 0, 0.4)',
            borderRadius: '0.75rem',
            padding: '0.5rem',
            border: '1px solid rgba(0, 212, 106, 0.3)'
          }}>
            <button
              onClick={() => setSelectedTab('ITC')}
              style={{
                flex: 1,
                padding: '1rem',
                borderRadius: '0.5rem',
                background: selectedTab === 'ITC' 
                  ? 'linear-gradient(135deg, rgba(0, 212, 106, 0.3) 0%, rgba(0, 212, 106, 0.15) 100%)'
                  : 'transparent',
                color: selectedTab === 'ITC' ? '#00D46A' : '#9ca3af',
                fontSize: '1rem',
                fontWeight: selectedTab === 'ITC' ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.3s',
                textShadow: selectedTab === 'ITC' ? '0 0 15px rgba(0, 212, 106, 0.6)' : 'none',
                border: selectedTab === 'ITC' ? '2px solid rgba(0, 212, 106, 0.5)' : '2px solid transparent'
              }}
            >
              ITC Native
            </button>
            <button
              onClick={() => setSelectedTab('WITC')}
              style={{
                flex: 1,
                padding: '1rem',
                borderRadius: '0.5rem',
                background: selectedTab === 'WITC'
                  ? 'linear-gradient(135deg, rgba(0, 160, 212, 0.3) 0%, rgba(0, 160, 212, 0.15) 100%)'
                  : 'transparent',
                color: selectedTab === 'WITC' ? '#00a0d4' : '#9ca3af',
                fontSize: '1rem',
                fontWeight: selectedTab === 'WITC' ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.3s',
                textShadow: selectedTab === 'WITC' ? '0 0 15px rgba(0, 160, 212, 0.6)' : 'none',
                border: selectedTab === 'WITC' ? '2px solid rgba(0, 160, 212, 0.5)' : '2px solid transparent'
              }}
            >
              WITC Wrapped
            </button>
          </div>
        )}

        {/* Dual Asset Comparison - Side by Side on Desktop, Tabbed on Mobile */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : (isTablet ? '1fr' : 'repeat(2, 1fr)'),
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {/* ITC Native Card - Show on Desktop/Tablet, or mobile when ITC tab selected */}
          {(!isMobile || selectedTab === 'ITC') && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(0, 212, 106, 0.08) 0%, rgba(15, 20, 25, 0.9) 50%, rgba(0, 212, 106, 0.08) 100%)',
            border: '3px solid rgba(0, 212, 106, 0.4)',
            borderRadius: '1rem',
            padding: '2rem',
            boxShadow: '0 0 50px rgba(0, 212, 106, 0.2), 0 0 100px rgba(0, 212, 106, 0.1), inset 0 0 60px rgba(0, 212, 106, 0.05)',
            backdropFilter: 'blur(10px)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.5rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '3rem',
                  height: '3rem',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #00D46A 0%, #00a854 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 'bold',
                  boxShadow: '0 0 25px rgba(0, 212, 106, 0.6)'
                }}>
                  ITC
                </div>
                <div>
                  <h2 style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#00D46A',
                    textShadow: '0 0 20px rgba(0, 212, 106, 0.6)'
                  }}>Native ITC</h2>
                  <p style={{ fontSize: '0.75rem', color: '#9ca3af' }}>Blockchain Native</p>
                </div>
              </div>
              <div
                style={{
                  position: 'relative',
                  cursor: 'help',
                  fontSize: '1.25rem'
                }}
                onMouseEnter={() => setShowTooltip('itc')}
                onMouseLeave={() => setShowTooltip(null)}
              >
                ℹ️
                {showTooltip === 'itc' && (
                  <div style={{
                    position: 'absolute',
                    right: 0,
                    top: '2rem',
                    width: '16rem',
                    background: 'rgba(0, 0, 0, 0.95)',
                    border: '1px solid rgba(0, 212, 106, 0.5)',
                    borderRadius: '0.5rem',
                    padding: '0.75rem',
                    fontSize: '0.75rem',
                    color: '#d1d5db',
                    boxShadow: '0 0 30px rgba(0, 212, 106, 0.3)',
                    zIndex: 10
                  }}>
                    ITC runs on its own native blockchain with full node infrastructure
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{
                fontSize: '0.75rem',
                letterSpacing: '0.05em',
                color: '#00D46A',
                textShadow: '0 0 10px rgba(0, 212, 106, 0.5)',
                fontWeight: 600,
                marginBottom: '0.75rem'
              }}>VWAP</div>
              <div style={{
                fontSize: '2.5rem',
                fontWeight: 'bold',
                backgroundImage: 'linear-gradient(135deg, #00D46A 0%, #00ff88 50%, #00D46A 100%)',
                backgroundSize: '200% 100%',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                textShadow: '0 0 30px rgba(0, 212, 106, 0.3)',
                animation: 'shimmer 4s infinite',
                marginBottom: '0.5rem'
              }}>
                ${itcVwap.toFixed(6)}
              </div>
              <div style={{
                fontSize: '1rem',
                fontWeight: 'bold',
                color: itcIsPositive ? '#FFD700' : '#D4A017',
                textShadow: itcIsPositive ? '0 0 15px rgba(132, 204, 22, 0.5)' : '0 0 15px rgba(220, 38, 38, 0.5)'
              }}>
                {itcIsPositive ? '↑' : '↓'} {Math.abs(itcChange).toFixed(2)}% (24h)
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                border: '1px solid rgba(0, 212, 106, 0.2)'
              }}>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: '0.25rem' }}>24H High</div>
                <div style={{ color: '#FFD700', fontWeight: 'bold' }}>${itcData?.itc?.high_24h.toFixed(6)}</div>
              </div>
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                border: '1px solid rgba(0, 212, 106, 0.2)'
              }}>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: '0.25rem' }}>24H Low</div>
                <div style={{ color: '#D4A017', fontWeight: 'bold' }}>${itcData?.itc?.low_24h.toFixed(6)}</div>
              </div>
            </div>

            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              borderRadius: '0.5rem',
              padding: '1rem',
              border: '1px solid rgba(0, 212, 106, 0.3)',
              marginBottom: '1rem'
            }}>
              <div style={{
                fontSize: '0.75rem',
                color: '#00D46A',
                marginBottom: '0.5rem',
                fontWeight: 600
              }}>Sources: {itcData?.itc?.source_count || 0} Active</div>
              <div style={{ fontSize: '0.8rem', color: '#d1d5db' }}>
                {itcData?.itc?.sources?.join(', ')}
              </div>
            </div>

            <a
              href={itcData?.itc?.github || 'https://github.com/interchained/interchained'}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'block',
                background: 'linear-gradient(135deg, rgba(0, 212, 106, 0.2) 0%, rgba(0, 212, 106, 0.1) 100%)',
                border: '1px solid rgba(0, 212, 106, 0.4)',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                color: '#00D46A',
                textDecoration: 'none',
                fontSize: '0.9rem',
                fontWeight: 600,
                textAlign: 'center',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0, 212, 106, 0.3) 0%, rgba(0, 212, 106, 0.2) 100%)';
                e.currentTarget.style.boxShadow = '0 0 25px rgba(0, 212, 106, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0, 212, 106, 0.2) 0%, rgba(0, 212, 106, 0.1) 100%)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              📂 View Source Code on GitHub
            </a>
          </div>
          )}

          {/* WITC Wrapped Card - Show on Desktop/Tablet, or mobile when WITC tab selected */}
          {(!isMobile || selectedTab === 'WITC') && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(0, 160, 212, 0.08) 0%, rgba(15, 20, 25, 0.9) 50%, rgba(0, 160, 212, 0.08) 100%)',
            border: '3px solid rgba(0, 160, 212, 0.4)',
            borderRadius: '1rem',
            padding: '2rem',
            boxShadow: '0 0 50px rgba(0, 160, 212, 0.2), 0 0 100px rgba(0, 160, 212, 0.1), inset 0 0 60px rgba(0, 160, 212, 0.05)',
            backdropFilter: 'blur(10px)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.5rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '3rem',
                  height: '3rem',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #00a0d4 0%, #0080b3 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.15rem',
                  fontWeight: 'bold',
                  boxShadow: '0 0 25px rgba(0, 160, 212, 0.6)'
                }}>
                  WITC
                </div>
                <div>
                  <h2 style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#00a0d4',
                    textShadow: '0 0 20px rgba(0, 160, 212, 0.6)'
                  }}>Wrapped ITC</h2>
                  <p style={{ fontSize: '0.75rem', color: '#9ca3af' }}>BSC & Multi-Chain</p>
                </div>
              </div>
              <div
                style={{
                  position: 'relative',
                  cursor: 'help',
                  fontSize: '1.25rem'
                }}
                onMouseEnter={() => setShowTooltip('witc')}
                onMouseLeave={() => setShowTooltip(null)}
              >
                ℹ️
                {showTooltip === 'witc' && (
                  <div style={{
                    position: 'absolute',
                    right: 0,
                    top: '2rem',
                    width: '16rem',
                    background: 'rgba(0, 0, 0, 0.95)',
                    border: '1px solid rgba(0, 160, 212, 0.5)',
                    borderRadius: '0.5rem',
                    padding: '0.75rem',
                    fontSize: '0.75rem',
                    color: '#d1d5db',
                    boxShadow: '0 0 30px rgba(0, 160, 212, 0.3)',
                    zIndex: 10
                  }}>
                    WITC trades on BSC and other chains for cross-chain compatibility
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{
                fontSize: '0.75rem',
                letterSpacing: '0.05em',
                color: '#00a0d4',
                textShadow: '0 0 10px rgba(0, 160, 212, 0.5)',
                fontWeight: 600,
                marginBottom: '0.75rem'
              }}>VWAP</div>
              <div style={{
                fontSize: '2.5rem',
                fontWeight: 'bold',
                backgroundImage: 'linear-gradient(135deg, #00a0d4 0%, #00c8ff 50%, #00a0d4 100%)',
                backgroundSize: '200% 100%',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                textShadow: '0 0 30px rgba(0, 160, 212, 0.3)',
                animation: 'shimmer 4s infinite',
                marginBottom: '0.5rem'
              }}>
                ${witcVwap.toFixed(6)}
              </div>
              <div style={{
                fontSize: '1rem',
                fontWeight: 'bold',
                color: witcIsPositive ? '#FFD700' : '#D4A017',
                textShadow: witcIsPositive ? '0 0 15px rgba(132, 204, 22, 0.5)' : '0 0 15px rgba(220, 38, 38, 0.5)'
              }}>
                {witcIsPositive ? '↑' : '↓'} {Math.abs(witcChange).toFixed(2)}% (24h)
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                border: '1px solid rgba(0, 160, 212, 0.2)'
              }}>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: '0.25rem' }}>24H High</div>
                <div style={{ color: '#FFD700', fontWeight: 'bold' }}>${itcData?.witc?.high_24h.toFixed(6)}</div>
              </div>
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                border: '1px solid rgba(0, 160, 212, 0.2)'
              }}>
                <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: '0.25rem' }}>24H Low</div>
                <div style={{ color: '#D4A017', fontWeight: 'bold' }}>${itcData?.witc?.low_24h.toFixed(6)}</div>
              </div>
            </div>

            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              borderRadius: '0.5rem',
              padding: '1rem',
              border: '1px solid rgba(0, 160, 212, 0.3)',
              marginBottom: '1rem'
            }}>
              <div style={{
                fontSize: '0.75rem',
                color: '#00a0d4',
                marginBottom: '0.5rem',
                fontWeight: 600
              }}>Sources: {itcData?.witc?.source_count || 0} Active</div>
              <div style={{ fontSize: '0.8rem', color: '#d1d5db' }}>
                {itcData?.witc?.sources?.join(', ')}
              </div>
            </div>

            <div style={{
              background: 'rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(0, 160, 212, 0.4)',
              borderRadius: '0.5rem',
              padding: '0.75rem',
              marginBottom: '0.75rem'
            }}>
              <div style={{
                fontSize: '0.7rem',
                color: '#9ca3af',
                marginBottom: '0.5rem'
              }}>Contract Address ({itcData?.witc?.chain})</div>
              <div style={{
                fontFamily: 'monospace',
                fontSize: '0.75rem',
                color: '#00a0d4',
                wordBreak: 'break-all',
                textShadow: '0 0 10px rgba(0, 160, 212, 0.3)'
              }}>
                {itcData?.witc?.contract || '0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1'}
              </div>
            </div>

            <button
              onClick={() => {
                navigator.clipboard.writeText(itcData?.witc?.contract || '0x0EA8139E83D2cC6AE304eE808c2FDeb8eDB5DeD1');
              }}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, rgba(0, 160, 212, 0.2) 0%, rgba(0, 160, 212, 0.1) 100%)',
                border: '1px solid rgba(0, 160, 212, 0.4)',
                borderRadius: '0.5rem',
                padding: '0.75rem',
                color: '#00a0d4',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0, 160, 212, 0.3) 0%, rgba(0, 160, 212, 0.2) 100%)';
                e.currentTarget.style.boxShadow = '0 0 25px rgba(0, 160, 212, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0, 160, 212, 0.2) 0%, rgba(0, 160, 212, 0.1) 100%)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              📋 Copy Contract Address
            </button>
          </div>
          )}
        </div>

        {/* Combined Price Chart */}
        {historyData.length > 0 && (
          <div style={{
            position: 'relative',
            background: 'linear-gradient(135deg, rgba(0, 212, 106, 0.05) 0%, rgba(15, 20, 25, 0.8) 50%, rgba(0, 212, 106, 0.05) 100%)',
            border: '2px solid rgba(0, 212, 106, 0.3)',
            borderRadius: '1rem',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 0 40px rgba(0, 212, 106, 0.15)',
            backdropFilter: 'blur(10px)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                fontSize: '0.75rem',
                letterSpacing: '0.05em',
                color: '#00D46A',
                textShadow: '0 0 10px rgba(0, 212, 106, 0.5)',
                fontWeight: 600
              }}>PRICE HISTORY</div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {timespans.map((ts) => (
                  <button
                    key={ts.value}
                    onClick={() => setSelectedTimespan(ts.value)}
                    style={selectedTimespan === ts.value ? {
                      padding: '0.5rem 0.75rem',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem',
                      background: 'linear-gradient(135deg, #00D46A 0%, #00a854 100%)',
                      color: '#000000',
                      fontWeight: 700,
                      boxShadow: '0 0 15px rgba(0, 212, 106, 0.5), inset 0 0 10px rgba(255, 255, 255, 0.2)',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.3s'
                    } : {
                      padding: '0.5rem 0.75rem',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem',
                      background: 'rgba(31, 41, 55, 0.8)',
                      color: '#9ca3af',
                      border: '1px solid rgba(75, 85, 99, 0.5)',
                      cursor: 'pointer',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => {
                      if (selectedTimespan !== ts.value) {
                        e.currentTarget.style.background = 'rgba(55, 65, 81, 0.9)';
                        e.currentTarget.style.borderColor = 'rgba(0, 212, 106, 0.3)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (selectedTimespan !== ts.value) {
                        e.currentTarget.style.background = 'rgba(31, 41, 55, 0.8)';
                        e.currentTarget.style.borderColor = 'rgba(75, 85, 99, 0.5)';
                      }
                    }}
                  >
                    {ts.label}
                  </button>
                ))}
              </div>
            </div>
            <div
              ref={chartContainerRef}
              style={{
                borderRadius: '0.5rem',
                padding: '1.5rem',
                background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.6) 0%, rgba(0, 212, 106, 0.03) 100%)',
                border: '1px solid rgba(0, 212, 106, 0.2)',
                boxShadow: '0 0 30px rgba(0, 212, 106, 0.1), inset 0 0 40px rgba(0, 0, 0, 0.5)',
                maxWidth: '100%',
                overflow: 'hidden'
              }}>
              <Sparkline
                data={historyData}
                width={sparklineDims.width}
                height={sparklineDims.height}
                color="#00D46A"
              />
            </div>
            
            {/* NEW: Fullscreen toggle button */}
            <button
              onClick={() => setChartFullscreen(!chartFullscreen)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: 'rgba(0, 212, 106, 0.2)',
                border: '1px solid rgba(0, 212, 106, 0.4)',
                borderRadius: '0.5rem',
                padding: '0.5rem 1rem',
                color: '#00D46A',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.3s',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(0, 212, 106, 0.3)';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(0, 212, 106, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(0, 212, 106, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {chartFullscreen ? '↙ Minimize' : '↗ Expand'}
            </button>
          </div>
        )}

        {/* All Exchange Sources */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(0, 212, 106, 0.05) 0%, rgba(15, 20, 25, 0.8) 50%, rgba(0, 212, 106, 0.05) 100%)',
          border: '2px solid rgba(0, 212, 106, 0.3)',
          borderRadius: '1rem',
          padding: '2rem',
          boxShadow: '0 0 40px rgba(0, 212, 106, 0.15)',
          backdropFilter: 'blur(10px)'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 'bold',
            marginBottom: '1.5rem',
            backgroundImage: 'linear-gradient(90deg, #00D46A 0%, #00ff88 50%, #00D46A 100%)',
            backgroundSize: '200% 100%',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            animation: 'shimmer 4s infinite',
            textShadow: '0 0 20px rgba(0, 212, 106, 0.3)'
          }}>
            All Exchange Sources
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1rem'
          }}>
            {itcData?.sources && Object.entries(itcData.sources).map(([name, source]) => {
              const isItcSource = itcData?.itc?.sources?.includes(name) || false;
              const borderColor = isItcSource ? 'rgba(0, 212, 106, 0.5)' : 'rgba(0, 160, 212, 0.5)';
              const badgeColor = isItcSource ? '#00D46A' : '#00a0d4';
              
              return (
                <div
                  key={name}
                  style={{
                    borderRadius: '0.5rem',
                    padding: '1rem',
                    background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.4) 0%, rgba(0, 212, 106, 0.03) 100%)',
                    border: `1px solid ${borderColor}`,
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                    transition: 'all 0.3s',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = borderColor;
                    e.currentTarget.style.boxShadow = `0 0 25px ${borderColor.replace('0.5', '0.3')}`;
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.3)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start',
                    marginBottom: '0.5rem'
                  }}>
                    <div style={{
                      fontWeight: 600,
                      color: badgeColor,
                      textShadow: `0 0 10px ${badgeColor}`,
                      fontSize: '0.95rem'
                    }}>{name}</div>
                    <div style={{
                      fontSize: '0.7rem',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '0.25rem',
                      background: isItcSource ? 'rgba(0, 212, 106, 0.2)' : 'rgba(0, 160, 212, 0.2)',
                      color: badgeColor,
                      border: `1px solid ${borderColor}`,
                      fontWeight: 600
                    }}>
                      {isItcSource ? 'ITC' : 'WITC'}
                    </div>
                  </div>
                  <div style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: '#ffffff',
                    textShadow: '0 0 15px rgba(255, 255, 255, 0.3)',
                    marginBottom: '0.25rem'
                  }}>
                    ${source.price.toFixed(6)}
                  </div>
                  <div style={{
                    fontSize: '0.8rem',
                    color: '#9ca3af'
                  }}>
                    Vol: {source.volume.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      
      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </div>
  );
}
