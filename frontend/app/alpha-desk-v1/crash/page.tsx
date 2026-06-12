"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { apiUrl, getApiUrl } from "@/lib/api";
import axios from "axios";
import Trollbox from "../../components/Trollbox";
import CrashChart from "../components/CrashChart";
import NewsEpicModal from "../components/NewsEpicModal";

interface GameState {
  status: "betting" | "running" | "crashed" | "waiting";
  round_number: number;
  multiplier?: number;
  crash_point?: number;
  time_remaining?: number;
  current_players?: number;
  required_players?: number;
  message?: string;
}

interface Bet {
  username: string;
  amount: number;
  auto_cashout?: number;
  cashed_out?: boolean;
  cashout_multiplier?: number;
  payout?: number;
}

export default function CrashGamePage() {
  const router = useRouter();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [chartData, setChartData] = useState<
    { time: number; multiplier: number }[]
  >([]);
  const [betAmount, setBetAmount] = useState(100);
  const [autoCashout, setAutoCashout] = useState<number | null>(null);
  const [myBet, setMyBet] = useState<Bet | null>(null);
  const [balance, setBalance] = useState(0);
  const [activeBets, setActiveBets] = useState<Bet[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [userCashoutPoint, setUserCashoutPoint] = useState<{
    time: number;
    multiplier: number;
  } | null>(null);
  const [userResult, setUserResult] = useState<{
    type: "win" | "loss";
    multiplier: number;
  } | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelData, setCancelData] = useState<{
    refunded_players: number;
    next_round_in: number;
  } | null>(null);
  // const [biggestWins, setBiggestWins] = useState<any[]>([]);
  // const [highestMultipliers, setHighestMultipliers] = useState<any[]>([]);

  // EPIC Modal State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message: string;
    details?: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
  });

  const showModal = (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string, details?: string) => {
    setModalState({ isOpen: true, type, title, message, details });
  };

  const closeModal = () => {
    setModalState({ ...modalState, isOpen: false });
  };

  const wsRef = useRef<WebSocket | null>(null);
  const multiplierRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const resultTimerRef = useRef<NodeJS.Timeout | null>(null);
  const myBetRef = useRef<Bet | null>(null);
  const userRef = useRef<any>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await axios.get(apiUrl("/api/inews/auth/me"), {
          withCredentials: true,
        });

        // Fix: response.data.user contains the actual user object
        const userData = response.data.user;
        
        // Restrict access to super_admin and admin only
        if (!userData.role || !["super_admin", "admin"].includes(userData.role)) {
          console.warn("⛔ Access denied: Crash Game is admin-only");
          router.push("/news");
          return;
        }
        
        setUser(userData);
        userRef.current = userData;
        console.log("✅ Auth successful:", userData.username, "Role:", userData.role);
      } catch (error) {
        console.error("Auth check failed:", error);
        router.push("/news/auth");
        return;
      }

      fetchBalance();
      fetchHistory();
      // fetchLeaderboards(); // Coming soon
      connectWebSocket();
    };

    checkAuth();

    const balanceInterval = setInterval(() => {
      // Only poll balance when NOT in an active bet (to avoid confusion with live node earnings)
      if (document.visibilityState === "visible" && !myBetRef.current) {
        fetchBalance();
      }
    }, 5000);

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      clearInterval(balanceInterval);
    };
  }, []);

  const fetchBalance = async () => {
    try {
      const response = await axios.get(apiUrl("/api/inews/crash/balance"), {
        withCredentials: true,
      });
      setBalance(response.data.balance || 0);
    } catch (error) {
      console.error("Failed to fetch balance:", error);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await axios.get(apiUrl("/api/inews/crash/history?limit=20"), {
        withCredentials: true,
      });
      setHistory(response.data.history || []);
    } catch (error) {
      console.error("Failed to fetch history:", error);
    }
  };

  // Coming soon: Leaderboards
  // const fetchLeaderboards = async () => {
  //   try {
  //     const token = localStorage.getItem('token');
  //     const [winsResponse, multipliersResponse] = await Promise.all([
  //       axios.get(apiUrl('/api/inews/crash/leaderboard/biggest_wins?limit=10'), {
  //         headers: { Authorization: `Bearer ${token}` }
  //       }),
  //       axios.get(apiUrl('/api/inews/crash/leaderboard/highest_multipliers?limit=10'), {
  //         headers: { Authorization: `Bearer ${token}` }
  //       })
  //     ]);
  //     setBiggestWins(winsResponse.data.leaderboard || []);
  //     setHighestMultipliers(multipliersResponse.data.leaderboard || []);
  //   } catch (error) {
  //     console.error('Failed to fetch leaderboards:', error);
  //   }
  // };

  const connectWebSocket = () => {
    // Get backend URL from API config and convert to WebSocket URL
    const apiBaseUrl = getApiUrl();
    let wsUrl: string;

    if (apiBaseUrl.includes("://")) {
      // Production: separate domain (https://ix-api.interchained.org -> wss://ix-api.interchained.org)
      wsUrl =
        apiBaseUrl.replace("https://", "wss://").replace("http://", "ws://") +
        "/api/inews/crash/ws";
    } else {
      // Development: Replit proxy (connect to backend on port 8000)
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const host =
        typeof window !== "undefined" ? window.location.hostname : "localhost";
      wsUrl = `${protocol}//${host}:8000/api/inews/crash/ws`;
    }

    console.log("🎮 Connecting to WebSocket:", wsUrl);
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("🎮 Connected to crash game");

      // Send authentication message with username
      if (userRef.current) {
        ws.send(
          JSON.stringify({
            type: "auth",
            username: userRef.current.username,
          }),
        );
        console.log("🔐 Sent auth for:", userRef.current.username);
      }
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      handleGameUpdate(message);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    ws.onclose = () => {
      console.log("WebSocket closed, reconnecting...");
      setTimeout(connectWebSocket, 3000);
    };

    wsRef.current = ws;
  };

  const handleGameUpdate = (message: any) => {
    const { type, data } = message;

    switch (type) {
      case "initial_state":
      case "state_update":
        // When joining mid-round or receiving state updates, get full game state
        setGameState({
          status: data.status,
          round_number: data.round_number,
          multiplier: data.multiplier,
          crash_point: data.crash_point,
          time_remaining: data.time_remaining,
          current_players: data.current_players,
          required_players: data.required_players,
        });

        // Set all active bets from state
        if (data.active_bets && Array.isArray(data.active_bets)) {
          setActiveBets(data.active_bets);

          // BUGFIX: Restore user's bet if they have one in this round
          if (userRef.current) {
            const userBet = data.active_bets.find(
              (bet: Bet) => bet.username === userRef.current.username,
            );
            if (userBet) {
              console.log("🔄 Restoring user bet on reconnect:", userBet);
              setMyBet(userBet);
              myBetRef.current = userBet;
            }
          }
        }

        // Rebuild chart data if game is running
        if (data.status === "running" && data.multiplier > 1) {
          const points = [];
          for (let i = 0; i <= Math.floor((data.multiplier - 1) * 10); i++) {
            points.push({
              time: i,
              multiplier: 1 + i / 10,
            });
          }
          setChartData(points);
        }
        break;

      case "restore_bet":
        // CRITICAL FIX: Restore user's active bet when reconnecting mid-round
        if (data.bet && data.round) {
          console.log("🔄 Restoring active bet from server:", data.bet);
          setMyBet(data.bet);
          myBetRef.current = data.bet;

          // Add restored bet to active bets list if not already there
          setActiveBets((prev) => {
            const exists = prev.some((b) => b.username === data.bet.username);
            if (!exists) {
              return [...prev, data.bet];
            }
            return prev;
          });

          // Also update game state to match current round
          setGameState({
            status: data.round.status,
            round_number: data.round.round_number,
            multiplier: data.round.multiplier,
            crash_point: data.round.crash_point,
            time_remaining: data.round.time_remaining,
            current_players: data.round.current_players,
            required_players: data.round.required_players,
          });
        }
        break;

      case "betting":
        setGameState((prev) => {
          // Only clear bets if this is a NEW round
          if (!prev || prev.round_number !== data.round_number) {
            setChartData([]);
            setActiveBets([]);
            // Don't clear result/cashout here - let the 10 second timer handle it
          }
          return {
            status: "betting",
            round_number: data.round_number,
            time_remaining: data.time_remaining,
          };
        });
        break;

      case "waiting":
        setGameState({
          status: "waiting",
          round_number: data.round_number,
          current_players: data.current_players,
          required_players: data.required_players,
          message: data.message,
        });
        break;

      case "running":
        setGameState({
          status: "running",
          round_number: data.round_number,
          multiplier: data.multiplier,
        });

        setChartData((prev) => [
          ...prev,
          {
            time: prev.length,
            multiplier: data.multiplier,
          },
        ]);

        if (multiplierRef.current) {
          gsap.to(multiplierRef.current, {
            scale: 1.03,
            duration: 0.1,
            yoyo: true,
            repeat: 1,
          });
        }
        break;

      case "round_cancelled":
        // Show epic fail modal
        setCancelData({
          refunded_players: data.refunded_players,
          next_round_in: data.next_round_in,
        });
        setShowCancelModal(true);

        // Clear user's bet (it was refunded)
        setMyBet(null);
        myBetRef.current = null;

        // Auto-close after countdown
        setTimeout(() => {
          setShowCancelModal(false);
        }, data.next_round_in * 1000);
        break;

      case "crashed":
        setGameState({
          status: "crashed",
          round_number: data.round_number,
          crash_point: data.crash_point,
          multiplier: data.crash_point, // Keep crash point visible
        });

        // If user had a bet but didn't cash out, they lost
        if (myBetRef.current && !myBetRef.current.cashed_out) {
          setUserResult({
            type: "loss" as const,
            multiplier: data.crash_point,
          });
        }

        // Clear result after 10 seconds
        if (resultTimerRef.current) {
          clearTimeout(resultTimerRef.current);
        }
        resultTimerRef.current = setTimeout(() => {
          setUserResult(null);
          setUserCashoutPoint(null);
        }, 10000);

        // Hold crash point for 5 seconds, then reset to 1.00x
        setTimeout(() => {
          setGameState((prev) => ({
            ...prev,
            multiplier: 1.0,
          }));
          setChartData([{ time: 0, multiplier: 1.0 }]);
        }, 5000);

        setMyBet(null);
        myBetRef.current = null;
        fetchBalance();
        fetchHistory();
        break;

      case "new_bet":
        // 🚫 Prevent duplicate bets in the list
        setActiveBets((prev) => {
          const exists = prev.some((bet) => bet.username === data.username);
          if (exists) {
            console.warn(`⚠️ Duplicate bet prevented for ${data.username}`);
            return prev;
          }
          return [...prev, data];
        });
        break;

      case "auto_cashout":
        console.log("🤖 AUTO_CASHOUT EVENT RECEIVED:", {
          username: data.username,
          currentUser: userRef.current?.username,
          multiplier: data.multiplier,
          hasMyBet: !!myBetRef.current,
        });
        
        // 🤖 Handle automatic cashouts
        setActiveBets((prev) =>
          prev.map((b) =>
            b.username === data.username
              ? {
                  ...b,
                  cashed_out: true,
                  cashout_multiplier: data.multiplier,
                  payout: Math.floor(b.amount * data.multiplier),
                }
              : b,
          ),
        );

        // BUGFIX: Check if this is MY bet using the same logic as loss modal
        // Match by username OR if I have an active bet that just cashed out
        const isMyAutoCashout = 
          (userRef.current && data.username === userRef.current.username) ||
          (myBetRef.current && data.username === myBetRef.current.username);

        if (isMyAutoCashout) {
          console.log("🎉 SETTING WIN MODAL for auto-cashout at", data.multiplier + "x");
          const payout = myBetRef.current
            ? Math.floor(myBetRef.current.amount * data.multiplier)
            : 0;

          setMyBet((prev) =>
            prev
              ? {
                  ...prev,
                  cashed_out: true,
                  cashout_multiplier: data.multiplier,
                  payout: payout,
                }
              : null,
          );

          // Update ref immediately
          if (myBetRef.current) {
            myBetRef.current = {
              ...myBetRef.current,
              cashed_out: true,
              cashout_multiplier: data.multiplier,
              payout: payout,
            };
          }

          // Save cashout point for chart marker and result
          setUserCashoutPoint({
            time: chartData.length - 1,
            multiplier: data.multiplier,
          });

          setUserResult({
            type: "win" as const,
            multiplier: data.multiplier,
          });

          // Clear result after 10 seconds
          if (resultTimerRef.current) {
            clearTimeout(resultTimerRef.current);
          }
          resultTimerRef.current = setTimeout(() => {
            setUserResult(null);
            setUserCashoutPoint(null);
          }, 10000);
        }
        break;

      case "cashout":
        console.log("💰 CASHOUT EVENT RECEIVED:", {
          username: data.username,
          currentUser: userRef.current?.username,
          multiplier: data.multiplier,
          payout: data.payout,
          hasMyBet: !!myBetRef.current,
        });
        
        setActiveBets((prev) =>
          prev.map((b) =>
            b.username === data.username
              ? {
                  ...b,
                  cashed_out: true,
                  cashout_multiplier: data.multiplier,
                  payout: data.payout,
                }
              : b,
          ),
        );

        // BUGFIX: Check if this is MY bet using the same logic as loss modal
        // Match by username OR if I have an active bet that just cashed out
        const isMyCashout = 
          (userRef.current && data.username === userRef.current.username) ||
          (myBetRef.current && data.username === myBetRef.current.username);

        if (isMyCashout) {
          console.log("🎉 SETTING WIN MODAL for cashout at", data.multiplier + "x");
          setMyBet((prev) =>
            prev
              ? {
                  ...prev,
                  cashed_out: true,
                  cashout_multiplier: data.multiplier,
                  payout: data.payout,
                }
              : null,
          );

          // Update ref immediately
          if (myBetRef.current) {
            myBetRef.current = {
              ...myBetRef.current,
              cashed_out: true,
              cashout_multiplier: data.multiplier,
              payout: data.payout,
            };
          }

          // Save cashout point for chart marker and result
          setUserCashoutPoint({
            time: chartData.length - 1,
            multiplier: data.multiplier,
          });

          setUserResult({
            type: "win" as const,
            multiplier: data.multiplier,
          });

          // Clear result after 10 seconds
          if (resultTimerRef.current) {
            clearTimeout(resultTimerRef.current);
          }
          resultTimerRef.current = setTimeout(() => {
            setUserResult(null);
            setUserCashoutPoint(null);
          }, 10000);
        }
        break;

      case "balance_update":
        // Real-time balance update from WebSocket
        if (data.balance !== undefined) {
          console.log("💰 Balance update from WebSocket:", data.balance);
          setBalance(data.balance);
        }
        break;
    }
  };

  const [isPlacingBet, setIsPlacingBet] = useState(false);

  const placeBet = async () => {
    // Frontend double-bet prevention
    if (myBet !== null || myBetRef.current !== null) {
      showModal('warning', 'Bet Already Placed', 'You already have a bet in this round!', 'Wait for the current round to finish before placing a new bet.');
      return;
    }

    // Prevent rapid double-clicks
    if (isPlacingBet) {
      return;
    }

    try {
      setIsPlacingBet(true);

      const response = await axios.post(
        apiUrl("/api/inews/crash/bet"),
        {
          amount: betAmount,
          auto_cashout: autoCashout,
        },
        {
          withCredentials: true,
        },
      );

      if (response.data.success) {
        const newBet = response.data.bet;
        setMyBet(newBet);
        myBetRef.current = newBet;
        setBalance(response.data.new_balance);
      }
    } catch (error: any) {
      showModal('error', 'Bet Failed', error.response?.data?.detail || 'Failed to place bet', 'Please check your balance and try again.');
    } finally {
      setIsPlacingBet(false);
    }
  };

  const cashOut = async () => {
    try {
      const response = await axios.post(
        apiUrl("/api/inews/crash/cashout"),
        {},
        {
          withCredentials: true,
        },
      );

      if (response.data.success) {
        setMyBet(null);
        myBetRef.current = null;
        setBalance(response.data.new_balance);
      }
    } catch (error: any) {
      showModal('error', 'Cashout Failed', error.response?.data?.detail || 'Failed to cashout', 'Please try again or contact support if the issue persists.');
    }
  };

  const getMultiplierColor = () => {
    const mult = gameState?.multiplier || 1;
    if (mult < 2) return "#22c55e";
    if (mult < 5) return "#eab308";
    if (mult < 10) return "#f97316";
    return "#ef4444";
  };

  const currentMultiplier = gameState?.multiplier || 1.0;
  const isRunning = gameState?.status === "running";
  const isCrashed = gameState?.status === "crashed";
  const canBet =
    (gameState?.status === "betting" || gameState?.status === "waiting") &&
    myBet === null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* VERSION INDICATOR - Shows new code loaded (DEBUG - Commented out) */}
      {/* <div style={{
        position: 'fixed',
        top: '70px',
        right: '10px',
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: 'white',
        padding: '4px 12px',
        borderRadius: '100px',
        fontSize: '11px',
        fontWeight: 700,
        zIndex: 9999,
        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.4)',
        border: '2px solid rgba(255, 255, 255, 0.2)'
      }}>
        ✅ v135 🏆
      </div> */}

      {/* Animated Pattern Background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `radial-gradient(circle at 2px 2px, rgba(234, 179, 8, 0.15) 1px, transparent 0)`,
          backgroundSize: "40px 40px",
          opacity: 0.4,
          animation: "patternMove 20s linear infinite",
          pointerEvents: "none",
        }}
      />

      <style>{`
        @keyframes patternMove {
          0% { transform: translate(0, 0); }
          100% { transform: translate(40px, 40px); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.8; }
        }
        @keyframes pulseRing {
          0% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.5); opacity: 0; }
          100% { transform: scale(1); opacity: 0; }
        }
        @keyframes crashPulse {
          0% { transform: scale(0.8); opacity: 0; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.8)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(234, 179, 8, 0.2)",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{ maxWidth: "1400px", margin: "0 auto", padding: "16px 20px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <button
                onClick={() => router.push("/dashboard")}
                style={{
                  color: "#9ca3af",
                  fontSize: "24px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  transition: "color 0.3s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#eab308")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
              >
                ←
              </button>
              <div>
                <h1
                  style={{
                    fontSize: "clamp(18px, 5vw, 28px)",
                    fontWeight: 900,
                    background:
                      "linear-gradient(to right, #fbbf24, #f59e0b, #ef4444)",
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    color: "transparent",
                    margin: 0,
                  }}
                >
                  🚀 CRASH GAME
                </h1>
                <p
                  style={{
                    fontSize: "12px",
                    color: "#9ca3af",
                    margin: "2px 0 0 0",
                  }}
                >
                  Round #{gameState?.round_number || "..."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "16px" }}>
        {/* MOBILE: Compact vertical layout | DESKTOP: Side-by-side */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 350px), 1fr))",
            gap: "16px",
          }}
        >
          {/* Chart & History */}
          <div
            style={{
              background: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(20px)",
              borderRadius: "16px",
              border: "1px solid rgba(234, 179, 8, 0.2)",
              padding: "20px",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `radial-gradient(circle at 50% 50%, ${getMultiplierColor()}15, transparent)`,
                opacity: isRunning ? 1 : 0.3,
                transition: "opacity 0.3s",
                pointerEvents: "none",
              }}
            />

            {/* Professional Exchange-Style Chart Container */}
            <div
              style={{
                background: "rgba(17, 24, 39, 0.95)",
                border: "1px solid rgba(107, 114, 128, 0.2)",
                borderRadius: "12px",
                padding: "16px",
                boxShadow:
                  "0 4px 16px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
                position: "relative",
                zIndex: 1,
              }}
            >
              {/* Chart Header - Exchange Style */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
                  paddingBottom: "12px",
                  borderBottom: "1px solid rgba(107, 114, 128, 0.15)",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <div
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: isRunning
                        ? "#22c55e"
                        : isCrashed
                          ? "#ef4444"
                          : "#6b7280",
                      boxShadow: isRunning
                        ? "0 0 8px #22c55e"
                        : isCrashed
                          ? "0 0 8px #ef4444"
                          : "none",
                      animation: isRunning ? "pulse 2s infinite" : "none",
                    }}
                  ></div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#9ca3af",
                      letterSpacing: "1px",
                    }}
                  >
                    LIVE CHART
                  </span>
                </div>
                <div
                  style={{
                    fontSize: "11px",
                    color: "#6b7280",
                    fontWeight: 600,
                    fontFamily: "monospace",
                  }}
                >
                  Round #{gameState?.round_number || 0}
                </div>
              </div>

              {/* TradingView Chart */}
              <div
                style={{
                  height: "clamp(250px, 45vh, 350px)",
                  position: "relative",
                  background: "rgba(0, 0, 0, 0.2)",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                {(() => {
                  console.log("🎮 [CrashPage] Rendering CrashChart with props:");
                  console.log("🎮 [CrashPage] - chartData length:", chartData.length);
                  console.log("🎮 [CrashPage] - chartData:", chartData);
                  console.log("🎮 [CrashPage] - currentMultiplier:", currentMultiplier);
                  console.log("🎮 [CrashPage] - isRunning:", isRunning);
                  console.log("🎮 [CrashPage] - isCrashed:", isCrashed);
                  console.log("🎮 [CrashPage] - gameState:", gameState);
                  return null;
                })()}
                <CrashChart
                  data={chartData}
                  currentMultiplier={currentMultiplier}
                  isRunning={isRunning}
                  isCrashed={isCrashed}
                  crashPoint={gameState?.crash_point}
                  userCashoutPoint={userCashoutPoint}
                  gameStatus={gameState?.status}
                  statusMessage={
                    gameState?.status === "betting"
                      ? `🎲 Betting... ${gameState.time_remaining || 0}s`
                      : gameState?.status === "waiting"
                        ? `⏳ Waiting for players... ${gameState.current_players || 0}/${gameState.required_players || 2}`
                        : isRunning
                          ? "🚀 TO THE MOON!"
                          : isCrashed
                            ? `💥 CRASHED @ ${gameState.crash_point}x`
                            : ""
                  }
                  multiplierColor={getMultiplierColor()}
                />
              </div>

              {/* Chart Footer - Stats */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "12px",
                  marginTop: "12px",
                  paddingTop: "12px",
                  borderTop: "1px solid rgba(107, 114, 128, 0.15)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#6b7280",
                      marginBottom: "4px",
                    }}
                  >
                    CURRENT
                  </div>
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: 900,
                      color: isRunning
                        ? "#22c55e"
                        : isCrashed
                          ? "#ef4444"
                          : "#9ca3af",
                      fontFamily: "monospace",
                    }}
                  >
                    {currentMultiplier.toFixed(2)}x
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#6b7280",
                      marginBottom: "4px",
                    }}
                  >
                    PLAYERS
                  </div>
                  <div
                    style={{
                      fontSize: "14px",
                      fontWeight: 900,
                      color: "#9ca3af",
                      fontFamily: "monospace",
                    }}
                  >
                    {activeBets.length}
                  </div>
                </div>
              </div>
            </div>

            {/* History */}
            <div style={{ marginTop: "16px", position: "relative", zIndex: 1 }}>
              <h4
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#9ca3af",
                  marginBottom: "8px",
                }}
              >
                📊 HISTORY
              </h4>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {history.slice(0, 12).map((round, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontWeight: 700,
                      fontSize: "12px",
                      background:
                        round.crash_point < 2
                          ? "rgba(239, 68, 68, 0.2)"
                          : round.crash_point < 5
                            ? "rgba(234, 179, 8, 0.2)"
                            : "rgba(34, 197, 94, 0.2)",
                      border: `1px solid ${round.crash_point < 2 ? "rgba(239, 68, 68, 0.3)" : round.crash_point < 5 ? "rgba(234, 179, 8, 0.3)" : "rgba(34, 197, 94, 0.3)"}`,
                      color:
                        round.crash_point < 2
                          ? "#ef4444"
                          : round.crash_point < 5
                            ? "#eab308"
                            : "#22c55e",
                    }}
                  >
                    {round.crash_point.toFixed(2)}x
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trollbox - Desktop Only */}
          <div className="hidden md:block">
            {user && (
              <Trollbox
                token={localStorage.getItem("inews_token") || ""}
                currentUser={user.username}
                userRole={user.role}
              />
            )}
          </div>

          {/* 🏆 Leaderboards - Coming Soon (Commented Out) */}
          {/* <div style={{
              background: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(20px)',
              borderRadius: '16px',
              border: '1px solid rgba(234, 179, 8, 0.2)',
              padding: '16px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
              marginTop: '16px'
            }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#eab308', marginBottom: '8px', margin: 0 }}>
                🏆 Leaderboards (Coming Soon)
              </h3>
              <p style={{ color: '#6b7280', fontSize: '12px', textAlign: 'center', padding: '20px 0', margin: 0 }}>
                Track top performers and biggest wins
              </p>
            </div> */}
        </div>

        {/* Betting Panel - Now Below */}
        <div
          style={{
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(20px)",
            borderRadius: "16px",
            border: "1px solid rgba(234, 179, 8, 0.2)",
            padding: "20px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "20px",
            }}
          >
            {/* Bet Input Section */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "#eab308",
                    margin: 0,
                  }}
                >
                  💰 Place Bet
                </h3>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#6b7280",
                      marginBottom: "2px",
                    }}
                  >
                    BALANCE
                  </div>
                  <div
                    style={{
                      fontSize: "18px",
                      fontWeight: 900,
                      color: "#eab308",
                    }}
                  >
                    {balance.toLocaleString()} USDx
                  </div>
                </div>
              </div>

              {/* Bet Amount & Auto Cashout - Side by Side */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                  marginBottom: "16px",
                }}
              >
                {/* Bet Amount */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      color: "#9ca3af",
                      marginBottom: "8px",
                    }}
                  >
                    Bet Amount (IGP)
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type="number"
                      value={betAmount}
                      onChange={(e) => {
                        const val =
                          e.target.value === "" ? 1 : Number(e.target.value);
                        setBetAmount(Math.max(1, val));
                      }}
                      min={1}
                      max={12000}
                      style={{
                        width: "100%",
                        background: "rgba(31, 41, 55, 0.8)",
                        border: "1px solid rgba(107, 114, 128, 0.3)",
                        borderRadius: "12px",
                        padding: "12px 60px 12px 12px",
                        color: "white",
                        fontSize: "18px",
                        fontWeight: 700,
                        outline: "none",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        right: "8px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        display: "flex",
                        gap: "4px",
                      }}
                    >
                      <button
                        onClick={() =>
                          setBetAmount(Math.max(1, Math.floor(betAmount / 2)))
                        }
                        style={{
                          padding: "6px 10px",
                          background: "rgba(75, 85, 99, 0.8)",
                          border: "none",
                          borderRadius: "6px",
                          color: "white",
                          fontSize: "11px",
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        ½
                      </button>
                      <button
                        onClick={() =>
                          setBetAmount(
                            Math.min(Math.max(1, betAmount * 2), 12000),
                          )
                        }
                        style={{
                          padding: "6px 10px",
                          background: "rgba(75, 85, 99, 0.8)",
                          border: "none",
                          borderRadius: "6px",
                          color: "white",
                          fontSize: "11px",
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        2×
                      </button>
                    </div>
                  </div>
                </div>

                {/* Auto Cashout */}
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      color: "#9ca3af",
                      marginBottom: "8px",
                    }}
                  >
                    Auto Cashout
                  </label>
                  <input
                    type="number"
                    value={autoCashout || ""}
                    onChange={(e) =>
                      setAutoCashout(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                    placeholder="2.00x"
                    step={0.1}
                    style={{
                      width: "100%",
                      background: "rgba(31, 41, 55, 0.8)",
                      border: "1px solid rgba(107, 114, 128, 0.3)",
                      borderRadius: "12px",
                      padding: "12px",
                      color: "white",
                      fontSize: "16px",
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              {!myBet ? (
                <button
                  onClick={placeBet}
                  disabled={!canBet || isPlacingBet}
                  style={{
                    width: "100%",
                    background: canBet
                      ? "linear-gradient(135deg, #eab308 0%, #f97316 100%)"
                      : "rgba(75, 85, 99, 0.5)",
                    border: "none",
                    borderRadius: "12px",
                    padding: "16px",
                    color: "white",
                    fontSize: "18px",
                    fontWeight: 900,
                    cursor: canBet ? "pointer" : "not-allowed",
                    transition: "transform 0.2s",
                    boxShadow: canBet
                      ? "0 4px 20px rgba(234, 179, 8, 0.4)"
                      : "none",
                  }}
                  onMouseEnter={(e) => {
                    if (canBet) e.currentTarget.style.transform = "scale(1.02)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                  }}
                >
                  {canBet
                    ? "🎲 PLACE BET"
                    : isRunning
                      ? "🚀 RUNNING..."
                      : "⏳ WAIT..."}
                </button>
              ) : (
                <button
                  onClick={cashOut}
                  disabled={!isRunning || myBet?.cashed_out}
                  style={{
                    width: "100%",
                    background: myBet?.cashed_out
                      ? "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)"
                      : isRunning
                        ? "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
                        : "rgba(75, 85, 99, 0.5)",
                    border: "none",
                    borderRadius: "12px",
                    padding: "16px",
                    color: "white",
                    fontSize: "18px",
                    fontWeight: 900,
                    cursor: isRunning ? "pointer" : "not-allowed",
                    transition: "transform 0.2s",
                    boxShadow: isRunning
                      ? "0 4px 20px rgba(34, 197, 94, 0.4)"
                      : "none",
                  }}
                  onMouseEnter={(e) => {
                    if (isRunning && !myBet?.cashed_out)
                      e.currentTarget.style.transform = "scale(1.02)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                  }}
                >
                  {myBet?.cashed_out
                    ? `✅ CASHED OUT @ ${myBet.cashout_multiplier?.toFixed(2)}x`
                    : isRunning
                      ? "💰 CASHOUT!"
                      : "⏳ WAIT..."}
                </button>
              )}

              {myBet && (
                <div
                  style={{
                    marginTop: "12px",
                    background: myBet.cashed_out
                      ? "rgba(34, 197, 94, 0.1)"
                      : "rgba(168, 85, 247, 0.1)",
                    border: `1px solid ${myBet.cashed_out ? "rgba(34, 197, 94, 0.3)" : "rgba(168, 85, 247, 0.3)"}`,
                    borderRadius: "12px",
                    padding: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ color: "#9ca3af" }}>Your Bet:</span>
                    <span style={{ color: "#eab308", fontWeight: 700 }}>
                      {myBet.amount.toLocaleString()} USDx
                    </span>
                  </div>
                  {myBet.cashed_out && myBet.payout && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        marginTop: "6px",
                      }}
                    >
                      <span style={{ color: "#22c55e" }}>Payout:</span>
                      <span style={{ color: "#22c55e", fontWeight: 700 }}>
                        +{myBet.payout.toLocaleString()} USDx
                      </span>
                    </div>
                  )}
                  {myBet.auto_cashout && !myBet.cashed_out && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "11px",
                        color: "#6b7280",
                      }}
                    >
                      <span>Auto @ {myBet.auto_cashout}x</span>
                      <span>🤖</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Active Bets */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
                }}
              >
                <h4
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "#eab308",
                    margin: 0,
                  }}
                >
                  🎯 LIVE BETS
                </h4>
                <span style={{ fontSize: "11px", color: "#6b7280" }}>
                  {activeBets.length} players
                </span>
              </div>
              <div style={{ maxHeight: "350px", overflowY: "auto" }}>
                {activeBets.length === 0 ? (
                  <p
                    style={{
                      color: "#6b7280",
                      textAlign: "center",
                      padding: "40px 0",
                      fontSize: "12px",
                      margin: 0,
                    }}
                  >
                    No bets yet
                  </p>
                ) : (
                  activeBets.map((bet, i) => (
                    <div
                      key={i}
                      style={{
                        background: bet.cashed_out
                          ? "rgba(34, 197, 94, 0.1)"
                          : "rgba(31, 41, 55, 0.5)",
                        border: `1px solid ${bet.cashed_out ? "rgba(34, 197, 94, 0.3)" : "rgba(75, 85, 99, 0.5)"}`,
                        borderRadius: "8px",
                        padding: "8px",
                        marginBottom: "6px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "12px",
                        }}
                      >
                        <span
                          style={{
                            color: "white",
                            fontWeight: 600,
                            maxWidth: "100px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {bet.username}
                        </span>
                        <span style={{ color: "#eab308", fontWeight: 700 }}>
                          {bet.amount.toLocaleString()}
                        </span>
                      </div>
                      {bet.cashed_out && (
                        <div
                          style={{
                            fontSize: "10px",
                            color: "#22c55e",
                            marginTop: "4px",
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <span>@ {bet.cashout_multiplier}x</span>
                          <span>+{bet.payout?.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🎮 EPIC FULL-SCREEN RESULT MODAL */}
      {userResult ? (
        <div
          className="modal-backdrop"
          onClick={() => {
            setUserResult(null);
            setUserCashoutPoint(null);
          }}
        >
          <div
            className="modal-content"
            style={{
              maxWidth: "90vw",
              width: "500px",
              backgroundColor:
                userResult.type === "win" ? "#1a4d2e" : "#4a1a1a",
              borderRadius: "20px",
              padding: "40px 20px",
              textAlign: "center",
              border:
                userResult.type === "win"
                  ? "3px solid #22c55e"
                  : "3px solid #ef4444",
              boxShadow:
                userResult.type === "win"
                  ? "0 0 60px rgba(34, 197, 94, 0.6)"
                  : "0 0 60px rgba(239, 68, 68, 0.6)",
            }}
          >
            {/* 🎊 Celebration Emoji Rain (Win) */}
            {userResult.type === "win" && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  overflow: "hidden",
                  pointerEvents: "none",
                }}
              >
                {[
                  "🎉",
                  "💰",
                  "🚀",
                  "⭐",
                  "💎",
                  "🔥",
                  "🎊",
                  "💵",
                  "⚡",
                  "✨",
                ].map((emoji, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      fontSize: "48px",
                      animation: `fall ${2 + Math.random() * 2}s linear infinite`,
                      animationDelay: `${i * 0.2}s`,
                      left: `${5 + i * 10}%`,
                      top: "-80px",
                    }}
                  >
                    {emoji}
                  </div>
                ))}
              </div>
            )}

            {/* 💀 Loss Emoji Animation */}
            {userResult.type === "loss" && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  overflow: "hidden",
                  pointerEvents: "none",
                }}
              >
                {["💀", "💥", "⚠️", "🔻", "❌", "💣"].map((emoji, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      fontSize: "64px",
                      animation: "shake 0.5s infinite",
                      animationDelay: `${i * 0.1}s`,
                      left: `${10 + i * 15}%`,
                      top: `${10 + i * 12}%`,
                      opacity: 0.4,
                    }}
                  >
                    {emoji}
                  </div>
                ))}
              </div>
            )}

            {/* 🏆 EPIC Header */}
            <div
              style={{
                fontSize: "clamp(40px, 8vw, 72px)",
                fontWeight: 900,
                color: "white",
                marginBottom: "20px",
                letterSpacing: "6px",
                textShadow: "0 6px 30px rgba(0, 0, 0, 1)",
                animation: "pulse 1s infinite",
                textTransform: "uppercase",
                position: "relative",
                zIndex: 10,
                textAlign: "center",
                padding: "0 20px",
              }}
            >
              {userResult.type === "win"
                ? "🎊 💰 WINNER! 💰 🎊"
                : "💀 ⚠️ REKT! ⚠️ 💀"}
            </div>

            {/* 💎 Massive Multiplier */}
            <div
              style={{
                fontSize: "clamp(80px, 20vw, 180px)",
                fontWeight: 900,
                color: "white",
                lineHeight: 1,
                textShadow:
                  userResult.type === "win"
                    ? "0 0 40px rgba(34, 197, 94, 1), 0 0 80px rgba(34, 197, 94, 0.8), 0 10px 50px rgba(0, 0, 0, 0.8)"
                    : "0 0 40px rgba(239, 68, 68, 1), 0 0 80px rgba(239, 68, 68, 0.8), 0 10px 50px rgba(0, 0, 0, 0.8)",
                animation: "glow 1.5s ease-in-out infinite",
                position: "relative",
                zIndex: 10,
                marginBottom: "30px",
              }}
            >
              {userResult.multiplier.toFixed(2)}x
            </div>

            {/* 📊 Result Label */}
            <div
              style={{
                fontSize: "clamp(18px, 4vw, 28px)",
                fontWeight: 700,
                color: "white",
                opacity: 0.9,
                textTransform: "uppercase",
                letterSpacing: "3px",
                position: "relative",
                zIndex: 10,
                textAlign: "center",
                padding: "0 20px",
              }}
            >
              {userResult.type === "win"
                ? `You cashed out at ${userResult.multiplier.toFixed(2)}x!`
                : `Crashed at ${userResult.multiplier.toFixed(2)}x!`}
            </div>

            {/* ⏱️ Countdown */}
            <div
              style={{
                marginTop: "30px",
                fontSize: "14px",
                color: "rgba(255, 255, 255, 0.6)",
                fontWeight: 600,
                letterSpacing: "2px",
              }}
            >
              Auto-closing in 10s...
            </div>
          </div>
        </div>
      ) : null}

      {/* 💥 EPIC FAIL MODAL - Round Cancelled */}
      {showCancelModal && cancelData && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCancelModal(false)}
        >
          <div
            className="modal-content"
            style={{
              maxWidth: "90vw",
              width: "500px",
              backgroundColor: "#4a1a1a",
              borderRadius: "20px",
              padding: "40px 20px",
              textAlign: "center",
              border: "3px solid #ef4444",
              boxShadow: "0 0 60px rgba(239, 68, 68, 0.6)",
              animation: "shake 0.5s ease-in-out",
            }}
          >
            {/* 💥 Explosion Emoji Rain */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                pointerEvents: "none",
              }}
            >
              {["💥", "🔥", "⚠️", "💣", "⚡", "❌", "🚨", "💀"].map(
                (emoji, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      fontSize: "64px",
                      animation: `explode ${1 + Math.random()}s ease-out`,
                      animationDelay: `${i * 0.1}s`,
                      left: `${10 + i * 12}%`,
                      top: `${20 + i * 10}%`,
                      opacity: 0.6,
                    }}
                  >
                    {emoji}
                  </div>
                ),
              )}
            </div>

            {/* 🚨 EPIC Header */}
            <div
              style={{
                fontSize: "clamp(36px, 8vw, 64px)",
                fontWeight: 900,
                color: "white",
                marginBottom: "20px",
                letterSpacing: "4px",
                textShadow: "0 6px 30px rgba(0, 0, 0, 1)",
                animation: "pulse 1s infinite",
                textTransform: "uppercase",
                position: "relative",
                zIndex: 10,
                padding: "0 20px",
              }}
            >
              ⚠️ ROUND CANCELLED ⚠️
            </div>

            {/* 🔥 Message */}
            <div
              style={{
                fontSize: "clamp(20px, 5vw, 32px)",
                fontWeight: 700,
                color: "#ef4444",
                lineHeight: 1.2,
                textShadow:
                  "0 0 20px rgba(239, 68, 68, 0.8), 0 4px 20px rgba(0, 0, 0, 0.8)",
                position: "relative",
                zIndex: 10,
                marginBottom: "30px",
                padding: "0 20px",
              }}
            >
              💥 TECHNICAL ERROR 💥
            </div>

            {/* 💰 Refund Info */}
            {cancelData.refunded_players > 0 && (
              <div
                style={{
                  fontSize: "clamp(16px, 4vw, 22px)",
                  fontWeight: 600,
                  color: "#22c55e",
                  marginBottom: "20px",
                  position: "relative",
                  zIndex: 10,
                  padding: "0 20px",
                }}
              >
                ✅ {cancelData.refunded_players} player
                {cancelData.refunded_players > 1 ? "s" : ""} refunded
              </div>
            )}

            {/* ⏱️ Countdown */}
            <div
              style={{
                fontSize: "clamp(14px, 3vw, 18px)",
                color: "rgba(255, 255, 255, 0.8)",
                fontWeight: 600,
                letterSpacing: "2px",
                position: "relative",
                zIndex: 10,
                marginTop: "20px",
              }}
            >
              🔄 Next round in {cancelData.next_round_in}s...
            </div>

            <style>{`
              @keyframes shake {
                0%, 100% { transform: translateX(0) rotate(0deg); }
                10%, 30%, 50%, 70%, 90% { transform: translateX(-10px) rotate(-2deg); }
                20%, 40%, 60%, 80% { transform: translateX(10px) rotate(2deg); }
              }
              @keyframes explode {
                0% { transform: translate(0, 0) scale(0) rotate(0deg); opacity: 0; }
                50% { opacity: 1; }
                100% { transform: translate(${Math.random() * 200 - 100}px, ${Math.random() * 200 - 100}px) scale(1.5) rotate(${Math.random() * 360}deg); opacity: 0; }
              }
            `}</style>
          </div>
        </div>
      )}

      {/* EPIC Bloomberg Terminal Modal */}
      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />
    </div>
  );
}
