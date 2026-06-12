'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useNewsWebSocket } from '../useNewsWebSocket';
import axios from 'axios';



interface ArbitrageOpp {
  buy_exchange: string;
  sell_exchange: string;
  profit_percent: number;
  buy_price: number;
  sell_price: number;
  coin: string;
}

export default function NewsDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState<'overview' | 'oracle' | 'blog'>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { btcData, ethData, bnbData, connected } = useNewsWebSocket();
  const [arbitrageOpps, setArbitrageOpps] = useState<ArbitrageOpp[]>([]);
  const [orderBooks, setOrderBooks] = useState<any>({});

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('inews_token');
    const userData = localStorage.getItem('inews_user');
    
    if (!token || !userData) {
      router.push('/news/auth/login');
      return;
    }

    try {
      setUser(JSON.parse(userData));
    } catch (error) {
      router.push('/news/auth/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchArbitrageData();
    fetchOrderBooks();
    const interval = setInterval(() => {
      fetchArbitrageData();
      fetchOrderBooks();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchArbitrageData = async () => {
    try {
      const [btcRes, ethRes, bnbRes] = await Promise.all([
        axios.get(`${getApiUrl()}/api/inews/aggregator/arbitrage/BTC`),
        axios.get(`${getApiUrl()}/api/inews/aggregator/arbitrage/ETH`),
        axios.get(`${getApiUrl()}/api/inews/aggregator/arbitrage/BNB`)
      ]);

      const allOpps: ArbitrageOpp[] = [
        ...(btcRes.data.opportunities || []).slice(0, 3).map((o: any) => ({ ...o, coin: 'BTC' })),
        ...(ethRes.data.opportunities || []).slice(0, 3).map((o: any) => ({ ...o, coin: 'ETH' })),
        ...(bnbRes.data.opportunities || []).slice(0, 2).map((o: any) => ({ ...o, coin: 'BNB' }))
      ];

      setArbitrageOpps(allOpps.sort((a, b) => b.profit_percent - a.profit_percent).slice(0, 8));
    } catch (error) {
      console.error('Failed to fetch arbitrage');
    }
  };

  const fetchOrderBooks = async () => {
    try {
      const [btcOB, ethOB, bnbOB] = await Promise.all([
        axios.get(`${getApiUrl()}/api/inews/aggregator/orderbook/BTC`),
        axios.get(`${getApiUrl()}/api/inews/aggregator/orderbook/ETH`),
        axios.get(`${getApiUrl()}/api/inews/aggregator/orderbook/BNB`)
      ]);

      setOrderBooks({
        BTC: btcOB.data,
        ETH: ethOB.data,
        BNB: bnbOB.data
      });
    } catch (error) {
      console.error('Failed to fetch order books');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('inews_token');
    localStorage.removeItem('inews_user');
    router.push('/news/auth/login');
  };

  const formatTime = () => {
    return currentTime.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit',
      hour12: false 
    });
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'white', fontSize: '18px', fontWeight: '700' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: '#D4A017',
        borderBottom: '3px solid #8B5CF6'
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '8px 15px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Mobile Menu Button */}
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                background: 'white',
                border: 'none',
                color: '#D4A017',
                fontSize: '20px',
                cursor: 'pointer',
                padding: '4px 8px',
                fontWeight: '900'
              }}
            >
              ☰
            </button>
            <div style={{ 
              background: 'white',
              color: '#D4A017',
              padding: '4px 10px',
              fontWeight: '900',
              fontSize: '10px',
              letterSpacing: '1.5px',
              animation: 'pulse 2s infinite'
            }}>
              USER DASHBOARD
            </div>
            <div className="desktop-only" style={{ fontWeight: '700', fontSize: '15px' }}>
              Welcome, <span style={{ color: '#8B5CF6' }}>{user?.username}</span>
            </div>
          </div>
          <div style={{ fontWeight: '700', fontSize: '13px', letterSpacing: '0.5px' }}>
            {formatTime()} UTC
          </div>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 47px)' }}>
        
        {/* SIDEBAR - Mobile Overlay / Desktop Fixed */}
        <div
          className={sidebarOpen ? 'sidebar-mobile-open' : ''}
          style={{ 
            width: '280px',
            background: '#0a0a0a',
            borderRight: '1px solid #222222',
            position: 'relative'
          }}
        >
          {/* Mobile Close Button */}
          <button
            className="mobile-close-btn"
            onClick={() => setSidebarOpen(false)}
            style={{
              position: 'absolute',
              top: '15px',
              right: '15px',
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '28px',
              cursor: 'pointer',
              zIndex: 10
            }}
          >
            ×
          </button>

          {/* Logo */}
          <div style={{ padding: '30px 25px', borderBottom: '1px solid #222222' }}>
            <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
              <div style={{ fontSize: '32px', fontWeight: '900', letterSpacing: '-2px', color: 'white' }}>
                i<span style={{ color: '#D4A017' }}>NEWS</span>
              </div>
              <div style={{ fontSize: '10px', color: '#666666', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '5px', fontWeight: '600' }}>
                User Dashboard
              </div>
            </Link>
          </div>

          {/* Nav Items */}
          <nav style={{ padding: '20px 0' }}>
            <button
              onClick={() => { setActiveTab('overview'); setSidebarOpen(false); }}
              style={{
                width: '100%',
                padding: '15px 25px',
                background: activeTab === 'overview' ? '#1a1a1a' : 'transparent',
                border: 'none',
                borderLeft: activeTab === 'overview' ? '4px solid #D4A017' : '4px solid transparent',
                color: activeTab === 'overview' ? 'white' : '#999999',
                fontSize: '13px',
                fontWeight: '800',
                textAlign: 'left',
                cursor: 'pointer',
                letterSpacing: '0.5px'
              }}
            >
              📊 OVERVIEW
            </button>

            <button
              onClick={() => { setActiveTab('oracle'); setSidebarOpen(false); }}
              style={{
                width: '100%',
                padding: '15px 25px',
                background: activeTab === 'oracle' ? '#1a1a1a' : 'transparent',
                border: 'none',
                borderLeft: activeTab === 'oracle' ? '4px solid #3b82f6' : '4px solid transparent',
                color: activeTab === 'oracle' ? 'white' : '#999999',
                fontSize: '13px',
                fontWeight: '800',
                textAlign: 'left',
                cursor: 'pointer',
                letterSpacing: '0.5px',
                marginTop: '5px'
              }}
            >
              🤖 ORACLE AI
            </button>

            <button
              onClick={() => { setActiveTab('blog'); setSidebarOpen(false); }}
              style={{
                width: '100%',
                padding: '15px 25px',
                background: activeTab === 'blog' ? '#1a1a1a' : 'transparent',
                border: 'none',
                borderLeft: activeTab === 'blog' ? '4px solid #FFD700' : '4px solid transparent',
                color: activeTab === 'blog' ? 'white' : '#999999',
                fontSize: '13px',
                fontWeight: '800',
                textAlign: 'left',
                cursor: 'pointer',
                letterSpacing: '0.5px',
                marginTop: '5px'
              }}
            >
              📝 MY BLOG
            </button>

            <div style={{ height: '1px', background: '#222222', margin: '20px 0' }}></div>

            <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: '15px 25px',
                color: '#999999',
                fontSize: '13px',
                fontWeight: '800',
                letterSpacing: '0.5px'
              }}>
                📰 BACK TO NEWS
              </div>
            </Link>

            <Link href="/bullish-alpha/btc" style={{ textDecoration: 'none' }}>
              <div style={{
                padding: '15px 25px',
                color: '#999999',
                fontSize: '13px',
                fontWeight: '800',
                letterSpacing: '0.5px'
              }}>
                ₿ BITCOIN
              </div>
            </Link>

            {user?.role === 'admin' && (
              <Link href="/bullish-alpha/admin" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '15px 25px',
                  color: '#D4A017',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px'
                }}>
                  👑 ADMIN PANEL
                </div>
              </Link>
            )}
          </nav>

          {/* User Profile */}
          <div style={{ 
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            borderTop: '1px solid #222222',
            padding: '20px 25px',
            background: '#0a0a0a'
          }}>
            <div style={{ 
              background: '#1a1a1a',
              borderRadius: '8px',
              padding: '15px',
              marginBottom: '15px',
              border: user?.role === 'admin' ? '1px solid #D4A017' : '1px solid #333333'
            }}>
              <div style={{ fontSize: '11px', color: '#999999', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                Account
              </div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: 'white', marginBottom: '8px' }}>
                {user?.username}
              </div>
              <div style={{ 
                display: 'inline-block',
                fontSize: '10px', 
                background: user?.role === 'admin' ? '#D4A017' : '#FFD700',
                color: user?.role === 'admin' ? 'white' : 'black',
                padding: '4px 10px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                {user?.role === 'admin' ? '👑 ADMIN' : '✓ USER'}
              </div>
            </div>

            <button
              onClick={handleLogout}
              style={{
                width: '100%',
                padding: '12px',
                background: 'transparent',
                border: '2px solid #D4A017',
                color: '#D4A017',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
                letterSpacing: '0.5px'
              }}
            >
              SIGN OUT
            </button>
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="main-content" style={{ flex: 1, padding: '40px', overflowY: 'auto', paddingBottom: '100px' }}>
          
          {activeTab === 'overview' && (
            <div>
              <div style={{ marginBottom: '35px' }}>
                <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
                  Command Center
                </h1>
                <p style={{ color: '#999999', fontSize: '15px', fontWeight: '600' }}>
                  Your personal market intelligence dashboard
                </p>
              </div>

              {/* PREMIUM FEATURES */}
              
              {/* Combined Order Books */}
              <div style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '20px', letterSpacing: '-0.5px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  📖 Combined Order Books
                  <div style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12px'
                  }}>
                    <div style={{ 
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: connected ? '#FFD700' : '#D4A017',
                      animation: connected ? 'pulse 2s infinite' : 'none'
                    }}></div>
                    <span style={{ fontSize: '11px', fontWeight: '700', color: connected ? '#FFD700' : '#D4A017', letterSpacing: '0.5px' }}>
                      {connected ? 'LIVE' : 'CONNECTING'}
                    </span>
                  </div>
                </h2>
                <div className="order-books-grid" style={{ display: 'grid', gap: '20px' }}>
                  {['BTC', 'ETH', 'BNB'].map((coin) => {
                    const data = coin === 'BTC' ? btcData : coin === 'ETH' ? ethData : bnbData;
                    const orderBook = orderBooks[coin];
                    const color = coin === 'BTC' ? '#f7931a' : coin === 'ETH' ? '#627eea' : '#f3ba2f';
                    
                    return (
                      <div key={coin} style={{
                        background: '#1a1a1a',
                        border: '1px solid #333333',
                        borderTop: `3px solid ${color}`
                      }}>
                        <div style={{ padding: '20px', borderBottom: '1px solid #222222' }}>
                          <div style={{ fontSize: '11px', color: '#999999', marginBottom: '8px', fontWeight: '800', letterSpacing: '1px' }}>
                            {coin}/USDT
                          </div>
                          <div style={{ fontSize: '28px', fontWeight: '900', color: 'white', marginBottom: '5px' }}>
                            {data ? `$${data.vwap.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '---'}
                          </div>
                          <div style={{ fontSize: '11px', color: '#666666', fontWeight: '600' }}>
                            {data?.exchanges_count || 0} exchanges
                          </div>
                        </div>
                        <div style={{ padding: '15px 20px' }}>
                          <div style={{ marginBottom: '15px' }}>
                            <div style={{ fontSize: '10px', color: '#FFD700', marginBottom: '5px', fontWeight: '800', letterSpacing: '0.5px' }}>
                              BEST BID
                            </div>
                            <div style={{ fontSize: '20px', fontWeight: '900', color: '#FFD700' }}>
                              {orderBook?.best_bid?.price ? `$${orderBook.best_bid.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '---'}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '10px', color: '#D4A017', marginBottom: '5px', fontWeight: '800', letterSpacing: '0.5px' }}>
                              BEST ASK
                            </div>
                            <div style={{ fontSize: '20px', fontWeight: '900', color: '#D4A017' }}>
                              {orderBook?.best_ask?.price ? `$${orderBook.best_ask.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '---'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Arbitrage Opportunities */}
              <div style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '20px', letterSpacing: '-0.5px' }}>
                  🎯 Top Arbitrage Opportunities
                </h2>
                <div style={{
                  background: '#1a1a1a',
                  border: '1px solid #333333'
                }}>
                  {arbitrageOpps.length === 0 && (
                    <div style={{ padding: '40px', textAlign: 'center', color: '#666666' }}>
                      Loading arbitrage opportunities...
                    </div>
                  )}
                  {arbitrageOpps.map((opp, i) => {
                    const coinColor = opp.coin === 'BTC' ? '#f7931a' : opp.coin === 'ETH' ? '#627eea' : '#f3ba2f';
                    return (
                      <div
                        key={i}
                        className="arbitrage-row"
                        style={{
                          padding: '18px 25px',
                          borderBottom: i < arbitrageOpps.length - 1 ? '1px solid #222222' : 'none',
                          display: 'grid',
                          gap: '20px',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{ 
                          fontSize: '16px', 
                          fontWeight: '900', 
                          color: coinColor,
                          background: `${coinColor}15`,
                          padding: '8px 12px',
                          textAlign: 'center',
                          borderLeft: `3px solid ${coinColor}`
                        }}>
                          {opp.coin}
                        </div>

                        <div>
                          <div style={{ fontSize: '10px', color: '#666666', marginBottom: '4px', fontWeight: '700', letterSpacing: '0.5px' }}>
                            BUY ON
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: '800', color: '#FFD700' }}>
                            {opp.buy_exchange}
                          </div>
                          <div style={{ fontSize: '11px', color: '#999999', fontWeight: '600' }}>
                            ${opp.buy_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: '10px', color: '#666666', marginBottom: '4px', fontWeight: '700', letterSpacing: '0.5px' }}>
                            SELL ON
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: '800', color: '#D4A017' }}>
                            {opp.sell_exchange}
                          </div>
                          <div style={{ fontSize: '11px', color: '#999999', fontWeight: '600' }}>
                            ${opp.sell_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '22px', fontWeight: '900', color: '#8B5CF6' }}>
                            +{opp.profit_percent.toFixed(2)}%
                          </div>
                          <div style={{ fontSize: '9px', color: '#666666', fontWeight: '700', letterSpacing: '0.5px' }}>
                            PROFIT
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Actions */}
              <div style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '20px', letterSpacing: '-0.5px' }}>
                  Quick Actions
                </h2>
                <div className="quick-actions-grid" style={{ display: 'grid', gap: '20px' }}>
                  <button
                    onClick={() => setActiveTab('oracle')}
                    style={{
                      background: 'linear-gradient(135deg, #1a1a3e, #000000)',
                      border: '1px solid #3b82f6',
                      borderTop: '3px solid #3b82f6',
                      padding: '30px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      color: 'white'
                    }}
                  >
                    <div style={{ fontSize: '36px', marginBottom: '15px' }}>🤖</div>
                    <div style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', letterSpacing: '-0.3px' }}>
                      Ask Oracle AI
                    </div>
                    <div style={{ fontSize: '13px', color: '#999999', lineHeight: '1.5', fontWeight: '600' }}>
                      Get real-time market analysis and trading insights powered by AI
                    </div>
                  </button>

                  <Link href="/bullish-alpha/oracle" style={{ textDecoration: 'none' }}>
                    <button
                      style={{
                        width: '100%',
                        background: '#1a1a1a',
                        border: '1px solid #333333',
                        borderTop: '3px solid #FFD700',
                        padding: '30px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: 'white'
                      }}
                    >
                      <div style={{ fontSize: '36px', marginBottom: '15px' }}>💬</div>
                      <div style={{ fontSize: '18px', fontWeight: '800', marginBottom: '10px', letterSpacing: '-0.3px' }}>
                        Full Oracle Chat
                      </div>
                      <div style={{ fontSize: '13px', color: '#999999', lineHeight: '1.5', fontWeight: '600' }}>
                        Access the full Oracle AI chat interface with conversation history
                      </div>
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'oracle' && (
            <div>
              <div style={{ marginBottom: '35px' }}>
                <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
                  Oracle AI
                </h1>
                <p style={{ color: '#999999', fontSize: '15px', fontWeight: '600' }}>
                  Real-time market intelligence assistant
                </p>
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #1a1a3e, #000000)',
                border: '1px solid #3b82f6',
                borderTop: '3px solid #3b82f6',
                padding: '60px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '72px', marginBottom: '25px' }}>🤖</div>
                <div style={{ fontSize: '28px', fontWeight: '900', marginBottom: '20px', letterSpacing: '-0.5px' }}>
                  Access Full Oracle AI Chat
                </div>
                <div style={{ fontSize: '15px', color: '#999999', marginBottom: '30px', maxWidth: '600px', margin: '0 auto 30px', fontWeight: '600', lineHeight: '1.6' }}>
                  Your AI-powered market intelligence assistant with real-time access to pricing data, order books, and arbitrage opportunities across 67+ global exchanges
                </div>
                <Link href="/bullish-alpha/oracle" style={{ textDecoration: 'none' }}>
                  <button style={{
                    padding: '18px 40px',
                    background: '#3b82f6',
                    border: 'none',
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: '900',
                    letterSpacing: '0.5px',
                    cursor: 'pointer'
                  }}>
                    OPEN ORACLE CHAT →
                  </button>
                </Link>
              </div>
            </div>
          )}

          {activeTab === 'blog' && (
            <div>
              <div style={{ marginBottom: '35px' }}>
                <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
                  My Blog Posts
                </h1>
                <p style={{ color: '#999999', fontSize: '15px', fontWeight: '600' }}>
                  Create and manage your content
                </p>
              </div>

              <div className="blog-actions-grid" style={{ display: 'grid', gap: '20px', marginBottom: '30px' }}>
                <Link href="/bullish-alpha/blog/create" style={{ textDecoration: 'none' }}>
                  <div style={{
                    background: '#1a1a1a',
                    border: '1px solid #333333',
                    borderTop: '3px solid #FFD700',
                    padding: '30px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    color: 'white'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '15px' }}>✏️</div>
                    <div style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                      Create New Post
                    </div>
                  </div>
                </Link>

                <Link href="/bullish-alpha/blog/browse" style={{ textDecoration: 'none' }}>
                  <div style={{
                    background: '#1a1a1a',
                    border: '1px solid #333333',
                    borderTop: '3px solid #3b82f6',
                    padding: '30px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    color: 'white'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '15px' }}>📚</div>
                    <div style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                      Browse All Posts
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* MOBILE & RESPONSIVE CSS */}
      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }

        /* Desktop Grid Layouts */
        .order-books-grid {
          grid-template-columns: repeat(3, 1fr);
        }

        .arbitrage-row {
          grid-template-columns: 80px 1fr 1fr 120px;
        }

        .quick-actions-grid {
          grid-template-columns: repeat(2, 1fr);
        }

        .blog-actions-grid {
          grid-template-columns: repeat(2, 1fr);
        }

        /* Desktop Styles */
        .mobile-menu-btn, .mobile-close-btn {
          display: none !important;
        }

        /* Mobile Responsive Styles */
        @media (max-width: 968px) {
          /* Show mobile menu button */
          .mobile-menu-btn {
            display: block !important;
          }

          /* Desktop only elements */
          .desktop-only {
            display: none !important;
          }

          /* Sidebar - Hidden by default on mobile */
          .sidebar-mobile-open ~ .main-content {
            display: none;
          }

          [style*="width: '280px'"] {
            position: fixed;
            top: 0;
            left: -280px;
            height: 100vh;
            z-index: 150;
            transition: left 0.3s ease;
          }

          .sidebar-mobile-open {
            left: 0 !important;
          }

          .mobile-close-btn {
            display: block !important;
          }

          /* Main content full width on mobile */
          .main-content {
            padding: 20px 15px !important;
          }

          /* Mobile Grid Overrides */
          .order-books-grid {
            grid-template-columns: 1fr !important;
          }

          .arbitrage-row {
            grid-template-columns: 60px 1fr 100px !important;
            gap: 12px !important;
            padding: 15px !important;
          }

          .arbitrage-row > div:nth-child(3) {
            display: none !important;
          }

          .quick-actions-grid {
            grid-template-columns: 1fr !important;
          }

          .blog-actions-grid {
            grid-template-columns: 1fr !important;
          }

          /* Mobile font size adjustments */
          h1[style*="fontSize: '36px'"] {
            font-size: 28px !important;
          }

          h2[style*="fontSize: '24px'"] {
            font-size: 20px !important;
          }
        }

        @media (max-width: 480px) {
          /* Extra small devices */
          h1[style*="fontSize: '36px'"], h1[style*="fontSize: '28px'"] {
            font-size: 24px !important;
          }

          h2[style*="fontSize: '24px'"], h2[style*="fontSize: '20px'"] {
            font-size: 18px !important;
          }

          [style*="fontSize: '18px'"] {
            font-size: 16px !important;
          }

          [style*="padding: '30px'"] {
            padding: 20px !important;
          }

          [style*="padding: '20px'"] {
            padding: 15px !important;
          }
        }
      `}</style>
    </div>
  );
}
