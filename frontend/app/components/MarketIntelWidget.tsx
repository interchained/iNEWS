'use client';

import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { apiUrl } from '@/lib/api';

interface MarketData {
  exchange: string;
  pair: string;
  last_price: number;
  vwap: number;
  volume_24h: number;
  best_bid: number;
  best_ask: number;
  spread_pct: number;
}

interface VWAPData {
  dextrade: MarketData | null;
  exbitron: MarketData | null;
  gamex: MarketData | null;
  vindax: MarketData | null;
  pancake: MarketData | null;
  indoex: MarketData | null;
  bitstorage: MarketData | null;
}

export default function MarketIntelWidget() {
  const [data, setData] = useState<VWAPData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVWAPData();
    const interval = setInterval(fetchVWAPData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchVWAPData = async () => {
    try {
      const response = await fetch(apiUrl('/api/market/vwap'));
      const json = await response.json();
      setData(json);
      setLoading(false);
    } catch (error) {
      console.error('Market Intel fetch error:', error);
      setLoading(false);
    }
  };

  const shimmerStyle = {
    background: 'linear-gradient(90deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 100%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.5s infinite',
    borderRadius: '4px',
    height: '16px',
    width: '100%',
  };

  const markets = [
    { 
      key: 'dextrade' as const, 
      name: 'Dex-Trade', 
      color: '#10B981',
      tradeUrl: 'https://dex-trade.com/spot/trading/ITCUSDT'
    },
    { 
      key: 'exbitron' as const, 
      name: 'Exbitron', 
      color: '#3B82F6',
      tradeUrl: 'https://app.exbitron.com/exchange/?market=WITC-USDT'
    },
    { 
      key: 'gamex' as const, 
      name: 'GameX', 
      color: '#F59E0B',
      tradeUrl: 'http://app.gamexchange.org/ITC-USDX'
    },
    { 
      key: 'vindax' as const, 
      name: 'Vindax', 
      color: '#EF4444',
      tradeUrl: 'https://vindax.com/exchange?symbol=witc_USDT'
    },
    { 
      key: 'pancake' as const, 
      name: 'PancakeSwap', 
      color: '#8B5CF6',
      tradeUrl: 'https://pancakeswap.finance/swap?outputCurrency=0x0Ea8139E83D2cC6AE304EE808c2FdeB8eDb5DED1'
    },
    { 
      key: 'indoex' as const, 
      name: 'Indoex', 
      color: '#EC4899',
      tradeUrl: 'https://indoex.io/trade/WITC_USDT'
    },
    { 
      key: 'bitgoget' as const, 
      name: 'BitGoGet', 
      color: '#14B8A6',
      tradeUrl: 'https://bitgoget.com/spot/WITCUSDT'
    },
    { 
      key: 'bitstorage' as const, 
      name: 'Bitstorage', 
      color: '#06B6D4',
      tradeUrl: 'https://bitstorage.finance/spot/trading/ITCUSDT?interface=classic'
    },
  ];

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
      <div
        style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(12px)',
          borderRadius: '20px',
          padding: '1rem',
          border: '1px solid rgba(250, 204, 21, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.75rem',
          }}
        >
          <Activity className="w-4 h-4" style={{ color: '#FACC15' }} strokeWidth={2.5} />
          <h3
            style={{
              fontSize: '14px',
              fontWeight: '700',
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              letterSpacing: '-0.02em',
            }}
          >
            Market Intel
          </h3>
        </div>

        {/* Table */}
        <div
          style={{
            background: 'rgba(0, 0, 0, 0.3)',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          {/* Table Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1fr 1fr 1fr',
              gap: '0.5rem',
              padding: '0.5rem',
              background: 'rgba(250, 204, 21, 0.1)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          >
            <div
              style={{
                fontSize: '9px',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Exchange
            </div>
            <div
              style={{
                fontSize: '9px',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                textAlign: 'right',
              }}
            >
              VWAP
            </div>
            <div
              style={{
                fontSize: '9px',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                textAlign: 'right',
              }}
            >
              BID
            </div>
            <div
              style={{
                fontSize: '9px',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                textAlign: 'right',
              }}
            >
              ASK
            </div>
            {/* SPREAD COLUMN - Commented out for later
            <div
              style={{
                fontSize: '9px',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.7)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                textAlign: 'right',
              }}
            >
              Spread
            </div>
            */}
          </div>

          {/* Table Rows */}
          {markets.map((market, index) => {
            const marketData = data?.[market.key];
            const isLast = index === markets.length - 1;

            return (
              <div
                key={market.key}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1fr 1fr',
                  gap: '0.5rem',
                  padding: '0.5rem',
                  borderBottom: isLast ? 'none' : '1px solid rgba(255, 255, 255, 0.05)',
                  transition: 'background 0.2s ease',
                }}
              >
                {/* Exchange Name */}
                <a
                  href={market.tradeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    textDecoration: 'none',
                    cursor: 'pointer',
                    transition: 'opacity 0.2s ease',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                >
                  <div
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: market.color,
                      boxShadow: `0 0 8px ${market.color}`,
                    }}
                  />
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      color: 'white',
                    }}
                  >
                    {market.name}
                  </span>
                </a>

                {/* VWAP */}
                <div style={{ textAlign: 'right' }}>
                  {loading || !marketData || marketData.vwap === 0 ? (
                    <div style={{ ...shimmerStyle, height: '14px', width: '60px', marginLeft: 'auto' }} />
                  ) : (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#3B82F6',
                      }}
                    >
                      ${marketData.vwap.toFixed(6)}
                    </span>
                  )}
                </div>

                {/* BID */}
                <div style={{ textAlign: 'right' }}>
                  {loading || !marketData || marketData.vwap === 0 ? (
                    <div style={{ ...shimmerStyle, height: '14px', width: '60px', marginLeft: 'auto' }} />
                  ) : marketData.best_bid > 0 ? (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#10B981',
                      }}
                    >
                      ${marketData.best_bid.toFixed(6)}
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: 'rgba(255, 255, 255, 0.3)',
                      }}
                    >
                      —
                    </span>
                  )}
                </div>

                {/* ASK */}
                <div style={{ textAlign: 'right' }}>
                  {loading || !marketData || marketData.vwap === 0 ? (
                    <div style={{ ...shimmerStyle, height: '14px', width: '60px', marginLeft: 'auto' }} />
                  ) : marketData.best_ask > 0 ? (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#EF4444',
                      }}
                    >
                      ${marketData.best_ask.toFixed(6)}
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: 'rgba(255, 255, 255, 0.3)',
                      }}
                    >
                      —
                    </span>
                  )}
                </div>

                {/* SPREAD COLUMN - Commented out for later
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: '0.25rem',
                  }}
                >
                  {loading || !marketData || marketData.vwap === 0 ? (
                    <div style={{ ...shimmerStyle, height: '14px', width: '45px' }} />
                  ) : marketData.spread_pct > 0 ? (
                    <>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '700',
                          color: marketData.spread_pct < 5 ? '#10B981' : '#EF4444',
                        }}
                      >
                        {marketData.spread_pct.toFixed(2)}%
                      </span>
                    </>
                  ) : (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: 'rgba(255, 255, 255, 0.4)',
                      }}
                    >
                      —
                    </span>
                  )}
                </div>
                */}
              </div>
            );
          })}
        </div>

        {/* Footer Note */}
        <div
          style={{
            marginTop: '0.5rem',
            fontSize: '8px',
            color: 'rgba(255, 255, 255, 0.5)',
            textAlign: 'center',
          }}
        >
          Updates every 30s
        </div>
      </div>
    </>
  );
}
