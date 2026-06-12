"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useNewsWebSocket } from "./useNewsWebSocket";
import CookieConsent from "./components/CookieConsent";
import LiveNewsFeed from "./components/LiveNewsFeed";
import SponsorsWidget from "../components/iNEWS/SponsorsWidget";
import MarketHero from "./components/MarketHero";
import { ALL_COINS, COIN_CONFIG, getCoinDataKey } from "./config/coinConfig";
import { getApiUrl } from "@/lib/api";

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

export default function BullishAlphaHomePage() {
  const websocketData = useNewsWebSocket();
  const { btc_usdt, eth_usdt, bnb_usdt, connected } = websocketData;
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [tickerOffset, setTickerOffset] = useState(0);
  const [topStory, setTopStory] = useState<TopStory | null>(null);
  const [featuredPosts, setFeaturedPosts] = useState<TopStory[]>([]);

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const tickerInterval = setInterval(() => {
      setTickerOffset((prev) => prev - 1);
    }, 50);
    return () => clearInterval(tickerInterval);
  }, []);

  useEffect(() => {
    const fetchTopStory = async () => {
      try {
        const response = await fetch(
          `${getApiUrl()}/api/inews/profiles/feed/trending?limit=1`,
        );
        const data = await response.json();
        if (data.posts && data.posts.length > 0) {
          setTopStory(data.posts[0]);
        }
      } catch (error) {
        console.error("Failed to fetch top story:", error);
      }
    };
    fetchTopStory();
    const interval = setInterval(fetchTopStory, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchFeaturedPosts = async () => {
      try {
        const response = await fetch(
          `${getApiUrl()}/api/inews/profiles/feed/featured?limit=6`,
        );
        const data = await response.json();
        if (data.posts) {
          setFeaturedPosts(data.posts);
        }
      } catch (error) {
        console.error("Failed to fetch featured posts:", error);
      }
    };
    fetchFeaturedPosts();
    const interval = setInterval(fetchFeaturedPosts, 120000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = () => {
    return currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  };

  const topGainers = ALL_COINS.map((symbol) => ({
    symbol,
    config: COIN_CONFIG[symbol],
    data: websocketData[getCoinDataKey(symbol)],
  }))
    .filter((coin) => coin.data?.change_24h !== undefined)
    .sort((a, b) => (b.data?.change_24h || 0) - (a.data?.change_24h || 0))
    .slice(0, 5);

  const topLosers = ALL_COINS.map((symbol) => ({
    symbol,
    config: COIN_CONFIG[symbol],
    data: websocketData[getCoinDataKey(symbol)],
  }))
    .filter((coin) => coin.data?.change_24h !== undefined)
    .sort((a, b) => (a.data?.change_24h || 0) - (b.data?.change_24h || 0))
    .slice(0, 5);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "transparent",
        color: "white",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        overflow: "hidden",
        position: "relative",
        zIndex: 1,
      }}
    >
      <style jsx global>{`
        @keyframes goldPulse {
          0%,
          100% {
            box-shadow:
              0 0 20px rgba(212, 160, 23, 0.4),
              inset 0 0 20px rgba(212, 160, 23, 0.1);
          }
          50% {
            box-shadow:
              0 0 40px rgba(212, 160, 23, 0.8),
              inset 0 0 30px rgba(212, 160, 23, 0.2);
          }
        }
        @keyframes textGlow {
          0%,
          100% {
            text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
          }
          50% {
            text-shadow:
              0 0 30px rgba(255, 215, 0, 1),
              0 0 50px rgba(212, 160, 23, 0.8);
          }
        }
        @keyframes rocketBounce {
          0%,
          100% {
            transform: translateY(0) rotate(-15deg);
          }
          50% {
            transform: translateY(-10px) rotate(-15deg);
          }
        }
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        @keyframes float {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-20px);
          }
        }
        @keyframes priceFlash {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        .gold-border {
          border: 2px solid #d4a017;
        }
        .gold-glow {
          box-shadow: 0 0 30px rgba(212, 160, 23, 0.5);
        }
        .degen-card:hover {
          transform: scale(1.02);
          transition: transform 0.2s;
        }
        @keyframes bloombergScrollGold {
          0% { transform: translateX(0); }
          100% { transform: translateX(-25%); }
        }
        .gold-ticker-container {
          background: linear-gradient(90deg, #D4A017 0%, #FFD700 25%, #D4A017 50%, #FFD700 75%, #D4A017 100%);
          border-bottom: 3px solid #8B5CF6;
          overflow: hidden;
          position: relative;
          height: 50px;
        }
        .gold-ticker-track {
          display: flex;
          width: fit-content;
          animation: bloombergScrollGold 60s linear infinite;
          will-change: transform;
        }
        .gold-ticker-container:hover .gold-ticker-track {
          animation-play-state: paused;
        }
        .gold-ticker-segment {
          display: flex;
          gap: 0;
          flex-shrink: 0;
        }
        .gold-ticker-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 20px;
          height: 50px;
          border-right: 1px solid rgba(0, 0, 0, 0.15);
          cursor: pointer;
          transition: background 0.2s;
        }
        .gold-ticker-item:hover {
          background: rgba(0, 0, 0, 0.1);
        }
        .gold-ticker-logo {
          width: 20px;
          height: 20px;
          object-fit: contain;
        }
        .gold-ticker-fallback {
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
        .gold-ticker-symbol {
          font-size: 11px;
          font-weight: 900;
          color: #000;
          letter-spacing: 0.5px;
          font-family: monospace;
          min-width: 45px;
        }
        .gold-ticker-price {
          font-size: 13px;
          font-weight: 800;
          color: #1a0a00;
          font-family: monospace;
          min-width: 60px;
          text-align: right;
        }
        .gold-ticker-change {
          font-size: 11px;
          font-weight: 800;
          font-family: monospace;
          min-width: 55px;
          text-align: right;
        }
        .gold-ticker-change.positive {
          color: #166534;
        }
        .gold-ticker-change.negative {
          color: #991b1b;
        }
        @media (max-width: 768px) {
          .desktop-only {
            display: none !important;
          }
        }
        @media (min-width: 769px) {
          .mobile-only {
            display: none !important;
          }
        }
      `}</style>

      {/* GOLD BLOOMBERG-STYLE TICKER BAR */}
      <div className="gold-ticker-container">
        <div className="gold-ticker-track">
          {[...Array(4)].map((_, repeatIdx) => (
            <div key={repeatIdx} className="gold-ticker-segment">
              {ALL_COINS.map((coinSymbol) => {
                const dataKey = getCoinDataKey(coinSymbol);
                const coinData = websocketData[dataKey];
                const config = COIN_CONFIG[coinSymbol];
                
                if (!coinData || !coinData.vwap) return null;
                
                const change24h = coinData.change_24h || 0;
                const isPositive = change24h >= 0;
                
                return (
                  <Link 
                    key={`${repeatIdx}-${coinSymbol}`} 
                    href={`/bullish-alpha/${coinSymbol.toLowerCase()}`}
                    className="gold-ticker-item"
                    style={{ textDecoration: 'none' }}
                  >
                    <div style={{ position: 'relative', width: '20px', height: '20px', flexShrink: 0 }}>
                      <img 
                        src={`/coin-logos/${coinSymbol.toLowerCase()}.png`}
                        alt={coinSymbol}
                        className="gold-ticker-logo"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const fallback = target.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                      <div className="gold-ticker-fallback" style={{ background: config.color, display: 'none' }}>
                        {coinSymbol[0]}
                      </div>
                    </div>
                    <span className="gold-ticker-symbol">{coinSymbol}</span>
                    <span className="gold-ticker-price">
                      {coinData.vwap >= 1000 ? 
                        coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) :
                        coinData.vwap >= 1 ?
                        coinData.vwap.toFixed(2) :
                        coinData.vwap.toFixed(4)
                      }
                    </span>
                    <span className={`gold-ticker-change ${isPositive ? 'positive' : 'negative'}`}>
                      {isPositive ? '+' : ''}{change24h.toFixed(2)}%
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* MAIN NAVIGATION */}
      <div
        style={{
          background: "rgba(0, 0, 0, 0.9)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(212, 160, 23, 0.3)",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div
          style={{
            maxWidth: "1600px",
            margin: "0 auto",
            padding: "0 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "80px",
          }}
        >
          {/* Logo Section */}
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #D4A017 0%, #8B5CF6 100%)",
                padding: "3px",
                animation: "goldPulse 2s infinite",
              }}
            >
              <img
                src="/bullish-alpha-logo.png"
                alt="BullishAlpha"
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  objectFit: "cover",
                }}
              />
            </div>
            <div className="desktop-only">
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "900",
                  background: "linear-gradient(90deg, #FFD700, #D4A017)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  letterSpacing: "-1px",
                }}
              >
                BULLISH ALPHA
              </div>
              <div
                style={{
                  fontSize: "10px",
                  color: "#8B5CF6",
                  fontWeight: "700",
                  letterSpacing: "2px",
                }}
              >
                GOLD STANDARD TRADING INTEL
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav
            className="desktop-only"
            style={{ display: "flex", gap: "30px", alignItems: "center" }}
          >
            {[
              { href: "/bullish-alpha", label: "🔥 LIVE", active: true },
              { href: "/bullish-alpha/markets", label: "📈 MARKETS" },
              { href: "/bullish-alpha/exchanges", label: "🏦 EXCHANGES" },
              { href: "/bullish-alpha/btc", label: "₿ BTC" },
              { href: "/itrade", label: "🎮 iTRADE" },
              { href: "/launchpad", label: "🚀 iFUND" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  color: link.active ? "#FFD700" : "#ffffff",
                  fontWeight: "800",
                  fontSize: "13px",
                  textDecoration: "none",
                  letterSpacing: "1px",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: link.active
                    ? "rgba(212, 160, 23, 0.2)"
                    : "transparent",
                  border: link.active
                    ? "1px solid rgba(212, 160, 23, 0.5)"
                    : "1px solid transparent",
                  transition: "all 0.2s",
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Auth */}
          <div
            className="desktop-only"
            style={{ display: "flex", gap: "12px" }}
          >
            <Link
              href="/bullish-alpha/auth/login"
              style={{
                padding: "12px 24px",
                color: "#FFD700",
                fontWeight: "800",
                fontSize: "12px",
                textDecoration: "none",
                border: "2px solid #D4A017",
                borderRadius: "8px",
                letterSpacing: "1px",
                transition: "all 0.2s",
              }}
            >
              SIGN IN
            </Link>
            <Link
              href="/bullish-alpha/auth/register"
              style={{
                padding: "12px 24px",
                background:
                  "linear-gradient(135deg, #D4A017 0%, #FFD700 50%, #D4A017 100%)",
                color: "#000",
                fontWeight: "900",
                fontSize: "12px",
                textDecoration: "none",
                borderRadius: "8px",
                letterSpacing: "1px",
                boxShadow: "0 0 20px rgba(212, 160, 23, 0.5)",
              }}
            >
              🚀 JOIN NOW
            </Link>
          </div>

          {/* Mobile Menu */}
          <button
            className="mobile-only"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: "linear-gradient(135deg, #D4A017, #8B5CF6)",
              border: "none",
              color: "white",
              fontSize: "24px",
              cursor: "pointer",
              padding: "10px 15px",
              borderRadius: "8px",
            }}
          >
            ☰
          </button>
        </div>
      </div>

      {/* HERO SECTION - DEGEN STYLE */}
      <div
        style={{
          padding: "60px 20px 40px",
          textAlign: "center",
          position: "relative",
        }}
      >
        {/* Decorative gold particles */}
        <div
          style={{
            position: "absolute",
            top: "20%",
            left: "10%",
            width: "8px",
            height: "8px",
            background: "#FFD700",
            borderRadius: "50%",
            animation: "float 3s ease-in-out infinite",
            boxShadow: "0 0 20px #FFD700",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "40%",
            right: "15%",
            width: "12px",
            height: "12px",
            background: "#8B5CF6",
            borderRadius: "50%",
            animation: "float 4s ease-in-out infinite 1s",
            boxShadow: "0 0 25px #8B5CF6",
          }}
        />

        <div
          style={{
            fontSize: "12px",
            color: "#8B5CF6",
            fontWeight: "800",
            letterSpacing: "4px",
            marginBottom: "20px",
          }}
        >
          THE GOLD STANDARD IN CRYPTO INTEL
        </div>

        {/* BullishAlpha Logo */}
        <div
          style={{
            marginBottom: "-20px",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <img
            src="/bull-purple.png"
            alt="BullishAlpha"
            style={{
              width: "clamp(465px, 80vw, 800px)",
              height: "auto",
              filter:
                "drop-shadow(0 0 40px rgba(212, 160, 23, 0.7)) drop-shadow(0 0 80px rgba(139, 92, 246, 0.5))",
              animation: "float 4s ease-in-out infinite",
            }}
          />
        </div>

        <h1
          style={{
            fontSize: "clamp(42px, 8vw, 80px)",
            fontWeight: "900",
            margin: "-25px 0 15px 0",
            lineHeight: "1",
            background:
              "linear-gradient(180deg, #FFD700 0%, #D4A017 50%, #8B5CF6 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            animation: "textGlow 3s ease-in-out infinite",
          }}
        >
          BULLISH ALPHA
        </h1>

        <p
          style={{
            fontSize: "clamp(16px, 3vw, 22px)",
            color: "#FFD700",
            fontWeight: "700",
            margin: "0 0 10px 0",
            fontStyle: "italic",
          }}
        >
          "If it isn't bullish alpha, I'm charging gas fees!"
        </p>

        <p
          style={{
            fontSize: "14px",
            color: "rgba(255, 255, 255, 0.6)",
            maxWidth: "600px",
            margin: "20px auto 0",
          }}
        >
          Real-time VWAP aggregation from 67+ exchanges • Degen-approved alpha
          signals
        </p>
      </div>

      {/* COMPACT PRICE CARDS WITH SPARKLINES */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "0 20px 40px",
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "15px",
        }}
        className="price-cards-grid"
      >
        {[
          { symbol: "BTC", name: "Bitcoin", data: btc_usdt },
          { symbol: "ETH", name: "Ethereum", data: eth_usdt },
          { symbol: "BNB", name: "BNB Chain", data: bnb_usdt },
          { symbol: "ITC", name: "Interchained", data: websocketData.itc_usdt },
          { symbol: "WITC", name: "Wrapped ITC", data: websocketData.witc_usdt },
        ].map((coin) => {
          const isPositive = (coin.data?.change_24h ?? 0) >= 0;
          const sparkColor = isPositive ? "#00FF64" : "#FF3232";
          const sparkFill = isPositive ? "rgba(0, 255, 100, 0.15)" : "rgba(255, 50, 50, 0.15)";
          
          return (
            <Link
              key={coin.symbol}
              href={`/bullish-alpha/${coin.symbol.toLowerCase()}`}
              style={{ textDecoration: "none" }}
            >
              <div
                className="degen-card"
                style={{
                  background: "linear-gradient(135deg, rgba(212, 160, 23, 0.12) 0%, rgba(139, 92, 246, 0.08) 100%)",
                  border: "2px solid rgba(212, 160, 23, 0.4)",
                  borderRadius: "12px",
                  padding: "16px 20px",
                  cursor: "pointer",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <svg
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: "60%",
                    width: "100%",
                    opacity: 0.6,
                  }}
                >
                  <defs>
                    <linearGradient id={`spark-${coin.symbol}`} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={sparkColor} stopOpacity="0.4" />
                      <stop offset="100%" stopColor={sparkColor} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d={isPositive 
                      ? "M0,35 L10,32 L20,28 L30,30 L40,25 L50,22 L60,18 L70,20 L80,15 L90,12 L100,8 L100,40 L0,40 Z"
                      : "M0,10 L10,15 L20,12 L30,18 L40,22 L50,25 L60,28 L70,26 L80,30 L90,33 L100,35 L100,40 L0,40 Z"
                    }
                    fill={`url(#spark-${coin.symbol})`}
                  />
                  <path
                    d={isPositive 
                      ? "M0,35 L10,32 L20,28 L30,30 L40,25 L50,22 L60,18 L70,20 L80,15 L90,12 L100,8"
                      : "M0,10 L10,15 L20,12 L30,18 L40,22 L50,25 L60,28 L70,26 L80,30 L90,33 L100,35"
                    }
                    fill="none"
                    stroke={sparkColor}
                    strokeWidth="1.5"
                  />
                </svg>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "15px", position: "relative", zIndex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: "0" }}>
                    <img
                      src={`/coin-logos/${coin.symbol.toLowerCase()}.png`}
                      alt={coin.symbol}
                      style={{ width: "36px", height: "36px", borderRadius: "50%", flexShrink: 0 }}
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                    <div style={{ minWidth: "0" }}>
                      <div style={{ fontSize: "16px", fontWeight: "900", color: "#FFD700" }}>
                        {coin.symbol}
                      </div>
                      <div style={{ fontSize: "10px", color: "#888", fontWeight: "600" }}>
                        {coin.name}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: "18px", fontWeight: "900", color: "white", marginBottom: "2px" }}>
                      ${coin.data?.vwap
                        ? coin.data.vwap >= 1000
                          ? coin.data.vwap.toLocaleString(undefined, { maximumFractionDigits: 0 })
                          : coin.data.vwap.toFixed(2)
                        : "---"}
                    </div>
                    {coin.data?.change_24h !== undefined && (
                      <div
                        style={{
                          display: "inline-block",
                          padding: "3px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          fontWeight: "800",
                          background: isPositive ? "rgba(0, 255, 100, 0.2)" : "rgba(255, 50, 50, 0.2)",
                          color: sparkColor,
                        }}
                      >
                        {isPositive ? "+" : ""}{coin.data.change_24h.toFixed(2)}%
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      <style>{`
        @media (max-width: 768px) {
          .price-cards-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* COIN SEARCH BAR */}
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 20px 30px", position: "relative", zIndex: 50 }}>
        <div style={{ position: "relative", maxWidth: "500px", margin: "0 auto" }}>
          <input
            type="text"
            placeholder="🔍 Search 50+ coins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            style={{
              width: "100%",
              background: "rgba(12, 6, 0, 0.9)",
              border: "2px solid rgba(212, 160, 23, 0.4)",
              color: "white",
              padding: "14px 20px",
              fontSize: "14px",
              borderRadius: "12px",
              outline: "none",
              fontWeight: "600",
            }}
          />
          
          {searchFocused && searchQuery.length > 0 && (
            <div style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              marginTop: "8px",
              background: "rgba(12, 6, 0, 0.98)",
              border: "2px solid rgba(212, 160, 23, 0.4)",
              borderRadius: "12px",
              maxHeight: "350px",
              overflowY: "auto",
              boxShadow: "0 15px 50px rgba(0,0,0,0.8)",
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
                      href={`/bullish-alpha/${symbol.toLowerCase()}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "12px 16px",
                        textDecoration: "none",
                        borderBottom: "1px solid rgba(212, 160, 23, 0.15)",
                      }}
                    >
                      <img 
                        src={`/coin-logos/${symbol.toLowerCase()}.png`}
                        alt={symbol}
                        style={{ width: "32px", height: "32px", borderRadius: "50%" }}
                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "14px", fontWeight: "700", color: "#FFD700" }}>{config.name}</div>
                        <div style={{ fontSize: "11px", color: "#888" }}>{symbol}/USDT</div>
                      </div>
                      {coinData && (
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "14px", fontWeight: "700", color: "white" }}>
                            ${coinData.vwap >= 1000 ? coinData.vwap.toLocaleString(undefined, { maximumFractionDigits: 0 }) : coinData.vwap >= 1 ? coinData.vwap.toFixed(2) : coinData.vwap.toFixed(4)}
                          </div>
                          {coinData.change_24h !== undefined && (
                            <div style={{ fontSize: "11px", fontWeight: "700", color: coinData.change_24h >= 0 ? "#00FF64" : "#FF3232" }}>
                              {coinData.change_24h >= 0 ? "+" : ""}{coinData.change_24h.toFixed(2)}%
                            </div>
                          )}
                        </div>
                      )}
                    </Link>
                  );
                })}
              {ALL_COINS.filter(symbol => {
                const config = COIN_CONFIG[symbol];
                const query = searchQuery.toLowerCase();
                return config.name.toLowerCase().includes(query) || symbol.toLowerCase().includes(query);
              }).length === 0 && (
                <div style={{ padding: "20px", textAlign: "center", color: "#888", fontSize: "14px" }}>No coins found</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MARKET HERO - Pro Exchange Chart + Coin Rolodex */}
      <MarketHero websocketData={websocketData} />

      {/* CONTENT GRID - News Feed + Ads + Top Story */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "0 20px 40px",
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          gap: "20px",
        }}
      >
        {/* Live News Feed - Left Column */}
        <div style={{ gridColumn: "span 8" }} className="desktop-only">
          <div
            style={{
              background: "rgba(12, 6, 0, 0.75)",
              border: "1px solid rgba(212, 160, 23, 0.3)",
              borderRadius: "16px",
              padding: "20px",
              backdropFilter: "blur(10px)",
            }}
          >
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "800",
                color: "#FFD700",
                margin: "0 0 15px 0",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              ⚡ LIVE ALPHA FEED
            </h3>
            <LiveNewsFeed />
          </div>
        </div>

        {/* Sidebar - Right Column */}
        <div style={{ gridColumn: "span 4" }} className="desktop-only">
          {/* Top Story / Alpha Drop */}
          {topStory && (
            <Link
              href={`/bullish-alpha/blog/${topStory.slug}`}
              style={{
                textDecoration: "none",
                display: "block",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  background:
                    "linear-gradient(135deg, rgba(212, 160, 23, 0.2) 0%, rgba(139, 92, 246, 0.15) 100%)",
                  border: "2px solid #D4A017",
                  borderRadius: "16px",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    background: "linear-gradient(90deg, #D4A017, #FFD700)",
                    color: "#000",
                    padding: "4px 12px",
                    borderRadius: "20px",
                    fontSize: "10px",
                    fontWeight: "900",
                    letterSpacing: "1px",
                    zIndex: 1,
                  }}
                >
                  🔥 ALPHA DROP
                </div>
                {topStory.featured_image && (
                  <div
                    style={{
                      width: "100%",
                      height: "140px",
                      background: `url(${topStory.featured_image}) center/cover`,
                      opacity: 0.8,
                    }}
                  />
                )}
                <div style={{ padding: "20px 15px 15px 15px" }}>
                  <h4
                    style={{
                      fontSize: "14px",
                      fontWeight: "800",
                      color: "white",
                      margin: "0 0 8px 0",
                      lineHeight: "1.3",
                    }}
                  >
                    {topStory.title}
                  </h4>
                  <div style={{ fontSize: "11px", color: "#888" }}>
                    by{" "}
                    {topStory.author?.display_name || topStory.author?.username}{" "}
                    • {topStory.views} views
                  </div>
                </div>
              </div>
            </Link>
          )}

          {/* Sponsors Widget */}
          <div
            style={{
              background: "rgba(12, 6, 0, 0.75)",
              border: "1px solid rgba(212, 160, 23, 0.3)",
              borderRadius: "16px",
              padding: "15px",
              backdropFilter: "blur(10px)",
            }}
          >
            <h3
              style={{
                fontSize: "12px",
                fontWeight: "700",
                color: "#D4A017",
                margin: "0 0 10px 0",
                letterSpacing: "1px",
              }}
            >
              SPONSORED
            </h3>
            <SponsorsWidget />
          </div>
        </div>

        {/* Mobile Full Width News Feed */}
        <div style={{ gridColumn: "span 12" }} className="mobile-only">
          <div
            style={{
              background: "rgba(12, 6, 0, 0.75)",
              border: "1px solid rgba(212, 160, 23, 0.3)",
              borderRadius: "16px",
              padding: "15px",
              backdropFilter: "blur(10px)",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "800",
                color: "#FFD700",
                margin: "0 0 12px 0",
              }}
            >
              ⚡ LIVE ALPHA FEED
            </h3>
            <LiveNewsFeed />
          </div>
        </div>

        {/* Mobile Sponsors */}
        <div style={{ gridColumn: "span 12" }} className="mobile-only">
          <div
            style={{
              background: "rgba(12, 6, 0, 0.75)",
              border: "1px solid rgba(212, 160, 23, 0.3)",
              borderRadius: "16px",
              padding: "15px",
              backdropFilter: "blur(10px)",
            }}
          >
            <h3
              style={{
                fontSize: "12px",
                fontWeight: "700",
                color: "#D4A017",
                margin: "0 0 10px 0",
                letterSpacing: "1px",
              }}
            >
              SPONSORED
            </h3>
            <SponsorsWidget />
          </div>
        </div>
      </div>

      {/* FEATURED POSTS / ALPHA PLAYS */}
      {featuredPosts.length > 0 && (
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            padding: "0 20px 40px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "20px",
            }}
          >
            <h2
              style={{
                fontSize: "24px",
                fontWeight: "900",
                color: "#FFD700",
                margin: 0,
              }}
            >
              🎯 ALPHA PLAYS
            </h2>
            <Link
              href="/bullish-alpha/blog"
              style={{
                padding: "8px 16px",
                background: "rgba(212, 160, 23, 0.2)",
                border: "1px solid #D4A017",
                borderRadius: "8px",
                color: "#FFD700",
                fontWeight: "700",
                fontSize: "11px",
                textDecoration: "none",
              }}
            >
              VIEW ALL →
            </Link>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "15px",
            }}
          >
            {featuredPosts.slice(0, 6).map((post) => (
              <Link
                key={post.id}
                href={`/bullish-alpha/blog/${post.slug}`}
                style={{ textDecoration: "none" }}
              >
                <div
                  style={{
                    background: "rgba(12, 6, 0, 0.75)",
                    border: "1px solid rgba(212, 160, 23, 0.2)",
                    borderRadius: "12px",
                    overflow: "hidden",
                    transition: "all 0.2s",
                  }}
                >
                  {post.featured_image && (
                    <div
                      style={{
                        width: "100%",
                        height: "120px",
                        background: `url(${post.featured_image}) center/cover`,
                        opacity: 0.9,
                      }}
                    />
                  )}
                  <div style={{ padding: "15px" }}>
                    <div
                      style={{
                        fontSize: "10px",
                        fontWeight: "700",
                        color: "#8B5CF6",
                        marginBottom: "6px",
                        textTransform: "uppercase",
                      }}
                    >
                      {post.category || "ALPHA"}
                    </div>
                    <h4
                      style={{
                        fontSize: "13px",
                        fontWeight: "700",
                        color: "white",
                        margin: "0 0 8px 0",
                        lineHeight: "1.4",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {post.title}
                    </h4>
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        fontSize: "10px",
                        color: "#666",
                      }}
                    >
                      <span>👁 {post.views}</span>
                      <span>❤️ {post.likes}</span>
                      <span>💬 {post.comment_count}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* TOP GAINERS SECTION */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "40px 20px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "25px",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "28px",
                fontWeight: "900",
                color: "#FFD700",
                margin: 0,
              }}
            >
              🔥 TOP GAINERS
            </h2>
            <p style={{ fontSize: "13px", color: "#666", margin: "5px 0 0" }}>
              24h performance leaders
            </p>
          </div>
          <Link
            href="/bullish-alpha/markets"
            style={{
              padding: "10px 20px",
              background: "rgba(212, 160, 23, 0.2)",
              border: "1px solid #D4A017",
              borderRadius: "8px",
              color: "#FFD700",
              fontWeight: "700",
              fontSize: "12px",
              textDecoration: "none",
            }}
          >
            VIEW ALL →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "15px",
          }}
        >
          {topGainers.map((coin, index) => (
            <Link
              key={coin.symbol}
              href={`/bullish-alpha/${coin.symbol.toLowerCase()}`}
              style={{ textDecoration: "none" }}
            >
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.5)",
                  border: "1px solid rgba(212, 160, 23, 0.3)",
                  borderRadius: "12px",
                  padding: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "15px",
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #D4A017, #8B5CF6)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "900",
                    fontSize: "14px",
                    color: "#000",
                  }}
                >
                  {index + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: "800",
                      color: "white",
                      fontSize: "14px",
                    }}
                  >
                    {coin.symbol}
                  </div>
                  <div style={{ fontSize: "11px", color: "#888" }}>
                    {coin.config.name}
                  </div>
                </div>
                <div
                  style={{
                    fontWeight: "900",
                    fontSize: "16px",
                    color: "#00FF64",
                  }}
                >
                  +{coin.data?.change_24h?.toFixed(1)}%
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* TOP LOSERS */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "40px 20px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "25px",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "28px",
                fontWeight: "900",
                color: "#FF3232",
                margin: 0,
              }}
            >
              📉 TOP LOSERS
            </h2>
            <p style={{ fontSize: "13px", color: "#666", margin: "5px 0 0" }}>
              24h biggest decliners
            </p>
          </div>
          <Link
            href="/bullish-alpha/markets"
            style={{
              padding: "10px 20px",
              background: "rgba(255, 50, 50, 0.2)",
              border: "1px solid #FF3232",
              borderRadius: "8px",
              color: "#FF3232",
              fontWeight: "700",
              fontSize: "12px",
              textDecoration: "none",
            }}
          >
            VIEW ALL →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "15px",
          }}
        >
          {topLosers.map((coin, index) => (
            <Link
              key={coin.symbol}
              href={`/bullish-alpha/${coin.symbol.toLowerCase()}`}
              style={{ textDecoration: "none" }}
            >
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.5)",
                  border: "1px solid rgba(255, 50, 50, 0.3)",
                  borderRadius: "12px",
                  padding: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "15px",
                }}
              >
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #FF3232, #991b1b)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "900",
                    fontSize: "14px",
                    color: "#fff",
                  }}
                >
                  {index + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: "800",
                      color: "white",
                      fontSize: "14px",
                    }}
                  >
                    {coin.symbol}
                  </div>
                  <div style={{ fontSize: "11px", color: "#888" }}>
                    {coin.config.name}
                  </div>
                </div>
                <div
                  style={{
                    fontWeight: "900",
                    fontSize: "16px",
                    color: "#FF3232",
                  }}
                >
                  {coin.data?.change_24h?.toFixed(1)}%
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* DEGEN CTA SECTION */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "40px auto",
          padding: "0 20px",
        }}
      >
        <div
          style={{
            background:
              "linear-gradient(135deg, rgba(212, 160, 23, 0.3) 0%, rgba(139, 92, 246, 0.2) 100%)",
            border: "2px solid #D4A017",
            borderRadius: "20px",
            padding: "clamp(30px, 5vw, 60px)",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "10px",
              left: "10px",
              fontSize: "50px",
              animation: "rocketBounce 1s ease-in-out infinite",
            }}
          >
            🚀
          </div>

          <h2
            style={{
              fontSize: "clamp(24px, 4vw, 36px)",
              fontWeight: "900",
              color: "#FFD700",
              margin: "0 0 15px 0",
            }}
          >
            Ready to Ape In?
          </h2>

          <p
            style={{
              fontSize: "16px",
              color: "rgba(255, 255, 255, 0.8)",
              maxWidth: "500px",
              margin: "0 auto 25px",
            }}
          >
            Join the degens. Get real-time alpha, VWAP pricing, and exclusive
            market intel.
          </p>

          <div
            style={{
              display: "flex",
              gap: "15px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link
              href="/bullish-alpha/auth/register"
              style={{
                padding: "16px 40px",
                background: "linear-gradient(90deg, #D4A017, #FFD700)",
                color: "#000",
                fontWeight: "900",
                fontSize: "16px",
                textDecoration: "none",
                borderRadius: "10px",
                boxShadow: "0 0 30px rgba(212, 160, 23, 0.6)",
              }}
            >
              🐂 LFG - REGISTER NOW
            </Link>
            <Link
              href="/bullish-alpha/markets"
              style={{
                padding: "16px 40px",
                background: "transparent",
                color: "#FFD700",
                fontWeight: "800",
                fontSize: "16px",
                textDecoration: "none",
                borderRadius: "10px",
                border: "2px solid #D4A017",
              }}
            >
              Explore Markets
            </Link>
          </div>
        </div>
      </div>

      {/* QUICK STATS FOOTER BAR */}
      <div
        style={{
          background: "rgba(0, 0, 0, 0.8)",
          borderTop: "1px solid rgba(212, 160, 23, 0.3)",
          padding: "30px 20px",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "20px",
            textAlign: "center",
          }}
        >
          {[
            { value: "67+", label: "Exchanges" },
            { value: "50+", label: "Trading Pairs" },
            { value: "LIVE", label: "VWAP Data" },
            { value: "24/7", label: "Coverage" },
          ].map((stat) => (
            <div key={stat.label}>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: "900",
                  color: "#FFD700",
                  textShadow: "0 0 20px rgba(212, 160, 23, 0.5)",
                }}
              >
                {stat.value}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "#888",
                  fontWeight: "600",
                  letterSpacing: "1px",
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FOOTER */}
      <footer
        style={{
          background: "#000",
          borderTop: "2px solid #D4A017",
          padding: "40px 20px 30px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: "20px",
            fontWeight: "900",
            background: "linear-gradient(90deg, #FFD700, #D4A017)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            marginBottom: "15px",
          }}
        >
          🐂 BULLISH ALPHA
        </div>
        <p style={{ fontSize: "12px", color: "#666", margin: "0 0 15px" }}>
          "If it isn't bullish alpha, I'm charging gas fees!"
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "30px",
            flexWrap: "wrap",
          }}
        >
          {[
            { href: "/bullish-alpha/markets", label: "Markets" },
            { href: "/bullish-alpha/exchanges", label: "Exchanges" },
            { href: "/bullish-alpha/auth/login", label: "Sign In" },
            { href: "/bullish-alpha/auth/register", label: "Register" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                color: "#888",
                fontSize: "12px",
                textDecoration: "none",
                fontWeight: "600",
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div
          style={{
            marginTop: "30px",
            padding: "15px",
            background: "rgba(212, 160, 23, 0.1)",
            borderRadius: "8px",
            maxWidth: "500px",
            margin: "30px auto 0",
          }}
        >
          <div
            style={{ fontSize: "11px", color: "#D4A017", fontWeight: "700" }}
          >
            Powered by Interchained Network
          </div>
          <div style={{ fontSize: "10px", color: "#555", marginTop: "5px" }}>
            {isMounted ? formatTime() : "--:--:--"} UTC • Data from 67+
            exchanges
          </div>
        </div>
      </footer>

      {/* MOBILE MENU OVERLAY */}
      {mobileMenuOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.98)",
            zIndex: 200,
            padding: "80px 30px 30px",
            overflowY: "auto",
          }}
        >
          <button
            onClick={() => setMobileMenuOpen(false)}
            style={{
              position: "absolute",
              top: "20px",
              right: "20px",
              background: "linear-gradient(135deg, #D4A017, #8B5CF6)",
              border: "none",
              color: "white",
              fontSize: "28px",
              cursor: "pointer",
              width: "50px",
              height: "50px",
              borderRadius: "12px",
            }}
          >
            ×
          </button>

          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <img
              src="/bullish-alpha-logo.png"
              alt="BullishAlpha"
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                marginBottom: "15px",
              }}
            />
            <div
              style={{
                fontSize: "24px",
                fontWeight: "900",
                background: "linear-gradient(90deg, #FFD700, #D4A017)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              BULLISH ALPHA
            </div>
          </div>

          <nav
            style={{ display: "flex", flexDirection: "column", gap: "15px" }}
          >
            {[
              { href: "/bullish-alpha", label: "🔥 LIVE FEED" },
              { href: "/bullish-alpha/markets", label: "📈 ALL MARKETS" },
              { href: "/bullish-alpha/exchanges", label: "🏦 EXCHANGES" },
              { href: "/bullish-alpha/btc", label: "₿ BITCOIN" },
              { href: "/bullish-alpha/eth", label: "Ξ ETHEREUM" },
              { href: "/itrade", label: "🎮 iTRADE" },
              { href: "/launchpad", label: "🚀 iFUND" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  color: "white",
                  fontWeight: "700",
                  fontSize: "18px",
                  textDecoration: "none",
                  padding: "15px 20px",
                  background: "rgba(212, 160, 23, 0.1)",
                  border: "1px solid rgba(212, 160, 23, 0.3)",
                  borderRadius: "12px",
                  textAlign: "center",
                }}
              >
                {link.label}
              </Link>
            ))}

            <div style={{ height: "20px" }} />

            <Link
              href="/bullish-alpha/auth/login"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: "18px",
                color: "#FFD700",
                fontWeight: "800",
                fontSize: "16px",
                textDecoration: "none",
                border: "2px solid #D4A017",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              SIGN IN
            </Link>
            <Link
              href="/bullish-alpha/auth/register"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: "18px",
                background: "linear-gradient(135deg, #D4A017, #FFD700)",
                color: "#000",
                fontWeight: "900",
                fontSize: "16px",
                textDecoration: "none",
                borderRadius: "12px",
                textAlign: "center",
                boxShadow: "0 0 25px rgba(212, 160, 23, 0.5)",
              }}
            >
              🚀 JOIN NOW
            </Link>
          </nav>
        </div>
      )}

      <CookieConsent />
    </div>
  );
}
