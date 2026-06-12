'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNewsWebSocket } from './useNewsWebSocket';



export default function NewsLanding() {
  const [loading, setLoading] = useState(true);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  
  // WebSocket real-time data (PRIMARY)
  const {
    connected: wsConnected,
    btcData: wsBtcData,
    ethData: wsEthData,
    bnbData: wsBnbData,
    orderbook: wsOrderbook,
    arbitrage: wsArbitrage,
    lastUpdate: wsLastUpdate,
    reconnect
  } = useNewsWebSocket();
  
  // Fallback HTTP data (for initial load or if WebSocket fails)
  const [httpBtcData, setHttpBtcData] = useState<any>(null);
  const [httpEthData, setHttpEthData] = useState<any>(null);
  const [httpBnbData, setHttpBnbData] = useState<any>(null);
  const [httpOrderbook, setHttpOrderbook] = useState<any>(null);
  const [httpArbitrage, setHttpArbitrage] = useState<any>(null);
  const [httpLastUpdate, setHttpLastUpdate] = useState<string>('');

  // Use WebSocket data if available, fallback to HTTP
  const btcData = wsBtcData || httpBtcData;
  const ethData = wsEthData || httpEthData;
  const bnbData = wsBnbData || httpBnbData;
  const orderbook = wsOrderbook || httpOrderbook;
  const arbitrage = wsArbitrage || httpArbitrage;
  const lastUpdate = wsLastUpdate || httpLastUpdate;

  // Fetch initial data via HTTP (instant from cache!)
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    
    try {
      const [btc, eth, bnb, book, arb] = await Promise.all([
        axios.get(`${getApiUrl()}/api/news/ticker/btc`),
        axios.get(`${getApiUrl()}/api/news/ticker/eth`),
        axios.get(`${getApiUrl()}/api/news/ticker/bnb`),
        axios.get(`${getApiUrl()}/api/news/orderbook/btc?limit=10`),
        axios.get(`${getApiUrl()}/api/news/arbitrage`)
      ]);

      setHttpBtcData(btc.data.data);
      setHttpEthData(eth.data.data);
      setHttpBnbData(bnb.data.data);
      setHttpOrderbook(book.data.data);
      setHttpArbitrage(arb.data.data);
      setHttpLastUpdate(new Date().toLocaleTimeString());
      setInitialLoadComplete(true);
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    if (!price) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  };

  const formatNumber = (num: number) => {
    if (!num) return '0';
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 2
    }).format(num);
  };

  const formatLargeNumber = (num: number) => {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toFixed(2);
  };

  // Loading skeleton component
  const Skeleton = ({ width = '100%', height = '20px' }: { width?: string, height?: string }) => (
    <div style={{
      width,
      height,
      background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      borderRadius: '8px'
    }} />
  );

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 1; box-shadow: 0 0 20px rgba(16,185,129,0.3); }
          50% { opacity: 0.8; box-shadow: 0 0 40px rgba(16,185,129,0.5); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.5s ease-out forwards;
        }
      `}</style>
      
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0f0f23 100%)',
        color: '#ffffff',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        
        {/* Live Ticker Banner */}
        <div style={{
          background: 'linear-gradient(90deg, rgba(16,185,129,0.1) 0%, rgba(59,130,246,0.1) 50%, rgba(16,185,129,0.1) 100%)',
          borderBottom: '1px solid rgba(16,185,129,0.3)',
          padding: '12px 20px',
          display: 'flex',
          gap: '40px',
          overflowX: 'auto',
          backdropFilter: 'blur(10px)',
          position: 'sticky',
          top: 0,
          zIndex: 100
        }}>
          {loading ? (
            <>
              <Skeleton width="200px" height="24px" />
              <Skeleton width="200px" height="24px" />
              <Skeleton width="200px" height="24px" />
            </>
          ) : (
            [
              { name: 'BTC', data: btcData, color: '#f7931a' },
              { name: 'ETH', data: ethData, color: '#627eea' },
              { name: 'BNB', data: bnbData, color: '#f3ba2f' }
            ].map(coin => (
              <div key={coin.name} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                minWidth: '200px'
              }}>
                <div style={{
                  fontSize: '18px',
                  fontWeight: 'bold',
                  color: coin.color,
                  textShadow: `0 0 20px ${coin.color}`
                }}>
                  {coin.name}
                </div>
                <div style={{ fontSize: '20px', fontWeight: '600' }}>
                  {coin.data?.vwap ? formatPrice(coin.data.vwap) : '...'}
                </div>
                <div style={{
                  fontSize: '13px',
                  color: '#10b981',
                  fontWeight: '600',
                  padding: '2px 8px',
                  background: 'rgba(16,185,129,0.2)',
                  borderRadius: '12px'
                }}>
                  {coin.data?.exchanges_count || 0} exchanges
                </div>
              </div>
            ))
          )}
          
          {!loading && lastUpdate && (
            <div style={{
              marginLeft: 'auto',
              fontSize: '12px',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                animation: 'pulse-glow 2s infinite'
              }} />
              Last update: {lastUpdate}
            </div>
          )}
        </div>

        <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 20px' }}>
          
          {/* Hero Section */}
          <div style={{ textAlign: 'center', marginBottom: '60px' }} className="animate-slide-up">
            <h1 style={{
              fontSize: '72px',
              fontWeight: '900',
              background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 50%, #10b981 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '20px',
              letterSpacing: '-2px'
            }}>
              iNEWS
            </h1>
            <p style={{
              fontSize: '24px',
              color: '#94a3b8',
              maxWidth: '800px',
              margin: '0 auto 20px',
              lineHeight: '1.6'
            }}>
              Real-time crypto intelligence from <span style={{ color: '#10b981', fontWeight: '700' }}>67 exchanges</span>
              <br />
              Combined order books • Volume-weighted analytics • Arbitrage detection
            </p>
            
            {loading && (
              <div style={{
                fontSize: '14px',
                color: '#10b981',
                marginTop: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}>
                <div style={{
                  width: '20px',
                  height: '20px',
                  border: '3px solid rgba(16,185,129,0.3)',
                  borderTop: '3px solid #10b981',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }} />
                Aggregating data from 67 exchanges...
              </div>
            )}
            
            <div style={{
              display: 'flex',
              gap: '20px',
              justifyContent: 'center',
              flexWrap: 'wrap',
              marginTop: '30px'
            }}>
              {['Live VWAP', 'Combined Books', 'Arbitrage', '67 Exchanges'].map((feature) => (
                <div key={feature} style={{
                  padding: '10px 24px',
                  background: 'rgba(16,185,129,0.1)',
                  border: '1px solid rgba(16,185,129,0.3)',
                  borderRadius: '100px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#10b981'
                }}>
                  {feature}
                </div>
              ))}
            </div>
          </div>

          {/* Main Grid - Coin Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
            gap: '30px',
            marginBottom: '40px'
          }}>
            
            {/* BTC Card */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(16,185,129,0.05) 0%, rgba(16,185,129,0.15) 100%)',
              border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: '20px',
              padding: '30px',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 8px 32px rgba(16,185,129,0.1)',
              transition: 'transform 0.3s ease, box-shadow 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 12px 48px rgba(16,185,129,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 8px 32px rgba(16,185,129,0.1)';
            }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f7931a' }}>
                  BTC/USDT
                </div>
                {loading ? (
                  <Skeleton width="120px" height="28px" />
                ) : (
                  <div style={{
                    padding: '6px 16px',
                    background: 'rgba(16,185,129,0.2)',
                    borderRadius: '100px',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#10b981'
                  }}>
                    {btcData?.exchanges_count || 0} EXCHANGES
                  </div>
                )}
              </div>
              
              <div style={{ marginBottom: '30px' }}>
                {loading ? (
                  <>
                    <Skeleton width="200px" height="48px" />
                    <div style={{ marginTop: '8px' }}>
                      <Skeleton width="180px" height="14px" />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '48px', fontWeight: '700', color: '#10b981', marginBottom: '8px' }}>
                      {btcData?.vwap ? formatPrice(btcData.vwap) : '$0.00'}
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8' }}>
                      TRUE VWAP • VOLUME WEIGHTED
                    </div>
                  </>
                )}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px'
              }}>
                {loading ? (
                  <>
                    {[1,2,3,4].map(i => (
                      <div key={i}>
                        <Skeleton width="60px" height="12px" />
                        <div style={{ marginTop: '4px' }}>
                          <Skeleton width="100px" height="18px" />
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MEDIAN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{btcData?.median_price ? formatPrice(btcData.median_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MEAN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{btcData?.mean_price ? formatPrice(btcData.mean_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MIN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: '#ef4444' }}>{btcData?.min_price ? formatPrice(btcData.min_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MAX</div>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: '#10b981' }}>{btcData?.max_price ? formatPrice(btcData.max_price) : '$0.00'}</div>
                    </div>
                  </>
                )}
              </div>

              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: 'rgba(0,0,0,0.3)',
                borderRadius: '12px'
              }}>
                {loading ? (
                  <>
                    <Skeleton width="60px" height="12px" />
                    <div style={{ marginTop: '8px' }}>
                      <Skeleton width="140px" height="24px" />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>24H VOLUME</div>
                    <div style={{ fontSize: '24px', fontWeight: '700' }}>
                      {btcData?.total_volume ? formatLargeNumber(btcData.total_volume) : '0'} BTC
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
                      ${btcData?.total_quote_volume ? formatLargeNumber(btcData.total_quote_volume) : '0'}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* ETH Card - Same structure with blue theme */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(59,130,246,0.05) 0%, rgba(59,130,246,0.15) 100%)',
              border: '1px solid rgba(59,130,246,0.2)',
              borderRadius: '20px',
              padding: '30px',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 8px 32px rgba(59,130,246,0.1)',
              transition: 'transform 0.3s ease, box-shadow 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 12px 48px rgba(59,130,246,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 8px 32px rgba(59,130,246,0.1)';
            }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#627eea' }}>
                  ETH/USDT
                </div>
                {loading ? (
                  <Skeleton width="120px" height="28px" />
                ) : (
                  <div style={{
                    padding: '6px 16px',
                    background: 'rgba(59,130,246,0.2)',
                    borderRadius: '100px',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#3b82f6'
                  }}>
                    {ethData?.exchanges_count || 0} EXCHANGES
                  </div>
                )}
              </div>
              
              <div style={{ marginBottom: '30px' }}>
                {loading ? (
                  <>
                    <Skeleton width="200px" height="48px" />
                    <div style={{ marginTop: '8px' }}>
                      <Skeleton width="180px" height="14px" />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '48px', fontWeight: '700', color: '#3b82f6', marginBottom: '8px' }}>
                      {ethData?.vwap ? formatPrice(ethData.vwap) : '$0.00'}
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8' }}>
                      TRUE VWAP • VOLUME WEIGHTED
                    </div>
                  </>
                )}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px'
              }}>
                {loading ? (
                  <>
                    {[1,2,3,4].map(i => (
                      <div key={i}>
                        <Skeleton width="60px" height="12px" />
                        <div style={{ marginTop: '4px' }}>
                          <Skeleton width="100px" height="18px" />
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MEDIAN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{ethData?.median_price ? formatPrice(ethData.median_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MEAN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{ethData?.mean_price ? formatPrice(ethData.mean_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MIN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: '#ef4444' }}>{ethData?.min_price ? formatPrice(ethData.min_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MAX</div>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: '#3b82f6' }}>{ethData?.max_price ? formatPrice(ethData.max_price) : '$0.00'}</div>
                    </div>
                  </>
                )}
              </div>

              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: 'rgba(0,0,0,0.3)',
                borderRadius: '12px'
              }}>
                {loading ? (
                  <>
                    <Skeleton width="60px" height="12px" />
                    <div style={{ marginTop: '8px' }}>
                      <Skeleton width="140px" height="24px" />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>24H VOLUME</div>
                    <div style={{ fontSize: '24px', fontWeight: '700' }}>
                      {ethData?.total_volume ? formatLargeNumber(ethData.total_volume) : '0'} ETH
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
                      ${ethData?.total_quote_volume ? formatLargeNumber(ethData.total_quote_volume) : '0'}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* BNB Card - Same structure with yellow theme */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(243,186,47,0.05) 0%, rgba(243,186,47,0.15) 100%)',
              border: '1px solid rgba(243,186,47,0.2)',
              borderRadius: '20px',
              padding: '30px',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 8px 32px rgba(243,186,47,0.1)',
              transition: 'transform 0.3s ease, box-shadow 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 12px 48px rgba(243,186,47,0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 8px 32px rgba(243,186,47,0.1)';
            }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f3ba2f' }}>
                  BNB/USDT
                </div>
                {loading ? (
                  <Skeleton width="120px" height="28px" />
                ) : (
                  <div style={{
                    padding: '6px 16px',
                    background: 'rgba(243,186,47,0.2)',
                    borderRadius: '100px',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#f3ba2f'
                  }}>
                    {bnbData?.exchanges_count || 0} EXCHANGES
                  </div>
                )}
              </div>
              
              <div style={{ marginBottom: '30px' }}>
                {loading ? (
                  <>
                    <Skeleton width="200px" height="48px" />
                    <div style={{ marginTop: '8px' }}>
                      <Skeleton width="180px" height="14px" />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '48px', fontWeight: '700', color: '#f3ba2f', marginBottom: '8px' }}>
                      {bnbData?.vwap ? formatPrice(bnbData.vwap) : '$0.00'}
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8' }}>
                      TRUE VWAP • VOLUME WEIGHTED
                    </div>
                  </>
                )}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px'
              }}>
                {loading ? (
                  <>
                    {[1,2,3,4].map(i => (
                      <div key={i}>
                        <Skeleton width="60px" height="12px" />
                        <div style={{ marginTop: '4px' }}>
                          <Skeleton width="100px" height="18px" />
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MEDIAN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{bnbData?.median_price ? formatPrice(bnbData.median_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MEAN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{bnbData?.mean_price ? formatPrice(bnbData.mean_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MIN</div>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: '#ef4444' }}>{bnbData?.min_price ? formatPrice(bnbData.min_price) : '$0.00'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>MAX</div>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: '#f3ba2f' }}>{bnbData?.max_price ? formatPrice(bnbData.max_price) : '$0.00'}</div>
                    </div>
                  </>
                )}
              </div>

              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: 'rgba(0,0,0,0.3)',
                borderRadius: '12px'
              }}>
                {loading ? (
                  <>
                    <Skeleton width="60px" height="12px" />
                    <div style={{ marginTop: '8px' }}>
                      <Skeleton width="140px" height="24px" />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>24H VOLUME</div>
                    <div style={{ fontSize: '24px', fontWeight: '700' }}>
                      {bnbData?.total_volume ? formatLargeNumber(bnbData.total_volume) : '0'} BNB
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
                      ${bnbData?.total_quote_volume ? formatLargeNumber(bnbData.total_quote_volume) : '0'}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Combined Order Book - LEGENDARY */}
          {!loading && orderbook && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(16,185,129,0.05) 0%, rgba(59,130,246,0.05) 100%)',
              border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: '20px',
              padding: '40px',
              marginBottom: '40px',
              backdropFilter: 'blur(10px)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <h2 style={{
                  fontSize: '42px',
                  fontWeight: '900',
                  background: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  marginBottom: '12px'
                }}>
                  LEGENDARY COMBINED ORDER BOOK
                </h2>
                <p style={{ fontSize: '16px', color: '#94a3b8' }}>
                  Aggregated from {orderbook.exchanges_count} exchanges • Real market depth
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                {/* Bids */}
                <div>
                  <div style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: '#10b981',
                    marginBottom: '20px',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span>BIDS</span>
                    <span style={{ fontSize: '14px', color: '#64748b' }}>
                      {orderbook.total_bid_volume ? formatNumber(orderbook.total_bid_volume) : '0'} BTC
                    </span>
                  </div>
                  {orderbook.bids_top_10?.slice(0, 10).map((bid: any, i: number) => (
                    <div key={i} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: `linear-gradient(90deg, rgba(16,185,129,${0.15 - i * 0.015}) 0%, transparent 100%)`,
                      borderLeft: '3px solid #10b981',
                      marginBottom: '8px',
                      borderRadius: '8px'
                    }}>
                      <span style={{ fontWeight: '600', color: '#10b981' }}>{formatPrice(bid.price)}</span>
                      <span style={{ color: '#94a3b8' }}>{bid.amount.toFixed(4)}</span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>{bid.exchange}</span>
                    </div>
                  ))}
                </div>

                {/* Asks */}
                <div>
                  <div style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    color: '#ef4444',
                    marginBottom: '20px',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span>ASKS</span>
                    <span style={{ fontSize: '14px', color: '#64748b' }}>
                      {orderbook.total_ask_volume ? formatNumber(orderbook.total_ask_volume) : '0'} BTC
                    </span>
                  </div>
                  {orderbook.asks_top_10?.slice(0, 10).map((ask: any, i: number) => (
                    <div key={i} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: `linear-gradient(90deg, rgba(239,68,68,${0.15 - i * 0.015}) 0%, transparent 100%)`,
                      borderLeft: '3px solid #ef4444',
                      marginBottom: '8px',
                      borderRadius: '8px'
                    }}>
                      <span style={{ fontWeight: '600', color: '#ef4444' }}>{formatPrice(ask.price)}</span>
                      <span style={{ color: '#94a3b8' }}>{ask.amount.toFixed(4)}</span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>{ask.exchange}</span>
                    </div>
                  ))}
                </div>
              </div>

              {orderbook.spread !== null && (
                <div style={{
                  marginTop: '30px',
                  padding: '20px',
                  background: 'rgba(0,0,0,0.3)',
                  borderRadius: '12px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '8px' }}>
                    GLOBAL SPREAD
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: '700', color: '#10b981' }}>
                    ${orderbook.spread.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '16px', color: '#94a3b8', marginTop: '8px' }}>
                    Mid Price: {formatPrice(orderbook.mid_price)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Arbitrage Opportunities */}
          {!loading && arbitrage && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(239,68,68,0.05) 0%, rgba(251,191,36,0.05) 100%)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: '20px',
              padding: '40px',
              backdropFilter: 'blur(10px)'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <h2 style={{
                  fontSize: '42px',
                  fontWeight: '900',
                  background: 'linear-gradient(135deg, #ef4444 0%, #fbbf24 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  marginBottom: '12px'
                }}>
                  ARBITRAGE OPPORTUNITIES
                </h2>
                <p style={{ fontSize: '16px', color: '#94a3b8' }}>
                  Live profit opportunities across all exchanges
                </p>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '20px'
              }}>
                {arbitrage.BTC?.slice(0, 3).map((opp: any, i: number) => (
                  <div key={i} style={{
                    padding: '24px',
                    background: 'rgba(239,68,68,0.1)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    borderRadius: '16px',
                    transition: 'transform 0.3s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <div style={{
                      fontSize: '32px',
                      fontWeight: '700',
                      color: '#fbbf24',
                      marginBottom: '16px'
                    }}>
                      +{opp.profit_pct.toFixed(2)}%
                    </div>
                    <div style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '12px' }}>
                      <div>Buy: <span style={{ color: '#10b981', fontWeight: '600' }}>{opp.buy_exchange}</span> @ {formatPrice(opp.buy_price)}</div>
                      <div style={{ marginTop: '8px' }}>Sell: <span style={{ color: '#ef4444', fontWeight: '600' }}>{opp.sell_exchange}</span> @ {formatPrice(opp.sell_price)}</div>
                    </div>
                    <div style={{
                      marginTop: '16px',
                      padding: '12px',
                      background: 'rgba(0,0,0,0.3)',
                      borderRadius: '8px',
                      fontSize: '18px',
                      fontWeight: '700',
                      color: '#fbbf24'
                    }}>
                      Profit: ${opp.profit_usd.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
