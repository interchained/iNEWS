"use client";

import { getApiUrl } from "@/lib/api";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import axios from "axios";
import {
  EXCHANGE_CONFIG,
  getTradeUrl,
  getExchangeLogo,
} from "../../config/exchangeConfig";
import NewsNavigation from "../../components/NewsNavigation";



interface PairData {
  symbol: string;
  coin: string;
  quote: string;
  price: number;
  spread: number;
  exchange: string;
}

interface ExchangeStats {
  exchange_id: string;
  pair_count: number;
  total_volume_24h: number;
  avg_spread: number;
  status: string;
}

export default function ExchangeExplorerPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params.slug as string).toLowerCase();
  const config = EXCHANGE_CONFIG[slug] || null;

  const [exchangeId] = useState(slug);
  const [exchangeConfig] = useState(config);
  const [pairs, setPairs] = useState<PairData[]>([]);
  const [stats, setStats] = useState<ExchangeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Redirect if exchange not found
  useEffect(() => {
    if (!exchangeConfig) {
      router.push("/news/exchanges");
    }
  }, [exchangeConfig, router]);

  // Fetch exchange data
  useEffect(() => {
    if (!exchangeId) return;

    const fetchExchangeData = async () => {
      try {
        setLoading(true);
        const [pairsRes, statsRes] = await Promise.all([
          axios.get(`${getApiUrl()}/api/exchange/${exchangeId}/pairs`),
          axios.get(`${getApiUrl()}/api/exchange/${exchangeId}/stats`),
        ]);

        setPairs(pairsRes.data.pairs || []);
        setStats(statsRes.data);
      } catch (error) {
        console.error("Error fetching exchange data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchExchangeData();
    const interval = setInterval(fetchExchangeData, 30000); // Refresh every 30s

    return () => clearInterval(interval);
  }, [exchangeId]);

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

  if (!exchangeConfig) {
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
      {/* TOP BAR */}

      <NewsNavigation activeTab="exchange" subtitle="Exchange Explorer" />

      {/* MAIN CONTENT */}
      <div
        style={{
          padding: "30px 20px",
          maxWidth: "1400px",
          margin: "0 auto",
          background: "#0a0a0a",
          minHeight: "calc(100vh - 120px)",
        }}
      >
        {/* EXCHANGE HEADER */}
        <div
          style={{
            background:
              "linear-gradient(135deg, rgba(220, 38, 38, 0.1) 0%, rgba(0, 0, 0, 0.3) 100%)",
            border: "2px solid rgba(220, 38, 38, 0.3)",
            borderRadius: "12px",
            padding: "30px",
            marginBottom: "30px",
            boxShadow: "0 4px 20px rgba(220, 38, 38, 0.2)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #D4A017, #991b1b)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: 900,
                color: "white",
                border: "3px solid rgba(220, 38, 38, 0.5)",
                boxShadow: "0 0 30px rgba(220, 38, 38, 0.6)",
              }}
            >
              {exchangeConfig.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1
                style={{
                  fontSize: "36px",
                  fontWeight: 900,
                  color: "white",
                  margin: 0,
                  textShadow: "0 0 20px rgba(220, 38, 38, 0.7)",
                }}
              >
                {exchangeConfig.name}
              </h1>
              <p
                style={{
                  color: "#FFD700",
                  fontSize: "16px",
                  margin: "5px 0 0",
                  fontWeight: 600,
                }}
              >
                {exchangeConfig.description}
              </p>
            </div>
          </div>

          {/* STATS GRID */}
          {stats && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "15px",
                marginTop: "25px",
              }}
            >
              <div
                style={{
                  background: "rgba(0, 0, 0, 0.5)",
                  padding: "15px",
                  borderRadius: "8px",
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                }}
              >
                <div
                  style={{ color: "#666", fontSize: "12px", fontWeight: 600 }}
                >
                  STATUS
                </div>
                <div
                  style={{
                    color: stats.status === "live" ? "#FFD700" : "#facc15",
                    fontSize: "20px",
                    fontWeight: 700,
                    marginTop: "5px",
                  }}
                >
                  ● {stats.status.toUpperCase()}
                </div>
              </div>

              <div
                style={{
                  background: "rgba(0, 0, 0, 0.5)",
                  padding: "15px",
                  borderRadius: "8px",
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                }}
              >
                <div
                  style={{ color: "#666", fontSize: "12px", fontWeight: 600 }}
                >
                  AVAILABLE PAIRS
                </div>
                <div
                  style={{
                    color: "white",
                    fontSize: "24px",
                    fontWeight: 700,
                    marginTop: "5px",
                  }}
                >
                  {stats.pair_count}
                </div>
              </div>

              {/* AVG SPREAD - Commented out until we get reliable bid/ask data
              <div style={{
                background: 'rgba(0, 0, 0, 0.5)',
                padding: '15px',
                borderRadius: '8px',
                border: '1px solid rgba(132, 204, 22, 0.3)'
              }}>
                <div style={{ color: '#666', fontSize: '12px', fontWeight: 600 }}>AVG SPREAD</div>
                <div style={{
                  color: stats.avg_spread < 1 ? '#FFD700' : '#facc15',
                  fontSize: '20px',
                  fontWeight: 700,
                  marginTop: '5px'
                }}>
                  {stats.avg_spread.toFixed(2)}%
                </div>
              </div>
              */}

              <div
                style={{
                  background: "rgba(0, 0, 0, 0.5)",
                  padding: "15px",
                  borderRadius: "8px",
                  border: "1px solid rgba(132, 204, 22, 0.3)",
                }}
              >
                <div
                  style={{ color: "#666", fontSize: "12px", fontWeight: 600 }}
                >
                  WEBSITE
                </div>
                <a
                  href={exchangeConfig.baseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "#D4A017",
                    fontSize: "16px",
                    fontWeight: 600,
                    textDecoration: "none",
                    marginTop: "5px",
                    display: "block",
                  }}
                >
                  Visit Exchange →
                </a>
              </div>
            </div>
          )}
        </div>

        {/* PAIRS GRID */}
        <div style={{ marginBottom: "30px" }}>
          <h2
            style={{
              fontSize: "24px",
              fontWeight: 900,
              color: "white",
              marginBottom: "20px",
              textShadow: "0 0 15px rgba(132, 204, 22, 0.5)",
            }}
          >
            TRADING PAIRS ({pairs.length})
          </h2>

          {loading ? (
            <div
              style={{
                textAlign: "center",
                padding: "60px",
                color: "#666",
                fontSize: "18px",
              }}
            >
              Loading pairs data...
            </div>
          ) : pairs.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "60px",
                color: "#666",
                fontSize: "18px",
              }}
            >
              No trading pairs available for this exchange
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: "15px",
              }}
            >
              {pairs.map((pair) => (
                <div
                  key={pair.symbol}
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(0, 0, 0, 0.7) 0%, rgba(20, 20, 20, 0.7) 100%)",
                    border: "2px solid rgba(132, 204, 22, 0.2)",
                    borderRadius: "10px",
                    padding: "20px",
                    transition: "all 0.3s",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor =
                      "rgba(132, 204, 22, 0.6)";
                    e.currentTarget.style.boxShadow =
                      "0 0 25px rgba(132, 204, 22, 0.3)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor =
                      "rgba(132, 204, 22, 0.2)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "10px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "18px",
                        fontWeight: 900,
                        color: "white",
                      }}
                    >
                      {pair.coin}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#666",
                        fontWeight: 600,
                      }}
                    >
                      /{pair.quote}
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: "24px",
                      fontWeight: 700,
                      color: "#FFD700",
                      marginBottom: "10px",
                    }}
                  >
                    $
                    {pair.price.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: pair.price < 1 ? 6 : 2,
                    })}
                  </div>

                  {/* Spread - Commented out until we get reliable bid/ask data
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '15px'
                  }}>
                    <div style={{
                      fontSize: '12px',
                      color: '#666'
                    }}>
                      Spread: <span style={{ color: pair.spread < 1 ? '#FFD700' : '#facc15' }}>
                        {pair.spread.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                  */}

                  <div
                    style={{ display: "flex", gap: "10px", marginTop: "15px" }}
                  >
                    <Link
                      href={`/bullish-alpha/${pair.coin.toLowerCase()}`}
                      style={{
                        flex: 1,
                        textAlign: "center",
                        background: "linear-gradient(135deg, #FFD700, #65a30d)",
                        color: "white",
                        padding: "12px",
                        borderRadius: "6px",
                        textDecoration: "none",
                        fontWeight: 700,
                        fontSize: "14px",
                        border: "2px solid rgba(132, 204, 22, 0.5)",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background =
                          "linear-gradient(135deg, #65a30d, #FFD700)";
                        e.currentTarget.style.boxShadow =
                          "0 0 20px rgba(132, 204, 22, 0.6)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background =
                          "linear-gradient(135deg, #FFD700, #65a30d)";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    >
                      Coin Info
                    </Link>
                    <a
                      href={getTradeUrl(exchangeId, pair.coin)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: 1,
                        textAlign: "center",
                        background: "linear-gradient(135deg, #D4A017, #991b1b)",
                        color: "white",
                        padding: "12px",
                        borderRadius: "6px",
                        textDecoration: "none",
                        fontWeight: 700,
                        fontSize: "14px",
                        border: "2px solid rgba(220, 38, 38, 0.5)",
                        transition: "all 0.2s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background =
                          "linear-gradient(135deg, #991b1b, #D4A017)";
                        e.currentTarget.style.boxShadow =
                          "0 0 20px rgba(220, 38, 38, 0.6)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background =
                          "linear-gradient(135deg, #D4A017, #991b1b)";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    >
                      Trade →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BACK LINK */}
        <div style={{ textAlign: "center", marginTop: "40px" }}>
          <Link
            href="/bullish-alpha/exchanges"
            style={{
              color: "#FFD700",
              fontSize: "16px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← View All Exchanges
          </Link>
        </div>
      </div>

      <style jsx>{`
        .page-container {
          background: #0a0a0a;
          min-height: 100vh;
          font-family:
            "Inter",
            -apple-system,
            BlinkMacSystemFont,
            sans-serif;
        }

        .top-bar {
          height: 60px;
          display: flex;
          align-items: center;
          padding: 0 30px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
        }

        .top-bar-content {
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .top-bar-left {
          display: flex;
          gap: 20px;
          align-items: center;
        }

        .live-badge {
          background: #FFD700;
          color: #0a0a0a;
          padding: 6px 12px;
          border-radius: 4px;
          font-weight: 800;
          font-size: 12px;
          letter-spacing: 0.5px;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }

        .top-bar-price {
          color: white;
          font-weight: 700;
          font-size: 15px;
        }

        .desktop-text {
          display: inline;
        }

        .mobile-text {
          display: none;
        }

        .top-bar-time {
          color: #facc15;
          font-weight: 700;
          font-size: 14px;
          font-family: "Courier New", monospace;
        }

        .nav-bar {
          background: rgba(0, 0, 0, 0.9);
          border-bottom: 2px solid #D4A017;
          padding: 0 30px;
          height: 60px;
          display: flex;
          align-items: center;
        }

        .nav-content {
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .logo {
          font-size: 32px;
          font-weight: 900;
          color: white;
          letter-spacing: -1px;
        }

        .mobile-menu-btn {
          display: none;
        }

        @media (max-width: 768px) {
          .top-bar {
            padding: 0 15px;
          }

          .desktop-text {
            display: none;
          }

          .mobile-text {
            display: inline;
          }

          .top-bar-price {
            font-size: 13px;
          }

          .top-bar-time {
            font-size: 12px;
          }

          .nav-bar {
            padding: 0 15px;
          }

          .mobile-menu-btn {
            display: block;
          }
        }
      `}</style>
    </div>
  );
}
