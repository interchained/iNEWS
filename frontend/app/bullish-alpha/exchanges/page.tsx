"use client";

import { getApiUrl } from "@/lib/api";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { EXCHANGE_CONFIG, ALL_EXCHANGES } from "../config/exchangeConfig";
import NewsNavigation from "../components/NewsNavigation";



interface ExchangeData {
  id: string;
  pair_count: number;
  volume_24h: number;
  status: string;
}

export default function ExchangesPage() {
  const [exchanges, setExchanges] = useState<ExchangeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchExchanges = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${getApiUrl()}/api/exchange/list`);
        setExchanges(res.data.exchanges || []);
      } catch (error) {
        console.error("Error fetching exchanges:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchExchanges();
    const interval = setInterval(fetchExchanges, 60000); // Refresh every 60s

    return () => clearInterval(interval);
  }, []);

  const formatVolume = (volume: number) => {
    if (volume >= 1000000000) {
      return `$${(volume / 1000000000).toFixed(2)}B`;
    } else if (volume >= 1000000) {
      return `$${(volume / 1000000).toFixed(1)}M`;
    } else if (volume >= 1000) {
      return `$${(volume / 1000).toFixed(1)}K`;
    } else {
      return `$${volume.toFixed(0)}`;
    }
  };

  // Filter exchanges by search query
  const filteredExchanges = exchanges.filter((ex) => {
    const config = EXCHANGE_CONFIG[ex.id];
    if (!config) return false;

    const query = searchQuery.toLowerCase();
    return (
      config.name.toLowerCase().includes(query) ||
      config.id.toLowerCase().includes(query) ||
      (config.description && config.description.toLowerCase().includes(query))
    );
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#000000",
        color: "white",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <NewsNavigation activeTab="exchanges" subtitle="Exchange Explorer" />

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
        {/* HEADER */}
        <div
          style={{
            background:
              "linear-gradient(135deg, rgba(220, 38, 38, 0.1) 0%, rgba(0, 0, 0, 0.3) 100%)",
            border: "2px solid rgba(220, 38, 38, 0.3)",
            borderRadius: "12px",
            padding: "40px 30px",
            marginBottom: "30px",
            boxShadow: "0 4px 20px rgba(220, 38, 38, 0.2)",
          }}
        >
          <h1
            style={{
              fontSize: "42px",
              fontWeight: 900,
              color: "white",
              margin: "0 0 15px",
              textShadow: "0 0 25px rgba(220, 38, 38, 0.7)",
            }}
          >
            EXCHANGE EXPLORER
          </h1>
          <p
            style={{
              color: "#FFD700",
              fontSize: "18px",
              margin: 0,
              fontWeight: 600,
            }}
          >
            Real-time data from {exchanges.length} connected cryptocurrency
            exchanges
          </p>

          {/* SEARCH BAR */}
          <div style={{ marginTop: "25px" }}>
            <input
              type="text"
              placeholder="Search exchanges by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                maxWidth: "600px",
                padding: "15px 20px",
                background: "rgba(0, 0, 0, 0.7)",
                border: "2px solid rgba(132, 204, 22, 0.3)",
                borderRadius: "8px",
                color: "white",
                fontSize: "16px",
                fontWeight: 600,
                outline: "none",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.8)";
                e.currentTarget.style.boxShadow =
                  "0 0 20px rgba(132, 204, 22, 0.3)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.3)";
                e.currentTarget.style.boxShadow = "none";
              }}
            />
          </div>
        </div>

        {/* EXCHANGES GRID */}
        {loading ? (
          <div
            style={{
              textAlign: "center",
              padding: "80px",
              color: "#666",
              fontSize: "18px",
            }}
          >
            Loading exchanges...
          </div>
        ) : filteredExchanges.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "80px",
              color: "#666",
              fontSize: "18px",
            }}
          >
            No exchanges found matching "{searchQuery}"
          </div>
        ) : (
          <>
            <div
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "#666",
                marginBottom: "20px",
              }}
            >
              Showing {filteredExchanges.length} exchange
              {filteredExchanges.length !== 1 ? "s" : ""}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "20px",
              }}
            >
              {filteredExchanges.map((ex) => {
                const config = EXCHANGE_CONFIG[ex.id];
                if (!config) return null;

                return (
                  <Link
                    key={ex.id}
                    href={`/bullish-alpha/exchange/${ex.id}`}
                    style={{ textDecoration: "none" }}
                  >
                    <div
                      style={{
                        background:
                          "linear-gradient(135deg, rgba(0, 0, 0, 0.7) 0%, rgba(20, 20, 20, 0.7) 100%)",
                        border: "2px solid rgba(132, 204, 22, 0.2)",
                        borderRadius: "12px",
                        padding: "25px",
                        transition: "all 0.3s",
                        cursor: "pointer",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor =
                          "rgba(132, 204, 22, 0.6)";
                        e.currentTarget.style.boxShadow =
                          "0 0 30px rgba(132, 204, 22, 0.3)";
                        e.currentTarget.style.transform = "translateY(-5px)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor =
                          "rgba(132, 204, 22, 0.2)";
                        e.currentTarget.style.boxShadow = "none";
                        e.currentTarget.style.transform = "translateY(0)";
                      }}
                    >
                      {/* HEADER */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "15px",
                          marginBottom: "15px",
                        }}
                      >
                        <div
                          style={{
                            width: "50px",
                            height: "50px",
                            borderRadius: "50%",
                            background:
                              "linear-gradient(135deg, #D4A017, #991b1b)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "22px",
                            fontWeight: 900,
                            color: "white",
                            border: "2px solid rgba(220, 38, 38, 0.5)",
                            flexShrink: 0,
                          }}
                        >
                          {config.name.charAt(0).toUpperCase()}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: "20px",
                              fontWeight: 900,
                              color: "white",
                              marginBottom: "3px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {config.name}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color:
                                ex.status === "live" ? "#FFD700" : "#facc15",
                              fontWeight: 700,
                            }}
                          >
                            ● {ex.status.toUpperCase()}
                          </div>
                        </div>
                      </div>

                      {/* DESCRIPTION */}
                      {config.description && (
                        <div
                          style={{
                            fontSize: "13px",
                            color: "#999",
                            marginBottom: "15px",
                            lineHeight: "1.5",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                          }}
                        >
                          {config.description}
                        </div>
                      )}

                      {/* STATS */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "10px",
                          marginTop: "auto",
                        }}
                      >
                        <div
                          style={{
                            background: "rgba(0, 0, 0, 0.5)",
                            padding: "10px",
                            borderRadius: "6px",
                            border: "1px solid rgba(132, 204, 22, 0.2)",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "10px",
                              color: "#666",
                              fontWeight: 600,
                              marginBottom: "3px",
                            }}
                          >
                            PAIRS
                          </div>
                          <div
                            style={{
                              fontSize: "18px",
                              fontWeight: 900,
                              color: "white",
                            }}
                          >
                            {ex.pair_count}
                          </div>
                        </div>

                        <div
                          style={{
                            background: "rgba(0, 0, 0, 0.5)",
                            padding: "10px",
                            borderRadius: "6px",
                            border: "1px solid rgba(132, 204, 22, 0.2)",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "10px",
                              color: "#666",
                              fontWeight: 600,
                              marginBottom: "3px",
                            }}
                          >
                            VOLUME 24H
                          </div>
                          <div
                            style={{
                              fontSize: "14px",
                              fontWeight: 700,
                              color: "#FFD700",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {ex.volume_24h > 0 ? (
                              formatVolume(ex.volume_24h)
                            ) : (
                              <div
                                className="shimmer-line"
                                style={{
                                  width: "60px",
                                  height: "14px",
                                  borderRadius: "3px",
                                }}
                              ></div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* VIEW BUTTON */}
                      <div
                        style={{
                          marginTop: "15px",
                          textAlign: "center",
                          background:
                            "linear-gradient(135deg, #D4A017, #991b1b)",
                          color: "white",
                          padding: "12px",
                          borderRadius: "6px",
                          fontWeight: 700,
                          fontSize: "14px",
                          border: "2px solid rgba(220, 38, 38, 0.5)",
                        }}
                      >
                        View Exchange →
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}

        {/* BACK LINK */}
        <div style={{ textAlign: "center", marginTop: "60px" }}>
          <Link
            href="/bullish-alpha"
            style={{
              color: "#FFD700",
              fontSize: "16px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← Back to Market Explorer
          </Link>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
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

        .shimmer-line {
          background: linear-gradient(
            90deg,
            rgba(132, 204, 22, 0.1) 0%,
            rgba(132, 204, 22, 0.3) 50%,
            rgba(132, 204, 22, 0.1) 100%
          );
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
        }

        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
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
    </div>
  );
}
