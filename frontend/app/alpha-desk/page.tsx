"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useNewsWebSocket } from "./useNewsWebSocket";
import CookieConsent from "./components/CookieConsent";
import LiveNewsFeed from "./components/LiveNewsFeed";
import SponsorsWidget from "../components/iNEWS/SponsorsWidget";
import MarketHero from "./components/MarketHero";
import LuxuryGradientBackground from "./components/LuxuryGradientBackground";
import { ALL_COINS, COIN_CONFIG, getCoinDataKey } from "./config/coinConfig";
import { getApiUrl } from "@/lib/api";

interface FeedPost {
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
  created_at?: string;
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
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const [trendingPosts, setTrendingPosts] = useState<FeedPost[]>([]);
  const [featuredPosts, setFeaturedPosts] = useState<FeedPost[]>([]);
  const [latestPosts, setLatestPosts] = useState<FeedPost[]>([]);
  const [dropsPosts, setDropsPosts] = useState<FeedPost[]>([]);
  const [personalizedPosts, setPersonalizedPosts] = useState<FeedPost[]>([]);

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchAllFeeds = async () => {
      try {
        const [trendingRes, featuredRes, latestRes, dropsRes, personalizedRes] = await Promise.all([
          fetch(`${getApiUrl()}/api/inews/profiles/feed/trending?limit=6`),
          fetch(`${getApiUrl()}/api/inews/profiles/feed/featured?limit=8`),
          fetch(`${getApiUrl()}/api/inews/profiles/feed/latest?limit=12`),
          fetch(`${getApiUrl()}/api/inews/profiles/feed/drops?limit=10`),
          fetch(`${getApiUrl()}/api/inews/profiles/feed/personalized?limit=8`),
        ]);

        const [trendingData, featuredData, latestData, dropsData, personalizedData] = await Promise.all([
          trendingRes.json(),
          featuredRes.json(),
          latestRes.json(),
          dropsRes.json(),
          personalizedRes.json(),
        ]);

        if (trendingData.posts) setTrendingPosts(trendingData.posts);
        if (featuredData.posts) setFeaturedPosts(featuredData.posts);
        if (latestData.posts) setLatestPosts(latestData.posts);
        if (dropsData.posts) setDropsPosts(dropsData.posts);
        if (personalizedData.posts) setPersonalizedPosts(personalizedData.posts);
      } catch (error) {
        console.error("Failed to fetch feeds:", error);
      }
    };

    fetchAllFeeds();
    const interval = setInterval(fetchAllFeeds, 60000);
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

