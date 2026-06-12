"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useNewsWebSocket } from "../useNewsWebSocket";
import { COIN_CONFIG, getCoinDataKey } from "../config/coinConfig";
import Sparkline from "../../components/iNEWS/Sparkline";
import NewsNavigation from "../components/NewsNavigation";
import { getApiUrl } from "@/lib/api";
import axios from "axios";

interface CoinMarketData {
  symbol: string;
  name: string;
  color: string;
  description: string;
  vwap: number;
  change24h: number;
  volume: number;
  high24h: number;
  low24h: number;
  exchanges: number;
  sparklineData: number[];
}

export default function MarketsPage() {
  const wsData = useNewsWebSocket();
  const { connected } = wsData;

  const [searchQuery, setSearchQuery] = useState("");
  const [filterDirection, setFilterDirection] = useState<"all" | "up" | "down">(
    "all",
  );
  const [historyCache, setHistoryCache] = useState<{ [key: string]: number[] }>({});
  const [windowWidth, setWindowWidth] = useState(1200);
  const [isClient, setIsClient] = useState(false);
  
  // Client-side mount detection
  useEffect(() => {
    setIsClient(true);
    setWindowWidth(window.innerWidth);
    trackQuestVisit();
  }, []);

  // Track quest page visit
  const trackQuestVisit = async () => {
    try {
      await axios.post(
        `${getApiUrl()}/api/inews/quest/track-visit/market`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      // Silently fail if not authenticated or quest tracking unavailable
    }
  };
  
  // Responsive window resize detection
  useEffect(() => {
    if (!isClient) return;
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isClient]);
  
  // Responsive breakpoints
  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  
  // Dynamic sparkline dimensions based on viewport
  const getSparklineDimensions = () => {
    if (isMobile) {
      return { width: Math.max(windowWidth - 180, 120), height: 35 }; // Full width minus margins
    }
    if (isTablet) {
      return { width: 150, height: 45 };
    }
    return { width: 200, height: 50 }; // Desktop: larger sparklines
  };
  const sparklineDims = getSparklineDimensions();

  // Load historical data for sparklines on mount
  useEffect(() => {
    const loadHistory = async () => {
      const promises = Object.keys(COIN_CONFIG).map(async (symbol) => {
        try {
          // Extract base symbol only (BTC/USDT -> btc)
          const baseSymbol = symbol.split('/')[0].toLowerCase();
          const response = await axios.get(`${getApiUrl()}/api/inews/aggregator/vwap/history/${baseSymbol}?timespan=1H`);
          
          if (response.data && Array.isArray(response.data.data)) {
            // Take last 20 points for sparkline
            const sparklinePoints = response.data.data
              .slice(-20)
              .map((point: any) => point.value || 0);
            
            setHistoryCache(prev => ({
              ...prev,
              [symbol]: sparklinePoints
            }));
          }
        } catch (error) {
          console.debug(`No history for ${symbol}`);
        }
      });
      
      await Promise.all(promises);
    };
    
    loadHistory();
  }, []);

  // Compile market data for all 50 coins
  const marketData: CoinMarketData[] = Object.entries(COIN_CONFIG).map(
    ([symbol, config]) => {
      const dataKey = getCoinDataKey(symbol);
      const coinData = wsData[dataKey];
      const sparklineData = historyCache[symbol] || [];

      return {
        symbol,
        name: config.name,
        color: config.color,
        description: config.description,
        vwap: coinData?.vwap || 0,
        change24h: coinData?.change_24h || 0,
        volume: coinData?.volume_24h || 0,
        high24h: coinData?.high_24h || 0,
        low24h: coinData?.low_24h || 0,
        exchanges: coinData?.source_count || 0,
        sparklineData,
      };
    },
  );

  // Filter
  const filteredData = marketData.filter((coin) => {
    const matchesSearch =
      coin.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      coin.name.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterDirection === "up") return coin.change24h > 0;
    if (filterDirection === "down") return coin.change24h < 0;
    return true;
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0D0D0D",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* Navigation */}
      <NewsNavigation activeTab="markets" subtitle="Markets Explorer" />

      {/* Content */}
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "24px",
          paddingBottom: "120px",
        }}
      >
        {/* Search & Filter */}
        <div
          style={{
            marginBottom: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          {/* Search */}
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "14px 16px",
              background: "#1A1A1A",
              border: "none",
              borderRadius: "12px",
              color: "white",
              fontSize: "16px",
              fontWeight: "400",
              outline: "none",
            }}
          />

          {/* Filter Pills */}
          <div style={{ display: "flex", gap: "8px" }}>
            {[
              { key: "all", label: "All" },
              { key: "up", label: "Gainers" },
              { key: "down", label: "Losers" },
            ].map((filter) => (
              <button
                key={filter.key}
                onClick={() => setFilterDirection(filter.key as any)}
                style={{
                  padding: "10px 20px",
                  background:
                    filterDirection === filter.key ? "#2A2A2A" : "transparent",
                  color: filterDirection === filter.key ? "white" : "#8A8A8A",
                  border: "none",
                  borderRadius: "20px",
                  fontSize: "15px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              color: "#8A8A8A",
            }}
          >
            <div
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: connected ? "#00D46A" : "#FF453A",
              }}
            />
            {connected ? "Live" : "Offline"}
          </div>
        </div>

        {/* Coins List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
          {filteredData.map((coin) => (
            <Link
              key={coin.symbol}
              href={`/bullish-alpha/${coin.symbol.toLowerCase()}`}
              className="market-row"
              style={{
                background: "#1A1A1A",
                padding: "16px",
                textDecoration: "none",
                display: "flex",
                flexDirection: isMobile ? "column" : "row",
                gap: isMobile ? "12px" : "16px",
                alignItems: isMobile ? "stretch" : "center",
                transition: "background 0.15s",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#242424";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#1A1A1A";
              }}
            >
              {/* Top Row on Mobile: Logo + Info + Price */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  width: isMobile ? "100%" : "auto",
                  justifyContent: isMobile ? "space-between" : "flex-start",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    overflow: "hidden",
                    background: "#0D0D0D",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={`/coin-logos/${coin.symbol.toLowerCase()}.png`}
                    alt={coin.name}
                    style={{
                      width: "32px",
                      height: "32px",
                      objectFit: "contain",
                    }}
                    onError={(e) => {
                      const target = e.currentTarget;
                      target.style.display = "none";
                      const parent = target.parentElement;
                      if (parent) {
                        const text = document.createElement("div");
                        text.style.cssText = `color: ${coin.color}; font-size: 18px; font-weight: 700;`;
                        text.textContent = coin.symbol[0];
                        parent.appendChild(text);
                      }
                    }}
                  />
                </div>
                <div style={{ minWidth: 0, flex: isMobile ? "1" : "0" }}>
                  <div
                    style={{
                      fontSize: "17px",
                      fontWeight: "600",
                      color: "white",
                      marginBottom: "2px",
                    }}
                  >
                    {coin.symbol}
                  </div>
                  <div
                    className="coin-name"
                    style={{
                      fontSize: "13px",
                      color: "#8A8A8A",
                      fontWeight: "400",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {coin.name}
                  </div>
                </div>

                {/* Price on Mobile (moved here) */}
                {isMobile && (
                  <div style={{ textAlign: "right", minWidth: "fit-content" }}>
                    <div
                      style={{
                        fontSize: "17px",
                        fontWeight: "600",
                        color: "white",
                        marginBottom: "2px",
                        letterSpacing: "-0.2px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      $
                      {coin.vwap.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: coin.vwap < 1 ? 6 : 2,
                      })}
                    </div>
                    <div
                      style={{
                        fontSize: "15px",
                        fontWeight: "500",
                        color: coin.change24h >= 0 ? "#00D46A" : "#FF453A",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {coin.change24h >= 0 ? "+" : ""}
                      {coin.change24h.toFixed(2)}%
                    </div>
                  </div>
                )}
              </div>

              {/* Middle: Sparkline (full width) */}
              <div
                className="sparkline-container"
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  flex: "1",
                  width: isMobile ? "100%" : "auto",
                  minWidth: 0,
                }}
              >
                {coin.sparklineData.length > 0 ? (
                  <Sparkline
                    data={coin.sparklineData}
                    color={coin.change24h >= 0 ? "#00D46A" : "#FF453A"}
                    width={sparklineDims.width}
                    height={sparklineDims.height}
                    strokeWidth={isMobile ? 1.5 : 2}
                  />
                ) : (
                  <div style={{ width: `${sparklineDims.width}px`, height: `${sparklineDims.height}px` }} />
                )}
              </div>

              {/* Right: Price + Change (Desktop only) */}
              {!isMobile && (
                <div style={{ textAlign: "right", minWidth: "fit-content" }}>
                  <div
                    style={{
                      fontSize: "17px",
                      fontWeight: "600",
                      color: "white",
                      marginBottom: "2px",
                      letterSpacing: "-0.2px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    $
                    {coin.vwap.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: coin.vwap < 1 ? 6 : 2,
                    })}
                  </div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: "500",
                      color: coin.change24h >= 0 ? "#00D46A" : "#FF453A",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {coin.change24h >= 0 ? "+" : ""}
                    {coin.change24h.toFixed(2)}%
                  </div>
                </div>
              )}
            </Link>
          ))}
        </div>

        {/* Empty State */}
        {filteredData.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "80px 20px",
              color: "#8A8A8A",
            }}
          >
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔍</div>
            <div
              style={{
                fontSize: "17px",
                fontWeight: "600",
                marginBottom: "8px",
                color: "white",
              }}
            >
              No Results
            </div>
            <div style={{ fontSize: "15px" }}>
              Try a different search or filter
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
