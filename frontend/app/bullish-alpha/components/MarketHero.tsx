'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { createChart, ColorType, AreaSeries } from 'lightweight-charts';
import { ALL_COINS, COIN_CONFIG, getCoinDataKey } from '../config/coinConfig';
import { apiUrl } from '../../../lib/api';

interface MarketHeroProps {
  websocketData: any;
}

type TimeFrame = '1H' | '24H' | '7D' | '1M' | '1Y';
type Currency = 'USD' | 'USDT' | 'BTC';

interface CoinData {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume: number;
  sentiment: 'BULLISH' | 'NEUTRAL' | 'BEARISH';
  alphaScore: number;
  color: string;
}

function calculateSentiment(change24h: number): 'BULLISH' | 'NEUTRAL' | 'BEARISH' {
  if (change24h >= 2) return 'BULLISH';
  if (change24h <= -2) return 'BEARISH';
  return 'NEUTRAL';
}

function calculateAlphaScore(change24h: number, volume: number): number {
  const changeScore = Math.min(Math.abs(change24h) * 5, 30);
  const volumeScore = Math.min(Math.log10(volume + 1) * 5, 40);
  const baseScore = 30;
  return Math.min(Math.round(baseScore + changeScore + volumeScore + (change24h > 0 ? 10 : 0)), 100);
}

function mapTimeframeToAPI(timeframe: TimeFrame): string {
  switch (timeframe) {
    case '1H': return '1H';
    case '24H': return '24H';
    case '7D': return '7D';
    case '1M': return '30D';
    case '1Y': return 'ALL';
    default: return '1H';
  }
}

async function fetchHistoricalVWAP(symbol: string, timeframe: TimeFrame): Promise<{ time: number; value: number }[]> {
  try {
    const apiTimespan = mapTimeframeToAPI(timeframe);
    const response = await fetch(apiUrl(`/api/inews/aggregator/vwap/history/${symbol}?timespan=${apiTimespan}`));
    
    if (!response.ok) {
      console.error(`Failed to fetch VWAP history for ${symbol}`);
      return [];
    }
    
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching historical VWAP:', error);
    return [];
  }
}