  const formatTimeAgo = (dateStr?: string) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0a12",
        color: "white",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        overflow: "auto",
        position: "relative",
      }}
    >
      <LuxuryGradientBackground />
      <div style={{ position: "relative", zIndex: 10 }}>
      
      <style jsx global>{`
        @keyframes luxuryPulse {
          0%, 100% {
            box-shadow: 0 0 20px rgba(212, 175, 100, 0.3), inset 0 0 20px rgba(212, 175, 100, 0.05);
          }
          50% {
            box-shadow: 0 0 40px rgba(212, 175, 100, 0.5), inset 0 0 30px rgba(212, 175, 100, 0.1);
          }
        }
        @keyframes textShimmer {
          0%, 100% { text-shadow: 0 0 10px rgba(212, 175, 100, 0.4); }
          50% { text-shadow: 0 0 25px rgba(212, 175, 100, 0.8), 0 0 40px rgba(160, 120, 200, 0.5); }
        }
        @keyframes floatGently {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes tickerScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-100%); }
        }
        @keyframes bloombergScrollLuxury {
          0% { transform: translateX(0); }
          100% { transform: translateX(-25%); }
        }
        .luxury-ticker-container {
          background: linear-gradient(180deg, #1a1520 0%, #0f0a14 100%);
          border-bottom: 2px solid rgba(212, 175, 100, 0.4);
          overflow: hidden;
          position: relative;
          height: 50px;
        }
        .luxury-ticker-track {
          display: flex;
          width: fit-content;
          animation: bloombergScrollLuxury 60s linear infinite;
          will-change: transform;
        }
        .luxury-ticker-container:hover .luxury-ticker-track {
          animation-play-state: paused;
        }
        .luxury-ticker-segment {
          display: flex;
          gap: 0;
          flex-shrink: 0;
        }
        .luxury-ticker-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 20px;
          height: 50px;
          border-right: 1px solid rgba(212, 175, 100, 0.15);
          cursor: pointer;
          transition: background 0.2s;
        }
        .luxury-ticker-item:hover {
          background: rgba(212, 175, 100, 0.1);
        }
        .luxury-ticker-logo {
          width: 20px;
          height: 20px;
          object-fit: contain;
        }
        .luxury-ticker-fallback {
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
        .luxury-ticker-symbol {
          font-size: 11px;
          font-weight: 800;
          color: #D4AF63;
          letter-spacing: 0.5px;
          font-family: monospace;
          min-width: 45px;
        }
        .luxury-ticker-price {
          font-size: 13px;
          font-weight: 700;
          color: #E8D5B7;
          font-family: monospace;
          min-width: 60px;
          text-align: right;
        }
        .luxury-ticker-change {
          font-size: 11px;
          font-weight: 700;
          font-family: monospace;
          min-width: 55px;
          text-align: right;
        }
        .luxury-ticker-change.positive {
          color: #84cc16;
        }
        .luxury-ticker-change.negative {
          color: #dc2626;
        }
        .luxury-card:hover {
          transform: scale(1.02);
          transition: transform 0.3s ease;
        }
        .luxury-border {
          border: 1px solid rgba(212, 175, 100, 0.3);
        }
        @media (max-width: 768px) {
          .desktop-only { display: none !important; }
        }
        @media (min-width: 769px) {
          .mobile-only { display: none !important; }
        }
      `}</style>

      {/* LUXURY BLOOMBERG-STYLE TICKER BAR */}
      <div className="luxury-ticker-container">
        <div className="luxury-ticker-track">
          {[...Array(4)].map((_, repeatIdx) => (
            <div key={repeatIdx} className="luxury-ticker-segment">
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
                    href={`/alpha-desk/${coinSymbol.toLowerCase()}`}
                    className="luxury-ticker-item"
                    style={{ textDecoration: 'none' }}
                  >
                    <div style={{ position: 'relative', width: '20px', height: '20px', flexShrink: 0 }}>
                      <img 
                        src={`/coin-logos/${coinSymbol.toLowerCase()}.png`}
                        alt={coinSymbol}
                        className="luxury-ticker-logo"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                          const fallback = target.nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                      <div className="luxury-ticker-fallback" style={{ background: config.color, display: 'none' }}>
                        {coinSymbol[0]}
                      </div>
                    </div>
                    <span className="luxury-ticker-symbol">{coinSymbol}</span>
                    <span className="luxury-ticker-price">
                      {coinData.vwap >= 1000 ? 
                        coinData.vwap.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 }) :
                        coinData.vwap >= 1 ?
                        coinData.vwap.toFixed(2) :
                        coinData.vwap.toFixed(4)
                      }
                    </span>
                    <span className={`luxury-ticker-change ${isPositive ? 'positive' : 'negative'}`}>
                      {isPositive ? '+' : ''}{change24h.toFixed(2)}%
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* NAVIGATION */}
      <div
        style={{
          background: "rgba(10, 10, 18, 0.95)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(212, 175, 100, 0.2)",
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
            height: "75px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <div
              style={{
                width: "55px",
                height: "55px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, rgba(212, 175, 100, 0.3) 0%, rgba(160, 120, 200, 0.2) 100%)",
                padding: "3px",
                animation: "luxuryPulse 3s infinite",
              }}
            >
              <img
                src="/alpha-desk-logo.png"
                alt="AlphaDesk"
                style={{ width: "100%", height: "100%", borderRadius: "10px", objectFit: "cover" }}
              />
            </div>
            <div className="desktop-only">
              <div
                style={{
                  fontSize: "22px",
                  fontWeight: "800",
                  background: "linear-gradient(90deg, #D4AF63, #E8D5B7, #D4AF63)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  letterSpacing: "1px",
                }}
              >
                ALPHA DESK
              </div>
              <div style={{ fontSize: "10px", color: "#9B8EC4", fontWeight: "600", letterSpacing: "3px" }}>
                MARKET INTELLIGENCE 3.0
              </div>
            </div>
          </div>

          <nav className="desktop-only" style={{ display: "flex", gap: "25px", alignItems: "center" }}>
            {[
              { href: "/alpha-desk", label: "◆ LIVE", active: true },
              { href: "/alpha-desk/markets", label: "📈 MARKETS" },
              { href: "/alpha-desk/exchanges", label: "🏛 EXCHANGES" },
              { href: "/alpha-desk/blog", label: "📰 NEWS" },
              { href: "/itrade", label: "🎮 iTRADE" },
              { href: "/launchpad", label: "🚀 iFUND" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  color: link.active ? "#D4AF63" : "#B8A080",
                  fontWeight: "700",
                  fontSize: "12px",
                  textDecoration: "none",
                  letterSpacing: "1px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  background: link.active ? "rgba(212, 175, 100, 0.15)" : "transparent",
                  border: link.active ? "1px solid rgba(212, 175, 100, 0.3)" : "1px solid transparent",
                  transition: "all 0.2s",
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="desktop-only" style={{ display: "flex", gap: "12px" }}>
            <Link
              href="/alpha-desk/auth/login"
              style={{
                padding: "10px 22px",
                color: "#D4AF63",
                fontWeight: "700",
                fontSize: "12px",
                textDecoration: "none",
                border: "1px solid rgba(212, 175, 100, 0.4)",
                borderRadius: "8px",
                letterSpacing: "1px",
              }}
            >
              SIGN IN
            </Link>
            <Link
              href="/alpha-desk/auth/register"
              style={{
                padding: "10px 22px",
                background: "linear-gradient(135deg, #D4AF63 0%, #B8965A 100%)",
                color: "#0a0a12",
                fontWeight: "800",
                fontSize: "12px",
                textDecoration: "none",
                borderRadius: "8px",
                letterSpacing: "1px",
                boxShadow: "0 0 20px rgba(212, 175, 100, 0.3)",
              }}
            >
              ✦ JOIN NOW
            </Link>
          </div>

          <button
            className="mobile-only"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: "linear-gradient(135deg, #D4AF63, #9B8EC4)",
              border: "none",
              color: "#0a0a12",
              fontSize: "22px",
              cursor: "pointer",
              padding: "10px 15px",
              borderRadius: "8px",
            }}
          >
            ☰
          </button>
        </div>
      </div>

      {/* HERO SECTION */}
      <div style={{ padding: "50px 20px 40px", textAlign: "center", position: "relative" }}>
        <div
          style={{
            position: "absolute",
            top: "20%",
            left: "15%",
            width: "6px",
            height: "6px",
            background: "#D4AF63",
            borderRadius: "50%",
            animation: "floatGently 4s ease-in-out infinite",
            boxShadow: "0 0 15px #D4AF63",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "35%",
            right: "12%",
            width: "10px",
            height: "10px",
            background: "#9B8EC4",
            borderRadius: "50%",
            animation: "floatGently 5s ease-in-out infinite 1s",
            boxShadow: "0 0 20px #9B8EC4",
          }}
        />

        <div style={{ fontSize: "11px", color: "#9B8EC4", fontWeight: "700", letterSpacing: "5px", marginBottom: "20px" }}>
          PREMIUM MARKET INTELLIGENCE
        </div>

        <img
          src="/alpha-desk-logo.png"
          alt="Alpha Desk Logo"
          style={{
            width: "clamp(266px, 53vw, 465px)",
            height: "auto",
            marginBottom: "-15px",
            borderRadius: "20px",
            filter: "drop-shadow(0 0 40px rgba(212, 175, 100, 0.6)) drop-shadow(0 0 80px rgba(160, 120, 200, 0.4))",
          }}
        />

        <h1
          style={{
            fontSize: "clamp(36px, 7vw, 72px)",
            fontWeight: "900",
            margin: "-20px 0 15px 0",
            lineHeight: "1.1",
            background: "linear-gradient(180deg, #D4AF63 0%, #E8D5B7 40%, #B8965A 70%, #9B8EC4 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            animation: "textShimmer 4s ease-in-out infinite",
          }}
        >
          ALPHA DESK
        </h1>

        <p style={{ fontSize: "clamp(14px, 2.5vw, 18px)", color: "#B8A080", fontWeight: "500", margin: "0 0 10px 0" }}>
          Your Gateway to Premium Market Intelligence
        </p>

        <p style={{ fontSize: "13px", color: "rgba(255, 255, 255, 0.5)", maxWidth: "550px", margin: "15px auto 0" }}>
          Real-time VWAP from 67+ exchanges • Institutional-grade analytics • Breaking crypto news
        </p>
      </div>

      {/* SCROLLING NEWS TICKER - Latest Headlines */}
      {latestPosts.length > 0 && (
        <div
          className="breaking-ticker-container"
          style={{
            background: "rgba(20, 15, 25, 0.8)",
            borderTop: "1px solid rgba(212, 175, 100, 0.2)",
            borderBottom: "1px solid rgba(212, 175, 100, 0.2)",
            padding: "12px 0",
            overflow: "hidden",
            marginBottom: "30px",
          }}
        >
          <div className="breaking-ticker-inner" style={{ display: "flex", alignItems: "center" }}>
            <div
              className="breaking-label"
              style={{
                background: "linear-gradient(90deg, #D4AF63, #B8965A)",
                color: "#0a0a12",
                padding: "6px 16px",
                fontWeight: "800",
                fontSize: "11px",
                letterSpacing: "1px",
                marginRight: "20px",
                flexShrink: 0,
              }}
            >
              📰 BREAKING
            </div>
            <div style={{ overflow: "hidden", flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  gap: "60px",
                  animation: "tickerScroll 60s linear infinite",
                  whiteSpace: "nowrap",
                }}
              >
                {[...latestPosts, ...latestPosts].map((post, i) => (
                  <Link
                    key={`${post.id}-${i}`}
                    href={`/alpha-desk/blog/${post.slug}`}
                    style={{
                      color: "#E8D5B7",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: "500",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ color: "#9B8EC4" }}>◆</span>
                    {post.title}
                    <span style={{ color: "#666", fontSize: "11px" }}>{formatTimeAgo(post.created_at)}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <style>{`
            @media (max-width: 768px) {
              .breaking-ticker-inner {
                flex-direction: column !important;
                align-items: flex-start !important;
                gap: 10px;
                padding: 0 16px;
              }
              .breaking-label {
                margin-right: 0 !important;
                margin-bottom: 0 !important;
              }
            }
          `}</style>
        </div>
      )}

      {/* HERO SPOTLIGHT - Top Trending Story */}
      {trendingPosts.length > 0 && (
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 20px 40px" }}>
          <Link href={`/alpha-desk/blog/${trendingPosts[0].slug}`} style={{ textDecoration: "none" }}>
            <div
              style={{
                background: "linear-gradient(135deg, rgba(212, 175, 100, 0.15) 0%, rgba(160, 120, 200, 0.1) 100%)",
                border: "2px solid rgba(212, 175, 100, 0.4)",
                borderRadius: "20px",
                overflow: "hidden",
                display: "grid",
                gridTemplateColumns: trendingPosts[0].featured_image ? "1fr 1fr" : "1fr",
                gap: "0",
                minHeight: "280px",
              }}
              className="luxury-card"
            >
              {trendingPosts[0].featured_image && (
                <div
                  style={{
                    background: `url(${trendingPosts[0].featured_image}) center/cover`,
                    minHeight: "280px",
                  }}
                />
              )}
              <div style={{ padding: "35px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div
                  style={{
                    display: "inline-block",
                    background: "linear-gradient(90deg, #D4AF63, #B8965A)",
                    color: "#0a0a12",
                    padding: "5px 14px",
                    borderRadius: "20px",
                    fontSize: "10px",
                    fontWeight: "800",
                    letterSpacing: "1px",
                    marginBottom: "15px",
                    width: "fit-content",
                  }}
                >
                  🔥 TRENDING NOW
                </div>
                <h2 style={{ fontSize: "clamp(22px, 3vw, 32px)", fontWeight: "800", color: "#fff", margin: "0 0 12px 0", lineHeight: "1.3" }}>
                  {trendingPosts[0].title}
                </h2>
                <p style={{ fontSize: "14px", color: "#888", margin: "0 0 15px 0", lineHeight: "1.6" }}>
                  {trendingPosts[0].excerpt?.slice(0, 150)}...
                </p>
                <div style={{ display: "flex", gap: "15px", fontSize: "12px", color: "#666" }}>
                  <span>👁 {trendingPosts[0].views} views</span>
                  <span>❤️ {trendingPosts[0].likes}</span>
                  <span>💬 {trendingPosts[0].comment_count}</span>
                </div>
              </div>
            </div>
          </Link>
        </div>
      )}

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
        className="alpha-price-cards-grid"
      >
        {[
          { symbol: "BTC", name: "Bitcoin", data: btc_usdt },
          { symbol: "ETH", name: "Ethereum", data: eth_usdt },
          { symbol: "BNB", name: "BNB Chain", data: bnb_usdt },
          { symbol: "ITC", name: "Interchained", data: websocketData.itc_usdt },
          { symbol: "WITC", name: "Wrapped ITC", data: websocketData.witc_usdt },
        ].map((coin) => {
          const isPositive = (coin.data?.change_24h ?? 0) >= 0;
          const sparkColor = isPositive ? "#64C896" : "#C86464";
          
          return (
            <Link key={coin.symbol} href={`/alpha-desk/${coin.symbol.toLowerCase()}`} style={{ textDecoration: "none" }}>
              <div
                className="luxury-card"
                style={{
                  background: "linear-gradient(135deg, rgba(212, 175, 100, 0.1) 0%, rgba(160, 120, 200, 0.08) 100%)",
                  border: "1px solid rgba(212, 175, 100, 0.3)",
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
                    opacity: 0.5,
                  }}
                >
                  <defs>
                    <linearGradient id={`alpha-spark-${coin.symbol}`} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={sparkColor} stopOpacity="0.4" />
                      <stop offset="100%" stopColor={sparkColor} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d={isPositive 
                      ? "M0,35 L10,32 L20,28 L30,30 L40,25 L50,22 L60,18 L70,20 L80,15 L90,12 L100,8 L100,40 L0,40 Z"
                      : "M0,10 L10,15 L20,12 L30,18 L40,22 L50,25 L60,28 L70,26 L80,30 L90,33 L100,35 L100,40 L0,40 Z"
                    }
                    fill={`url(#alpha-spark-${coin.symbol})`}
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
                      <div style={{ fontSize: "16px", fontWeight: "800", color: "#D4AF63" }}>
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
                          fontWeight: "700",
                          background: isPositive ? "rgba(100, 200, 150, 0.15)" : "rgba(200, 100, 100, 0.15)",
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
          .alpha-price-cards-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* COIN SEARCH BAR */}
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 20px 30px", position: "relative", zIndex: 50 }}>
        <div style={{ position: "relative", maxWidth: "500px", margin: "0 auto" }}>
          <input
            type="text"
            placeholder="◆ Search 50+ coins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            style={{
              width: "100%",
              background: "rgba(15, 12, 20, 0.9)",
              border: "1px solid rgba(212, 175, 100, 0.3)",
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
              background: "rgba(15, 12, 20, 0.98)",
              border: "1px solid rgba(212, 175, 100, 0.3)",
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
                      href={`/alpha-desk/${symbol.toLowerCase()}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "12px 16px",
                        textDecoration: "none",
                        borderBottom: "1px solid rgba(212, 175, 100, 0.15)",
                      }}
                    >
                      <img 
                        src={`/coin-logos/${symbol.toLowerCase()}.png`}
                        alt={symbol}
                        style={{ width: "32px", height: "32px", borderRadius: "50%" }}
                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "14px", fontWeight: "700", color: "#D4AF63" }}>{config.name}</div>
                        <div style={{ fontSize: "11px", color: "#888" }}>{symbol}/USDT</div>
                      </div>
                      {coinData && (
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "14px", fontWeight: "700", color: "white" }}>
                            ${coinData.vwap >= 1000 ? coinData.vwap.toLocaleString(undefined, { maximumFractionDigits: 0 }) : coinData.vwap >= 1 ? coinData.vwap.toFixed(2) : coinData.vwap.toFixed(4)}
                          </div>
                          {coinData.change_24h !== undefined && (
                            <div style={{ fontSize: "11px", fontWeight: "700", color: coinData.change_24h >= 0 ? "#64C896" : "#C86464" }}>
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

      {/* MARKET HERO - Charts Rolodex */}
      <MarketHero websocketData={websocketData} />

      {/* TOP GAINERS */}
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "25px" }}>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#D4AF63", margin: 0 }}>📈 TOP GAINERS</h2>
            <p style={{ fontSize: "12px", color: "#666", margin: "5px 0 0" }}>24h performance leaders</p>
          </div>
          <Link
            href="/alpha-desk/markets"
            style={{
              padding: "8px 18px",
              background: "rgba(212, 175, 100, 0.15)",
              border: "1px solid rgba(212, 175, 100, 0.3)",
              borderRadius: "8px",
              color: "#D4AF63",
              fontWeight: "700",
              fontSize: "11px",
              textDecoration: "none",
            }}
          >
            VIEW ALL →
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
          {topGainers.map((coin, index) => (
            <Link key={coin.symbol} href={`/alpha-desk/${coin.symbol.toLowerCase()}`} style={{ textDecoration: "none" }}>
              <div
                style={{
                  background: "rgba(15, 12, 20, 0.8)",
                  border: "1px solid rgba(212, 175, 100, 0.2)",
                  borderRadius: "12px",
                  padding: "18px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "30px",
                    height: "30px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #D4AF63, #9B8EC4)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "800",
                    fontSize: "13px",
                    color: "#0a0a12",
                  }}
                >
                  {index + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "700", color: "white", fontSize: "14px" }}>{coin.symbol}</div>
                  <div style={{ fontSize: "10px", color: "#666" }}>{coin.config.name}</div>
                </div>
                <div style={{ fontWeight: "800", fontSize: "15px", color: "#64C896" }}>
                  +{coin.data?.change_24h?.toFixed(1)}%
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* TOP LOSERS */}
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "25px" }}>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#dc2626", margin: 0 }}>📉 TOP LOSERS</h2>
            <p style={{ fontSize: "12px", color: "#666", margin: "5px 0 0" }}>24h biggest decliners</p>
          </div>
          <Link
            href="/alpha-desk/markets"
            style={{
              padding: "8px 18px",
              background: "rgba(220, 38, 38, 0.15)",
              border: "1px solid rgba(220, 38, 38, 0.3)",
              borderRadius: "8px",
              color: "#dc2626",
              fontWeight: "700",
              fontSize: "11px",
              textDecoration: "none",
            }}
          >
            VIEW ALL →
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px" }}>
          {topLosers.map((coin, index) => (
            <Link key={coin.symbol} href={`/alpha-desk/${coin.symbol.toLowerCase()}`} style={{ textDecoration: "none" }}>
              <div
                style={{
                  background: "rgba(15, 12, 20, 0.8)",
                  border: "1px solid rgba(220, 38, 38, 0.2)",
                  borderRadius: "12px",
                  padding: "18px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    width: "30px",
                    height: "30px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #dc2626, #991b1b)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "800",
                    fontSize: "13px",
                    color: "#fff",
                  }}
                >
                  {index + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "700", color: "white", fontSize: "14px" }}>{coin.symbol}</div>
                  <div style={{ fontSize: "10px", color: "#666" }}>{coin.config.name}</div>
                </div>
                <div style={{ fontWeight: "800", fontSize: "15px", color: "#dc2626" }}>
                  {coin.data?.change_24h?.toFixed(1)}%
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* FEATURED POSTS - Pinterest Card Grid */}
      {featuredPosts.length > 0 && (
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "40px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "25px" }}>
            <div>
              <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#D4AF63", margin: 0 }}>⭐ FEATURED STORIES</h2>
              <p style={{ fontSize: "12px", color: "#666", margin: "5px 0 0" }}>Curated by our editorial team</p>
            </div>
            <Link
              href="/alpha-desk/blog"
              style={{
                padding: "8px 18px",
                background: "rgba(212, 175, 100, 0.15)",
                border: "1px solid rgba(212, 175, 100, 0.3)",
                borderRadius: "8px",
                color: "#D4AF63",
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
              gap: "20px",
            }}
          >
            {featuredPosts.slice(0, 8).map((post) => (
              <Link key={post.id} href={`/alpha-desk/blog/${post.slug}`} style={{ textDecoration: "none" }}>
                <div
                  className="luxury-card"
                  style={{
                    background: "rgba(15, 12, 20, 0.8)",
                    border: "1px solid rgba(212, 175, 100, 0.15)",
                    borderRadius: "14px",
                    overflow: "hidden",
                  }}
                >
                  {post.featured_image && (
                    <div style={{ width: "100%", height: "150px", background: `url(${post.featured_image}) center/cover` }} />
                  )}
                  <div style={{ padding: "18px" }}>
                    <div style={{ fontSize: "10px", fontWeight: "700", color: "#9B8EC4", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
                      {post.category || "NEWS"}
                    </div>
                    <h4
                      style={{
                        fontSize: "14px",
                        fontWeight: "700",
                        color: "white",
                        margin: "0 0 10px 0",
                        lineHeight: "1.4",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {post.title}
                    </h4>
                    <div style={{ display: "flex", gap: "12px", fontSize: "11px", color: "#555" }}>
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

      {/* CONTENT GRID - Live Feed + Sidebar */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "20px 20px 40px",
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          gap: "25px",
        }}
      >
        {/* Terminal-Style Drops Feed */}
        <div style={{ gridColumn: "span 8" }} className="desktop-only">
          <div
            style={{
              background: "rgba(8, 6, 12, 0.9)",
              border: "1px solid rgba(212, 175, 100, 0.2)",
              borderRadius: "16px",
              padding: "25px",
              backdropFilter: "blur(10px)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "16px", fontWeight: "800", color: "#D4AF63", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                🔥 DROPS FEED
                <span style={{ fontSize: "10px", color: "#64C896", fontWeight: "600" }}>● LIVE</span>
              </h3>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {dropsPosts.slice(0, 8).map((post, i) => (
                <Link key={post.id} href={`/alpha-desk/blog/${post.slug}`} style={{ textDecoration: "none" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "15px",
                      padding: "12px 15px",
                      background: i % 2 === 0 ? "rgba(212, 175, 100, 0.05)" : "transparent",
                      borderRadius: "8px",
                      borderLeft: "3px solid rgba(212, 175, 100, 0.4)",
                    }}
                  >
                    <div style={{ fontSize: "10px", color: "#666", fontFamily: "monospace", width: "50px" }}>
                      {formatTimeAgo(post.created_at)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "13px", fontWeight: "600", color: "#E8D5B7", lineHeight: "1.4" }}>
                        {post.title}
                      </div>
                      <div style={{ fontSize: "10px", color: "#666", marginTop: "4px" }}>
                        {post.author?.display_name || post.author?.username} • {post.category}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", fontSize: "10px", color: "#555" }}>
                      <span>👁 {post.views}</span>
                      <span>❤️ {post.likes}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ gridColumn: "span 4" }} className="desktop-only">
          {/* Compact Headlines List */}
          <div
            style={{
              background: "rgba(8, 6, 12, 0.9)",
              border: "1px solid rgba(212, 175, 100, 0.2)",
              borderRadius: "16px",
              padding: "20px",
              marginBottom: "20px",
            }}
          >
            <h3 style={{ fontSize: "14px", fontWeight: "800", color: "#D4AF63", margin: "0 0 15px 0" }}>
              📋 LATEST HEADLINES
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {latestPosts.slice(0, 6).map((post) => (
                <Link key={post.id} href={`/alpha-desk/blog/${post.slug}`} style={{ textDecoration: "none" }}>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      color: "#B8A080",
                      lineHeight: "1.4",
                      padding: "8px 0",
                      borderBottom: "1px solid rgba(212, 175, 100, 0.1)",
                    }}
                  >
                    {post.title}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Sponsors */}
          <div
            style={{
              background: "rgba(8, 6, 12, 0.9)",
              border: "1px solid rgba(212, 175, 100, 0.2)",
              borderRadius: "16px",
              padding: "15px",
            }}
          >
            <h3 style={{ fontSize: "11px", fontWeight: "700", color: "#666", margin: "0 0 10px 0", letterSpacing: "1px" }}>
              SPONSORED
            </h3>
            <SponsorsWidget />
          </div>
        </div>

        {/* Mobile Full Width */}
        <div style={{ gridColumn: "span 12" }} className="mobile-only">
          <div
            style={{
              background: "rgba(8, 6, 12, 0.9)",
              border: "1px solid rgba(212, 175, 100, 0.2)",
              borderRadius: "16px",
              padding: "18px",
            }}
          >
            <h3 style={{ fontSize: "15px", fontWeight: "800", color: "#D4AF63", margin: "0 0 15px 0" }}>
              🔥 LIVE FEED
            </h3>
            <LiveNewsFeed />
          </div>
        </div>

        {/* Mobile Sponsors */}
        <div style={{ gridColumn: "span 12" }} className="mobile-only">
          <div
            style={{
              background: "rgba(8, 6, 12, 0.9)",
              border: "1px solid rgba(212, 175, 100, 0.2)",
              borderRadius: "16px",
              padding: "15px",
            }}
          >
            <h3 style={{ fontSize: "11px", fontWeight: "700", color: "#D4AF63", margin: "0 0 10px 0", letterSpacing: "1px" }}>
              SPONSORED
            </h3>
            <SponsorsWidget />
          </div>
        </div>
      </div>

      {/* CTA SECTION */}
      <div style={{ maxWidth: "1400px", margin: "40px auto", padding: "0 20px" }}>
        <div
          style={{
            background: "linear-gradient(135deg, rgba(212, 175, 100, 0.2) 0%, rgba(160, 120, 200, 0.15) 100%)",
            border: "2px solid rgba(212, 175, 100, 0.4)",
            borderRadius: "20px",
            padding: "clamp(30px, 5vw, 55px)",
            textAlign: "center",
          }}
        >
          <h2 style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: "800", color: "#D4AF63", margin: "0 0 15px 0" }}>
            Experience Premium Market Intelligence
          </h2>
          <p style={{ fontSize: "15px", color: "rgba(255, 255, 255, 0.7)", maxWidth: "500px", margin: "0 auto 25px" }}>
            Join thousands of traders accessing real-time VWAP data and exclusive market insights.
          </p>
          <div style={{ display: "flex", gap: "15px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href="/alpha-desk/auth/register"
              style={{
                padding: "14px 35px",
                background: "linear-gradient(90deg, #D4AF63, #B8965A)",
                color: "#0a0a12",
                fontWeight: "800",
                fontSize: "14px",
                textDecoration: "none",
                borderRadius: "10px",
                boxShadow: "0 0 25px rgba(212, 175, 100, 0.4)",
              }}
            >
              ✦ GET STARTED FREE
            </Link>
            <Link
              href="/alpha-desk/markets"
              style={{
                padding: "14px 35px",
                background: "transparent",
                color: "#D4AF63",
                fontWeight: "700",
                fontSize: "14px",
                textDecoration: "none",
                borderRadius: "10px",
                border: "2px solid rgba(212, 175, 100, 0.4)",
              }}
            >
              Explore Markets
            </Link>
          </div>
        </div>
      </div>

      {/* STATS BAR */}
      <div
        style={{
          background: "rgba(8, 6, 12, 0.9)",
          borderTop: "1px solid rgba(212, 175, 100, 0.2)",
          padding: "30px 20px",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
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
              <div style={{ fontSize: "26px", fontWeight: "800", color: "#D4AF63", textShadow: "0 0 15px rgba(212, 175, 100, 0.3)" }}>
                {stat.value}
              </div>
              <div style={{ fontSize: "11px", color: "#666", fontWeight: "600", letterSpacing: "1px" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* FOOTER */}
      <footer
        style={{
          background: "#0a0a12",
          borderTop: "2px solid rgba(212, 175, 100, 0.3)",
          padding: "40px 20px 30px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: "20px",
            fontWeight: "800",
            background: "linear-gradient(90deg, #D4AF63, #E8D5B7)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            marginBottom: "15px",
          }}
        >
          📊 ALPHA DESK
        </div>
        <p style={{ fontSize: "12px", color: "#555", margin: "0 0 15px" }}>
          Premium Market Intelligence • Real-Time Data
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "30px", flexWrap: "wrap" }}>
          {[
            { href: "/alpha-desk/markets", label: "Markets" },
            { href: "/alpha-desk/exchanges", label: "Exchanges" },
            { href: "/alpha-desk/auth/login", label: "Sign In" },
            { href: "/alpha-desk/auth/register", label: "Register" },
          ].map((link) => (
            <Link key={link.href} href={link.href} style={{ color: "#666", fontSize: "12px", textDecoration: "none", fontWeight: "600" }}>
              {link.label}
            </Link>
          ))}
        </div>
        <div
          style={{
            marginTop: "25px",
            padding: "15px",
            background: "rgba(212, 175, 100, 0.08)",
            borderRadius: "8px",
            maxWidth: "450px",
            margin: "25px auto 0",
          }}
        >
          <div style={{ fontSize: "11px", color: "#B8965A", fontWeight: "700" }}>Powered by Interchained Network</div>
          <div style={{ fontSize: "10px", color: "#444", marginTop: "5px" }}>
            {isMounted ? formatTime() : "--:--:--"} UTC • Data from 67+ exchanges
          </div>
        </div>
      </footer>

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(10, 10, 18, 0.98)",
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
              background: "linear-gradient(135deg, #D4AF63, #9B8EC4)",
              border: "none",
              color: "#0a0a12",
              fontSize: "26px",
              cursor: "pointer",
              width: "50px",
              height: "50px",
              borderRadius: "12px",
            }}
          >
            ×
          </button>

          <div style={{ textAlign: "center", marginBottom: "35px" }}>
            <img src="/alpha-desk-logo.png" alt="AlphaDesk" style={{ width: "70px", height: "70px", borderRadius: "12px", marginBottom: "15px" }} />
            <div
              style={{
                fontSize: "22px",
                fontWeight: "800",
                background: "linear-gradient(90deg, #D4AF63, #E8D5B7)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              ALPHA DESK
            </div>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[
              { href: "/alpha-desk", label: "◆ LIVE FEED" },
              { href: "/alpha-desk/markets", label: "📈 ALL MARKETS" },
              { href: "/alpha-desk/exchanges", label: "🏛 EXCHANGES" },
              { href: "/alpha-desk/blog", label: "📰 NEWS" },
              { href: "/alpha-desk/btc", label: "₿ BITCOIN" },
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
                  fontSize: "16px",
                  textDecoration: "none",
                  padding: "15px 20px",
                  background: "rgba(212, 175, 100, 0.1)",
                  border: "1px solid rgba(212, 175, 100, 0.2)",
                  borderRadius: "12px",
                  textAlign: "center",
                }}
              >
                {link.label}
              </Link>
            ))}

            <div style={{ height: "15px" }} />

            <Link
              href="/alpha-desk/auth/login"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: "16px",
                color: "#D4AF63",
                fontWeight: "700",
                fontSize: "15px",
                textDecoration: "none",
                border: "2px solid rgba(212, 175, 100, 0.4)",
                borderRadius: "12px",
                textAlign: "center",
              }}
            >
              SIGN IN
            </Link>
            <Link
              href="/alpha-desk/auth/register"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                padding: "16px",
                background: "linear-gradient(135deg, #D4AF63, #B8965A)",
                color: "#0a0a12",
                fontWeight: "800",
                fontSize: "15px",
                textDecoration: "none",
                borderRadius: "12px",
                textAlign: "center",
                boxShadow: "0 0 20px rgba(212, 175, 100, 0.4)",
              }}
            >
              ✦ JOIN NOW
            </Link>
          </nav>
        </div>
      )}

      </div>
      <CookieConsent />
    </div>
  );
}
