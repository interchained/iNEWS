"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useNewsWebSocket } from "../useNewsWebSocket";
import axios from "axios";
import { useRouter } from "next/navigation";
import OrderBook from "../../components/iNEWS/OrderBook";
import DepthChart from "../../components/iNEWS/DepthChart";
import VWAPChart from "../../components/iNEWS/VWAPChart";
import NewsNavigation from "../components/NewsNavigation";
import SponsorsWidget from "../../components/iNEWS/SponsorsWidget";
import { getApiUrl } from "@/lib/api";

interface ArbitrageOpp {
  buy_exchange: string;
  sell_exchange: string;
  profit_percent: number;
  buy_price: number;
  sell_price: number;
}

import { COIN_CONFIG, getCoinDataKey, ALL_COINS } from "../config/coinConfig";

export default function CoinExplorerPage({
  params,
}: {
  params: Promise<{ coin: string }>;
}) {
  const router = useRouter();
  const wsData = useNewsWebSocket();
  const { connected, sendMessage } = wsData;

  // Next.js 15: Unwrap params
  const [coinTicker, setCoinTicker] = useState("");
  const [coinConfig, setCoinConfig] = useState<
    (typeof COIN_CONFIG)[keyof typeof COIN_CONFIG] | null
  >(null);

  useEffect(() => {
    params.then((p) => {
      const ticker = p.coin.toUpperCase();
      const config = COIN_CONFIG[ticker] || null;

      if (!config) {
        router.push("/news");
        return;
      }

      setCoinTicker(ticker);
      setCoinConfig(config);
    });
  }, [params, router]);

  // Request historical VWAP data when WebSocket connects and coin is set
  useEffect(() => {
    if (connected && coinConfig && sendMessage) {
      const symbol = `${coinConfig.symbol}/USDT`;
      console.log(`📊 Requesting historical VWAP for ${symbol}...`);
      sendMessage({
        action: "get_history",
        symbol: symbol,
      });
    }
  }, [connected, coinConfig, sendMessage]);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedTimespan, setSelectedTimespan] = useState<'1H' | '12H' | '24H' | '7D'>('7D');

  // Get the correct data based on coin from WebSocket (dynamic for all 50 coins)
  const coinData = coinConfig
    ? wsData[getCoinDataKey(coinConfig.symbol)]
    : null;

  // Get per-coin orderbook from WebSocket (dynamic)
  const orderBook = coinConfig
    ? wsData[`${coinConfig.symbol.toLowerCase()}Orderbook`]
    : null;

  // Get per-coin arbitrage from WebSocket (dynamic)
  const arbitrage = coinConfig
    ? (wsData[`${coinConfig.symbol.toLowerCase()}Arbitrage`] || []).slice(0, 5)
    : [];

  // Get historical VWAP data based on coin (dynamic)
  const getHistoryForCoin = () => {
    if (!coinConfig) return [];
    return wsData[`${coinConfig.symbol.toLowerCase()}History`] || [];
  };

  // Filter history based on selected timespan
  const getFilteredHistory = () => {
    const history = getHistoryForCoin();
    if (history.length === 0) return [];

    const now = Math.floor(Date.now() / 1000);
    let cutoffTime = now;

    switch (selectedTimespan) {
      case '1H':
        cutoffTime = now - (60 * 60); // 1 hour ago
        break;
      case '12H':
        cutoffTime = now - (12 * 60 * 60); // 12 hours ago
        break;
      case '24H':
        cutoffTime = now - (24 * 60 * 60); // 24 hours ago
        break;
      case '7D':
        cutoffTime = now - (7 * 24 * 60 * 60); // 7 days ago
        break;
    }

    return history.filter(item => item.time >= cutoffTime);
  };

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
    });
  };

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

  const formatVolume = (volumeUSD: number) => {
    if (typeof volumeUSD !== 'number' || isNaN(volumeUSD)) return '---';
    
    const absVolume = Math.abs(volumeUSD);
    
    if (absVolume >= 1e12) {
      return `$${(volumeUSD / 1e12).toFixed(2)}T`;
    } else if (absVolume >= 1e9) {
      return `$${(volumeUSD / 1e9).toFixed(2)}B`;
    } else if (absVolume >= 1e6) {
      return `$${(volumeUSD / 1e6).toFixed(2)}M`;
    } else if (absVolume >= 1e3) {
      return `$${(volumeUSD / 1e3).toFixed(2)}k`;
    } else {
      return `$${volumeUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  // Show loading while params are being resolved
  if (!coinConfig) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          color: "#fff",
          fontSize: "18px",
          fontWeight: 600,
        }}
      >
        Loading...
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* TOP BREAKING NEWS BAR */}
      <NewsNavigation activeTab="coin" subtitle="Coin Explorer" />

      {/* MAIN CONTENT */}
      <div className="main-content">
        {/* Header */}
        <div className="page-header">
          <div className="header-title-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {/* Coin Logo */}
              <img 
                src={`/coin-logos/${coinConfig.symbol.toLowerCase()}.png`}
                alt={coinConfig.symbol}
                style={{ 
                  width: '48px', 
                  height: '48px', 
                  borderRadius: '50%',
                  border: `2px solid ${coinConfig.color}`,
                  boxShadow: `0 0 20px ${coinConfig.color}40`
                }}
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = 'none';
                  const fallback = target.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div style={{
                display: 'none',
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: coinConfig.color,
                color: 'white',
                fontSize: '20px',
                fontWeight: '900',
                alignItems: 'center',
                justifyContent: 'center',
                border: `2px solid ${coinConfig.color}`,
                boxShadow: `0 0 20px ${coinConfig.color}40`
              }}>
                {coinConfig.symbol[0]}
              </div>
              
              <h1 className="page-title">
                {coinConfig.name} ({coinConfig.symbol})
              </h1>
            </div>
            <div className="status-indicator">
              <div
                className="status-dot"
                style={{
                  background: connected ? "#FFD700" : "#D4A017",
                  animation: connected ? "pulse 2s infinite" : "none",
                }}
              ></div>
              <span
                className="status-text"
                style={{ color: connected ? "#FFD700" : "#D4A017" }}
              >
                {connected ? "LIVE DATA" : "CONNECTING"}
              </span>
            </div>
          </div>
          <p className="page-subtitle">
            Real-time market intelligence from 64+ global exchanges
          </p>
        </div>

        {/* HERO PRICE CARD */}
        <div
          className="hero-card"
          style={{ borderTop: `4px solid ${coinConfig.color}` }}
        >
          <div className="hero-grid">
            <div>
              <div className="stat-label">VWAP PRICE</div>
              <div className="stat-value" style={{ color: coinConfig.color }}>
                {coinData
                  ? `$${formatPrice(coinData.vwap)}`
                  : "---"}
              </div>
              <div className="stat-change">▲ +2.4%</div>
            </div>

            <div>
              <div className="stat-label">24H VOLUME</div>
              <div className="stat-value">
                {coinData && coinData.total_volume != null && coinData.vwap != null
                  ? formatVolume(coinData.total_volume * coinData.vwap)
                  : "---"}
              </div>
              <div className="stat-info">
                Across {coinData?.exchanges_count || 0} exchanges
              </div>
            </div>

            <div>
              <div className="stat-label">BEST BID</div>
              <div className="stat-value" style={{ color: "#FFD700" }}>
                {orderBook?.best_bid?.price != null
                  ? `$${formatPrice(orderBook.best_bid.price)}`
                  : "---"}
              </div>
              <div className="stat-info">
                {orderBook?.best_bid?.amount != null
                  ? `Vol: ${orderBook.best_bid.amount.toFixed(2)}`
                  : "Volume: ---"}
              </div>
            </div>

            <div>
              <div className="stat-label">BEST ASK</div>
              <div className="stat-value" style={{ color: "#D4A017" }}>
                {orderBook?.best_ask?.price != null
                  ? `$${formatPrice(orderBook.best_ask.price)}`
                  : "---"}
              </div>
              <div className="stat-info">
                {orderBook?.best_ask?.amount != null
                  ? `Vol: ${orderBook.best_ask.amount.toFixed(2)}`
                  : "Volume: ---"}
              </div>
            </div>
          </div>
        </div>

        {/* VWAP PRICE CHART */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '15px' }}>
            <h2 className="section-title" style={{ marginBottom: 0 }}>📈 VWAP Price Chart</h2>
            
            {/* Timespan Selector */}
            <div style={{
              display: 'flex',
              gap: '8px',
              background: '#1a1a1a',
              padding: '4px',
              borderRadius: '6px',
              border: '1px solid #333333'
            }}>
              {(['1H', '12H', '24H', '7D'] as const).map(timespan => (
                <button
                  key={timespan}
                  onClick={() => setSelectedTimespan(timespan)}
                  style={{
                    background: selectedTimespan === timespan 
                      ? 'linear-gradient(135deg, #D4A017, #991b1b)' 
                      : 'transparent',
                    color: selectedTimespan === timespan ? 'white' : '#999999',
                    border: selectedTimespan === timespan ? '1px solid #D4A017' : '1px solid #333333',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    letterSpacing: '0.5px'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedTimespan !== timespan) {
                      e.currentTarget.style.background = '#242424';
                      e.currentTarget.style.color = 'white';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedTimespan !== timespan) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#999999';
                    }
                  }}
                >
                  {timespan}
                </button>
              ))}
            </div>
          </div>
          
          <div
            style={{
              background: "#1a1a1a",
              border: "1px solid #333333",
              padding: "20px",
            }}
          >
            {coinData?.vwap ? (
              <VWAPChart
                key={`${coinConfig.symbol}-${selectedTimespan}`}
                symbol={coinConfig.symbol}
                color={coinConfig.color}
                theme="dark"
                vwap={coinData.vwap}
                exchangesCount={coinData.exchanges_count || 0}
                history={getFilteredHistory()}
              />
            ) : (
              <div
                style={{
                  height: 400,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#666666",
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: 11,
                      marginBottom: 10,
                      fontWeight: 700,
                      letterSpacing: "0.5px",
                      color: "#FFD700",
                    }}
                  >
                    {coinConfig.symbol}/USDT VWAP • LIVE • 64+ EXCHANGES
                  </div>
                  <div
                    className="pulse-dot"
                    style={{
                      display: "inline-block",
                      width: 8,
                      height: 8,
                      background: "#FFD700",
                      borderRadius: "50%",
                      marginRight: 8,
                      animation: "pulse 2s ease-in-out infinite",
                    }}
                  ></div>
                  <span>Connecting to live feed...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LIVE ORDER BOOK & DEPTH CHART */}
        <div className="one-col-layout">
          {/* LIVE ORDER BOOK */}
          <div>
            <h2 className="section-title">📖 Live Order Book</h2>
            <OrderBook
              asks={orderBook?.asks_top_10 || []}
              bids={orderBook?.bids_top_10 || []}
              spread={orderBook?.spread}
              exchangesCount={orderBook?.exchanges_count}
              theme="dark"
            />
          </div>

          {/* DEPTH CHART - Commented out until fixed */}
          {/* <div>
            <h2 className="section-title">📊 Market Depth Chart</h2>
            <DepthChart
              asks={
                orderBook?.asks_top_10
                  ? orderBook.asks_top_10.map((item: any) => [
                      item.price,
                      item.amount,
                    ])
                  : []
              }
              bids={
                orderBook?.bids_top_10
                  ? orderBook.bids_top_10.map((item: any) => [
                      item.price,
                      item.amount,
                    ])
                  : []
              }
              theme="dark"
            />
          </div> */}
        </div>

        {/* SPONSORS WIDGET */}
        <div style={{ marginBottom: "40px" }}>
          <h2 className="section-title">💰 Sponsors</h2>
          <div style={{ fontSize: '14px', color: '#999', marginBottom: '20px', textAlign: 'center', fontWeight: '600' }}>
            Trusted partners supporting the iNEWS platform
          </div>
          <SponsorsWidget />
        </div>

        {/* TWO COLUMN LAYOUT */}
        <div className="two-col-layout">
          {/* ARBITRAGE OPPORTUNITIES */}
          <div>
            <h2 className="section-title">🎯 Arbitrage Opportunities</h2>
            <div className="arbitrage-container">
              {arbitrage.length === 0 && (
                <div className="empty-state">Loading arbitrage data...</div>
              )}
              {arbitrage.map((opp, i) => (
                <div key={i} className="arbitrage-card">
                  <div>
                    <div className="arb-label">BUY ON</div>
                    <div className="arb-exchange" style={{ color: "#FFD700" }}>
                      {opp.buy_exchange}
                    </div>
                    <div className="arb-price">
                      ${formatPrice(opp.buy_price)}
                    </div>
                  </div>

                  <div>
                    <div className="arb-label">SELL ON</div>
                    <div className="arb-exchange" style={{ color: "#D4A017" }}>
                      {opp.sell_exchange}
                    </div>
                    <div className="arb-price">
                      ${formatPrice(opp.sell_price)}
                    </div>
                  </div>

                  <div className="arb-profit">
                    <div className="profit-value">
                      +{opp.profit_percent != null ? opp.profit_percent.toFixed(2) : '0.00'}%
                    </div>
                    <div className="profit-label">PROFIT</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MARKET STATS */}
          <div>
            <h2 className="section-title">📊 Market Stats</h2>
            <div className="stats-container">
              <div
                className="stat-card"
                style={{ borderLeft: `4px solid ${coinConfig.color}` }}
              >
                <div className="stat-card-label">EXCHANGES</div>
                <div className="stat-card-value">
                  {coinData?.exchanges_count || 64}
                </div>
              </div>

              <div
                className="stat-card"
                style={{ borderLeft: "4px solid #FFD700" }}
              >
                <div className="stat-card-label">SPREAD</div>
                <div className="stat-card-value">
                  {orderBook && orderBook.spread != null
                    ? `$${formatPrice(Math.abs(orderBook.spread))}`
                    : "---"}
                </div>
              </div>

              <div
                className="stat-card"
                style={{ borderLeft: "4px solid #3b82f6" }}
              >
                <div className="stat-card-label">DATA SOURCE</div>
                <div className="stat-card-source">CCXT + WebSocket</div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div
          className="cta-section"
          style={{
            background: `linear-gradient(135deg, ${coinConfig.color}, ${coinConfig.color}dd)`,
          }}
        >
          <div className="cta-title">Get Real-Time Market Intelligence</div>
          <div className="cta-subtitle">
            Access Oracle AI for instant market analysis and trading insights
          </div>
          <Link href="/bullish-alpha/auth/login" style={{ textDecoration: "none" }}>
            <button className="cta-button">SIGN IN NOW →</button>
          </Link>
        </div>
      </div>

      {/* CSS */}
      <style jsx>{`
        .page-container {
          min-height: 100vh;
          background: transparent;
          color: white;
          font-family:
            system-ui,
            -apple-system,
            sans-serif;
          position: relative;
          z-index: 1;
        }

        .top-bar {
          background: #D4A017;
          border-bottom: 3px solid #8B5CF6;
        }

        .top-bar-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 30px;
        }

        .top-bar-left {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .live-badge {
          background: white;
          color: #D4A017;
          padding: 4px 10px;
          font-weight: 900;
          font-size: 10px;
          letter-spacing: 1.5px;
          animation: pulse 2s infinite;
        }

        .top-bar-price {
          font-weight: 700;
          font-size: 15px;
        }

        .mobile-text {
          display: none;
        }

        .top-bar-time {
          font-weight: 700;
          font-size: 13px;
          letter-spacing: 0.5px;
        }

        .nav-bar {
          background: #1a1a1a;
          border-bottom: 1px solid #333333;
        }

        .nav-content {
          max-width: 1800px;
          margin: 0 auto;
          padding: 0 30px;
          display: flex;
          align-items: center;
          gap: 40px;
          height: 60px;
        }

        .logo {
          font-size: 32px;
          font-weight: 900;
          letter-spacing: -2px;
          color: white;
        }

        .nav-links {
          display: flex;
          gap: 30px;
          align-items: center;
        }

        .nav-link {
          color: #cccccc;
          font-weight: 700;
          font-size: 12px;
          text-decoration: none;
          letter-spacing: 0.5px;
          transition: color 0.2s;
        }

        .nav-link:hover {
          color: white;
        }

        .nav-link-active {
          color: white;
          font-weight: 800;
          border-bottom: 3px solid ${coinConfig.color};
          padding-bottom: 2px;
        }

        .main-content {
          max-width: 1800px;
          margin: 0 auto;
          padding: 40px 30px;
        }

        .page-header {
          margin-bottom: 35px;
        }

        .header-title-row {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 15px;
        }

        .page-title {
          font-size: 48px;
          font-weight: 900;
          letter-spacing: -2px;
          margin: 0;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .status-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
        }

        .status-text {
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .page-subtitle {
          color: #999999;
          font-size: 15px;
          font-weight: 600;
          margin: 0;
        }

        .hero-card {
          background: linear-gradient(135deg, #1a1a1a, #0a0a0a);
          border: 1px solid #333333;
          padding: 40px;
          margin-bottom: 35px;
        }

        .hero-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 30px;
        }

        .stat-label {
          font-size: 12px;
          color: #999999;
          margin-bottom: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .stat-value {
          font-size: 42px;
          font-weight: 900;
          margin-bottom: 8px;
        }

        .stat-change {
          font-size: 14px;
          color: #FFD700;
          font-weight: 700;
        }

        .stat-info {
          font-size: 14px;
          color: #666666;
          font-weight: 600;
        }

        .two-col-layout {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 30px;
          margin-bottom: 35px;
        }

        .section-title {
          font-size: 24px;
          font-weight: 900;
          margin-bottom: 20px;
          letter-spacing: -0.5px;
        }

        .arbitrage-container {
          background: #1a1a1a;
          border: 1px solid #333333;
        }

        .empty-state {
          padding: 40px;
          text-align: center;
          color: #666666;
        }

        .arbitrage-card {
          padding: 20px 25px;
          border-bottom: 1px solid #222222;
          display: grid;
          grid-template-columns: 1fr 1fr 120px;
          gap: 20px;
          align-items: center;
        }

        .arbitrage-card:last-child {
          border-bottom: none;
        }

        .arb-label {
          font-size: 11px;
          color: #666666;
          margin-bottom: 5px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .arb-exchange {
          font-size: 14px;
          font-weight: 800;
        }

        .arb-price {
          font-size: 12px;
          color: #999999;
          font-weight: 600;
        }

        .arb-profit {
          text-align: right;
        }

        .profit-value {
          font-size: 22px;
          font-weight: 900;
          color: #8B5CF6;
        }

        .profit-label {
          font-size: 10px;
          color: #666666;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .stats-container {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .stat-card {
          background: #1a1a1a;
          border: 1px solid #333333;
          padding: 20px;
        }

        .stat-card-label {
          font-size: 11px;
          color: #999999;
          margin-bottom: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .stat-card-value {
          font-size: 32px;
          font-weight: 900;
          color: white;
        }

        .stat-card-source {
          font-size: 16px;
          font-weight: 800;
          color: white;
        }

        .orderbook-container,
        .depth-container {
          background: #1a1a1a;
          border: 1px solid #333333;
          padding: 25px;
        }

        .orderbook-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .orderbook-header {
          font-size: 11px;
          color: #666666;
          margin-bottom: 15px;
          font-weight: 800;
          letter-spacing: 1px;
          text-align: center;
        }

        .orderbook-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 10px;
          margin-bottom: 3px;
          font-size: 12px;
        }

        .orderbook-price {
          font-weight: 700;
        }

        .orderbook-volume {
          color: #999999;
          font-weight: 600;
        }

        .depth-subtitle {
          font-size: 12px;
          color: #999999;
          margin-bottom: 20px;
          text-align: center;
          font-weight: 600;
        }

        .depth-chart {
          position: relative;
          height: 300px;
          display: flex;
          align-items: flex-end;
          gap: 2px;
        }

        .depth-bars {
          flex: 1;
          display: flex;
          align-items: flex-end;
          gap: 1px;
        }

        .depth-bar {
          flex: 1;
          min-height: 5px;
          position: relative;
          cursor: pointer;
        }

        .depth-center-line {
          width: 2px;
          height: 100%;
          background: #8B5CF6;
        }

        .depth-legend {
          display: flex;
          justify-content: center;
          gap: 30px;
          margin-top: 20px;
        }

        .depth-legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .depth-legend-box {
          width: 20px;
          height: 10px;
        }

        .depth-legend-item span {
          font-size: 11px;
          color: #999999;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .cta-section {
          padding: 40px;
          text-align: center;
        }

        .cta-title {
          font-size: 28px;
          font-weight: 900;
          margin-bottom: 15px;
          letter-spacing: -0.5px;
        }

        .cta-subtitle {
          font-size: 15px;
          margin-bottom: 25px;
          font-weight: 600;
          opacity: 0.9;
        }

        .cta-button {
          padding: 18px 40px;
          background: black;
          border: none;
          color: white;
          font-size: 14px;
          font-weight: 900;
          letter-spacing: 0.5px;
          cursor: pointer;
        }

        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        /* MOBILE RESPONSIVE */
        @media (max-width: 768px) {
          .top-bar-content {
            padding: 8px 15px;
          }

          .top-bar-left {
            gap: 10px;
          }

          .live-badge {
            font-size: 8px;
            padding: 3px 8px;
          }

          .desktop-text {
            display: none;
          }

          .mobile-text {
            display: inline;
            font-size: 13px;
          }

          .top-bar-time {
            font-size: 11px;
          }

          .nav-content {
            padding: 0 15px;
            gap: 20px;
            height: 50px;
          }

          .logo {
            font-size: 24px;
          }

          .nav-links {
            gap: 15px;
          }

          .nav-link {
            font-size: 10px;
          }

          .main-content {
            padding: 20px 15px;
          }

          .page-title {
            font-size: 32px;
          }

          .status-dot {
            width: 10px;
            height: 10px;
          }

          .status-text {
            font-size: 11px;
          }

          .page-subtitle {
            font-size: 13px;
          }

          .hero-card {
            padding: 20px;
          }

          .hero-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }

          .stat-value {
            font-size: 28px;
          }

          .two-col-layout {
            grid-template-columns: 1fr;
          }

          .section-title {
            font-size: 20px;
          }

          .arbitrage-card {
            grid-template-columns: 1fr;
            gap: 15px;
            padding: 15px;
          }

          .arb-profit {
            text-align: left;
          }

          .stat-card-value {
            font-size: 24px;
          }

          .orderbook-grid {
            grid-template-columns: 1fr;
          }

          .orderbook-container,
          .depth-container {
            padding: 15px;
          }

          .depth-chart {
            height: 200px;
          }

          .cta-section {
            padding: 30px 20px;
          }

          .cta-title {
            font-size: 22px;
          }

          .cta-subtitle {
            font-size: 13px;
          }

          .cta-button {
            padding: 15px 30px;
            font-size: 12px;
          }
        }
      `}</style>
    </div>
  );
}
