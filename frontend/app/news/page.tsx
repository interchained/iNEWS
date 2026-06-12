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

export default function NewsHomePage() {
  const websocketData = useNewsWebSocket();
  const { btc_usdt, eth_usdt, bnb_usdt, connected } = websocketData;
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [topStory, setTopStory] = useState<TopStory | null>(null);
  const [featuredPosts, setFeaturedPosts] = useState<TopStory[]>([]);

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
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
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP RED BREAKING NEWS BANNER */}
      <div style={{ 
        background: '#dc2626',
        borderBottom: '3px solid #fef08a',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '8px 30px',
          maxWidth: '1800px',
          margin: '0 auto'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img 
                src="/inews-pulse-logo.png" 
                alt="iNEWS" 
                style={{
                  width: '28px',
                  height: '28px',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.8))',
                  animation: 'pulse 2s infinite'
                }}
              />
              <div style={{ 
                background: 'white',
                color: '#dc2626',
                padding: '4px 10px',
                fontWeight: '900',
                fontSize: '10px',
                letterSpacing: '1.5px',
                animation: 'pulse 2s infinite'
              }}>
                BREAKING NEWS
              </div>
            </div>
            <div style={{ fontWeight: '700', fontSize: '15px' }}>
              LIVE: Bitcoin {btc_usdt ? `$${btc_usdt.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : 'Loading...'} • Aggregating data from 67+ global exchanges
            </div>
          </div>
          <div style={{ fontWeight: '700', fontSize: '13px', letterSpacing: '0.5px' }} suppressHydrationWarning>
            {isMounted ? formatTime() : '00:00:00'} UTC
          </div>
        </div>
      </div>

      {/* MAIN NAVIGATION BAR */}
      <div style={{ 
        background: '#1a1a1a',
        borderBottom: '1px solid #333333'
      }}>
        <div style={{ 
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
            <div className="desktop-only" style={{ width: '1px', height: '40px', background: '#333333' }}></div>
            <div className="desktop-only" style={{ fontSize: '10px', color: '#999999', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: '600' }}>
              Crypto Market Intelligence
            </div>
          </div>

          {/* Nav Links (Desktop) */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
            <Link href="/news" style={{ 
              color: 'white',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              borderBottom: '3px solid #dc2626',
              paddingBottom: '2px',
              letterSpacing: '0.5px'
            }}>
              LIVE FEED
            </Link>
            <Link href="/news/markets" style={{ 
              color: '#84cc16',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              ALL MARKETS
            </Link>
            <Link href="/news/exchanges" style={{ 
              color: '#facc15',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              EXCHANGES
            </Link>
            
            {/* Coin Search */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search coins..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                style={{
                  background: '#0a0a0a',
                  border: '1px solid #333333',
                  color: 'white',
                  padding: '8px 12px',
                  fontSize: '12px',
                  borderRadius: '4px',
                  width: '180px',
                  outline: 'none',
                  fontWeight: '500'
                }}
              />
              
              {/* Search Results Dropdown */}
              {searchFocused && searchQuery.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '8px',
                  background: '#1a1a1a',
                  border: '1px solid #333333',
                  borderRadius: '8px',
                  width: '350px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  zIndex: 1000,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                }}>
                  {ALL_COINS
                    .filter(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const query = searchQuery.toLowerCase();
                      return config.name.toLowerCase().includes(query) || 
                             symbol.toLowerCase().includes(query);
                    })
                    .slice(0, 8)
                    .map(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const dataKey = getCoinDataKey(symbol);
                      const coinData = websocketData[dataKey];
                      
                      return (
                        <Link
                          key={symbol}
                          href={`/news/${symbol.toLowerCase()}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 16px',
                            textDecoration: 'none',
                            borderBottom: '1px solid #222222',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#222222'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          {/* Coin Logo */}
                          <img 
                            src={`/coin-logos/${symbol.toLowerCase()}.png`}
                            alt={symbol}
                            style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                            onError={(e) => {
                              const target = e.currentTarget;
                              target.style.display = 'none';
                              const fallback = target.nextElementSibling as HTMLElement;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                          />
                          <div style={{
                            display: 'none',
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            background: config.color,
                            color: 'white',
                            fontSize: '12px',
                            fontWeight: '900',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {symbol[0]}
                          </div>
                          
                          {/* Coin Info */}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: 'white' }}>
                              {config.name}
                            </div>
                            <div style={{ fontSize: '11px', color: '#999999', fontWeight: '600' }}>
                              {symbol}/USDT
                            </div>
                          </div>
                          
                          {/* Price */}
                          {coinData && (
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '13px', fontWeight: '700', color: 'white' }}>
                                ${coinData.vwap >= 1000 ? 
                                  coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) :
                                  coinData.vwap >= 1 ?
                                  coinData.vwap.toFixed(2) :
                                  coinData.vwap.toFixed(4)
                                }
                              </div>
                              {coinData.change_24h !== undefined && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: '700',
                                  color: coinData.change_24h >= 0 ? '#84cc16' : '#dc2626'
                                }}>
                                  {coinData.change_24h >= 0 ? '+' : ''}{coinData.change_24h.toFixed(2)}%
                                </div>
                              )}
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  
                  {/* No Results */}
                  {ALL_COINS.filter(symbol => {
                    const config = COIN_CONFIG[symbol];
                    const query = searchQuery.toLowerCase();
                    return config.name.toLowerCase().includes(query) || symbol.toLowerCase().includes(query);
                  }).length === 0 && (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666666', fontSize: '13px' }}>
                      No coins found
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <Link href="/news/btc" style={{ 
              color: '#cccccc',
              fontWeight: '700',
              fontSize: '13px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              BITCOIN
            </Link>
            <Link href="/news/eth" style={{ 
              color: '#cccccc',
              fontWeight: '700',
              fontSize: '13px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              ETHEREUM
            </Link>
            <Link href="/news/bnb" style={{ 
              color: '#cccccc',
              fontWeight: '700',
              fontSize: '13px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              BNB
            </Link>
          </nav>

          {/* Auth Buttons (Desktop) */}
          <div className="desktop-auth" style={{ display: 'flex', gap: '15px' }}>
            <Link href="/news/auth/login" style={{
              padding: '8px 20px',
              color: 'white',
              fontWeight: '700',
              fontSize: '12px',
              textDecoration: 'none',
              border: '2px solid white',
              letterSpacing: '0.5px'
            }}>
              SIGN IN
            </Link>
            <Link href="/news/auth/register" style={{
              padding: '8px 20px',
              background: '#dc2626',
              color: 'white',
              fontWeight: '800',
              fontSize: '12px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              REGISTER
            </Link>
          </div>

          {/* Hamburger Menu (Mobile) */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '28px',
              cursor: 'pointer',
              padding: '5px'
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
          background: 'rgba(0, 0, 0, 0.95)',
          zIndex: 200,
          padding: '80px 30px 30px'
        }}>
          <button
            onClick={() => setMobileMenuOpen(false)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '30px',
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '36px',
              cursor: 'pointer'
            }}
          >
            ×
          </button>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
            {/* Mobile Search Bar */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search coins..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                style={{
                  width: '100%',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  padding: '12px 15px',
                  fontSize: '14px',
                  borderRadius: '6px',
                  outline: 'none',
                  fontWeight: '600'
                }}
              />
              
              {/* Mobile Search Results Dropdown */}
              {searchFocused && searchQuery.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '8px',
                  background: '#1a1a1a',
                  border: '2px solid #333333',
                  borderRadius: '8px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  zIndex: 1000,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                }}>
                  {ALL_COINS
                    .filter(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const query = searchQuery.toLowerCase();
                      return config.name.toLowerCase().includes(query) || 
                             symbol.toLowerCase().includes(query);
                    })
                    .slice(0, 12)
                    .map(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const dataKey = getCoinDataKey(symbol);
                      const coinData = websocketData[dataKey];
                      
                      return (
                        <Link
                          key={symbol}
                          href={`/news/${symbol.toLowerCase()}`}
                          onClick={() => { setMobileMenuOpen(false); setSearchQuery(''); }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 15px',
                            textDecoration: 'none',
                            borderBottom: '1px solid #222222',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#222222'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          {/* Coin Logo */}
                          <img 
                            src={`/coin-logos/${symbol.toLowerCase()}.png`}
                            alt={symbol}
                            style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                            onError={(e) => {
                              const target = e.currentTarget;
                              target.style.display = 'none';
                              const fallback = target.nextElementSibling as HTMLElement;
                              if (fallback) fallback.style.display = 'flex';
                            }}
                          />
                          <div style={{
                            display: 'none',
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            background: config.color,
                            color: 'white',
                            fontSize: '12px',
                            fontWeight: '900',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {symbol[0]}
                          </div>
                          
                          {/* Coin Info */}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: 'white' }}>
                              {config.name}
                            </div>
                            <div style={{ fontSize: '11px', color: '#999999', fontWeight: '600' }}>
                              {symbol}/USDT
                            </div>
                          </div>
                          
                          {/* Price */}
                          {coinData && (
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '13px', fontWeight: '700', color: 'white' }}>
                                ${coinData.vwap >= 1000 ? 
                                  coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) :
                                  coinData.vwap >= 1 ?
                                  coinData.vwap.toFixed(2) :
                                  coinData.vwap.toFixed(4)
                                }
                              </div>
                              {coinData.change_24h !== undefined && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: '700',
                                  color: coinData.change_24h >= 0 ? '#84cc16' : '#dc2626'
                                }}>
                                  {coinData.change_24h >= 0 ? '+' : ''}{coinData.change_24h.toFixed(2)}%
                                </div>
                              )}
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  
                  {/* No Results */}
                  {ALL_COINS.filter(symbol => {
                    const config = COIN_CONFIG[symbol];
                    const query = searchQuery.toLowerCase();
                    return config.name.toLowerCase().includes(query) || symbol.toLowerCase().includes(query);
                  }).length === 0 && (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666666', fontSize: '13px' }}>
                      No coins found
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link href="/news" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: 'white',
              fontWeight: '800',
              fontSize: '20px',
              textDecoration: 'none',
              borderBottom: '2px solid #dc2626',
              paddingBottom: '10px',
              letterSpacing: '0.5px'
            }}>
              LIVE FEED
            </Link>
            <Link href="/news/markets" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: '#84cc16',
              fontWeight: '800',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              ALL MARKETS
            </Link>
            <Link href="/news/exchanges" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: '#facc15',
              fontWeight: '800',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              EXCHANGES
            </Link>
            <div style={{ height: '1px', background: '#333333', margin: '5px 0' }}></div>
            <Link href="/news/btc" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: '#cccccc',
              fontWeight: '700',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              BITCOIN
            </Link>
            <Link href="/news/eth" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: '#cccccc',
              fontWeight: '700',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              ETHEREUM
            </Link>
            <Link href="/news/bnb" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: '#cccccc',
              fontWeight: '700',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              BNB
            </Link>
            <div style={{ height: '1px', background: '#333333', margin: '10px 0' }}></div>
            <Link href="/news/auth/login" onClick={() => setMobileMenuOpen(false)} style={{
              padding: '15px',
              color: 'white',
              fontWeight: '700',
              fontSize: '16px',
              textDecoration: 'none',
              border: '2px solid white',
              letterSpacing: '0.5px',
              textAlign: 'center'
            }}>
              SIGN IN
            </Link>
            <Link href="/news/auth/register" onClick={() => setMobileMenuOpen(false)} style={{
              padding: '15px',
              background: '#dc2626',
              color: 'white',
              fontWeight: '800',
              fontSize: '16px',
              textDecoration: 'none',
              letterSpacing: '0.5px',
              textAlign: 'center'
            }}>
              REGISTER
            </Link>
          </nav>
        </div>
      )}

      {/* BLOOMBERG-STYLE LIVE TICKER */}
      <div className="bloomberg-ticker-container">
        <div className="bloomberg-ticker-track">
          {/* Generate ticker items - repeat 4x for seamless infinite scroll */}
          {[...Array(4)].map((_, repeatIdx) => (
            <div key={repeatIdx} className="bloomberg-ticker-segment">
              {ALL_COINS.map((coinSymbol) => {
                const dataKey = getCoinDataKey(coinSymbol);
                const coinData = websocketData[dataKey];
                const config = COIN_CONFIG[coinSymbol];
                
                // Only show coins with live data
                if (!coinData || !coinData.vwap) return null;
                
                const change24h = coinData.change_24h || 0;
                const isPositive = change24h >= 0;
                
                return (
                  <Link 
                    key={`${repeatIdx}-${coinSymbol}`} 
                    href={`/news/${coinSymbol.toLowerCase()}`}
                    className="bloomberg-ticker-item"
                    style={{ textDecoration: 'none' }}
                  >
                    {/* Coin Logo */}
                    <div className="ticker-logo-wrapper">
                      <img 
                        src={`/coin-logos/${coinSymbol.toLowerCase()}.png`}
                        alt={coinSymbol}
                        className="ticker-logo"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const fallback = target.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                      <div className="ticker-logo-fallback" style={{ background: config.color, display: 'none' }}>
                        {coinSymbol[0]}
                      </div>
                    </div>
                    
                    {/* Symbol */}
                    <span className="ticker-symbol">{coinSymbol}</span>
                    
                    {/* Price */}
                    <span className="ticker-price">
                      {coinData.vwap >= 1000 ? 
                        coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) :
                        coinData.vwap >= 1 ?
                        coinData.vwap.toFixed(2) :
                        coinData.vwap.toFixed(4)
                      }
                    </span>
                    
                    {/* Change */}
                    <span className={`ticker-change ${isPositive ? 'positive' : 'negative'}`}>
                      {isPositive ? '+' : ''}{change24h.toFixed(2)}%
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div style={{ maxWidth: '1800px', margin: '0 auto', padding: '40px 30px' }}>
        
        {/* DATE & STATUS BAR */}
        <div style={{ 
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '30px',
          paddingBottom: '20px',
          borderBottom: '2px solid #222222'
        }}>
          <div>
            <div style={{ fontSize: '28px', fontWeight: '900', marginBottom: '5px' }} suppressHydrationWarning>
              {isMounted ? formatDate() : 'Loading...'}
            </div>
            <div style={{ fontSize: '13px', color: '#999999', fontWeight: '600', letterSpacing: '0.5px' }}>
              Real-time cryptocurrency market analysis
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ 
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: connected ? '#84cc16' : '#dc2626',
              animation: connected ? 'pulse 2s infinite' : 'none'
            }}></div>
            <span style={{ fontSize: '14px', fontWeight: '700', color: connected ? '#84cc16' : '#dc2626', letterSpacing: '0.5px' }}>
              {connected ? 'LIVE' : 'CONNECTING'}
            </span>
          </div>
        </div>

        {/* HERO GRID */}
        <div className="hero-grid" style={{ display: 'grid', gap: '30px', marginBottom: '40px' }}>
          
          {/* MAIN STORY */}
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ 
              position: 'absolute',
              top: '20px',
              left: '20px',
              background: '#dc2626',
              color: 'white',
              padding: '8px 15px',
              fontWeight: '900',
              fontSize: '11px',
              letterSpacing: '1px',
              zIndex: 10
            }}>
              TOP STORY
            </div>
            {topStory ? (
              <>
                <div style={{ 
                  height: '400px',
                  background: topStory.featured_image 
                    ? `linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url(${topStory.featured_image})`
                    : 'linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url(/images/top-story-hero.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}></div>
                <div style={{ padding: '30px' }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '15px',
                    marginBottom: '15px'
                  }}>
                    <span style={{ 
                      background: '#dc2626',
                      color: 'white',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: '800',
                      letterSpacing: '0.5px'
                    }}>
                      {topStory.category}
                    </span>
                    <span style={{ 
                      color: '#999',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      👁 {topStory.views.toLocaleString()} • ❤️ {topStory.likes} • 💬 {topStory.comment_count}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '32px', fontWeight: '900', lineHeight: '1.2', marginBottom: '15px' }}>
                    {topStory.title}
                  </h2>
                  <p style={{ fontSize: '16px', color: '#cccccc', lineHeight: '1.6', marginBottom: '20px' }}>
                    {topStory.excerpt || topStory.content.substring(0, 180).replace(/<[^>]*>/g, '')}...
                  </p>
                  <Link href={`/news/blog/${topStory.slug}`} style={{
                    display: 'inline-block',
                    padding: '12px 30px',
                    background: '#dc2626',
                    color: 'white',
                    fontWeight: '800',
                    fontSize: '13px',
                    textDecoration: 'none',
                    letterSpacing: '0.5px'
                  }}>
                    READ FULL STORY →
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div style={{ 
                  height: '400px',
                  background: 'linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url(/images/top-story-hero.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}></div>
                <div style={{ padding: '30px' }}>
                  <p style={{ fontSize: '16px', color: '#666', textAlign: 'center' }}>
                    Loading top trending story...
                  </p>
                </div>
              </>
            )}
          </div>

          {/* SIDEBAR STATS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Market Stats Card */}
            <div style={{
              background: '#1a1a1a',
              border: '1px solid #333333',
              padding: '25px'
            }}>
              <div style={{ 
                fontSize: '11px',
                fontWeight: '800',
                color: '#dc2626',
                letterSpacing: '1px',
                marginBottom: '15px'
              }}>
                LIVE MARKET DATA
              </div>
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '13px', color: '#999999', marginBottom: '5px', fontWeight: '600' }}>Bitcoin (BTC)</div>
                <div style={{ fontSize: '28px', fontWeight: '900', color: 'white' }}>
                  {btc_usdt ? `$${btc_usdt.vwap.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'Loading...'}
                </div>
                <div style={{ fontSize: '12px', color: '#84cc16', fontWeight: '700' }}>▲ +2.4%</div>
              </div>
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '13px', color: '#999999', marginBottom: '5px', fontWeight: '600' }}>Ethereum (ETH)</div>
                <div style={{ fontSize: '28px', fontWeight: '900', color: 'white' }}>
                  {eth_usdt ? `$${eth_usdt.vwap.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'Loading...'}
                </div>
                <div style={{ fontSize: '12px', color: '#84cc16', fontWeight: '700' }}>▲ +1.8%</div>
              </div>
              <div>
                <div style={{ fontSize: '13px', color: '#999999', marginBottom: '5px', fontWeight: '600' }}>BNB</div>
                <div style={{ fontSize: '28px', fontWeight: '900', color: 'white' }}>
                  {bnb_usdt ? `$${bnb_usdt.vwap.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'Loading...'}
                </div>
                <div style={{ fontSize: '12px', color: '#dc2626', fontWeight: '700' }}>▼ -0.5%</div>
              </div>
            </div>

            {/* Oracle AI Promo */}
            <div style={{
              background: 'linear-gradient(135deg, #1a1a3e, #000000)',
              border: '1px solid #3b82f6',
              padding: '25px'
            }}>
              <div style={{ 
                fontSize: '11px',
                fontWeight: '800',
                color: '#3b82f6',
                letterSpacing: '1px',
                marginBottom: '10px'
              }}>
                ORACLE AI ASSISTANT
              </div>
              <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '10px', lineHeight: '1.3' }}>
                Get instant market analysis powered by AI
              </div>
              <div style={{ fontSize: '13px', color: '#cccccc', marginBottom: '15px' }}>
                Real-time access to pricing, order books, and arbitrage opportunities
              </div>
              <Link href="/news/auth/login" style={{
                display: 'inline-block',
                padding: '10px 25px',
                background: '#3b82f6',
                color: 'white',
                fontWeight: '800',
                fontSize: '12px',
                textDecoration: 'none',
                letterSpacing: '0.5px'
              }}>
                TRY NOW →
              </Link>
            </div>

            {/* 🔗 EXPLORE & DISCOVER NAVIGATION */}
            <div style={{
              display: 'flex',
              gap: '15px',
              flexWrap: 'wrap'
            }}>
              <Link href="/news/explore" style={{
                flex: '1',
                minWidth: '140px',
                padding: '18px 20px',
                background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(34, 197, 94, 0.15))',
                border: '2px solid #84cc16',
                borderRadius: '12px',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(132, 204, 22, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.25), rgba(34, 197, 94, 0.25))';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 30px rgba(132, 204, 22, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(34, 197, 94, 0.15))';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(132, 204, 22, 0.2)';
              }}>
                <span style={{ fontSize: '20px' }}>🔗</span>
                <span style={{ 
                  fontSize: '15px',
                  fontWeight: '900',
                  color: '#84cc16',
                  letterSpacing: '0.5px'
                }}>
                  EXPLORE
                </span>
              </Link>
              
              <Link href="/news/discover" style={{
                flex: '1',
                minWidth: '140px',
                padding: '18px 20px',
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(147, 51, 234, 0.15))',
                border: '2px solid #3b82f6',
                borderRadius: '12px',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(59, 130, 246, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.25), rgba(147, 51, 234, 0.25))';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 30px rgba(59, 130, 246, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(147, 51, 234, 0.15))';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(59, 130, 246, 0.2)';
              }}>
                <span style={{ fontSize: '20px' }}>🔗</span>
                <span style={{ 
                  fontSize: '15px',
                  fontWeight: '900',
                  color: '#3b82f6',
                  letterSpacing: '0.5px'
                }}>
                  DISCOVER
                </span>
              </Link>
            </div>

            {/* LIVE NEWS FEED WIDGET */}
            <LiveNewsFeed />
          </div>
        </div>

        {/* SECONDARY STORIES GRID */}
        <div style={{
          borderTop: '3px solid #dc2626',
          paddingTop: '30px',
          marginBottom: '40px'
        }}>
          <div style={{ 
            fontSize: '24px',
            fontWeight: '900',
            marginBottom: '25px',
            letterSpacing: '-0.5px'
          }}>
            LATEST ANALYSIS
          </div>
          <div className="stories-grid" style={{ display: 'grid', gap: '25px' }}>
            
            {/* Story 1 */}
            <div style={{ background: '#1a1a1a', border: '1px solid #333333' }}>
              <div style={{ 
                height: '200px',
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url(/images/news/exchanges-vwap.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                borderBottom: '3px solid #84cc16'
              }}></div>
              <div style={{ padding: '20px' }}>
                <div style={{ fontSize: '11px', color: '#84cc16', fontWeight: '800', letterSpacing: '1px', marginBottom: '10px' }}>
                  MARKET TRENDS
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', lineHeight: '1.3', marginBottom: '10px' }}>
                  67 Exchanges Aggregated for True VWAP Pricing
                </h3>
                <p style={{ fontSize: '13px', color: '#cccccc', lineHeight: '1.5' }}>
                  Our proprietary aggregation engine combines order book data from the world's leading exchanges.
                </p>
              </div>
            </div>

            {/* Story 2 */}
            <div style={{ background: '#1a1a1a', border: '1px solid #333333' }}>
              <div style={{ 
                height: '200px',
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url(/images/news/ai-oracle.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                borderBottom: '3px solid #fef08a'
              }}></div>
              <div style={{ padding: '20px' }}>
                <div style={{ fontSize: '11px', color: '#fef08a', fontWeight: '800', letterSpacing: '1px', marginBottom: '10px' }}>
                  FEATURES
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', lineHeight: '1.3', marginBottom: '10px' }}>
                  AI-Powered Oracle Provides Real-Time Insights
                </h3>
                <p style={{ fontSize: '13px', color: '#cccccc', lineHeight: '1.5' }}>
                  Ask questions about prices, arbitrage opportunities, and market trends in natural language.
                </p>
              </div>
            </div>

            {/* Story 3 */}
            <div style={{ background: '#1a1a1a', border: '1px solid #333333' }}>
              <div style={{ 
                height: '200px',
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url(/images/news/orderbook-depth.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                borderBottom: '3px solid #dc2626'
              }}></div>
              <div style={{ padding: '20px' }}>
                <div style={{ fontSize: '11px', color: '#dc2626', fontWeight: '800', letterSpacing: '1px', marginBottom: '10px' }}>
                  ANALYSIS
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', lineHeight: '1.3', marginBottom: '10px' }}>
                  Combined Order Books Reveal Market Depth
                </h3>
                <p style={{ fontSize: '13px', color: '#cccccc', lineHeight: '1.5' }}>
                  See aggregated bids and asks from all major exchanges in one unified view.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SPONSORS WIDGET */}
        <div style={{
          borderTop: '3px solid #f59e0b',
          paddingTop: '30px',
          marginBottom: '40px'
        }}>
          <div style={{ 
            fontSize: '24px',
            fontWeight: '900',
            marginBottom: '10px',
            letterSpacing: '-0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            💰 SPONSORS
          </div>
          <div style={{ fontSize: '14px', color: '#999', marginBottom: '25px', fontWeight: '600' }}>
            Trusted partners supporting the iNEWS platform
          </div>
          <SponsorsWidget />
        </div>

        {/* FEATURED CONTENT SECTION */}
        {featuredPosts.length > 0 && (
          <div style={{
            borderTop: '3px solid #84cc16',
            paddingTop: '30px',
            marginBottom: '40px'
          }}>
            <div style={{ 
              fontSize: '24px',
              fontWeight: '900',
              marginBottom: '10px',
              letterSpacing: '-0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              ⭐ FEATURED CONTENT
            </div>
            <div style={{ fontSize: '14px', color: '#999', marginBottom: '25px', fontWeight: '600' }}>
              Admin-curated premium content from the community
            </div>
            <div className="featured-grid" style={{ display: 'grid', gap: '25px' }}>
              {featuredPosts.map((post) => (
                <Link 
                  key={post.id}
                  href={`/news/blog/${post.slug}`}
                  style={{ 
                    background: '#1a1a1a', 
                    border: '2px solid #f59e0b',
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'block',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.borderColor = '#fbbf24';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(245, 158, 11, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = '#f59e0b';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {post.featured_image && (
                    <div style={{ 
                      height: '200px',
                      background: `linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(${post.featured_image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      borderBottom: '3px solid #f59e0b',
                      position: 'relative'
                    }}>
                      <div style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: '#f59e0b',
                        color: '#000',
                        padding: '6px 12px',
                        fontSize: '10px',
                        fontWeight: '900',
                        letterSpacing: '0.5px',
                        borderRadius: '4px'
                      }}>
                        ⭐ FEATURED
                      </div>
                    </div>
                  )}
                  <div style={{ padding: '20px' }}>
                    <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: '800', letterSpacing: '1px', marginBottom: '10px' }}>
                      {post.category}
                    </div>
                    <h3 style={{ fontSize: '18px', fontWeight: '800', lineHeight: '1.3', marginBottom: '10px', color: 'white' }}>
                      {post.title}
                    </h3>
                    <p style={{ fontSize: '13px', color: '#cccccc', lineHeight: '1.5', marginBottom: '12px' }}>
                      {post.excerpt}
                    </p>
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '12px',
                      fontSize: '12px',
                      color: '#999',
                      fontWeight: '600'
                    }}>
                      <span>👁 {post.views.toLocaleString()}</span>
                      <span>❤️ {post.likes}</span>
                      <span>💬 {post.comment_count}</span>
                      <span style={{ marginLeft: 'auto', color: '#f59e0b' }}>
                        by @{post.author.display_name}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* CTA SECTION */}
        <div style={{
          background: 'linear-gradient(135deg, #dc2626, #7f1d1d)',
          padding: '50px',
          textAlign: 'center',
          border: '1px solid #dc2626'
        }}>
          <div style={{ fontSize: '36px', fontWeight: '900', marginBottom: '15px', letterSpacing: '-1px' }}>
            Stay Ahead of the Market
          </div>
          <div style={{ fontSize: '18px', color: '#fef08a', marginBottom: '30px', fontWeight: '600' }}>
            Create your free account to access Oracle AI, blog publishing, and premium features
          </div>
          <div className="cta-buttons" style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
            <Link href="/news/auth/register" style={{
              padding: '18px 40px',
              background: 'white',
              color: '#dc2626',
              fontWeight: '900',
              fontSize: '15px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              CREATE ACCOUNT
            </Link>
            <Link href="/news/auth/login" style={{
              padding: '18px 40px',
              background: 'transparent',
              border: '2px solid white',
              color: 'white',
              fontWeight: '800',
              fontSize: '15px',
              textDecoration: 'none',
              letterSpacing: '0.5px'
            }}>
              SIGN IN
            </Link>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div style={{ 
        background: '#0a0a0a',
        borderTop: '1px solid #222222',
        padding: '40px 30px',
        marginTop: '60px'
      }}>
        <div style={{ maxWidth: '1800px', margin: '0 auto' }}>
          <div className="footer-grid" style={{ display: 'grid', gap: '40px', marginBottom: '40px' }}>
            <div>
              <div style={{ fontSize: '32px', fontWeight: '900', marginBottom: '15px', letterSpacing: '-2px' }}>
                i<span style={{ color: '#dc2626' }}>NEWS</span>
              </div>
              <div style={{ fontSize: '13px', color: '#666666', lineHeight: '1.6' }}>
                The most comprehensive cryptocurrency market intelligence platform. Real-time data from 67+ exchanges.
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '800', marginBottom: '15px', letterSpacing: '1px', color: '#999999' }}>
                MARKETS
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/news/btc" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Bitcoin</Link>
                <Link href="/news/eth" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Ethereum</Link>
                <Link href="/news/bnb" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>BNB</Link>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '800', marginBottom: '15px', letterSpacing: '1px', color: '#999999' }}>
                FEATURES
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/news/dashboard" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Dashboard</Link>
                <Link href="/news/dashboard" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Oracle AI</Link>
                <Link href="/news/dashboard" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Blog CMS</Link>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '800', marginBottom: '15px', letterSpacing: '1px', color: '#999999' }}>
                ACCOUNT
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link href="/news/auth/login" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Sign In</Link>
                <Link href="/news/auth/register" style={{ fontSize: '13px', color: '#cccccc', textDecoration: 'none', fontWeight: '600' }}>Register</Link>
              </div>
            </div>
          </div>
          <div style={{ 
            borderTop: '1px solid #222222',
            paddingTop: '30px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div style={{ fontSize: '12px', color: '#666666', fontWeight: '600' }}>
              © 2025 iNEWS. All rights reserved.
            </div>
            <div style={{ fontSize: '12px', color: '#666666', fontWeight: '600' }}>
              Real-time cryptocurrency market intelligence
            </div>
          </div>
        </div>
      </div>

      {/* CSS ANIMATIONS & MOBILE RESPONSIVE STYLES */}
      <style jsx global>{`
        /* ========== BLOOMBERG TICKER STYLES ========== */
        .bloomberg-ticker-container {
          background: linear-gradient(180deg, #000000 0%, #0a0a0a 100%);
          border-bottom: 2px solid #1a1a1a;
          overflow: hidden;
          position: relative;
          height: 50px;
        }
        
        .bloomberg-ticker-track {
          display: flex;
          width: fit-content;
          animation: bloombergScroll 60s linear infinite;
          animation-play-state: running;
          will-change: transform;
        }
        
        /* Force animation to start immediately on page load */
        @media (prefers-reduced-motion: no-preference) {
          .bloomberg-ticker-track {
            animation-play-state: running;
          }
        }
        
        .bloomberg-ticker-segment {
          display: flex;
          gap: 0;
          flex-shrink: 0;
        }
        
        .bloomberg-ticker-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 20px;
          height: 50px;
          border-right: 1px solid #1a1a1a;
          flex-shrink: 0;
          background: #000000;
          transition: all 0.2s ease;
          cursor: pointer;
        }
        
        .bloomberg-ticker-item:hover {
          background: #0f0f0f;
          transform: translateY(-1px);
        }
        
        .ticker-logo-wrapper {
          position: relative;
          width: 20px;
          height: 20px;
          flex-shrink: 0;
        }
        
        .ticker-logo {
          width: 20px;
          height: 20px;
          object-fit: contain;
        }
        
        .ticker-logo-fallback {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: none;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 900;
          color: white;
        }
        
        .ticker-symbol {
          font-size: 11px;
          font-weight: 800;
          color: #ffffff;
          letter-spacing: 0.5px;
          font-family: monospace;
          min-width: 45px;
        }
        
        .ticker-price {
          font-size: 13px;
          font-weight: 700;
          color: #f0f0f0;
          font-family: monospace;
          min-width: 60px;
          text-align: right;
        }
        
        .ticker-change {
          font-size: 11px;
          font-weight: 700;
          font-family: monospace;
          min-width: 55px;
          text-align: right;
        }
        
        .ticker-change.positive {
          color: #84cc16;
        }
        
        .ticker-change.negative {
          color: #dc2626;
        }
        
        @keyframes bloombergScroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-25%);
          }
        }
        
        /* Pause animation on hover */
        .bloomberg-ticker-container:hover .bloomberg-ticker-track {
          animation-play-state: paused;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        /* Desktop Grid Layouts */
        .hero-grid {
          grid-template-columns: 2fr 1fr;
        }

        .stories-grid {
          grid-template-columns: repeat(3, 1fr);
        }

        .featured-grid {
          grid-template-columns: repeat(3, 1fr);
        }

        .footer-grid {
          grid-template-columns: repeat(4, 1fr);
        }

        .cta-buttons {
          flex-direction: row;
        }

        /* Mobile Responsive Styles */
        @media (max-width: 768px) {
          /* Hide desktop navigation on mobile */
          .desktop-nav, .desktop-auth, .desktop-only {
            display: none !important;
          }

          /* Show mobile menu button */
          .mobile-menu-btn {
            display: block !important;
          }

          /* Mobile Grid Overrides */
          .hero-grid {
            grid-template-columns: 1fr !important;
          }

          .stories-grid {
            grid-template-columns: 1fr !important;
          }

          .featured-grid {
            grid-template-columns: 1fr !important;
          }

          .footer-grid {
            grid-template-columns: 1fr !important;
          }

          .cta-buttons {
            flex-direction: column !important;
          }

          .cta-buttons > a {
            width: 100% !important;
            text-align: center !important;
          }

          /* Mobile padding adjustments */
          [style*="padding: '40px 30px'"] {
            padding: 20px 15px !important;
          }

          [style*="padding: '50px'"] {
            padding: 30px 20px !important;
          }

          /* Mobile font size adjustments */
          [style*="fontSize: '42px'"] {
            font-size: 32px !important;
          }

          [style*="fontSize: '36px'"][style*="fontWeight: '900'"] {
            font-size: 24px !important;
          }

          [style*="fontSize: '32px'"][style*="fontWeight: '900'"] {
            font-size: 22px !important;
          }

          [style*="fontSize: '28px'"] {
            font-size: 20px !important;
          }
        }

        @media (max-width: 480px) {
          /* Extra small mobile devices */
          [style*="padding: '8px 30px'"] {
            padding: 8px 15px !important;
          }

          [style*="gap: '20px'"] {
            gap: 10px !important;
          }

          [style*="fontSize: '15px'"] {
            font-size: 13px !important;
          }
        }
      `}</style>

      {/* Welcome Modal - Shows on first visit */}
      <WelcomeModal 
        onStartTour={() => {
          console.log('Tour will start when Driver.js is configured');
        }}
        onClose={() => {
          console.log('User chose to explore on their own');
        }}
      />

      {/* Cookie Consent Banner */}
      <CookieConsent />
    </div>
  );
}
