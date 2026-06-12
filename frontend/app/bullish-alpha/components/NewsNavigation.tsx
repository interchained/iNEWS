"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useNewsWebSocket } from "../useNewsWebSocket";
import { ALL_COINS, COIN_CONFIG, getCoinDataKey } from "../config/coinConfig";
import INewsLogo from "./INewsLogo";

interface NewsNavigationProps {
  activeTab?: "live_feed" | "markets" | "exchanges" | "exchange" | "coin";
  subtitle?: string;
  tickerText?: string;
  customTickerPrice?: string;
}

export default function NewsNavigation({
  activeTab,
  subtitle = "Crypto Market Intelligence",
  tickerText,
  customTickerPrice
}: NewsNavigationProps) {
  const websocketData = useNewsWebSocket();
  const { btc_usdt, connected } = websocketData;
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [coinSearchQuery, setCoinSearchQuery] = useState("");
  const [coinSearchFocused, setCoinSearchFocused] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = () => {
    return currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "UTC"
    });
  };

  const renderTickerText = () => {
    if (tickerText) return tickerText;
    return `Bitcoin ${btc_usdt ? `$${btc_usdt.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : 'Loading...'} • Aggregating data from 65+ global exchanges`;
  };

  return (
    <>
      {/* TOP RED BULLISH SIGNAL BANNER */}
      <div style={{ 
        background: '#D4A017',
        borderBottom: '3px solid #8B5CF6',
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
            <div style={{ 
              background: 'white',
              color: '#D4A017',
              padding: '4px 10px',
              fontWeight: '900',
              fontSize: '10px',
              letterSpacing: '1.5px',
              animation: 'pulse 2s infinite'
            }}>
              ALPHA SIGNALS
            </div>
            <div style={{ fontWeight: '700', fontSize: '15px' }}>
              {renderTickerText()}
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
            <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
              <INewsLogo size="large" />
            </Link>
            <div className="desktop-only" style={{ width: '1px', height: '40px', background: '#333333' }}></div>
            <div className="desktop-only" style={{ fontSize: '10px', color: '#999999', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: '600' }}>
              {subtitle}
            </div>
          </div>

          {/* Nav Links (Desktop) */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
            <Link href="/bullish-alpha" style={{ 
              color: activeTab === "live_feed" ? 'white' : '#FFD700',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              borderBottom: activeTab === "live_feed" ? '3px solid #D4A017' : 'none',
              paddingBottom: '2px',
              letterSpacing: '0.5px'
            }}>
              LIVE FEED
            </Link>
            <Link href="/bullish-alpha/markets" style={{ 
              color: activeTab === "markets" ? 'white' : '#FFD700',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              borderBottom: activeTab === "markets" ? '3px solid #D4A017' : 'none',
              paddingBottom: '2px',
              letterSpacing: '0.5px'
            }}>
              ALL MARKETS
            </Link>
            <Link href="/bullish-alpha/exchanges" style={{ 
              color: activeTab === "exchanges" ? 'white' : '#FFD700',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              borderBottom: activeTab === "exchanges" ? '3px solid #D4A017' : 'none',
              paddingBottom: '2px',
              letterSpacing: '0.5px'
            }}>
              EXCHANGES
            </Link>
            <Link href="/launchpad" style={{ 
              color: '#f0b90b',
              fontWeight: '800',
              fontSize: '13px',
              textDecoration: 'none',
              paddingBottom: '2px',
              letterSpacing: '0.5px',
              textShadow: '0 0 10px rgba(240, 185, 11, 0.5)'
            }}>
              🚀 LAUNCHPAD
            </Link>
            
            {/* Coin Search */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search coins..."
                value={coinSearchQuery}
                onChange={(e) => setCoinSearchQuery(e.target.value)}
                onFocus={() => setCoinSearchFocused(true)}
                onBlur={() => setTimeout(() => setCoinSearchFocused(false), 200)}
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
              {coinSearchFocused && coinSearchQuery.length > 0 && (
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
                      const query = coinSearchQuery.toLowerCase();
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
                          href={`/bullish-alpha/${symbol.toLowerCase()}`}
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
                          <div style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: '#0D0D0D',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <img 
                              src={`/coin-logos/${symbol.toLowerCase()}.png`}
                              alt={symbol}
                              style={{ width: '24px', height: '24px', objectFit: 'contain' }}
                              onError={(e) => {
                                const target = e.currentTarget;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  const text = document.createElement('div');
                                  text.style.cssText = `color: ${config.color}; font-size: 12px; font-weight: 900;`;
                                  text.textContent = symbol[0];
                                  parent.appendChild(text);
                                }
                              }}
                            />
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
                                  color: coinData.change_24h >= 0 ? '#FFD700' : '#D4A017'
                                }}>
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

            <Link href="/bullish-alpha/auth/login" style={{ 
              color: 'white',
              fontWeight: '700',
              fontSize: '12px',
              textDecoration: 'none',
              padding: '8px 16px',
              border: '2px solid white',
              borderRadius: '4px',
              letterSpacing: '0.5px'
            }}>
              SIGN IN
            </Link>
            <Link href="/bullish-alpha/auth/register" style={{ 
              background: '#D4A017',
              color: 'white',
              fontWeight: '800',
              fontSize: '12px',
              textDecoration: 'none',
              padding: '8px 16px',
              borderRadius: '4px',
              letterSpacing: '0.5px'
            }}>
              REGISTER
            </Link>
          </nav>

          {/* Hamburger Menu Button (Mobile) */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '28px',
              cursor: 'pointer',
              padding: '5px',
              marginLeft: 'auto'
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
            {/* Coin Search */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Search coins..."
                value={coinSearchQuery}
                onChange={(e) => setCoinSearchQuery(e.target.value)}
                onFocus={() => setCoinSearchFocused(true)}
                onBlur={() => setTimeout(() => setCoinSearchFocused(false), 200)}
                style={{
                  background: '#0a0a0a',
                  border: '1px solid #333333',
                  color: 'white',
                  padding: '12px 16px',
                  fontSize: '14px',
                  borderRadius: '6px',
                  width: '100%',
                  outline: 'none',
                  fontWeight: '500'
                }}
              />
              
              {/* Search Results */}
              {coinSearchFocused && coinSearchQuery.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '8px',
                  background: '#1a1a1a',
                  border: '1px solid #333333',
                  borderRadius: '8px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  zIndex: 1000,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                }}>
                  {ALL_COINS
                    .filter(symbol => {
                      const config = COIN_CONFIG[symbol];
                      const query = coinSearchQuery.toLowerCase();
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
                          href={`/bullish-alpha/${symbol.toLowerCase()}`}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setCoinSearchQuery('');
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 16px',
                            textDecoration: 'none',
                            borderBottom: '1px solid #222222'
                          }}
                        >
                          <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: '#0D0D0D',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <img 
                              src={`/coin-logos/${symbol.toLowerCase()}.png`}
                              alt={symbol}
                              style={{ width: '20px', height: '20px', objectFit: 'contain' }}
                              onError={(e) => {
                                const target = e.currentTarget;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  const text = document.createElement('div');
                                  text.style.cssText = `color: ${config.color}; font-size: 11px; font-weight: 900;`;
                                  text.textContent = symbol[0];
                                  parent.appendChild(text);
                                }
                              }}
                            />
                          </div>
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
                                  color: coinData.change_24h >= 0 ? '#FFD700' : '#D4A017'
                                }}>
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
            
            <Link href="/bullish-alpha" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: activeTab === "live_feed" ? 'white' : '#FFD700',
              fontWeight: '800',
              fontSize: activeTab === "live_feed" ? '20px' : '18px',
              textDecoration: 'none',
              borderBottom: activeTab === "live_feed" ? '2px solid #D4A017' : 'none',
              paddingBottom: activeTab === "live_feed" ? '10px' : '0',
              letterSpacing: '0.5px'
            }}>
              LIVE FEED
            </Link>
            <Link href="/bullish-alpha/markets" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: activeTab === "markets" ? 'white' : '#FFD700',
              fontWeight: '800',
              fontSize: activeTab === "markets" ? '20px' : '18px',
              textDecoration: 'none',
              borderBottom: activeTab === "markets" ? '2px solid #D4A017' : 'none',
              paddingBottom: activeTab === "markets" ? '10px' : '0',
              letterSpacing: '0.5px'
            }}>
              ALL MARKETS
            </Link>
            <Link href="/bullish-alpha/exchanges" onClick={() => setMobileMenuOpen(false)} style={{ 
              color: activeTab === "exchanges" ? 'white' : '#FFD700',
              fontWeight: '800',
              fontSize: activeTab === "exchanges" ? '20px' : '18px',
              textDecoration: 'none',
              borderBottom: activeTab === "exchanges" ? '2px solid #D4A017' : 'none',
              paddingBottom: activeTab === "exchanges" ? '10px' : '0',
              letterSpacing: '0.5px'
            }}>
              EXCHANGES
            </Link>
            
            {/* Separator before new links */}
            <div style={{ height: '1px', background: '#333333', margin: '10px 0' }}></div>
            
            {/* 🔗 New Navigation Links */}
            <Link href="/bullish-alpha/explore" onClick={() => setMobileMenuOpen(false)} style={{
              color: '#FFD700',
              fontWeight: '800',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              🔗 EXPLORE
            </Link>
            <Link href="/bullish-alpha/discover" onClick={() => setMobileMenuOpen(false)} style={{
              color: '#FFD700',
              fontWeight: '800',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              🔗 DISCOVER
            </Link>
            <Link href="/itrade" onClick={() => setMobileMenuOpen(false)} style={{
              color: '#a855f7',
              fontWeight: '800',
              fontSize: '18px',
              textDecoration: 'none',
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              textShadow: '0 0 10px rgba(168, 85, 247, 0.5)'
            }}>
              📈 iTRADE
            </Link>
            
            {/* Separator before auth links */}
            <div style={{ height: '1px', background: '#333333', margin: '10px 0' }}></div>
            <Link href="/bullish-alpha/auth/login" onClick={() => setMobileMenuOpen(false)} style={{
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
            <Link href="/bullish-alpha/auth/register" onClick={() => setMobileMenuOpen(false)} style={{
              padding: '15px',
              background: '#D4A017',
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

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        .desktop-only {
          display: block;
        }

        .desktop-nav {
          display: flex;
        }

        .mobile-menu-btn {
          display: none;
        }

        @media (max-width: 768px) {
          .desktop-only {
            display: none !important;
          }

          .desktop-nav {
            display: none !important;
          }

          .mobile-menu-btn {
            display: block !important;
          }
        }
      `}</style>
    </>
  );
}
