"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AnimatedPatternBackground from "../components/AnimatedPatternBackground";
import MarketIntelWidget from "../components/MarketIntelWidget";
import BlogGridWidget from "../components/BlogGridWidget";
import SupportWidget from "../components/SupportWidget";
import INewsWidget from "../components/iNEWSWidget";
import SettingsDrawer from "../components/SettingsDrawer";
import gsap from "gsap";
import { apiUrl } from "@/lib/api";
import { useSwipeable } from "react-swipeable";
import {
  Building2,
  MessageSquare,
  TrendingUp,
  Code,
  Wallet,
  Twitter,
  Send,
  Github,
  MessageCircle,
  Home,
  Coins,
  Flame,
  ArrowLeftRight,
  CreditCard,
  Activity,
  TrendingUp as TrendingUpIcon,
  DollarSign,
  Zap,
  Search,
  Brain,
  Music,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ListMusic,
  Rocket,
  Globe,
  Newspaper,
  Users,
  TrendingDown,
  FileText,
  Info,
  HelpCircle,
  Headphones,
} from "lucide-react";

// Music Player Types
interface Track {
  title: string;
  file: string;
}

const TRACKS: Track[] = [
  { title: "Steady Drip IGP", file: "/music/steady-drip-igp.mp3" },
  { title: "Stack IGP", file: "/music/stack-igp.mp3" },
  { title: "Moon Man", file: "/music/moon-man.mp3" },
  { title: "To The Moon", file: "/music/to-the-moon.mp3" },
  { title: "Watch What You Say", file: "/music/watch-what-you-say.mp3" },
  { title: "This Is The Coin", file: "/music/this-is-the-coin.mp3" },
  { title: "Hard Rap", file: "/music/itc-hard-rap.mp3" },
  { title: "Up All Night", file: "/music/itc-up-all-night.mp3" },
  { title: "Multi Genre Fusion", file: "/music/itc-multi-genre-fusion.mp3" },
  {
    title: "Interstellar Lullaby",
    file: "/music/itc-interstellar-lullaby.mp3",
  },
  { title: "Billion Dollar Baby", file: "/music/itc-billion-dollar-baby.mp3" },
  { title: "African Rap", file: "/music/itc-african-rap.mp3" },
  { title: "Teddy Swap", file: "/music/teddy-swap.mp3" },
  { title: "BSC Hype", file: "/music/bsc-hype.mp3" },
  { title: "Up All Night 2", file: "/music/itc-up-all-night-2.mp3" },
  {
    title: "Billion Dollar Baby 2",
    file: "/music/itc-billion-dollar-baby-2.mp3",
  },
  {
    title: "Multi Genre Fusion 2",
    file: "/music/itc-multi-genre-fusion-2.mp3",
  },
  { title: "Interstellar Lullaby", file: "/music/interstellar-lullaby.mp3" },
  { title: "African Rap 2", file: "/music/itc-african-rap-2.mp3" },
  { title: "Nigerian Trap Rap", file: "/music/itc-nigerian-trap-rap.mp3" },
  { title: "Crypto Energy 2", file: "/music/itc-crypto-energy-2.mp3" },
  { title: "ITC Forever", file: "/music/itc-forever.mp3" },
  { title: "Lagos to London", file: "/music/itc-lagos-to-london.mp3" },
  {
    title: "ITC to WITC CEX to DEX",
    file: "/music/itc-to-witc-cex-to-dex.mp3",
  },
  { title: "Galactic Flex", file: "/music/itc-galactic-flex.mp3" },
  { title: "Tenth Inning", file: "/music/itc-tenth-inning.mp3" },
  { title: "G.O.A.T", file: "/music/itc-goat.mp3" },
  { title: "CEX to DEX", file: "/music/itc-cex-to-dex.mp3" },
  { title: "Green Candles", file: "/music/itc-green-candles.mp3" },
  { title: "Tenth Inning 2", file: "/music/itc-tenth-inning-2.mp3" },
  { title: "Chain Hustle", file: "/music/itc-chain-hustle.mp3" },
  { title: "Lagos to the World", file: "/music/itc-lagos-to-the-world.mp3" },
  {
    title: "ITC to WITC CEX to DEX 2",
    file: "/music/itc-to-witc-cex-to-dex-2.mp3",
  },
  { title: "CEX to DEX 2", file: "/music/itc-cex-to-dex-2.mp3" },
  { title: "Galactic Flex 2", file: "/music/itc-galactic-flex-2.mp3" },
  { title: "G.O.A.T 2", file: "/music/itc-goat-2.mp3" },
  { title: "ITC Forever 2", file: "/music/itc-forever-2.mp3" },
  { title: "Anthem EDM", file: "/music/itc-anthem-edm.mp3" },
  { title: "Crypto Energy", file: "/music/itc-crypto-energy.mp3" },
  { title: "Wrap ITC Flip It 2", file: "/music/wrap-itc-flip-it-2.mp3" },
  { title: "Wrap ITC 6", file: "/music/wrap-itc-6.mp3" },
  { title: "Wrap ITC 3", file: "/music/wrap-itc-3.mp3" },
  { title: "CEX to DEX Alt", file: "/music/itc-cex-to-dex-alt.mp3" },
  { title: "CEX to DEX Reggae", file: "/music/cex-to-dex-reggae.mp3" },
  { title: "Wrap ITC 2", file: "/music/wrap-itc-2.mp3" },
  { title: "Baking ITC 2", file: "/music/baking-itc-2.mp3" },
  { title: "ITC Syrup Drip", file: "/music/itc-syrup-drip.mp3" },
  { title: "CEX to DEX Rock", file: "/music/itc-cex-to-dex-rock.mp3" },
  { title: "Bake Mode ITC 2", file: "/music/bake-mode-itc-2.mp3" },
  { title: "Wrap ITC Flip It 3", file: "/music/wrap-itc-flip-it-3.mp3" },
  { title: "Wrap ITC 4", file: "/music/wrap-itc-4.mp3" },
  { title: "Wrap ITC", file: "/music/wrap-itc.mp3" },
  { title: "Wrap ITC Flip It", file: "/music/wrap-itc-flip-it.mp3" },
  { title: "Bake Mode ITC", file: "/music/bake-mode-itc.mp3" },
  { title: "Baking ITC", file: "/music/baking-itc.mp3" },
  { title: "CEX to DEX Reggae 2", file: "/music/cex-to-dex-reggae-2.mp3" },
  { title: "CEX to DEX 3", file: "/music/itc-cex-to-dex-3.mp3" },
  { title: "Wrap ITC 7", file: "/music/wrap-itc-7.mp3" },
  { title: "Wrap ITC 5", file: "/music/wrap-itc-5.mp3" },
  { title: "Chain Heavy ITC", file: "/music/chain-heavy-itc.mp3" },
  {
    title: "VPS Cookin (Remastered)",
    file: "/music/itc-vps-cookin-remastered.mp3",
  },
  {
    title: "Wrap It Up & Bake It ITC wITC 2",
    file: "/music/wrap-it-up-bake-it-itc-witc-2.mp3",
  },
  {
    title: "Rain Down on Interchained",
    file: "/music/rain-down-on-interchained.mp3",
  },
  {
    title: "Chain on Deck (Interchained Remix)",
    file: "/music/itc-chain-on-deck-remix.mp3",
  },
  { title: "Uptime Heavy", file: "/music/itc-uptime-heavy.mp3" },
  { title: "Lean on IT Remix 2", file: "/music/lean-on-it-remix-2.mp3" },
  {
    title: "Wrap It Up & Bake It ITC wITC",
    file: "/music/wrap-it-up-bake-it-itc-witc.mp3",
  },
  {
    title: "CEX to DEX (Trap Remix)",
    file: "/music/cex-to-dex-trap-remix.mp3",
  },
  {
    title: "I Will Lean on Interchained",
    file: "/music/i-will-lean-on-interchained.mp3",
  },
  {
    title: "CEX to DEX (wITC Anthem)",
    file: "/music/cex-to-dex-witc-anthem.mp3",
  },
  { title: "Exbitron Indoex wITC", file: "/music/exbitron-indoex-witc.mp3" },
  {
    title: "Champion ITC Lean on Chain Remix",
    file: "/music/champion-itc-lean-on-chain-remix.mp3",
  },
  { title: "Lean on ITC Remix", file: "/music/lean-on-itc-remix.mp3" },
  {
    title: "CEX to DEX (Trap Remix 2)",
    file: "/music/cex-to-dex-trap-remix-2.mp3",
  },
  {
    title: "Uptime Heavy Nigerian Mix",
    file: "/music/itc-uptime-heavy-nigerian-mix.mp3",
  },
  { title: "CEX to DEX Rap", file: "/music/cex-to-dex-rap.mp3" },
  {
    title: "CEX to DEX EDM Remix",
    file: "/music/itc-cex-to-dex-edm-remix.mp3",
  },
  { title: "ITC Finesse", file: "/music/itc-finesse.mp3" },
  { title: "Lean on Chain Remix", file: "/music/lean-on-chain-remix.mp3" },
  { title: "ITC Finesse 2", file: "/music/itc-finesse-2.mp3" },
];

