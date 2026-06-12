'use client';

import { useMemo, useRef, useEffect } from 'react';

interface OrderBookLevel {
  price: number;
  amount: number;
  exchange?: string;
  total?: number;
}

interface OrderBookProps {
  asks: OrderBookLevel[] | [number, number][];
  bids: OrderBookLevel[] | [number, number][];
  spread?: number;
  exchangesCount?: number;
  theme?: 'dark' | 'light';
}

export default function OrderBook({ 
  asks, 
  bids, 
  spread, 
  exchangesCount,
  theme = 'dark' 
}: OrderBookProps) {
  
  const asksScrollRef = useRef<HTMLDivElement>(null);
  
  const { maxVolume, displayAsks, displayBids } = useMemo(() => {
    if (!asks?.length || !bids?.length) {
      return { maxVolume: 1, displayAsks: [], displayBids: [] };
    }

    const normalizeLevel = (level: any): OrderBookLevel => {
      if (Array.isArray(level)) {
        return { price: level[0], amount: level[1] };
      }
      return level;
    };

    const topAsks = asks.slice(0, 100).map(normalizeLevel);
    const topBids = bids.slice(0, 100).map(normalizeLevel);
    
    const max = Math.max(
      ...topAsks.map(a => a.amount),
      ...topBids.map(b => b.amount),
      0.0001
    );

    return {
      maxVolume: max > 0 ? max : 0.0001,
      displayAsks: topAsks.reverse(),
      displayBids: topBids,
    };
  }, [asks, bids]);

  useEffect(() => {
    if (displayAsks.length > 0 && asksScrollRef.current) {
      asksScrollRef.current.scrollTop = asksScrollRef.current.scrollHeight;
    }
  }, [displayAsks.length]);

  if (!asks?.length || !bids?.length) {
    return (
      <div style={{
        padding: 40,
        textAlign: 'center',
        color: theme === 'dark' ? '#666666' : '#999999',
        fontSize: 14,
        fontWeight: 600,
        background: theme === 'dark' ? '#1a1a1a' : '#f5f5f5',
      }}>
        No order book data available
      </div>
    );
  }

  const formatPrice = (price: number) => {
    if (typeof price !== 'number' || isNaN(price)) return '---';
    
    const absPrice = Math.abs(price);
    
    if (absPrice >= 1) {
      return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } else if (absPrice >= 0.01) {
      return price.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 6 });
    } else if (absPrice >= 0.0001) {
      return price.toFixed(6);
    } else {
      return price.toFixed(8);
    }
  };
  
  const formatSpread = (spread: number) => {
    if (typeof spread !== 'number' || isNaN(spread)) return '---';
    
    const absSpread = Math.abs(spread);
    
    if (absSpread >= 1) {
      return absSpread.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } else if (absSpread >= 0.01) {
      return absSpread.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 6 });
    } else if (absSpread >= 0.0001) {
      return absSpread.toFixed(6);
    } else {
      return absSpread.toFixed(8);
    }
  };
  
  const formatVolume = (volume: number) => {
    if (typeof volume !== 'number' || isNaN(volume)) return '---';
    
    const absVolume = Math.abs(volume);
    
    if (absVolume >= 1e12) {
      return (volume / 1e12).toFixed(2) + 'T';
    } else if (absVolume >= 1e9) {
      return (volume / 1e9).toFixed(2) + 'B';
    } else if (absVolume >= 1e6) {
      return (volume / 1e6).toFixed(2) + 'M';
    } else if (absVolume >= 1e3) {
      return (volume / 1e3).toFixed(2) + 'k';
    } else if (absVolume >= 1) {
      return volume.toFixed(2);
    } else if (absVolume >= 0.01) {
      return volume.toFixed(3);
    } else {
      return volume.toFixed(4);
    }
  };
  
  const formatTotal = (price: number, volume: number) => {
    if (typeof price !== 'number' || isNaN(price) || typeof volume !== 'number' || isNaN(volume)) return '---';
    
    const total = price * volume;
    const absTotal = Math.abs(total);
    
    if (absTotal >= 1e12) {
      return '$' + (total / 1e12).toFixed(2) + 'T';
    } else if (absTotal >= 1e9) {
      return '$' + (total / 1e9).toFixed(2) + 'B';
    } else if (absTotal >= 1e6) {
      return '$' + (total / 1e6).toFixed(2) + 'M';
    } else if (absTotal >= 1e3) {
      return '$' + (total / 1e3).toFixed(2) + 'k';
    } else {
      return '$' + total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
  };
  const getExchangeUrl = (exchange: string) => {
    // Link to internal exchange page instead of external URL
    const slug = exchange.toLowerCase().replace(/\s+/g, '-').replace(/\./g, '');
    return `/news/exchange/${slug}`;
  };

  const renderOrderRow = (level: OrderBookLevel, i: number, type: 'bid' | 'ask') => {
    const volumePercent = maxVolume > 0 ? Math.min((level.amount / maxVolume) * 100, 100) : 0;
    const color = type === 'bid' ? '#84cc16' : '#dc2626';
    const bgColor = type === 'bid' ? 'rgba(132, 204, 22, 0.1)' : 'rgba(220, 38, 38, 0.1)';

    return (
      <div
        key={`${type}-${i}`}
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr 1fr 1.5fr',
          padding: '6px 15px',
          fontSize: 12,
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            height: '100%',
            width: `${volumePercent}%`,
            background: bgColor,
            pointerEvents: 'none',
          }}
        />
        <div style={{ color, fontWeight: 700, position: 'relative', zIndex: 1 }}>
          ${formatPrice(level.price)}
        </div>
        <div style={{ textAlign: 'right', color: theme === 'dark' ? '#cccccc' : '#666666', position: 'relative', zIndex: 1 }}>
          {formatVolume(level.amount)}
        </div>
        <div style={{ textAlign: 'right', color: theme === 'dark' ? '#999999' : '#999999', position: 'relative', zIndex: 1 }}>
          {formatTotal(level.price, level.amount)}
        </div>
        <div style={{ textAlign: 'right', position: 'relative', zIndex: 1 }}>
          {level.exchange && (
            <a
              href={getExchangeUrl(level.exchange)}
              style={{
                display: 'inline-block',
                padding: '3px 8px',
                borderRadius: 4,
                background: type === 'bid' ? 'linear-gradient(135deg, #84cc16 0%, #65a30d 100%)' : 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
                color: type === 'bid' ? '#000' : '#fff',
                fontSize: 9,
                fontWeight: 900,
                letterSpacing: '0.5px',
                boxShadow: type === 'bid' ? '0 2px 6px rgba(132, 204, 22, 0.4)' : '0 2px 6px rgba(220, 38, 38, 0.4)',
                textTransform: 'uppercase',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = type === 'bid' ? '0 4px 12px rgba(132, 204, 22, 0.6)' : '0 4px 12px rgba(220, 38, 38, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = type === 'bid' ? '0 2px 6px rgba(132, 204, 22, 0.4)' : '0 2px 6px rgba(220, 38, 38, 0.4)';
              }}
            >
              {level.exchange}
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <style>{`
        .orderbook-scroll::-webkit-scrollbar {
          width: 8px;
        }
        .orderbook-scroll::-webkit-scrollbar-track {
          background: #0a0a0a;
          border-left: 1px solid #333;
        }
        .orderbook-scroll::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #84cc16 0%, #65a30d 100%);
          border-radius: 4px;
        }
        .orderbook-scroll::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, #a3e635 0%, #84cc16 100%);
        }
        .orderbook-responsive {
          display: flex;
          flex-direction: column;
        }
      `}</style>
      
      <div style={{
        background: theme === 'dark' ? '#1a1a1a' : '#ffffff',
        border: `1px solid ${theme === 'dark' ? '#333333' : '#e0e0e0'}`,
        fontFamily: 'monospace',
      }}>
        {/* Header */}
        <div style={{
          padding: '12px 15px',
          borderBottom: `1px solid ${theme === 'dark' ? '#2a2a2a' : '#e5e5e5'}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{
            fontSize: 11,
            color: theme === 'dark' ? '#999999' : '#666666',
            fontWeight: 700,
            letterSpacing: '0.5px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}>
            ORDER BOOK • {exchangesCount || 0} EXCHANGES
          </div>
          {spread !== undefined && (
            <div style={{
              fontSize: 11,
              color: theme === 'dark' ? '#fef08a' : '#f59e0b',
              fontWeight: 700,
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}>
              SPREAD: ${formatSpread(spread)}
            </div>
          )}
        </div>

        {/* Column Headers */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr 1fr 1.5fr',
          padding: '10px 15px',
          background: theme === 'dark' ? '#0a0a0a' : '#f9f9f9',
          borderBottom: `1px solid ${theme === 'dark' ? '#2a2a2a' : '#e5e5e5'}`,
          fontSize: 10,
          color: theme === 'dark' ? '#666666' : '#999999',
          fontWeight: 700,
          letterSpacing: '0.5px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          <div>PRICE (USDT)</div>
          <div style={{ textAlign: 'right' }}>AMOUNT</div>
          <div style={{ textAlign: 'right' }}>TOTAL ($)</div>
          <div style={{ textAlign: 'right' }}>EXCHANGE</div>
        </div>

        {/* Asks (Sell Orders) */}
        <div ref={asksScrollRef} className="orderbook-scroll" style={{ maxHeight: 400, overflowY: 'auto', overflowX: 'hidden' }}>
          {displayAsks.map((level, i) => renderOrderRow(level, i, 'ask'))}
        </div>

        {/* Spread Divider */}
        <div style={{
          padding: '15px',
          background: theme === 'dark' ? '#0a0a0a' : '#f9f9f9',
          borderTop: `2px solid ${theme === 'dark' ? '#333333' : '#cccccc'}`,
          borderBottom: `2px solid ${theme === 'dark' ? '#333333' : '#cccccc'}`,
          textAlign: 'center',
          fontSize: 13,
          fontWeight: 900,
          color: theme === 'dark' ? '#fef08a' : '#f59e0b',
          letterSpacing: '1px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          ⚡ ${formatSpread(spread || 0)} SPREAD
        </div>

        {/* Bids (Buy Orders) */}
        <div className="orderbook-scroll" style={{ maxHeight: 400, overflowY: 'auto', overflowX: 'hidden' }}>
          {displayBids.map((level, i) => renderOrderRow(level, i, 'bid'))}
        </div>

      </div>
    </>
  );
}
