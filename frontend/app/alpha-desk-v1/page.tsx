'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useNewsWebSocket } from './useNewsWebSocket';
import LiveNewsFeed from './components/LiveNewsFeed';
import CookieConsent from './components/CookieConsent';
import WelcomeModal from '../components/iNEWS/WelcomeModal';
import SponsorsWidget from '../components/iNEWS/SponsorsWidget';
import { ALL_COINS, COIN_CONFIG, getCoinDataKey } from './config/coinConfig';
import INewsLogo from './components/INewsLogo';
import DataMatrixBackground from './components/DataMatrixBackground';
import { getApiUrl } from '@/lib/api';

interface TopStory {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  views: number;
  likes: number;
  comment_count: number;
  featured_image: string;
  category: string;
  author: {
    username: string;
    display_name: string;
    role: string;
  };
}

export default function AlphaDeskHomePage() {
  const websocketData = useNewsWebSocket();
  const { btc_usdt, eth_usdt, bnb_usdt, connected } = websocketData;
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [topStory, setTopStory] = useState<TopStory | null>(null);
  const [featuredPosts, setFeaturedPosts] = useState<TopStory[]>([]);
  const [animatedStats, setAnimatedStats] = useState({ exchanges: 0, coins: 0, volume: 0 });

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    
    let frame = 0;
    const animateStats = () => {
      frame++;
      const progress = Math.min(frame / 60, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedStats({
        exchanges: Math.floor(67 * eased),
        coins: Math.floor(50 * eased),
        volume: Math.floor(2.4 * eased * 100) / 100
      });
      if (frame < 60) requestAnimationFrame(animateStats);
    };
    requestAnimationFrame(animateStats);
    
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchTopStory = async () => {
      try {
        const response = await fetch(`${getApiUrl()}/api/inews/profiles/feed/trending?limit=1`);
        const data = await response.json();
        if (data.posts && data.posts.length > 0) {
          setTopStory(data.posts[0]);
        }
      } catch (error) {
        console.error('Failed to fetch top story:', error);
      }
    };
    fetchTopStory();
    const interval = setInterval(fetchTopStory, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchFeaturedPosts = async () => {
      try {
        const response = await fetch(`${getApiUrl()}/api/inews/profiles/feed/featured?limit=6`);
        const data = await response.json();
        if (data.posts) {
          setFeaturedPosts(data.posts);
        }
      } catch (error) {
        console.error('Failed to fetch featured posts:', error);
      }
    };
    fetchFeaturedPosts();
    const interval = setInterval(fetchFeaturedPosts, 120000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = () => {
    return currentTime.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit',
      hour12: false 
    });
  };

  const formatDate = () => {
    return currentTime.toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0A1628', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif', position: 'relative' }}>
      
      <DataMatrixBackground />
      
      {/* TOP TERMINAL STATUS BAR */}
      <div style={{ 
        background: 'linear-gradient(90deg, rgba(0, 212, 255, 0.15) 0%, rgba(124, 58, 237, 0.15) 50%, rgba(0, 212, 255, 0.15) 100%)',
        borderBottom: '1px solid rgba(0, 212, 255, 0.3)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(20px)'
      }}>
        <div className="alpha-terminal-bar" style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '10px 30px',
          maxWidth: '1800px',
          margin: '0 auto',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <div className="alpha-terminal-info" style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ 
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: connected ? '#00FF88' : '#FF4444',
                boxShadow: connected ? '0 0 10px #00FF88' : '0 0 10px #FF4444',
                animation: 'pulse 2s infinite'
              }}></div>
              <div style={{ 
                background: 'linear-gradient(135deg, #00D4FF, #7C3AED)',
                padding: '4px 12px',
                fontWeight: '900',
                fontSize: '10px',
                letterSpacing: '2px',
                borderRadius: '2px',
                color: '#000'
              }}>
                LIVE TERMINAL
              </div>
            </div>
            <div className="alpha-btc-info" style={{ fontWeight: '600', fontSize: '13px', color: '#00D4FF', fontFamily: 'monospace' }}>
              BTC: {btc_usdt ? `$${btc_usdt.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : '...'} | 67 EXCHANGES
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontWeight: '600', fontSize: '11px', color: '#888', fontFamily: 'monospace' }} suppressHydrationWarning>
              {isMounted ? formatDate() : '---'}
            </span>
            <span style={{ 
              fontWeight: '700', 
              fontSize: '14px', 
              color: '#00D4FF',
              fontFamily: 'monospace',
              textShadow: '0 0 10px rgba(0, 212, 255, 0.5)'
            }} suppressHydrationWarning>
              {isMounted ? formatTime() : '00:00:00'}
            </span>
          </div>
        </div>
      </div>

      {/* MAIN NAVIGATION BAR */}
      <div style={{ 
        background: 'rgba(10, 22, 40, 0.9)',
        borderBottom: '1px solid rgba(0, 212, 255, 0.2)',
        backdropFilter: 'blur(20px)',
        position: 'relative',
        zIndex: 50
      }}>
        <div className="alpha-nav-bar" style={{ 
          maxWidth: '1800px',
          margin: '0 auto',
          padding: '0 30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '70px'
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <INewsLogo size="large" />
          </div>

          {/* Nav Links (Desktop) */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
            <Link href="/alpha-desk" style={{ 
              color: '#00D4FF',
              fontWeight: '800',
              fontSize: '12px',
              textDecoration: 'none',
              borderBottom: '2px solid #00D4FF',
              paddingBottom: '4px',
              letterSpacing: '1px',
              textShadow: '0 0 10px rgba(0, 212, 255, 0.5)'
            }}>
              TERMINAL
            </Link>
            <Link href="/alpha-desk/markets" style={{ 
              color: '#C9B896',
              fontWeight: '700',
              fontSize: '12px',
              textDecoration: 'none',
              letterSpacing: '1px',
              transition: 'color 0.3s'
            }}>
              MARKETS
            </Link>
            <Link href="/alpha-desk/exchanges" style={{ 
              color: '#C9B896',
              fontWeight: '700',
              fontSize: '12px',
              textDecoration: 'none',
              letterSpacing: '1px'
            }}>
              EXCHANGES
            </Link>
            
            {/* Search */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                style={{
                  background: 'rgba(0, 212, 255, 0.1)',
                  border: '1px solid rgba(0, 212, 255, 0.3)',
                  color: 'white',
                  padding: '10px 15px',
                  fontSize: '12px',
                  borderRadius: '6px',
                  width: '200px',
                  outline: 'none',
                  fontWeight: '500',
                  fontFamily: 'monospace'
                }}
              />
              
              {searchFocused && searchQuery.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '8px',
                  background: 'rgba(10, 22, 40, 0.98)',
                  border: '1px solid rgba(0, 212, 255, 0.3)',
                  borderRadius: '8px',
                  width: '350px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  zIndex: 1000,
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5), 0 0 30px rgba(0, 212, 255, 0.1)'
                }}>
                  {ALL_COINS
                    .filter(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const query = searchQuery.toLowerCase();
                      return config.name.toLowerCase().includes(query) || symbol.toLowerCase().includes(query);
                    })
                    .slice(0, 8)
                    .map(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const dataKey = getCoinDataKey(symbol);
                      const coinData = websocketData[dataKey];
                      
                      return (
                        <Link
                          key={symbol}
                          href={`/alpha-desk/${symbol.toLowerCase()}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 16px',
                            textDecoration: 'none',
                            borderBottom: '1px solid rgba(0, 212, 255, 0.1)',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0, 212, 255, 0.1)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <img 
                            src={`/coin-logos/${symbol.toLowerCase()}.png`}
                            alt={symbol}
                            style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                            onError={(e) => {
                              const target = e.currentTarget;
                              target.style.display = 'none';
                            }}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: 'white' }}>{config.name}</div>
                            <div style={{ fontSize: '11px', color: '#00D4FF', fontWeight: '600', fontFamily: 'monospace' }}>{symbol}/USDT</div>
                          </div>
                          {coinData && (
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '13px', fontWeight: '700', color: 'white', fontFamily: 'monospace' }}>
                                ${coinData.vwap >= 1000 ? coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : coinData.vwap >= 1 ? coinData.vwap.toFixed(2) : coinData.vwap.toFixed(4)}
                              </div>
                              {coinData.change_24h !== undefined && (
                                <div style={{ fontSize: '11px', fontWeight: '700', color: coinData.change_24h >= 0 ? '#00FF88' : '#FF4444' }}>
                                  {coinData.change_24h >= 0 ? '+' : ''}{coinData.change_24h.toFixed(2)}%
                                </div>
                              )}
                            </div>
                          )}
                        </Link>
                      );
                    })}
                </div>
              )}
            </div>
            
            <Link href="/alpha-desk/btc" style={{ color: '#F7931A', fontWeight: '700', fontSize: '12px', textDecoration: 'none', letterSpacing: '0.5px' }}>BTC</Link>
            <Link href="/alpha-desk/eth" style={{ color: '#627EEA', fontWeight: '700', fontSize: '12px', textDecoration: 'none', letterSpacing: '0.5px' }}>ETH</Link>
          </nav>

          {/* Auth Buttons */}
          <div className="desktop-auth" style={{ display: 'flex', gap: '12px' }}>
            <Link href="/alpha-desk/auth/login" style={{
              padding: '10px 24px',
              color: '#00D4FF',
              fontWeight: '700',
              fontSize: '11px',
              textDecoration: 'none',
              border: '1px solid rgba(0, 212, 255, 0.5)',
              borderRadius: '6px',
              letterSpacing: '1px',
              transition: 'all 0.3s'
            }}>
              LOGIN
            </Link>
            <Link href="/alpha-desk/auth/register" style={{
              padding: '10px 24px',
              background: 'linear-gradient(135deg, #00D4FF, #7C3AED)',
              color: '#000',
              fontWeight: '800',
              fontSize: '11px',
              textDecoration: 'none',
              borderRadius: '6px',
              letterSpacing: '1px',
              boxShadow: '0 4px 20px rgba(0, 212, 255, 0.3)'
            }}>
              GET ACCESS
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              display: 'none',
              background: 'transparent',
              border: '1px solid rgba(0, 212, 255, 0.5)',
              color: '#00D4FF',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '8px 12px',
              borderRadius: '6px'
            }}
          >
            ☰
          </button>
        </div>
      </div>

      {/* Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(10, 22, 40, 0.98)',
          zIndex: 200,
          padding: '80px 30px 30px',
          backdropFilter: 'blur(20px)'
        }}>
          <button
            onClick={() => setMobileMenuOpen(false)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '30px',
              background: 'transparent',
              border: 'none',
              color: '#00D4FF',
              fontSize: '36px',
              cursor: 'pointer'
            }}
          >
            ×
          </button>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <Link href="/alpha-desk" onClick={() => setMobileMenuOpen(false)} style={{ color: '#00D4FF', fontWeight: '700', fontSize: '18px', textDecoration: 'none' }}>TERMINAL</Link>
            <Link href="/alpha-desk/markets" onClick={() => setMobileMenuOpen(false)} style={{ color: 'white', fontWeight: '700', fontSize: '18px', textDecoration: 'none' }}>MARKETS</Link>
            <Link href="/alpha-desk/exchanges" onClick={() => setMobileMenuOpen(false)} style={{ color: 'white', fontWeight: '700', fontSize: '18px', textDecoration: 'none' }}>EXCHANGES</Link>
            <Link href="/alpha-desk/btc" onClick={() => setMobileMenuOpen(false)} style={{ color: '#F7931A', fontWeight: '700', fontSize: '18px', textDecoration: 'none' }}>BITCOIN</Link>
            <Link href="/alpha-desk/eth" onClick={() => setMobileMenuOpen(false)} style={{ color: '#627EEA', fontWeight: '700', fontSize: '18px', textDecoration: 'none' }}>ETHEREUM</Link>
            <div style={{ borderTop: '1px solid rgba(0, 212, 255, 0.2)', paddingTop: '20px', marginTop: '10px' }}>
              <Link href="/alpha-desk/auth/login" onClick={() => setMobileMenuOpen(false)} style={{ display: 'block', color: '#00D4FF', fontWeight: '700', fontSize: '16px', textDecoration: 'none', marginBottom: '15px' }}>LOGIN</Link>
              <Link href="/alpha-desk/auth/register" onClick={() => setMobileMenuOpen(false)} style={{ display: 'block', background: 'linear-gradient(135deg, #00D4FF, #7C3AED)', color: '#000', fontWeight: '800', fontSize: '14px', textDecoration: 'none', padding: '15px 25px', borderRadius: '8px', textAlign: 'center' }}>GET ACCESS</Link>
            </div>
          </nav>
        </div>
      )}

      {/* EPIC HERO SECTION */}
      <div className="alpha-hero-section" style={{ 
        position: 'relative',
        zIndex: 10,
        padding: '80px 30px 60px',
        maxWidth: '1400px',
        margin: '0 auto',
        textAlign: 'center'
      }}>
        {/* Glowing Orb Decoration */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(0, 212, 255, 0.15) 0%, rgba(124, 58, 237, 0.08) 40%, transparent 70%)',
          borderRadius: '50%',
          pointerEvents: 'none',
          filter: 'blur(60px)'
        }}></div>

        {/* Main Hero Content */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(0, 212, 255, 0.1)',
            border: '1px solid rgba(0, 212, 255, 0.3)',
            borderRadius: '50px',
            padding: '8px 20px',
            marginBottom: '30px'
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#00FF88',
              boxShadow: '0 0 8px #00FF88'
            }}></div>
            <span style={{ color: '#00D4FF', fontSize: '12px', fontWeight: '700', letterSpacing: '1px' }}>
              PROFESSIONAL TRADING TERMINAL
            </span>
          </div>

          {/* Main Title */}
          <h1 className="alpha-hero-title" style={{
            fontSize: 'clamp(40px, 8vw, 80px)',
            fontWeight: '900',
            lineHeight: '1.1',
            marginBottom: '25px',
            letterSpacing: '-2px'
          }}>
            <span style={{
              background: 'linear-gradient(135deg, #FFFFFF 0%, #C9B896 50%, #00D4FF 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>ALPHA</span>
            <span style={{ color: '#00D4FF', textShadow: '0 0 30px rgba(0, 212, 255, 0.5)' }}>DESK</span>
          </h1>

          {/* Subtitle */}
          <p className="alpha-hero-subtitle" style={{
            fontSize: 'clamp(16px, 2.5vw, 22px)',
            color: '#8899AA',
            maxWidth: '700px',
            margin: '0 auto 40px',
            lineHeight: '1.6',
            fontWeight: '500'
          }}>
            Real-time market intelligence aggregated from <span style={{ color: '#00D4FF', fontWeight: '700' }}>67+ global exchanges</span>. 
            VWAP pricing, order books, arbitrage detection, and AI-powered insights.
          </p>

          {/* Animated Stats Row */}
          <div className="alpha-stats-row" style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '20px',
            flexWrap: 'wrap',
            marginBottom: '50px'
          }}>
            <div className="alpha-stat-box" style={{
              background: 'rgba(0, 212, 255, 0.05)',
              border: '1px solid rgba(0, 212, 255, 0.2)',
              borderRadius: '12px',
              padding: '20px 35px',
              textAlign: 'center',
              flex: '1',
              minWidth: '120px'
            }}>
              <div className="alpha-stat-number" style={{ fontSize: '36px', fontWeight: '900', color: '#00D4FF', fontFamily: 'monospace', textShadow: '0 0 20px rgba(0, 212, 255, 0.5)' }}>
                {animatedStats.exchanges}+
              </div>
              <div style={{ fontSize: '11px', color: '#888', fontWeight: '700', letterSpacing: '1px', marginTop: '5px' }}>EXCHANGES</div>
            </div>
            <div className="alpha-stat-box" style={{
              background: 'rgba(124, 58, 237, 0.05)',
              border: '1px solid rgba(124, 58, 237, 0.2)',
              borderRadius: '12px',
              padding: '20px 35px',
              textAlign: 'center',
              flex: '1',
              minWidth: '120px'
            }}>
              <div className="alpha-stat-number" style={{ fontSize: '36px', fontWeight: '900', color: '#7C3AED', fontFamily: 'monospace', textShadow: '0 0 20px rgba(124, 58, 237, 0.5)' }}>
                {animatedStats.coins}
              </div>
              <div style={{ fontSize: '11px', color: '#888', fontWeight: '700', letterSpacing: '1px', marginTop: '5px' }}>TRADING PAIRS</div>
            </div>
            <div className="alpha-stat-box" style={{
              background: 'rgba(0, 255, 136, 0.05)',
              border: '1px solid rgba(0, 255, 136, 0.2)',
              borderRadius: '12px',
              padding: '20px 35px',
              textAlign: 'center',
              flex: '1',
              minWidth: '120px'
            }}>
              <div className="alpha-stat-number" style={{ fontSize: '36px', fontWeight: '900', color: '#00FF88', fontFamily: 'monospace', textShadow: '0 0 20px rgba(0, 255, 136, 0.5)' }}>
                ${animatedStats.volume}B
              </div>
              <div style={{ fontSize: '11px', color: '#888', fontWeight: '700', letterSpacing: '1px', marginTop: '5px' }}>24H VOLUME</div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="alpha-cta-buttons" style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/alpha-desk/auth/register" className="alpha-cta-btn" style={{
              padding: '18px 40px',
              background: 'linear-gradient(135deg, #00D4FF 0%, #7C3AED 100%)',
              color: '#000',
              fontWeight: '900',
              fontSize: '14px',
              textDecoration: 'none',
              borderRadius: '8px',
              letterSpacing: '1px',
              boxShadow: '0 8px 30px rgba(0, 212, 255, 0.4)',
              transition: 'all 0.3s',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}>
              <span>⚡</span> START TRADING
            </Link>
            <Link href="/alpha-desk/markets" className="alpha-cta-btn" style={{
              padding: '18px 40px',
              background: 'transparent',
              border: '2px solid rgba(0, 212, 255, 0.5)',
              color: '#00D4FF',
              fontWeight: '800',
              fontSize: '14px',
              textDecoration: 'none',
              borderRadius: '8px',
              letterSpacing: '1px',
              transition: 'all 0.3s',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}>
              <span>📊</span> VIEW MARKETS
            </Link>
          </div>
        </div>
      </div>

      {/* LIVE PRICE TICKER */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.5)',
        borderTop: '1px solid rgba(0, 212, 255, 0.2)',
        borderBottom: '1px solid rgba(0, 212, 255, 0.2)',
        padding: '15px 0',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 10
      }}>
        <div style={{
          display: 'flex',
          gap: '40px',
          animation: 'tickerScroll 40s linear infinite',
          width: 'fit-content'
        }}>
          {[...ALL_COINS.slice(0, 15), ...ALL_COINS.slice(0, 15)].map((symbol, idx) => {
            const config = COIN_CONFIG[symbol];
            const dataKey = getCoinDataKey(symbol);
            const coinData = websocketData[dataKey];
            return (
              <Link
                key={`${symbol}-${idx}`}
                href={`/alpha-desk/${symbol.toLowerCase()}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  textDecoration: 'none',
                  padding: '5px 15px',
                  background: 'rgba(0, 212, 255, 0.05)',
                  border: '1px solid rgba(0, 212, 255, 0.1)',
                  borderRadius: '6px',
                  flexShrink: 0
                }}
              >
                <span style={{ color: '#00D4FF', fontWeight: '800', fontSize: '12px', fontFamily: 'monospace' }}>{symbol}</span>
                <span style={{ color: 'white', fontWeight: '700', fontSize: '12px', fontFamily: 'monospace' }}>
                  ${coinData ? (coinData.vwap >= 1000 ? coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : coinData.vwap >= 1 ? coinData.vwap.toFixed(2) : coinData.vwap.toFixed(4)) : '---'}
                </span>
                {coinData?.change_24h !== undefined && (
                  <span style={{ color: coinData.change_24h >= 0 ? '#00FF88' : '#FF4444', fontWeight: '700', fontSize: '11px' }}>
                    {coinData.change_24h >= 0 ? '↑' : '↓'}{Math.abs(coinData.change_24h).toFixed(1)}%
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="alpha-main-content" style={{ 
        padding: '60px 30px',
        maxWidth: '1800px',
        margin: '0 auto',
        position: 'relative',
        zIndex: 10
      }}>
        {/* Feature Cards Grid */}
        <div className="alpha-feature-cards" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '25px',
          marginBottom: '60px'
        }}>
          {/* VWAP Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.1) 0%, rgba(10, 22, 40, 0.9) 100%)',
            border: '1px solid rgba(0, 212, 255, 0.3)',
            borderRadius: '16px',
            padding: '30px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: '-20px',
              right: '-20px',
              width: '100px',
              height: '100px',
              background: 'radial-gradient(circle, rgba(0, 212, 255, 0.3) 0%, transparent 70%)',
              borderRadius: '50%'
            }}></div>
            <div style={{ fontSize: '40px', marginBottom: '15px' }}>📊</div>
            <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#00D4FF', marginBottom: '10px' }}>TRUE VWAP PRICING</h3>
            <p style={{ fontSize: '14px', color: '#8899AA', lineHeight: '1.6' }}>
              Volume-weighted average prices aggregated from 67+ exchanges for accurate market pricing.
            </p>
          </div>

          {/* Arbitrage Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(10, 22, 40, 0.9) 100%)',
            border: '1px solid rgba(124, 58, 237, 0.3)',
            borderRadius: '16px',
            padding: '30px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: '-20px',
              right: '-20px',
              width: '100px',
              height: '100px',
              background: 'radial-gradient(circle, rgba(124, 58, 237, 0.3) 0%, transparent 70%)',
              borderRadius: '50%'
            }}></div>
            <div style={{ fontSize: '40px', marginBottom: '15px' }}>⚡</div>
            <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#7C3AED', marginBottom: '10px' }}>ARBITRAGE DETECTION</h3>
            <p style={{ fontSize: '14px', color: '#8899AA', lineHeight: '1.6' }}>
              Real-time arbitrage opportunities detected across all major trading pairs and exchanges.
            </p>
          </div>

          {/* Oracle AI Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(0, 255, 136, 0.1) 0%, rgba(10, 22, 40, 0.9) 100%)',
            border: '1px solid rgba(0, 255, 136, 0.3)',
            borderRadius: '16px',
            padding: '30px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: '-20px',
              right: '-20px',
              width: '100px',
              height: '100px',
              background: 'radial-gradient(circle, rgba(0, 255, 136, 0.3) 0%, transparent 70%)',
              borderRadius: '50%'
            }}></div>
            <div style={{ fontSize: '40px', marginBottom: '15px' }}>🤖</div>
            <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#00FF88', marginBottom: '10px' }}>ORACLE AI</h3>
            <p style={{ fontSize: '14px', color: '#8899AA', lineHeight: '1.6' }}>
              AI-powered market insights. Ask questions about prices, trends, and trading opportunities.
            </p>
          </div>
        </div>

        {/* Quick Links Section */}
        <div className="alpha-quick-links" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '15px',
          marginBottom: '60px',
          justifyContent: 'center'
        }}>
          <Link href="/alpha-desk/blog" className="alpha-quick-link" style={{
            padding: '15px 30px',
            background: 'rgba(0, 212, 255, 0.1)',
            border: '1px solid rgba(0, 212, 255, 0.3)',
            borderRadius: '8px',
            color: '#00D4FF',
            fontWeight: '700',
            fontSize: '13px',
            textDecoration: 'none',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            📝 BLOG
          </Link>
          <Link href="/alpha-desk/explore" className="alpha-quick-link" style={{
            padding: '15px 30px',
            background: 'rgba(124, 58, 237, 0.1)',
            border: '1px solid rgba(124, 58, 237, 0.3)',
            borderRadius: '8px',
            color: '#7C3AED',
            fontWeight: '700',
            fontSize: '13px',
            textDecoration: 'none',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            🔗 EXPLORE
          </Link>
          <Link href="/alpha-desk/discover" className="alpha-quick-link" style={{
            padding: '15px 30px',
            background: 'rgba(0, 255, 136, 0.1)',
            border: '1px solid rgba(0, 255, 136, 0.3)',
            borderRadius: '8px',
            color: '#00FF88',
            fontWeight: '700',
            fontSize: '13px',
            textDecoration: 'none',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            🔍 DISCOVER
          </Link>
          <Link href="/alpha-desk/oracle" className="alpha-quick-link" style={{
            padding: '15px 30px',
            background: 'rgba(201, 184, 150, 0.1)',
            border: '1px solid rgba(201, 184, 150, 0.3)',
            borderRadius: '8px',
            color: '#C9B896',
            fontWeight: '700',
            fontSize: '13px',
            textDecoration: 'none',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            🔮 ASK ORACLE
          </Link>
        </div>

        {/* Live News Feed */}
        <div className="alpha-section" style={{
          background: 'rgba(10, 22, 40, 0.8)',
          border: '1px solid rgba(0, 212, 255, 0.2)',
          borderRadius: '16px',
          padding: '30px',
          marginBottom: '60px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '15px',
            marginBottom: '25px'
          }}>
            <div style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: '#FF4444',
              animation: 'pulse 1s infinite',
              boxShadow: '0 0 10px #FF4444'
            }}></div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'white', letterSpacing: '-0.5px' }}>LIVE FEED</h2>
          </div>
          <LiveNewsFeed />
        </div>

        {/* Sponsors */}
        <div className="alpha-section" style={{
          background: 'rgba(10, 22, 40, 0.8)',
          border: '1px solid rgba(201, 184, 150, 0.2)',
          borderRadius: '16px',
          padding: '30px',
          marginBottom: '60px'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#C9B896', marginBottom: '20px', letterSpacing: '-0.5px' }}>
            💰 SPONSORS & PARTNERS
          </h2>
          <SponsorsWidget />
        </div>

        {/* Featured Content */}
        {featuredPosts.length > 0 && (
          <div className="alpha-section" style={{
            background: 'rgba(10, 22, 40, 0.8)',
            border: '1px solid rgba(0, 212, 255, 0.2)',
            borderRadius: '16px',
            padding: '30px',
            marginBottom: '60px'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#00D4FF', marginBottom: '25px', letterSpacing: '-0.5px' }}>
              ⭐ FEATURED CONTENT
            </h2>
            <div className="alpha-featured-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {featuredPosts.slice(0, 3).map((post) => (
                <Link 
                  key={post.id}
                  href={`/alpha-desk/blog/${post.slug}`}
                  style={{ 
                    background: 'rgba(0, 212, 255, 0.05)',
                    border: '1px solid rgba(0, 212, 255, 0.2)',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    color: 'inherit',
                    overflow: 'hidden',
                    transition: 'all 0.3s'
                  }}
                >
                  {post.featured_image && (
                    <div style={{ 
                      height: '160px',
                      background: `linear-gradient(to bottom, rgba(10, 22, 40, 0.3), rgba(10, 22, 40, 0.9)), url(${post.featured_image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}></div>
                  )}
                  <div style={{ padding: '20px' }}>
                    <div style={{ fontSize: '10px', color: '#00D4FF', fontWeight: '700', letterSpacing: '1px', marginBottom: '8px' }}>
                      {post.category}
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', lineHeight: '1.4', marginBottom: '10px', color: 'white' }}>
                      {post.title}
                    </h3>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: '#666' }}>
                      <span>👁 {post.views.toLocaleString()}</span>
                      <span>❤️ {post.likes}</span>
                      <span style={{ color: '#00D4FF' }}>@{post.author.display_name}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* CTA Section */}
        <div className="alpha-cta-section" style={{
          background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.2) 0%, rgba(124, 58, 237, 0.2) 50%, rgba(0, 255, 136, 0.1) 100%)',
          border: '1px solid rgba(0, 212, 255, 0.3)',
          borderRadius: '20px',
          padding: '60px 40px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '400px',
            height: '400px',
            background: 'radial-gradient(circle, rgba(0, 212, 255, 0.2) 0%, transparent 60%)',
            borderRadius: '50%',
            pointerEvents: 'none'
          }}></div>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h2 style={{ fontSize: '32px', fontWeight: '900', marginBottom: '15px', letterSpacing: '-1px' }}>
              Ready to <span style={{ color: '#00D4FF' }}>Dominate</span> the Markets?
            </h2>
            <p style={{ fontSize: '16px', color: '#8899AA', marginBottom: '30px', maxWidth: '500px', margin: '0 auto 30px' }}>
              Join thousands of traders using AlphaDesk for professional market intelligence
            </p>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/alpha-desk/auth/register" style={{
                padding: '18px 40px',
                background: 'linear-gradient(135deg, #00D4FF 0%, #7C3AED 100%)',
                color: '#000',
                fontWeight: '900',
                fontSize: '14px',
                textDecoration: 'none',
                borderRadius: '8px',
                letterSpacing: '1px'
              }}>
                CREATE FREE ACCOUNT
              </Link>
              <Link href="/alpha-desk/auth/login" style={{
                padding: '18px 40px',
                background: 'transparent',
                border: '2px solid #00D4FF',
                color: '#00D4FF',
                fontWeight: '800',
                fontSize: '14px',
                textDecoration: 'none',
                borderRadius: '8px',
                letterSpacing: '1px'
              }}>
                SIGN IN
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="alpha-footer" style={{ 
        background: 'rgba(5, 12, 25, 0.95)',
        borderTop: '1px solid rgba(0, 212, 255, 0.2)',
        padding: '50px 30px',
        position: 'relative',
        zIndex: 10
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div className="alpha-footer-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '30px', marginBottom: '40px' }}>
            <div>
              <div style={{ 
                fontSize: '28px', 
                fontWeight: '900', 
                marginBottom: '15px',
                background: 'linear-gradient(135deg, #FFFFFF, #00D4FF)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                ALPHADESK
              </div>
              <p style={{ fontSize: '13px', color: '#666', lineHeight: '1.6' }}>
                Professional trading terminal with real-time data from 67+ exchanges.
              </p>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '800', marginBottom: '15px', letterSpacing: '1px', color: '#00D4FF' }}>MARKETS</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/alpha-desk/btc" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Bitcoin</Link>
                <Link href="/alpha-desk/eth" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Ethereum</Link>
                <Link href="/alpha-desk/bnb" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>BNB</Link>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '800', marginBottom: '15px', letterSpacing: '1px', color: '#7C3AED' }}>FEATURES</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/alpha-desk/dashboard" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Dashboard</Link>
                <Link href="/alpha-desk/oracle" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Oracle AI</Link>
                <Link href="/alpha-desk/blog" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Blog</Link>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '800', marginBottom: '15px', letterSpacing: '1px', color: '#00FF88' }}>ACCOUNT</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/alpha-desk/auth/login" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Sign In</Link>
                <Link href="/alpha-desk/auth/register" style={{ fontSize: '13px', color: '#888', textDecoration: 'none' }}>Register</Link>
              </div>
            </div>
          </div>
          <div style={{ borderTop: '1px solid rgba(0, 212, 255, 0.1)', paddingTop: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
            <div style={{ fontSize: '12px', color: '#555' }}>© 2025 AlphaDesk. Professional Trading Terminal.</div>
            <div style={{ fontSize: '12px', color: '#00D4FF', fontFamily: 'monospace' }}>67 EXCHANGES • 50 PAIRS • LIVE DATA</div>
          </div>
        </div>
      </div>

      {/* Cookie Consent */}
      <CookieConsent />
      <WelcomeModal />

      {/* Styles */}
      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        @keyframes tickerScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        .desktop-nav, .desktop-auth {
          display: flex;
        }

        .mobile-menu-btn {
          display: none !important;
        }

        @media (max-width: 900px) {
          .desktop-nav, .desktop-auth {
            display: none !important;
          }
          .mobile-menu-btn {
            display: block !important;
          }
        }

        /* MOBILE OPTIMIZATIONS */
        @media (max-width: 768px) {
          .alpha-hero-section {
            padding: 40px 16px 30px !important;
          }
          .alpha-hero-title {
            font-size: 36px !important;
          }
          .alpha-hero-subtitle {
            font-size: 14px !important;
            padding: 0 10px;
          }
          .alpha-stats-row {
            flex-direction: column !important;
            gap: 15px !important;
          }
          .alpha-stat-box {
            width: 100% !important;
            padding: 15px 20px !important;
          }
          .alpha-stat-number {
            font-size: 28px !important;
          }
          .alpha-cta-buttons {
            flex-direction: column !important;
            width: 100%;
            padding: 0 10px;
          }
          .alpha-cta-btn {
            width: 100% !important;
            text-align: center;
          }
          .alpha-feature-cards {
            grid-template-columns: 1fr !important;
          }
          .alpha-quick-links {
            flex-direction: column !important;
          }
          .alpha-quick-link {
            width: 100% !important;
            justify-content: center;
          }
          .alpha-footer-grid {
            grid-template-columns: 1fr 1fr !important;
          }
          .alpha-terminal-bar {
            padding: 8px 12px !important;
          }
          .alpha-terminal-info {
            flex-direction: column !important;
            gap: 5px !important;
            align-items: flex-start !important;
          }
          .alpha-btc-info {
            font-size: 11px !important;
          }
          .alpha-nav-bar {
            padding: 0 12px !important;
            height: 60px !important;
          }
          .alpha-main-content {
            padding: 30px 16px !important;
          }
          .alpha-section {
            padding: 20px !important;
            margin-bottom: 30px !important;
          }
          .alpha-featured-grid {
            grid-template-columns: 1fr !important;
          }
          .alpha-cta-section {
            padding: 40px 20px !important;
          }
          .alpha-footer {
            padding: 30px 16px !important;
          }
        }

        @media (max-width: 480px) {
          .alpha-hero-title {
            font-size: 28px !important;
          }
          .alpha-stat-number {
            font-size: 24px !important;
          }
          .alpha-footer-grid {
            grid-template-columns: 1fr !important;
          }
          .alpha-badge {
            font-size: 10px !important;
            padding: 6px 14px !important;
          }
        }
      `}</style>
    </div>
  );
}