export default function MarketHero({ websocketData }: MarketHeroProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const seriesRef = useRef<any>(null);
  
  const [selectedCoin, setSelectedCoin] = useState('BTC');
  const [timeframe, setTimeframe] = useState<TimeFrame>('1H');
  const [currency, setCurrency] = useState<Currency>('USDT');
  const [chartData, setChartData] = useState<{ time: number; value: number }[]>([]);

  // Show top 8 coins + ITC and WITC for Interchained ecosystem
  const displayCoins = ['BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'ADA', 'DOGE', 'TRX', 'ITC', 'WITC'];
  
  const coinList: CoinData[] = useMemo(() => {
    return displayCoins.map(symbol => {
      const config = COIN_CONFIG[symbol];
      const dataKey = getCoinDataKey(symbol);
      const data = websocketData[dataKey];
      
      const price = data?.vwap || 0;
      const change24h = data?.change_24h || 0;
      // Calculate USD volume: for ITC/WITC, volume_24h is in native coins so multiply by price
      // For other coins, volume_24h is already in USD
      let volume = 0;
      if (symbol === 'ITC' || symbol === 'WITC') {
        // ITC/WITC volume_24h is in native coins, convert to USD
        volume = (data?.volume_24h || 0) * price;
      } else {
        // Standard coins have USD volume directly
        volume = data?.volume_24h || (data?.total_volume && price ? data.total_volume * price : 0);
      }
      
      return {
        symbol,
        name: config.name,
        price,
        change24h,
        volume,
        sentiment: calculateSentiment(change24h),
        alphaScore: calculateAlphaScore(change24h, volume),
        color: config.color
      };
    });
  }, [websocketData]);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#888888',
      },
      grid: {
        vertLines: { color: 'rgba(212, 160, 23, 0.1)' },
        horzLines: { color: 'rgba(212, 160, 23, 0.1)' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 300,
      rightPriceScale: {
        borderColor: 'rgba(212, 160, 23, 0.3)',
      },
      timeScale: {
        borderColor: 'rgba(212, 160, 23, 0.3)',
        timeVisible: true,
      },
      crosshair: {
        vertLine: { color: '#8B5CF6', width: 1, style: 2 },
        horzLine: { color: '#8B5CF6', width: 1, style: 2 },
      },
    });

    const series = chart.addSeries(AreaSeries, {
      lineColor: '#8B5CF6',
      topColor: 'rgba(139, 92, 246, 0.4)',
      bottomColor: 'rgba(139, 92, 246, 0.0)',
      lineWidth: 2,
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  const chartInitializedRef = useRef<{ coin: string; timeframe: TimeFrame } | null>(null);
  const [isLoadingChart, setIsLoadingChart] = useState(true);

  useEffect(() => {
    if (chartInitializedRef.current?.coin === selectedCoin && 
        chartInitializedRef.current?.timeframe === timeframe) {
      return;
    }
    
    chartInitializedRef.current = { coin: selectedCoin, timeframe };
    setIsLoadingChart(true);
    
    fetchHistoricalVWAP(selectedCoin, timeframe).then(newData => {
      setChartData(newData);
      setIsLoadingChart(false);
      
      if (seriesRef.current && newData.length > 0) {
        seriesRef.current.setData(newData);
      }
    });
  }, [selectedCoin, timeframe]);

  const formatVolume = (vol: number) => {
    if (vol >= 1e12) return `$${(vol / 1e12).toFixed(1)}T`;
    if (vol >= 1e9) return `$${(vol / 1e9).toFixed(1)}B`;
    if (vol >= 1e6) return `$${(vol / 1e6).toFixed(1)}M`;
    return `$${vol.toLocaleString()}`;
  };

  const formatPrice = (price: number) => {
    if (price >= 1000) return `$${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
    if (price >= 1) return `$${price.toFixed(2)}`;
    return `$${price.toFixed(4)}`;
  };

  const getSentimentStyle = (sentiment: string) => {
    switch (sentiment) {
      case 'BULLISH':
        return { background: 'rgba(0, 255, 100, 0.2)', color: '#00FF64', border: '1px solid rgba(0, 255, 100, 0.4)' };
      case 'BEARISH':
        return { background: 'rgba(255, 50, 50, 0.2)', color: '#FF3232', border: '1px solid rgba(255, 50, 50, 0.4)' };
      default:
        return { background: 'rgba(255, 215, 0, 0.2)', color: '#FFD700', border: '1px solid rgba(255, 215, 0, 0.4)' };
    }
  };

  return (
    <div style={{
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '40px 20px'
    }}>
      {/* Chart Section */}
      <div style={{
        background: 'rgba(12, 6, 0, 0.75)',
        border: '1px solid rgba(212, 160, 23, 0.3)',
        borderRadius: '16px',
        padding: '25px',
        marginBottom: '20px',
        backdropFilter: 'blur(10px)'
      }}>
        {/* Header with controls */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          gap: '15px'
        }}>
          <div>
            <h2 style={{ 
              fontSize: '24px', 
              fontWeight: '800', 
              color: 'white',
              margin: '0 0 5px 0'
            }}>
              Live Crypto Market Index
            </h2>
            <p style={{ fontSize: '12px', color: '#888', margin: 0 }}>
              Real-time VWAP aggregation from 67+ exchanges
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {/* Currency Toggle - Commented out, USDT is default
            <div style={{
              display: 'flex',
              background: 'rgba(0, 0, 0, 0.5)',
              borderRadius: '8px',
              padding: '4px',
              border: '1px solid rgba(212, 160, 23, 0.3)'
            }}>
              {(['USD', 'USDT', 'BTC'] as Currency[]).map(c => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  style={{
                    padding: '8px 16px',
                    fontSize: '12px',
                    fontWeight: '700',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: currency === c ? '#D4A017' : 'transparent',
                    color: currency === c ? '#000' : '#888'
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
            */}
            
            {/* Timeframe Toggle */}
            <div style={{
              display: 'flex',
              background: 'rgba(0, 0, 0, 0.5)',
              borderRadius: '8px',
              padding: '4px',
              border: '1px solid rgba(212, 160, 23, 0.3)'
            }}>
              {(['1H', '24H', '7D', '1M', '1Y'] as TimeFrame[]).map(tf => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  style={{
                    padding: '8px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: timeframe === tf ? '#8B5CF6' : 'transparent',
                    color: timeframe === tf ? '#fff' : '#888'
                  }}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Chart */}
        <div 
          ref={chartContainerRef} 
          style={{ 
            width: '100%', 
            height: '300px',
            borderRadius: '8px',
            overflow: 'hidden'
          }} 
        />
      </div>

      {/* DESKTOP: Coin Rolodex Table */}
      <div className="desktop-rolodex" style={{
        background: 'rgba(12, 6, 0, 0.75)',
        border: '1px solid rgba(212, 160, 23, 0.3)',
        borderRadius: '16px',
        overflow: 'hidden',
        backdropFilter: 'blur(10px)'
      }}>
        {/* Table Header */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '60px 1fr 120px 100px 100px 100px 120px',
          gap: '10px',
          padding: '15px 20px',
          background: 'rgba(0, 0, 0, 0.5)',
          borderBottom: '1px solid rgba(212, 160, 23, 0.2)',
          fontSize: '11px',
          fontWeight: '700',
          color: '#888',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          <div>Rank</div>
          <div>Token</div>
          <div>Price</div>
          <div>24h %</div>
          <div>Volume</div>
          <div>Sentiment</div>
          <div>Alpha Score</div>
        </div>
        
        {/* Table Rows */}
        {coinList.map((coin, index) => (
          <div
            key={coin.symbol}
            onClick={() => setSelectedCoin(coin.symbol)}
            style={{
              display: 'grid',
              gridTemplateColumns: '60px 1fr 120px 100px 100px 100px 120px',
              gap: '10px',
              padding: '15px 20px',
              alignItems: 'center',
              cursor: 'pointer',
              background: selectedCoin === coin.symbol 
                ? 'rgba(212, 160, 23, 0.15)' 
                : 'transparent',
              borderBottom: '1px solid rgba(212, 160, 23, 0.1)',
              borderLeft: selectedCoin === coin.symbol 
                ? '3px solid #D4A017' 
                : '3px solid transparent',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              if (selectedCoin !== coin.symbol) {
                e.currentTarget.style.background = 'rgba(212, 160, 23, 0.08)';
              }
            }}
            onMouseLeave={(e) => {
              if (selectedCoin !== coin.symbol) {
                e.currentTarget.style.background = 'transparent';
              }
            }}
          >
            {/* Rank */}
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: index < 3 
                ? 'linear-gradient(135deg, #D4A017, #8B5CF6)' 
                : 'rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '800',
              fontSize: '12px',
              color: index < 3 ? '#000' : '#888'
            }}>
              {index + 1}
            </div>
            
            {/* Token */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img 
                src={`/coin-logos/${coin.symbol.toLowerCase()}.png`}
                alt={coin.symbol}
                style={{ width: '32px', height: '32px', borderRadius: '50%' }}
                onError={(e) => { 
                  e.currentTarget.style.display = 'none'; 
                }}
              />
              <div>
                <div style={{ fontWeight: '700', color: 'white', fontSize: '14px' }}>
                  {coin.name}
                </div>
                <div style={{ fontSize: '11px', color: '#666' }}>
                  {coin.symbol}/USDT
                </div>
              </div>
            </div>
            
            {/* Price */}
            <div style={{ fontWeight: '700', color: 'white', fontSize: '14px' }}>
              {coin.price > 0 ? formatPrice(coin.price) : '---'}
            </div>
            
            {/* 24h Change */}
            <div style={{ 
              fontWeight: '700', 
              fontSize: '13px',
              color: coin.change24h >= 0 ? '#00FF64' : '#FF3232'
            }}>
              {coin.change24h >= 0 ? '▲' : '▼'} {Math.abs(coin.change24h).toFixed(2)}%
            </div>
            
            {/* Volume */}
            <div style={{ fontSize: '13px', color: '#aaa' }}>
              {formatVolume(coin.volume)}
            </div>
            
            {/* Sentiment */}
            <div style={{
              padding: '4px 10px',
              borderRadius: '12px',
              fontSize: '10px',
              fontWeight: '800',
              textAlign: 'center',
              ...getSentimentStyle(coin.sentiment)
            }}>
              {coin.sentiment}
            </div>
            
            {/* Alpha Score */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                flex: 1,
                height: '6px',
                background: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '3px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${coin.alphaScore}%`,
                  height: '100%',
                  background: coin.alphaScore >= 60 
                    ? 'linear-gradient(90deg, #D4A017, #8B5CF6)' 
                    : 'rgba(212, 160, 23, 0.5)',
                  borderRadius: '3px'
                }} />
              </div>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#FFD700', minWidth: '35px' }}>
                {coin.alphaScore.toFixed(0)}
              </span>
            </div>
          </div>
        ))}
        
        {/* View All Button */}
        <Link href="/bullish-alpha/markets" style={{
          display: 'block',
          padding: '15px',
          textAlign: 'center',
          background: 'rgba(212, 160, 23, 0.1)',
          color: '#FFD700',
          fontWeight: '700',
          fontSize: '13px',
          textDecoration: 'none',
          borderTop: '1px solid rgba(212, 160, 23, 0.2)'
        }}>
          View All Markets →
        </Link>
      </div>

      {/* MOBILE: Coin Rolodex Cards */}
      <div className="mobile-rolodex" style={{
        background: 'rgba(12, 6, 0, 0.75)',
        border: '1px solid rgba(212, 160, 23, 0.3)',
        borderRadius: '16px',
        overflow: 'hidden',
        backdropFilter: 'blur(10px)'
      }}>
        {/* Mobile Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '12px 16px',
          background: 'rgba(0, 0, 0, 0.5)',
          borderBottom: '1px solid rgba(212, 160, 23, 0.2)',
          fontSize: '10px',
          fontWeight: '700',
          color: '#888',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}>
          <span>Rank / Token</span>
          <span>Price / 24h</span>
        </div>
        
        {/* Mobile Rows */}
        {coinList.map((coin, index) => (
          <div
            key={coin.symbol}
            onClick={() => setSelectedCoin(coin.symbol)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px',
              cursor: 'pointer',
              background: selectedCoin === coin.symbol 
                ? 'rgba(212, 160, 23, 0.15)' 
                : 'transparent',
              borderBottom: '1px solid rgba(212, 160, 23, 0.1)',
              borderLeft: selectedCoin === coin.symbol 
                ? '3px solid #D4A017' 
                : '3px solid transparent',
            }}
          >
            {/* Left: Rank + Token */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: index < 3 
                  ? 'linear-gradient(135deg, #D4A017, #8B5CF6)' 
                  : 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontSize: '11px',
                color: index < 3 ? '#000' : '#888',
                flexShrink: 0
              }}>
                {index + 1}
              </div>
              <img 
                src={`/coin-logos/${coin.symbol.toLowerCase()}.png`}
                alt={coin.symbol}
                style={{ width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0 }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
              <div>
                <div style={{ fontWeight: '700', color: 'white', fontSize: '14px' }}>
                  {coin.symbol}
                </div>
                <div style={{ fontSize: '10px', color: '#666' }}>
                  {coin.name}
                </div>
              </div>
            </div>
            
            {/* Right: Price + Change */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: '700', color: 'white', fontSize: '15px' }}>
                {coin.price > 0 ? formatPrice(coin.price) : '---'}
              </div>
              <div style={{ 
                fontSize: '12px',
                fontWeight: '700',
                color: coin.change24h >= 0 ? '#00FF64' : '#FF3232'
              }}>
                {coin.change24h >= 0 ? '▲' : '▼'} {Math.abs(coin.change24h).toFixed(2)}%
              </div>
            </div>
          </div>
        ))}
        
        {/* View All Button */}
        <Link href="/bullish-alpha/markets" style={{
          display: 'block',
          padding: '14px',
          textAlign: 'center',
          background: 'rgba(212, 160, 23, 0.1)',
          color: '#FFD700',
          fontWeight: '700',
          fontSize: '13px',
          textDecoration: 'none',
          borderTop: '1px solid rgba(212, 160, 23, 0.2)'
        }}>
          View All Markets →
        </Link>
      </div>

      {/* CSS for Desktop/Mobile Toggle */}
      <style>{`
        .desktop-rolodex { display: block; }
        .mobile-rolodex { display: none; }
        @media (max-width: 768px) {
          .desktop-rolodex { display: none !important; }
          .mobile-rolodex { display: block !important; }
        }
      `}</style>
    </div>
  );
}