// Music Player Widget Component
function MusicPlayerWidget() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audioElement = new Audio(TRACKS[currentTrackIndex].file);
    audioElement.load();
    setAudio(audioElement);

    const handleTimeUpdate = () => setCurrentTime(audioElement.currentTime);
    const handleLoadedMetadata = () => setDuration(audioElement.duration);
    const handleEnded = () => handleNext();

    audioElement.addEventListener("timeupdate", handleTimeUpdate);
    audioElement.addEventListener("loadedmetadata", handleLoadedMetadata);
    audioElement.addEventListener("ended", handleEnded);

    return () => {
      // Remove all event listeners first
      audioElement.removeEventListener("timeupdate", handleTimeUpdate);
      audioElement.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audioElement.removeEventListener("ended", handleEnded);

      // Then clean up the audio element
      audioElement.pause();
      audioElement.currentTime = 0;
      audioElement.src = "";
      audioElement.load(); // Force unload
      audioElement.remove();
      setAudio(null);
    };
  }, [currentTrackIndex]);

  const togglePlay = async () => {
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch (error) {
        console.log("Playback prevented:", error);
        setIsPlaying(false);
      }
    }
  };

  const handleNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(false);
  };

  const handlePrevious = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(false);
  };

  const formatTime = (time: number): string => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      style={{
        padding: "0.3rem 0.625rem 0.3rem",
        borderRadius: "14px",
        WebkitBackdropFilter: "blur(50px)",
        backdropFilter: "blur(50px)",
        background:
          "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(51, 65, 85, 0.9) 100%)",
        border: "1.5px solid rgba(255, 255, 255, 0.15)",
        boxShadow:
          "0 25px 50px -12px rgba(0, 0, 0, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.2)",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.15rem",
          paddingBottom: "0.15rem",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
          >
            <Music
              className="w-3 h-3 text-white/90"
              strokeWidth={2.5}
              style={{ animation: isPlaying ? "pulse 2s infinite" : "none" }}
            />
            <h3
              style={{
                fontSize: "10px",
                fontWeight: "700",
                color: "white",
                letterSpacing: "-0.01em",
                filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.4))",
              }}
            >
              ITC Radio
            </h3>
          </div>
          <Link
            href="/playlist"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
              padding: "0.2rem 0.4rem",
              borderRadius: "6px",
              background:
                "linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(245, 158, 11, 0.1) 100%)",
              border: "1px solid rgba(251, 191, 36, 0.3)",
              fontSize: "9px",
              fontWeight: "700",
              color: "#FBBF24",
              textDecoration: "none",
              transition: "all 0.2s ease",
              boxShadow: "0 2px 8px rgba(251, 191, 36, 0.1)",
              WebkitBackdropFilter: "blur(10px)",
              backdropFilter: "blur(10px)",
            }}
            className="hover:opacity-100"
            onMouseEnter={(e) => {
              e.currentTarget.style.background =
                "linear-gradient(135deg, rgba(251, 191, 36, 0.25) 0%, rgba(245, 158, 11, 0.2) 100%)";
              e.currentTarget.style.boxShadow =
                "0 4px 12px rgba(251, 191, 36, 0.2)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background =
                "linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(245, 158, 11, 0.1) 100%)";
              e.currentTarget.style.boxShadow =
                "0 2px 8px rgba(251, 191, 36, 0.1)";
            }}
          >
            <ListMusic className="w-3 h-3" strokeWidth={2.5} />
            <span>Playlist</span>
          </Link>
        </div>
        {isPlaying && (
          <div
            style={{
              width: "4px",
              height: "4px",
              borderRadius: "50%",
              background: "#10B981",
              boxShadow: "0 0 6px rgba(16, 185, 129, 0.6)",
              animation: "pulse 2s infinite",
            }}
          />
        )}
      </div>

      {/* Track Info */}
      <div
        style={{
          textAlign: "center",
          marginBottom: "0.15rem",
          minHeight: "16px",
        }}
      >
        <span
          style={{
            fontSize: "11.5px",
            fontWeight: "700",
            color: "white",
            letterSpacing: "-0.01em",
            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
          }}
        >
          {TRACKS[currentTrackIndex].title}
        </span>
      </div>

      {/* Progress Bar */}
      <div style={{ marginBottom: "0.2rem" }}>
        <div
          style={{
            width: "100%",
            height: "2px",
            background: "rgba(255, 255, 255, 0.15)",
            borderRadius: "2px",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              width: `${progressPercentage}%`,
              height: "100%",
              background: "linear-gradient(90deg, #FBBF24 0%, #F59E0B 100%)",
              transition: "width 0.1s linear",
              boxShadow: "0 0 4px rgba(251, 191, 36, 0.5)",
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "0.15rem",
          }}
        >
          <span
            style={{
              fontSize: "7.5px",
              color: "rgba(255,255,255,0.5)",
              fontWeight: "500",
            }}
          >
            {formatTime(currentTime)}
          </span>
          <span
            style={{
              fontSize: "7.5px",
              color: "rgba(255,255,255,0.5)",
              fontWeight: "500",
            }}
          >
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.625rem",
        }}
      >
        <button
          onClick={handlePrevious}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.12)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s",
            WebkitBackdropFilter: "blur(10px)",
            backdropFilter: "blur(10px)",
          }}
        >
          <SkipBack className="w-4 h-4 text-white" strokeWidth={2.5} />
        </button>

        <button
          onClick={togglePlay}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s",
            boxShadow: "0 3px 10px rgba(251, 191, 36, 0.4)",
          }}
        >
          {isPlaying ? (
            <Pause
              className="w-5 h-5 text-white"
              strokeWidth={2.5}
              fill="white"
            />
          ) : (
            <Play
              className="w-5 h-5 text-white"
              strokeWidth={2.5}
              fill="white"
              style={{ marginLeft: "2px" }}
            />
          )}
        </button>

        <button
          onClick={handleNext}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.12)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s",
            WebkitBackdropFilter: "blur(10px)",
            backdropFilter: "blur(10px)",
          }}
        >
          <SkipForward className="w-4 h-4 text-white" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

