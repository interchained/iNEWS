"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Brain,
  Flame,
  Newspaper,
  MessageSquare,
  Calculator,
  FileText,
  Info,
  HelpCircle,
  Headphones,
  Send,
  Globe,
  Github,
  Twitter,
  MessageCircle,
  Home,
  Rocket,
  Coins,
  Building2,
  TrendingUp,
  Code,
  Wallet,
  ArrowLeftRight,
  CreditCard,
  Search,
  Users,
  Sun,
  Moon,
} from "lucide-react";
import MarketIntelWidget from "./MarketIntelWidget";
import MarketValueWidget from "./MarketValueWidget";
import BlogGridWidget from "./BlogGridWidget";
import SupportWidget from "./SupportWidget";
import AnimatedPatternBackground from "./AnimatedPatternBackground";
import INewsWidget from "./iNEWSWidget";

// Desktop App Icon Component
interface AppIconProps {
  icon: any;
  label: string;
  href: string;
  color: string;
  external?: boolean;
  isDarkTheme?: boolean;
}

function DesktopAppIcon({
  icon: Icon,
  label,
  href,
  color,
  external,
  isDarkTheme = true,
}: AppIconProps) {
  const router = useRouter();

  const handleClick = () => {
    if (external) {
      window.open(href, "_blank");
    } else {
      router.push(href);
    }
  };

  return (
    <div
      onClick={handleClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.5rem",
        cursor: "pointer",
        padding: "1rem",
        borderRadius: "12px",
        transition: "all 0.3s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = isDarkTheme
          ? "rgba(255, 255, 255, 0.05)"
          : "rgba(0, 0, 0, 0.05)";
        e.currentTarget.style.transform = "translateY(-4px) scale(1.05)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "transparent";
        e.currentTarget.style.transform = "translateY(0) scale(1)";
      }}
    >
      <div
        style={{
          width: "64px",
          height: "64px",
          borderRadius: "16px",
          background: `linear-gradient(135deg, ${color}15 0%, ${color}08 100%)`,
          border: `2px solid ${color}30`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 10px 40px -10px ${color}40, 0 0 20px ${color}20`,
        }}
      >
        <Icon className="w-7 h-7" style={{ color }} strokeWidth={2} />
      </div>
      <span
        style={{
          fontSize: "11px",
          fontWeight: "600",
          color: isDarkTheme ? "white" : "black",
          textAlign: "center",
          textShadow: isDarkTheme
            ? "0 2px 8px rgba(0, 0, 0, 0.8)"
            : "0 2px 8px rgba(255, 255, 255, 0.8)",
          maxWidth: "80px",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
    </div>
  );
}

// Main Desktop Hub Component
export default function DesktopHub() {
  const router = useRouter();
  const [time, setTime] = useState(new Date());
  const [isWideScreen, setIsWideScreen] = useState(true);
  const [isDarkTheme, setIsDarkTheme] = useState(true);

  // Detect if screen is wide enough for 3-column layout
  useEffect(() => {
    const checkWidth = () => {
      setIsWideScreen(window.innerWidth >= 1160);
    };
    checkWidth();
    window.addEventListener("resize", checkWidth);
    return () => window.removeEventListener("resize", checkWidth);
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

  // Update time every minute
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const mainApps = [
    // Core INOP Apps
    {
      icon: Coins,
      label: "INOP",
      href: "https://earn.interchained.org",
      color: "#FBBF24",
      external: true,
    },
    { icon: Home, label: "Dashboard", href: "/dashboard", color: "#FACC15" },
    { icon: Brain, label: "Oracle AI", href: "/oracle", color: "#22D3EE" },
    { icon: Info, label: "About", href: "/about", color: "#F0B90B" },
    { icon: Newspaper, label: "iNEWS", href: "/news", color: "#F59E0B" },
    { icon: Building2, label: "iHOST", href: "/hosting", color: "#3B82F6" },
    // { icon: Flame, label: 'Crash Game', href: '/crash', color: '#EF4444' }, // Uncomment later - Secret access: Konami code or Network Stats triple-click
    { icon: Newspaper, label: "Blog", href: "/blog", color: "#F59E0B" },
    {
      icon: MessageSquare,
      label: "Trollbox",
      href: "/trollbox",
      color: "#EC4899",
    },

    // Ecosystem Services
    {
      icon: Building2,
      label: "Governance",
      href: "https://gov.interchained.org",
      color: "#3B82F6",
      external: true,
    },
    {
      icon: MessageCircle,
      label: "Forum",
      href: "https://interchained.com",
      color: "#9333EA",
      external: true,
    },
    {
      icon: Globe,
      label: "Website",
      href: "https://interchained.org",
      color: "#10B981",
      external: true,
    },
    {
      icon: TrendingUp,
      label: "VWAP",
      href: "https://vwap.interchained.org",
      color: "#EA580C",
      external: true,
    },
    {
      icon: Search,
      label: "Explorer",
      href: "https://explorer.interchained.org",
      color: "#7C3AED",
      external: true,
    },
    {
      icon: Code,
      label: "Source",
      href: "https://github.com/interchained/interchained",
      color: "#6B7280",
      external: true,
    },

    // Wallet & DeFi
    {
      icon: Wallet,
      label: "Elara",
      href: "https://elarawallet.com",
      color: "#DB2777",
      external: true,
    },
    {
      icon: Flame,
      label: "Bake",
      href: "https://wallet.interchained.org/bake.html",
      color: "#DC2626",
      external: true,
    },
    {
      icon: ArrowLeftRight,
      label: "Wrap",
      href: "https://wallet.interchained.org/wrap.html",
      color: "#0D9488",
      external: true,
    },
    {
      icon: CreditCard,
      label: "Wallet",
      href: "https://wallet.interchained.org/",
      color: "#4F46E5",
      external: true,
    },

    // Resources
    {
      icon: FileText,
      label: "Node Setup",
      href: "/docs/node-setup",
      color: "#059669",
    },
    { icon: Info, label: "Rules", href: "/docs/rules", color: "#2563EB" },
    { icon: HelpCircle, label: "FAQ", href: "/docs/faq", color: "#D97706" },
    { icon: Rocket, label: "Support", href: "/support", color: "#8B5CF6" },

    // Entertainment
    {
      icon: Headphones,
      label: "Playlist",
      href: "/playlist",
      color: "#14B8A6",
    },
    // { icon: Calculator, label: 'ROI Calc', href: '/calculator', color: '#FBBF24' },
    // { icon: Users, label: 'Community', href: 'https://t.me/interchained_itc', color: '#7C3AED', external: true },
  ];

  const socialApps = [
    {
      icon: Twitter,
      label: "Twitter",
      href: "https://x.com/interchained",
      color: "#1DA1F2",
      external: true,
    },
    {
      icon: Send,
      label: "Telegram",
      href: "https://t.me/interchained",
      color: "#0088CC",
      external: true,
    },
    {
      icon: MessageCircle,
      label: "Discord",
      href: "https://discord.gg/interchained",
      color: "#5865F2",
      external: true,
    },
    {
      icon: Github,
      label: "GitHub",
      href: "https://github.com/interchained",
      color: "#FFFFFF",
      external: true,
    },
  ];

  // Responsive grid: 2 columns for tablet (768-1023px), 3 columns for desktop (1024px+)
  const gridColumns = isWideScreen ? "1fr 1fr 1fr" : "1fr 1fr";

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <AnimatedPatternBackground />

      {/* Main Content */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          padding: isWideScreen ? "2rem" : "1.5rem",
          minHeight: "calc(100vh - 100px)",
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "2rem",
            padding: isWideScreen ? "1rem 1.5rem" : "0.75rem 1rem",
            background: isDarkTheme
              ? "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%)"
              : "linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.9) 100%)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderRadius: "16px",
            border: isDarkTheme
              ? "1px solid rgba(250, 204, 21, 0.3)"
              : "1px solid rgba(203, 213, 225, 0.3)",
            boxShadow: isDarkTheme
              ? "0 10px 40px rgba(0, 0, 0, 0.6), 0 0 20px rgba(250, 204, 21, 0.1)"
              : "0 10px 40px rgba(0, 0, 0, 0.1)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
            >
              <img
                src="/images/interchained-logo.png"
                alt="ITC Logo"
                style={{
                  width: "120px",
                  height: "120px",
                  borderRadius: "20px",
                  padding: "12px",
                  background: isDarkTheme
                    ? "linear-gradient(135deg, rgba(250, 204, 21, 0.2) 0%, rgba(202, 138, 4, 0.15) 100%)"
                    : "linear-gradient(135deg, rgba(250, 204, 21, 0.25) 0%, rgba(202, 138, 4, 0.2) 100%)",
                  border: "3px solid rgba(250, 204, 21, 0.5)",
                  boxShadow: isDarkTheme
                    ? "0 12px 32px rgba(250, 204, 21, 0.3), 0 0 24px rgba(250, 204, 21, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)"
                    : "0 12px 32px rgba(250, 204, 21, 0.35), 0 0 24px rgba(250, 204, 21, 0.25)",
                  objectFit: "contain",
                  display: "block",
                  filter: isDarkTheme
                    ? "drop-shadow(0 4px 12px rgba(250, 204, 21, 0.4))"
                    : "drop-shadow(0 4px 12px rgba(250, 204, 21, 0.5))",
                }}
              />
              <h1
                style={{
                  fontSize: isWideScreen ? "28px" : "22px",
                  fontWeight: "800",
                  background:
                    "linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  letterSpacing: "-0.02em",
                }}
              >
                INOP OS
              </h1>
            </div>
            <div
              style={{
                width: "2px",
                height: "32px",
                background: isDarkTheme
                  ? "linear-gradient(180deg, rgba(250, 204, 21, 0.3) 0%, rgba(250, 204, 21, 0.1) 100%)"
                  : "linear-gradient(180deg, rgba(250, 204, 21, 0.4) 0%, rgba(250, 204, 21, 0.2) 100%)",
                borderRadius: "1px",
              }}
            />
            <span
              style={{
                fontSize: isWideScreen ? "14px" : "12px",
                color: isDarkTheme
                  ? "rgba(255, 255, 255, 0.7)"
                  : "rgba(0, 0, 0, 0.7)",
                fontWeight: "600",
                letterSpacing: "0.02em",
              }}
            >
              Interchained Node Operators Protocol
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div
              style={{
                fontSize: isWideScreen ? "14px" : "12px",
                color: isDarkTheme ? "white" : "black",
                fontWeight: "600",
              }}
            >
              {time.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>

            {/* Theme Toggle Icon */}
            <div
              onClick={toggleTheme}
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: isDarkTheme
                  ? "linear-gradient(135deg, rgba(51, 65, 85, 0.6) 0%, rgba(30, 41, 59, 0.6) 100%)"
                  : "linear-gradient(135deg, rgba(241, 245, 249, 0.8) 0%, rgba(226, 232, 240, 0.8) 100%)",
                border: isDarkTheme
                  ? "1px solid rgba(250, 204, 21, 0.2)"
                  : "1px solid rgba(203, 213, 225, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = isDarkTheme
                  ? "linear-gradient(135deg, rgba(250, 204, 21, 0.2) 0%, rgba(202, 138, 4, 0.2) 100%)"
                  : "linear-gradient(135deg, rgba(250, 204, 21, 0.1) 0%, rgba(202, 138, 4, 0.1) 100%)";
                e.currentTarget.style.transform = "scale(1.1)";
                e.currentTarget.style.borderColor = "rgba(250, 204, 21, 0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = isDarkTheme
                  ? "linear-gradient(135deg, rgba(51, 65, 85, 0.6) 0%, rgba(30, 41, 59, 0.6) 100%)"
                  : "linear-gradient(135deg, rgba(241, 245, 249, 0.8) 0%, rgba(226, 232, 240, 0.8) 100%)";
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.borderColor = isDarkTheme
                  ? "rgba(250, 204, 21, 0.2)"
                  : "rgba(203, 213, 225, 0.3)";
              }}
            >
              {isDarkTheme ? (
                <Sun className="w-5 h-5" style={{ color: "#FACC15" }} />
              ) : (
                <Moon className="w-5 h-5" style={{ color: "#6366F1" }} />
              )}
            </div>
          </div>
        </div>

        {/* Desktop/Tablet Grid Layout - Responsive */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: gridColumns,
            gap: isWideScreen ? "2rem" : "1.5rem",
          }}
        >
          {/* Left Column - Apps */}
          <div>
            <h2
              style={{
                fontSize: "13px",
                fontWeight: "700",
                color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                marginBottom: "1rem",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Ecosystem Apps
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isWideScreen
                  ? "1fr 1fr 1fr 1fr"
                  : "repeat(auto-fill, minmax(80px, 1fr))",
                gap: "0.5rem",
                maxHeight: isWideScreen ? "600px" : "auto",
                overflowY: isWideScreen ? "auto" : "visible",
                paddingRight: "0.5rem",
              }}
            >
              {mainApps.map((app, i) => (
                <DesktopAppIcon key={i} {...app} isDarkTheme={isDarkTheme} />
              ))}
            </div>

            <h2
              style={{
                fontSize: "13px",
                fontWeight: "700",
                color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                marginTop: "2rem",
                marginBottom: "1rem",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Community
            </h2>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {socialApps.map((app, i) => (
                <DesktopAppIcon key={i} {...app} isDarkTheme={isDarkTheme} />
              ))}
            </div>
          </div>

          {/* Middle Column - Market Intel & Market Value (Desktop only) */}
          {isWideScreen && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "2rem" }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "13px",
                    fontWeight: "700",
                    color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                    marginBottom: "1rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Market Intelligence
                </h2>
                <MarketIntelWidget />
              </div>

              <div>
                <h2
                  style={{
                    fontSize: "13px",
                    fontWeight: "700",
                    color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                    marginBottom: "1rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Market Value
                </h2>
                <MarketValueWidget />
              </div>
            </div>
          )}

          {/* Right Column - Blog, Support, Market Intel (Tablet) OR Blog & Support (Desktop) */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "2rem" }}
          >
            <div>
              <h2
                style={{
                  fontSize: "13px",
                  fontWeight: "700",
                  color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                  marginBottom: "1rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Latest Posts
              </h2>
              <BlogGridWidget />
            </div>

            <div>
              <h2
                style={{
                  fontSize: "13px",
                  fontWeight: "700",
                  color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                  marginBottom: "1rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Market Intelligence Feed
              </h2>
              <INewsWidget />
            </div>

            {/* Market Intel & Market Value on Tablet (2-column layout) */}
            {!isWideScreen && (
              <>
                <div>
                  <h2
                    style={{
                      fontSize: "13px",
                      fontWeight: "700",
                      color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                      marginBottom: "1rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    Market Intelligence
                  </h2>
                  <MarketIntelWidget />
                </div>

                <div>
                  <h2
                    style={{
                      fontSize: "13px",
                      fontWeight: "700",
                      color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                      marginBottom: "1rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    Market Value
                  </h2>
                  <MarketValueWidget />
                </div>
              </>
            )}

            <div>
              <h2
                style={{
                  fontSize: "13px",
                  fontWeight: "700",
                  color: isDarkTheme ? "#9CA3AF" : "#6B7280",
                  marginBottom: "1rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Get Help
              </h2>
              <SupportWidget />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div
        className="md:hidden"
        style={{ height: "130px", minHeight: "130px", visibility: "hidden" }}
        aria-hidden="true"
      >
        ⚡ Powered by Interchained
      </div>
      {/* Dock - Responsive sizing */}
      <div
        style={{
          position: "fixed",
          bottom: "1rem",
          left: "50%",
          transform: "translateX(-50%)",
          padding: isWideScreen ? "0.75rem 1.5rem" : "0.5rem 1rem",
          background:
            "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%)",
          backdropFilter: "blur(30px)",
          WebkitBackdropFilter: "blur(30px)",
          borderRadius: "24px",
          border: "2px solid rgba(250, 204, 21, 0.35)",
          boxShadow:
            "0 20px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(250, 204, 21, 0.15), inset 0 1px 0 rgba(250, 204, 21, 0.1)",
          display: "flex",
          gap: isWideScreen ? "1rem" : "0.75rem",
          alignItems: "center",
          zIndex: 1000,
        }}
      >
        {mainApps.slice(0, isWideScreen ? 6 : 4).map((app, i) => {
          const Icon = app.icon;
          const iconSize = isWideScreen ? "56px" : "48px";
          const iconSvgSize = isWideScreen ? "w-6 h-6" : "w-5 h-5";

          return (
            <div
              key={i}
              onClick={() => router.push(app.href)}
              style={{
                width: iconSize,
                height: iconSize,
                borderRadius: "14px",
                background: `linear-gradient(135deg, ${app.color}20 0%, ${app.color}10 100%)`,
                border: `1.5px solid ${app.color}40`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: `0 4px 16px ${app.color}30`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-8px) scale(1.1)";
                e.currentTarget.style.boxShadow = `0 12px 32px ${app.color}50`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0) scale(1)";
                e.currentTarget.style.boxShadow = `0 4px 16px ${app.color}30`;
              }}
            >
              <Icon
                className={iconSvgSize}
                style={{ color: app.color }}
                strokeWidth={2.5}
              />
            </div>
          );
        })}

        {/* Divider */}
        <div
          style={{
            width: "1px",
            height: "40px",
            background: "rgba(255, 255, 255, 0.1)",
          }}
        />

        {/* Home Button */}
        <div
          onClick={() => router.push("/")}
          style={{
            width: isWideScreen ? "56px" : "48px",
            height: isWideScreen ? "56px" : "48px",
            borderRadius: "14px",
            background:
              "linear-gradient(135deg, rgba(250, 204, 21, 0.2) 0%, rgba(202, 138, 4, 0.1) 100%)",
            border: "1.5px solid rgba(250, 204, 21, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            boxShadow: "0 4px 16px rgba(250, 204, 21, 0.3)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-8px) scale(1.1)";
            e.currentTarget.style.boxShadow =
              "0 12px 32px rgba(250, 204, 21, 0.5)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0) scale(1)";
            e.currentTarget.style.boxShadow =
              "0 4px 16px rgba(250, 204, 21, 0.3)";
          }}
        >
          <Home
            className={isWideScreen ? "w-6 h-6" : "w-5 h-5"}
            style={{ color: "#FACC15" }}
            strokeWidth={2.5}
          />
        </div>
      </div>
    </div>
  );
}