// Network Stats Types
interface NetworkStats {
  height: number | null;
  volume24h: number | null;
  circulatingSupply: number | null;
  hashrate: number | null;
}

// Network Stats Widget Component
function NetworkStatsWidget() {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);
  const [stats, setStats] = useState<NetworkStats>({
    height: null,
    volume24h: null,
    circulatingSupply: null,
    hashrate: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // 🎮 Triple-click easter egg to launch crash game
  const handleClick = () => {
    setClickCount((prev) => prev + 1);
    setTimeout(() => setClickCount(0), 1000);

    if (clickCount === 2) {
      // Third click
      gsap.to(".network-stats", {
        scale: 0,
        rotation: 360,
        duration: 0.5,
        ease: "power2.in",
        onComplete: () => router.push("/crash"),
      });
    }
  };

  const fetchNetworkStats = async (signal: AbortSignal) => {
    setLoading(true); // Show shimmer animation on every fetch
    try {
      const response = await fetch(apiUrl("/api/network-stats/all"), {
        signal,
      });

      if (!response.ok) {
        throw new Error("Failed to fetch network stats");
      }

      const data = await response.json();

      setStats({
        height: data.height,
        volume24h: data.volume24h,
        circulatingSupply: data.circulatingSupply,
        hashrate: data.hashrate,
      });
      setError(false);
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error("Failed to fetch network stats:", err);
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const abortController = new AbortController();

    // Initial fetch
    fetchNetworkStats(abortController.signal);

    // Refresh every 70 seconds
    const interval = setInterval(() => {
      fetchNetworkStats(abortController.signal);
    }, 70000);

    return () => {
      abortController.abort();
      clearInterval(interval);
    };
  }, []);

  const formatNumber = (num: number | null): string => {
    if (num === null) return "N/A";
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatSupply = (num: number | null): string => {
    if (num === null) return "N/A";
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(num);
  };

  // Shimmer animation for loading state
  const shimmerStyle = loading
    ? {
        background:
          "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 2s infinite",
        borderRadius: "8px",
        height: "24px",
        width: "100%",
      }
    : {};

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>

      <div
        className="network-stats"
        onClick={handleClick}
        style={{
          padding: "0.625rem 0.875rem 0.625rem",
          borderRadius: "18px",
          WebkitBackdropFilter: "blur(50px)",
          backdropFilter: "blur(50px)",
          background:
            "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(51, 65, 85, 0.9) 100%)",
          border: "1.5px solid rgba(255, 255, 255, 0.15)",
          boxShadow:
            "0 25px 50px -12px rgba(0, 0, 0, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.2)",
          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          cursor: "pointer",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "0.5rem",
            paddingBottom: "0.375rem",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}
          >
            <Activity
              className="w-3.5 h-3.5 text-white/90"
              strokeWidth={2.5}
              style={{ animation: loading ? "pulse 2s infinite" : "none" }}
            />
            <h3
              style={{
                fontSize: "12px",
                fontWeight: "700",
                color: "white",
                letterSpacing: "-0.01em",
                filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.4))",
              }}
            >
              Network Stats
            </h3>
          </div>
          {!loading && !error && (
            <div
              style={{
                width: "5px",
                height: "5px",
                borderRadius: "50%",
                background: "#10B981",
                boxShadow:
                  "0 0 8px rgba(16, 185, 129, 0.6), 0 0 16px rgba(16, 185, 129, 0.3)",
                animation: "pulse 2s infinite",
              }}
            />
          )}
        </div>

        {/* Stats Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "0.5rem",
          }}
        >
          {/* Block Height */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
            >
              <TrendingUpIcon
                className="w-3 h-3 text-white/70"
                strokeWidth={2.5}
              />
              <span
                style={{
                  fontSize: "9px",
                  color: "rgba(255,255,255,0.7)",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.025em",
                }}
              >
                Height
              </span>
            </div>
            {loading ? (
              <div style={shimmerStyle}></div>
            ) : (
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "white",
                  letterSpacing: "-0.02em",
                  lineHeight: "1",
                  filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
                  transition: "all 0.3s ease",
                }}
              >
                {formatNumber(stats.height)}
              </span>
            )}
          </div>

          {/* 24h Volume */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
            >
              <DollarSign className="w-3 h-3 text-white/70" strokeWidth={2.5} />
              <span
                style={{
                  fontSize: "9px",
                  color: "rgba(255,255,255,0.7)",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.025em",
                }}
              >
                24h Volume
              </span>
            </div>
            {loading ? (
              <div style={shimmerStyle}></div>
            ) : (
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "white",
                  letterSpacing: "-0.02em",
                  lineHeight: "1",
                  filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
                  transition: "all 0.3s ease",
                }}
              >
                {formatNumber(stats.volume24h)}
              </span>
            )}
          </div>

          {/* Circulating Supply */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
            >
              <Coins className="w-3 h-3 text-white/70" strokeWidth={2.5} />
              <span
                style={{
                  fontSize: "9px",
                  color: "rgba(255,255,255,0.7)",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.025em",
                }}
              >
                Supply
              </span>
            </div>
            {loading ? (
              <div style={shimmerStyle}></div>
            ) : (
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "white",
                  letterSpacing: "-0.02em",
                  lineHeight: "1",
                  filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
                  transition: "all 0.3s ease",
                }}
              >
                {formatSupply(stats.circulatingSupply)}
              </span>
            )}
          </div>

          {/* Hashrate */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}
            >
              <Zap className="w-3 h-3 text-white/70" strokeWidth={2.5} />
              <span
                style={{
                  fontSize: "9px",
                  color: "rgba(255,255,255,0.7)",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.025em",
                }}
              >
                Hashrate
              </span>
            </div>
            {loading ? (
              <div style={shimmerStyle}></div>
            ) : (
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "white",
                  letterSpacing: "-0.02em",
                  lineHeight: "1",
                  filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
                  transition: "all 0.3s ease",
                }}
              >
                {formatNumber(stats.hashrate)}
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function MobileHub() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [showEntranceModal, setShowEntranceModal] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const totalPages = 6;

  // Market data state
  const [itcPrice, setItcPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [volume24h, setVolume24h] = useState<number>(0);
  const [high24h, setHigh24h] = useState<number>(0);
  const [low24h, setLow24h] = useState<number>(0);
  const [marketLoading, setMarketLoading] = useState(true);

  // Calculator state
  const [usdtAmount, setUsdtAmount] = useState<string>("");
  const [itcAmount, setItcAmount] = useState<string>("");

  // Calculator handlers
  const handleUsdtChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers and decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setUsdtAmount(value);
      if (value && itcPrice) {
        const itc = parseFloat(value) / itcPrice;
        setItcAmount(itc.toFixed(2));
      } else {
        setItcAmount("");
      }
    }
  };

  const handleItcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers and decimal point
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setItcAmount(value);
      if (value && itcPrice) {
        const usdt = parseFloat(value) * itcPrice;
        setUsdtAmount(usdt.toFixed(6));
      } else {
        setUsdtAmount("");
      }
    }
  };

  // Fetch market data from backend API (proxied from Interchained seed)
  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        const response = await fetch(apiUrl("/api/market/vwap"));
        const data = await response.json();
        if (data) {
          const { dextrade, vindax, bitstorage } = data;

          // Calculate VWAP from Dex-Trade, Vindax and Bitstorage prices
          const dexTradePrice = dextrade?.vwap || dextrade?.last_price || 0;
          const vindaxPrice = vindax?.vwap || vindax?.last_price || 0;
          const bitstoragePrice =
            bitstorage?.vwap || bitstorage?.last_price || 0;

          // Calculate average from available prices
          const prices = [dexTradePrice, vindaxPrice, bitstoragePrice].filter(
            (p) => p > 0,
          );
          const vwap =
            prices.length > 0
              ? prices.reduce((sum, price) => sum + price, 0) / prices.length
              : 0;

          // Get volume data from all exchanges
          const dexTradeVolume = dextrade?.volume_24h || 0;
          const vindaxVolume = vindax?.volume_24h || 0;
          const bitstorageVolume = bitstorage?.volume_24h || 0;
          const totalVolume = dexTradeVolume + vindaxVolume + bitstorageVolume;

          setItcPrice(vwap);
          setVolume24h(totalVolume);

          // Calculate high/low from all available prices
          if (prices.length > 0) {
            setHigh24h(Math.max(...prices));
            setLow24h(Math.min(...prices));
          }

          // Calculate price change (if we have previous price, otherwise 0)
          // For now, we'll set it to 0 as we don't have historical data
          setPriceChange(0);
        }
        setMarketLoading(false);
      } catch (error) {
        console.error("Failed to fetch market data:", error);
        setMarketLoading(false);
      }
    };

    fetchMarketData();
    const interval = setInterval(fetchMarketData, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Detect theme
  useEffect(() => {
    const checkTheme = () => {
      const htmlElement = document.documentElement;
      const theme = htmlElement.getAttribute("data-theme") || "dark";
      setIsDarkTheme(theme === "dark");
    };

    checkTheme();

    // Watch for theme changes
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });

    return () => observer.disconnect();
  }, []);

  // Toggle theme
  const toggleTheme = () => {
    const htmlElement = document.documentElement;
    const currentTheme = htmlElement.getAttribute("data-theme") || "dark";
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    htmlElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
  };

  // Swipe handlers for iOS and Android
  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      // Swipe left = go to next page
      if (currentPage < totalPages - 1) {
        goToPage(currentPage + 1);
      }
    },
    onSwipedRight: () => {
      // Swipe right = go to previous page
      if (currentPage > 0) {
        goToPage(currentPage - 1);
      }
    },
    trackMouse: true, // Also works with mouse drag on desktop
    preventScrollOnSwipe: true,
  });

  const goToPage = (pageIndex: number) => {
    if (pageIndex < 0 || pageIndex >= totalPages) return;

    const container = containerRef.current;
    if (!container) return;

    setCurrentPage(pageIndex);

    // GSAP smooth slide animation - use xPercent to translate by viewport width, not container width
    gsap.to(container, {
      xPercent: -pageIndex * (100 / totalPages),
      duration: 0.4,
      ease: "power2.out",
    });
  };

  // Keyboard navigation (arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && currentPage > 0) {
        goToPage(currentPage - 1);
      } else if (e.key === "ArrowRight" && currentPage < totalPages - 1) {
        goToPage(currentPage + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage]);

  // Check localStorage and auto-dismiss entrance modal after 6.66 seconds
  useEffect(() => {
    // Check if user has seen the modal before
    const hasSeenModal = localStorage.getItem("hub_entrance_modal_seen");

    if (!hasSeenModal) {
      // First time visitor - show the modal
      setShowEntranceModal(true);

      // Auto-dismiss after 6.66 seconds
      const timer = setTimeout(() => {
        setShowEntranceModal(false);
        localStorage.setItem("hub_entrance_modal_seen", "true");
      }, 6660); // 6.66 seconds

      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    setMounted(true);

    // 🎮 Konami Code Easter Egg (↑ ↑ ↓ ↓ ← → ← → B A)
    const konamiCode = [
      "ArrowUp",
      "ArrowUp",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "KeyB",
      "KeyA",
    ];
    let konamiIndex = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === konamiCode[konamiIndex]) {
        konamiIndex++;
        if (konamiIndex === konamiCode.length) {
          // Konami code completed!
          gsap.to("body", {
            scale: 0,
            rotation: 720,
            duration: 1,
            ease: "power4.in",
            onComplete: () => router.push("/crash"),
          });
          konamiIndex = 0;
        }
      } else {
        konamiIndex = 0;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [router]);

  useEffect(() => {
    setTimeout(() => {
      gsap.fromTo(
        ".app-icon",
        { opacity: 0, scale: 0.5, y: 20 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "back.out(1.7)",
          force3D: true,
        },
      );

      gsap.fromTo(
        ".dock-icon",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          delay: 0.5,
          stagger: 0.1,
          ease: "power2.out",
        },
      );
    }, 100);
  }, []);

  const page1Apps = [
    {
      name: "About",
      url: "/about",
      icon: Info,
      gradient: "linear-gradient(135deg, #F0B90B 0%, #CA8A04 100%)",
    },
    {
      name: "iNEWS",
      url: "/news",
      icon: Newspaper,
      gradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
    },
    {
      name: "iHOST",
      url: "/hosting",
      icon: Building2,
      gradient: "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
    },
    {
      name: "INOP",
      url: "https://earn.interchained.org",
      icon: Coins,
      gradient: "linear-gradient(135deg, #FBBF24 0%, #CA8A04 100%)",
    },
    {
      name: "Governance",
      url: "https://gov.interchained.org",
      icon: Building2,
      gradient: "linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)",
    },
    {
      name: "Forum",
      url: "https://interchained.com",
      icon: MessageSquare,
      gradient: "linear-gradient(135deg, #C084FC 0%, #9333EA 100%)",
    },
    {
      name: "Website",
      url: "https://interchained.org",
      icon: Home,
      gradient: "linear-gradient(135deg, #34D399 0%, #059669 100%)",
    },
    {
      name: "VWAP",
      url: "https://vwap.interchained.org",
      icon: TrendingUp,
      gradient: "linear-gradient(135deg, #FB923C 0%, #EA580C 100%)",
    },
    {
      name: "Oracle",
      url: "/oracle",
      icon: Brain,
      gradient: "linear-gradient(135deg, #22D3EE 0%, #06B6D4 100%)",
    },
    {
      name: "Explorer",
      url: "https://explorer.interchained.org",
      icon: Search,
      gradient: "linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)",
    },
    {
      name: "Source",
      url: "https://github.com/interchained/interchained",
      icon: Code,
      gradient: "linear-gradient(135deg, #6B7280 0%, #374151 100%)",
    },
    {
      name: "Elara",
      url: "https://elarawallet.com",
      icon: Wallet,
      gradient: "linear-gradient(135deg, #F472B6 0%, #DB2777 100%)",
    },
    {
      name: "Bake",
      url: "https://wallet.interchained.org/bake.html",
      icon: Flame,
      gradient: "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)",
    },
    {
      name: "Wrap",
      url: "https://wallet.interchained.org/wrap.html",
      icon: ArrowLeftRight,
      gradient: "linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)",
    },
    {
      name: "Wallet",
      url: "https://wallet.interchained.org/",
      icon: CreditCard,
      gradient: "linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)",
    },
  ];

  // Page 2 apps - Additional ecosystem tools (4 apps only)
  const page2Apps = [
    // {
    //   name: "News",
    //   url: "/blog",
    //   icon: Newspaper,
    //   gradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
    // },
    // {
    //   name: "Community",
    //   url: "https://t.me/interchained_itc",
    //   icon: Users,
    //   gradient: "linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)",
    // },
    // {
    //   name: "Crash",
    //   url: "/crash",
    //   icon: Rocket,
    //   gradient: "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)",
    // }, // Uncomment later - Secret access: Network Stats triple-click
    // {
    //   name: "Trollbox",
    //   url: "/trollbox",
    //   icon: MessageSquare,
    //   gradient: "linear-gradient(135deg, #EC4899 0%, #DB2777 100%)",
    // },
  ];

  // Page 3 apps - Internal resources (4 apps only)
  const page3Apps = [
    {
      name: "Node Setup",
      url: "/docs/node-setup",
      icon: FileText,
      gradient: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
    },
    {
      name: "Rules",
      url: "/docs/rules",
      icon: Info,
      gradient: "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
    },
    {
      name: "FAQ",
      url: "/docs/faq",
      icon: HelpCircle,
      gradient: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
    },
    {
      name: "Support",
      url: "/support",
      icon: Headphones,
      gradient: "linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)",
    },
  ];

  const socials = [
    {
      name: "Twitter",
      url: "https://twitter.com/interchained",
      icon: Twitter,
      gradient: "linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)",
    },
    {
      name: "Telegram",
      url: "https://t.me/interchained_itc",
      icon: Send,
      gradient: "linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)",
    },
    {
      name: "Discord",
      url: "https://discord.gg/interchained",
      icon: MessageCircle,
      gradient: "linear-gradient(135deg, #818CF8 0%, #6366F1 100%)",
    },
    {
      name: "GitHub",
      url: "https://github.com/interchained",
      icon: Github,
      gradient: "linear-gradient(135deg, #6B7280 0%, #374151 100%)",
    },
  ];

  if (!mounted) {
    return null;
  }

  return (
    <>
      <style>{`
        /* Touch-friendly animations for Android */
        @media (hover: hover) and (pointer: fine) {
          .icon-box:hover {
            transform: scale(1.1) !important;
          }
          .dock-icon > div:hover {
            transform: scale(1.25) translateY(-12px) !important;
          }
        }
        
        /* Touch feedback for mobile */
        @media (hover: none) and (pointer: coarse) {
          .icon-box:active {
            transform: scale(0.95) !important;
            transition: transform 0.1s ease !important;
          }
          .dock-icon > div:active {
            transform: scale(1.1) !important;
            transition: transform 0.1s ease !important;
          }
        }

        /* App grid bottom spacing: tight on mobile, spacious on desktop */
        @media (max-width: 768px) {
          .app-grid {
            margin-bottom: 0.75rem !important;
          }
        }

        @media (min-width: 769px) {
          .app-grid {
            margin-bottom: 4rem !important;
          }
        }

        /* Pagination dots */
        .pagination-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: rgba(255,255,255,0.3);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
        }
        .pagination-dot.active {
          background: white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }
        .pagination-dot:hover {
          background: rgba(255,255,255,0.5);
        }
      `}</style>
      <div
        className="min-h-screen relative overflow-hidden"
        style={{ background: "var(--body-bg)" }}
        {...swipeHandlers}
      >
        <AnimatedPatternBackground />

        {/* Settings Drawer */}
        <SettingsDrawer />

        {/* Swipeable Pages Container */}
        <div
          style={{
            position: "relative",
            width: "100%",
            overflow: "hidden",
          }}
        >
          <div
            ref={containerRef}
            style={{
              display: "flex",
              width: `${totalPages * 100}%`,
              transition: "none",
            }}
          >
            {/* Page 1 - Main Ecosystem Apps */}
            <div
              style={{
                width: `${100 / totalPages}%`,
                flexShrink: 0,
              }}
            >
              <div
                className="relative z-10 px-4 sm:px-8 max-w-md mx-auto"
                style={{
                  paddingTop: "2rem",
                  paddingBottom: "2rem",
                }}
              >
                <div
                  className="app-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "1.5rem 0.5rem",
                  }}
                >
                  {page1Apps.map((app) => {
                    const Icon = app.icon;
                    const isInternal = app.url.startsWith("/");
                    const AppLink = isInternal ? Link : "a";
                    const linkProps = isInternal
                      ? { href: app.url }
                      : {
                          href: app.url,
                          target: "_blank",
                          rel: "noopener noreferrer",
                        };

                    return (
                      <AppLink
                        key={app.name}
                        {...linkProps}
                        className="app-icon group cursor-pointer"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <div
                          style={{
                            width: "64px",
                            height: "64px",
                            borderRadius: "18px",
                            background: app.gradient,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 10px 40px -10px rgba(0,0,0,0.6), 0 0 20px rgba(234,179,8,0.2)",
                            transition: "transform 0.3s ease-out",
                          }}
                          className="icon-box"
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.1)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <Icon
                            className="w-9 h-9 text-white"
                            style={{
                              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
                            }}
                            strokeWidth={2.5}
                          />
                        </div>
                        <span
                          style={{
                            fontSize: "11px",
                            color: isDarkTheme ? "white" : "black",
                            fontWeight: "500",
                            textAlign: "center",
                            lineHeight: "1.2",
                            maxWidth: "70px",
                            filter: isDarkTheme
                              ? "drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
                              : "drop-shadow(0 1px 2px rgba(255,255,255,0.5))",
                          }}
                        >
                          {app.name}
                        </span>
                      </AppLink>
                    );
                  })}
                </div>

                {/* Responsive Widget Stack - Attached below app grid */}
                <div
                  className="widget-stack-container"
                  style={{
                    width: "100%",
                    maxWidth: "380px",
                    margin: "0 auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                    position: "relative",
                    zIndex: 15,
                  }}
                >
                  {/* Music Player Widget */}
                  <MusicPlayerWidget />

                  {/* Network Stats Widget */}
                  <NetworkStatsWidget />
                </div>

                {/* Bottom Text */}
                <div
                  style={{
                    marginTop: "4rem",
                    textAlign: "center",
                    paddingBottom: "2rem",
                  }}
                >
                  <p
                    style={{
                      fontSize: "12px",
                      color: "rgba(255,255,255,0.5)",
                      fontWeight: "500",
                    }}
                  >
                    Interchained Ecosystem
                  </p>
                </div>
              </div>
            </div>

            {/* Page 2 - Market Intel & Apps */}
            <div
              style={{
                width: `${100 / totalPages}%`,
                flexShrink: 0,
              }}
            >
              <div
                className="relative z-10 px-4 sm:px-8 max-w-md mx-auto"
                style={{
                  paddingTop: "2rem",
                  paddingBottom: "2rem",
                }}
              >
                {/* Market Intel Widget - Top */}
                <div
                  style={{
                    marginBottom: "2rem",
                  }}
                >
                  <MarketIntelWidget />
                </div>

                {/* App Icons - Single Row */}
                <div
                  className="app-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "1.5rem 0.5rem",
                  }}
                >
                  {page2Apps.map((app) => {
                    const Icon = app.icon;
                    const isInternal = app.url.startsWith("/");
                    const AppLink = isInternal ? Link : "a";
                    const linkProps = isInternal
                      ? { href: app.url }
                      : {
                          href: app.url,
                          target: "_blank",
                          rel: "noopener noreferrer",
                        };

                    return (
                      <AppLink
                        key={app.name}
                        {...linkProps}
                        className="app-icon group cursor-pointer"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <div
                          style={{
                            width: "64px",
                            height: "64px",
                            borderRadius: "18px",
                            background: app.gradient,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 10px 40px -10px rgba(0,0,0,0.6), 0 0 20px rgba(234,179,8,0.2)",
                            transition: "transform 0.3s ease-out",
                          }}
                          className="icon-box"
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.1)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <Icon
                            className="w-9 h-9 text-white"
                            style={{
                              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
                            }}
                            strokeWidth={2.5}
                          />
                        </div>
                        <span
                          style={{
                            fontSize: "11px",
                            color: isDarkTheme ? "white" : "black",
                            fontWeight: "500",
                            textAlign: "center",
                            lineHeight: "1.2",
                            maxWidth: "70px",
                            filter: isDarkTheme
                              ? "drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
                              : "drop-shadow(0 1px 2px rgba(255,255,255,0.5))",
                          }}
                        >
                          {app.name}
                        </span>
                      </AppLink>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Page 3 - Blog & Resources */}
            <div
              style={{
                width: `${100 / totalPages}%`,
                flexShrink: 0,
              }}
            >
              <div
                className="relative z-10 px-4 sm:px-8 max-w-md mx-auto"
                style={{
                  paddingTop: "2rem",
                  paddingBottom: "2rem",
                }}
              >
                {/* Blog Grid Widget - Top */}
                <div
                  style={{
                    marginBottom: "2rem",
                  }}
                >
                  <BlogGridWidget />
                </div>

                {/* App Icons - Single Row */}
                <div
                  className="app-grid"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "1.5rem 0.5rem",
                  }}
                >
                  {page3Apps.map((app) => {
                    const Icon = app.icon;
                    const isInternal = app.url.startsWith("/");
                    const AppLink = isInternal ? Link : "a";
                    const linkProps = isInternal
                      ? { href: app.url }
                      : {
                          href: app.url,
                          target: "_blank",
                          rel: "noopener noreferrer",
                        };

                    return (
                      <AppLink
                        key={app.name}
                        {...linkProps}
                        className="app-icon group cursor-pointer"
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <div
                          style={{
                            width: "64px",
                            height: "64px",
                            borderRadius: "18px",
                            background: app.gradient,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow:
                              "0 10px 40px -10px rgba(0,0,0,0.6), 0 0 20px rgba(234,179,8,0.2)",
                            transition: "transform 0.3s ease-out",
                          }}
                          className="icon-box"
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.transform = "scale(1.1)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.transform = "scale(1)")
                          }
                        >
                          <Icon
                            className="w-9 h-9 text-white"
                            style={{
                              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
                            }}
                            strokeWidth={2.5}
                          />
                        </div>
                        <span
                          style={{
                            fontSize: "11px",
                            color: isDarkTheme ? "white" : "black",
                            fontWeight: "500",
                            textAlign: "center",
                            lineHeight: "1.2",
                            maxWidth: "70px",
                            filter: isDarkTheme
                              ? "drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
                              : "drop-shadow(0 1px 2px rgba(255,255,255,0.5))",
                          }}
                        >
                          {app.name}
                        </span>
                      </AppLink>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Page 4 - Market Value Widget (iOS-style) */}
            <div
              style={{
                width: `${100 / totalPages}%`,
                flexShrink: 0,
              }}
            >
              <div
                className="relative z-10 px-4 sm:px-8 max-w-md mx-auto"
                style={{
                  paddingTop: "2rem",
                  paddingBottom: "6rem",
                }}
              >
                {/* Page Title */}
                <h2
                  style={{
                    fontSize: "28px",
                    fontWeight: "800",
                    background:
                      "linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    marginBottom: "1.5rem",
                    textAlign: "center",
                    letterSpacing: "-0.02em",
                  }}
                >
                  Market Value
                </h2>

                {/* Compact Market Widget */}
                <div
                  style={{
                    background: isDarkTheme
                      ? "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%)"
                      : "linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.9) 100%)",
                    borderRadius: "24px",
                    padding: "1.5rem",
                    boxShadow: isDarkTheme
                      ? "0 20px 60px -10px rgba(0, 0, 0, 0.6), 0 0 30px rgba(250, 204, 21, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.1)"
                      : "0 20px 60px -10px rgba(0, 0, 0, 0.2), 0 0 30px rgba(250, 204, 21, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.5)",
                    backdropFilter: "blur(20px)",
                    WebkitBackdropFilter: "blur(20px)",
                    border: `1px solid ${isDarkTheme ? "rgba(250, 204, 21, 0.2)" : "rgba(203, 213, 225, 0.3)"}`,
                  }}
                >
                  {/* Pair Header */}
                  <div style={{ textAlign: "center", marginBottom: "1rem" }}>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "600",
                        color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                      }}
                    >
                      ITC / USDT
                    </div>
                  </div>

                  {/* Compact Stats Row - 4 columns */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: "0.5rem",
                      marginBottom: "1.25rem",
                    }}
                  >
                    {/* VWAP Price */}
                    <div
                      style={{
                        background: isDarkTheme
                          ? "rgba(250, 204, 21, 0.1)"
                          : "rgba(250, 204, 21, 0.15)",
                        padding: "0.875rem 0.625rem",
                        borderRadius: "12px",
                        border: `1px solid ${isDarkTheme ? "rgba(250, 204, 21, 0.2)" : "rgba(250, 204, 21, 0.3)"}`,
                        textAlign: "center",
                      }}
                    >
                      <DollarSign
                        className="w-4 h-4"
                        style={{ color: "#FACC15", margin: "0 auto 0.375rem" }}
                      />
                      <div
                        style={{
                          fontSize: "10px",
                          color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                          marginBottom: "0.25rem",
                        }}
                      >
                        VWAP
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "700",
                          color: "#FACC15",
                        }}
                      >
                        {marketLoading
                          ? "--"
                          : `$${itcPrice?.toFixed(4) || "0.0000"}`}
                      </div>
                    </div>

                    {/* 24h High */}
                    <div
                      style={{
                        background: isDarkTheme
                          ? "rgba(16, 185, 129, 0.1)"
                          : "rgba(16, 185, 129, 0.15)",
                        padding: "0.875rem 0.625rem",
                        borderRadius: "12px",
                        border: `1px solid ${isDarkTheme ? "rgba(16, 185, 129, 0.2)" : "rgba(16, 185, 129, 0.3)"}`,
                        textAlign: "center",
                      }}
                    >
                      <TrendingUp
                        className="w-4 h-4"
                        style={{ color: "#10B981", margin: "0 auto 0.375rem" }}
                      />
                      <div
                        style={{
                          fontSize: "10px",
                          color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                          marginBottom: "0.25rem",
                        }}
                      >
                        High
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "700",
                          color: "#10B981",
                        }}
                      >
                        {marketLoading ? "--" : `$${high24h.toFixed(4)}`}
                      </div>
                    </div>

                    {/* 24h Low */}
                    <div
                      style={{
                        background: isDarkTheme
                          ? "rgba(239, 68, 68, 0.1)"
                          : "rgba(239, 68, 68, 0.15)",
                        padding: "0.875rem 0.625rem",
                        borderRadius: "12px",
                        border: `1px solid ${isDarkTheme ? "rgba(239, 68, 68, 0.2)" : "rgba(239, 68, 68, 0.3)"}`,
                        textAlign: "center",
                      }}
                    >
                      <TrendingDown
                        className="w-4 h-4"
                        style={{ color: "#EF4444", margin: "0 auto 0.375rem" }}
                      />
                      <div
                        style={{
                          fontSize: "10px",
                          color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                          marginBottom: "0.25rem",
                        }}
                      >
                        Low
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "700",
                          color: "#EF4444",
                        }}
                      >
                        {marketLoading ? "--" : `$${low24h.toFixed(4)}`}
                      </div>
                    </div>

                    {/* 24h Volume */}
                    <div
                      style={{
                        background: isDarkTheme
                          ? "rgba(99, 102, 241, 0.1)"
                          : "rgba(99, 102, 241, 0.15)",
                        padding: "0.875rem 0.625rem",
                        borderRadius: "12px",
                        border: `1px solid ${isDarkTheme ? "rgba(99, 102, 241, 0.2)" : "rgba(99, 102, 241, 0.3)"}`,
                        textAlign: "center",
                      }}
                    >
                      <Activity
                        className="w-4 h-4"
                        style={{ color: "#6366F1", margin: "0 auto 0.375rem" }}
                      />
                      <div
                        style={{
                          fontSize: "10px",
                          color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                          marginBottom: "0.25rem",
                        }}
                      >
                        Volume
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "700",
                          color: "#6366F1",
                        }}
                      >
                        {marketLoading
                          ? "--"
                          : `${(volume24h / 1000).toFixed(1)}k`}
                      </div>
                    </div>
                  </div>

                  {/* Calculator Section */}
                  <div
                    style={{
                      padding: "1.125rem",
                      background: isDarkTheme
                        ? "rgba(250, 204, 21, 0.05)"
                        : "rgba(250, 204, 21, 0.08)",
                      borderRadius: "16px",
                      border: `1px solid ${isDarkTheme ? "rgba(250, 204, 21, 0.15)" : "rgba(250, 204, 21, 0.2)"}`,
                      marginBottom: "1rem",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        color: isDarkTheme ? "#FACC15" : "#CA8A04",
                        marginBottom: "0.875rem",
                        textAlign: "center",
                      }}
                    >
                      Quick Calculator
                    </div>

                    {/* USDT Input */}
                    <div style={{ marginBottom: "0.625rem" }}>
                      <label
                        style={{
                          fontSize: "10px",
                          color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                          marginBottom: "0.25rem",
                          display: "block",
                        }}
                      >
                        USDT Amount
                      </label>
                      <input
                        type="text"
                        value={usdtAmount}
                        onChange={handleUsdtChange}
                        placeholder="Enter USDT"
                        disabled={marketLoading}
                        style={{
                          width: "100%",
                          padding: "0.75rem",
                          fontSize: "14px",
                          fontWeight: "600",
                          background: isDarkTheme
                            ? "rgba(15, 23, 42, 0.6)"
                            : "rgba(255, 255, 255, 0.8)",
                          border: `1px solid ${isDarkTheme ? "rgba(250, 204, 21, 0.3)" : "rgba(203, 213, 225, 0.4)"}`,
                          borderRadius: "10px",
                          color: isDarkTheme ? "white" : "black",
                          outline: "none",
                          transition: "all 0.2s ease",
                        }}
                      />
                    </div>

                    {/* Swap Icon */}
                    <div
                      style={{
                        textAlign: "center",
                        fontSize: "16px",
                        color: isDarkTheme ? "#6B7280" : "#9CA3AF",
                        margin: "0.5rem 0",
                      }}
                    >
                      ⇅
                    </div>

                    {/* ITC Input */}
                    <div>
                      <label
                        style={{
                          fontSize: "10px",
                          color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                          marginBottom: "0.25rem",
                          display: "block",
                        }}
                      >
                        ITC Amount
                      </label>
                      <input
                        type="text"
                        value={itcAmount}
                        onChange={handleItcChange}
                        placeholder="Enter ITC"
                        disabled={marketLoading}
                        style={{
                          width: "100%",
                          padding: "0.75rem",
                          fontSize: "14px",
                          fontWeight: "600",
                          background: isDarkTheme
                            ? "rgba(15, 23, 42, 0.6)"
                            : "rgba(255, 255, 255, 0.8)",
                          border: `1px solid ${isDarkTheme ? "rgba(250, 204, 21, 0.3)" : "rgba(203, 213, 225, 0.4)"}`,
                          borderRadius: "10px",
                          color: isDarkTheme ? "white" : "black",
                          outline: "none",
                          transition: "all 0.2s ease",
                        }}
                      />
                    </div>
                  </div>

                  {/* Data Source */}
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: "10px",
                      color: isDarkTheme ? "#6B7280" : "#9CA3AF",
                    }}
                  >
                    Live data from Dex-Trade, Vindax & Bitstorage
                  </div>
                </div>
              </div>
            </div>

            {/* Page 5 - Market Intelligence Feed */}
            <div
              style={{
                width: `${100 / totalPages}%`,
                flexShrink: 0,
              }}
            >
              <div
                className="relative z-10 px-4 sm:px-8 max-w-md mx-auto"
                style={{
                  paddingTop: "2rem",
                  paddingBottom: "2rem",
                }}
              >
                {/* Page Title */}
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "800",
                    background:
                      "linear-gradient(135deg, rgb(168, 85, 247) 0%, rgb(99, 102, 241) 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    marginBottom: "1.5rem",
                    textAlign: "center",
                    letterSpacing: "-0.02em",
                  }}
                >
                  Market Intelligence Feed
                </h2>

                {/* INewsWidget - Full width on mobile */}
                <div style={{ marginBottom: "2rem" }}>
                  <INewsWidget />
                </div>
              </div>
            </div>

            {/* Page 6 - Support & Help */}
            <div
              style={{
                width: `${100 / totalPages}%`,
                flexShrink: 0,
              }}
            >
              <div
                className="relative z-10 px-4 sm:px-8 max-w-md mx-auto"
                style={{
                  paddingTop: "2rem",
                  paddingBottom: "2rem",
                }}
              >
                {/* Support Widget - Full width on mobile, constrained on desktop */}
                <div style={{ marginBottom: "2rem" }}>
                  <SupportWidget />
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* iOS-style Dock - Fixed at bottom */}
        <div
          style={{
            position: "fixed",
            bottom: "1.5rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 20,
          }}
        >
          <div
            style={{
              padding: "0.75rem 1.25rem",
              borderRadius: "28px",
              WebkitBackdropFilter: "blur(40px)",
              backdropFilter: "blur(40px)",
              background: "rgba(255, 255, 255, 0.2)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              boxShadow:
                "0 20px 60px -20px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.15)",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "1.75rem" }}
            >
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dock-icon"
                  >
                    <div
                      style={{
                        width: "58px",
                        height: "58px",
                        borderRadius: "18px",
                        background: social.gradient,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 8px 30px -8px rgba(0,0,0,0.6)",
                        transition: "all 0.3s ease-out",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform =
                          "scale(1.25) translateY(-12px)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform =
                          "scale(1) translateY(0)";
                      }}
                    >
                      <Icon
                        className="w-7 h-7 text-white"
                        style={{
                          filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))",
                        }}
                        strokeWidth={2.5}
                      />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
        {/* Page Indicator Dots - Clickable */}
        <div
          style={{
            position: "fixed",
            bottom: "6rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 10,
            display: "flex",
            gap: "0.5rem",
          }}
        >
          {Array.from({ length: totalPages }).map((_, index) => (
            <div
              key={index}
              className={`pagination-dot ${index === currentPage ? "active" : ""}`}
              onClick={() => goToPage(index)}
            />
          ))}
        </div>
      </div>

      {/* 🌟 EPIC ENTRANCE MODAL */}
      {showEntranceModal && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setShowEntranceModal(false);
            localStorage.setItem("hub_entrance_modal_seen", "true");
          }}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999999,
            padding: "1rem",
            animation: "fadeIn 0.3s ease-out",
          }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "90vw",
              width: "600px",
              background:
                "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%)",
              borderRadius: "32px",
              border: "2px solid rgba(250, 204, 21, 0.4)",
              boxShadow:
                "0 0 120px rgba(250, 204, 21, 0.5), 0 25px 80px -12px rgba(0, 0, 0, 0.95), inset 0 2px 0 rgba(250, 204, 21, 0.2)",
              padding: "3rem 2rem",
              position: "relative",
              overflow: "hidden",
              animation:
                "modalBounceIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)",
            }}
          >
            {/* Our usual EPIC animated background */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                opacity: 0.3,
              }}
            >
              <AnimatedPatternBackground />
            </div>

            {/* Content */}
            <div
              style={{ position: "relative", zIndex: 1, textAlign: "center" }}
            >
              {/* Interchained Logo */}
              <div
                style={{
                  marginBottom: "2rem",
                  animation: "logoGlow 2s ease-in-out infinite",
                }}
              >
                <img
                  src="/images/interchained-logo-hq.png"
                  alt="Interchained"
                  style={{
                    width: "200px",
                    height: "200px",
                    margin: "0 auto",
                    display: "block",
                    filter: "drop-shadow(0 0 30px rgba(250, 204, 21, 0.6))",
                    animation: "pulse 3s ease-in-out infinite",
                  }}
                />
              </div>

              {/* 🌟 EPIC Welcome Text */}
              <div
                style={{
                  fontSize: "clamp(32px, 6vw, 48px)",
                  fontWeight: 900,
                  background:
                    "linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  marginBottom: "1rem",
                  letterSpacing: "-0.02em",
                  textShadow: "0 0 60px rgba(250, 204, 21, 0.5)",
                  animation: "textShine 3s ease-in-out infinite",
                }}
              >
                Welcome to the
              </div>

              <div
                style={{
                  fontSize: "clamp(28px, 5vw, 40px)",
                  fontWeight: 800,
                  background:
                    "linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  marginBottom: "1.5rem",
                  letterSpacing: "-0.01em",
                }}
              >
                Interchained Ecosystem
              </div>

              <div
                style={{
                  fontSize: "clamp(14px, 3vw, 18px)",
                  color: "rgba(255, 255, 255, 0.9)",
                  fontWeight: 500,
                  lineHeight: "1.6",
                  maxWidth: "500px",
                  margin: "0 auto",
                  textShadow: "0 2px 8px rgba(0, 0, 0, 0.5)",
                }}
              >
                Your gateway to node operations, blockchain tools, and the
                future of decentralized infrastructure
              </div>

              {/* Pulsing glow effect */}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "400px",
                  height: "400px",
                  background:
                    "radial-gradient(circle, rgba(250, 204, 21, 0.2) 0%, transparent 70%)",
                  borderRadius: "50%",
                  pointerEvents: "none",
                  animation: "pulse 4s ease-in-out infinite",
                  zIndex: -1,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
