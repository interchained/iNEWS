"use client";

import { getApiUrl } from "@/lib/api";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/app/news/context/AuthContext";
import PersonalizedFeed from "@/app/news/components/PersonalizedFeed";
import OracleAI from "@/app/news/components/OracleAI";
import {
  DollarSign,
  TrendingUp,
  Eye,
  ThumbsUp,
  MessageCircle,
  FileText,
  Edit3,
  Settings,
  Award,
  Target,
  Zap,
  BarChart3,
  TrendingDown,
  ChevronRight,
  Sparkles,
} from "lucide-react";



interface DashboardStats {
  earnings: {
    balance: number;
    total_earned: number;
    total_penalized: number;
    total_withdrawn: number;
    net_earnings: number;
  };
  content: {
    total_posts: number;
    total_views: number;
    total_likes: number;
    total_dislikes: number;
    total_comments: number;
    engagement_rate: number;
  };
  recent: {
    last_7_days_earnings: number;
  };
}

interface DashboardPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  status: string;
  views: number;
  likes: number;
  dislikes: number;
  comment_count: number;
  created_at: string;
  earnings: {
    total: number;
    views: number;
    likes: number;
    dislikes: number;
    comments: number;
  };
}

interface ChartData {
  date: string;
  earnings: number;
  label: string;
}

export default function CreatorDashboard() {
  const router = useRouter();
  const { user, logout, loading: authLoading } = useAuth();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [posts, setPosts] = useState<DashboardPost[]>([]);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [referralStats, setReferralStats] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Wait for auth to finish loading before checking user
    if (authLoading) return;

    if (!user) {
      router.push("/news/auth/login");
      return;
    }

    fetchDashboardData();
  }, [user, router, authLoading]);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("inews_token");
      if (!token) {
        router.push("/news/auth/login");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const [statsRes, postsRes, chartRes, referralRes] = await Promise.all([
        fetch(`${getApiUrl()}/api/inews/dashboard/stats`, { headers }),
        fetch(`${getApiUrl()}/api/inews/dashboard/posts?limit=10`, { headers }),
        fetch(`${getApiUrl()}/api/inews/dashboard/earnings-chart?days=7`, {
          headers,
        }),
        fetch(`${getApiUrl()}/api/inews/auth/referral-stats`, { headers }),
      ]);

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data.stats);
      }

      if (postsRes.ok) {
        const data = await postsRes.json();
        setPosts(data.posts);
      }

      if (chartRes.ok) {
        const data = await chartRes.json();
        setChartData(data.chart_data);
      }

      if (referralRes.ok) {
        const data = await referralRes.json();
        setReferralStats(data);
      }

      setLoading(false);
    } catch (err) {
      setError("Failed to load dashboard");
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background:
            "linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ position: "relative" }}>
          <div
            style={{
              width: "80px",
              height: "80px",
              border: "4px solid rgba(132, 204, 22, 0.2)",
              borderTop: "4px solid #FFD700",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
            }}
          ></div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              width: "80px",
              height: "80px",
              border: "4px solid rgba(239, 68, 68, 0.2)",
              borderBottom: "4px solid #ef4444",
              borderRadius: "50%",
              animation: "spinReverse 1.5s linear infinite",
            }}
          ></div>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          @keyframes spinReverse {
            to { transform: rotate(-360deg); }
          }
        `}</style>
      </div>
    );
  }

  const maxEarnings = Math.max(...chartData.map((d) => d.earnings), 1);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)",
        color: "white",
      }}
    >
      {/* Navigation */}
      <nav
        style={{
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          backdropFilter: "blur(16px)",
          background: "rgba(0, 0, 0, 0.5)",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <div
          style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 24px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              height: "64px",
            }}
          >
            <Link
              href="/bullish-alpha"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                textDecoration: "none",
              }}
            >
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  background:
                    "linear-gradient(135deg, #a3e635 0%, #22c55e 100%)",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    color: "black",
                    fontWeight: "bold",
                    fontSize: "14px",
                  }}
                >
                  iN
                </span>
              </div>
              <span style={{ fontWeight: "bold", color: "white" }}>iNEWS</span>
            </Link>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {/* Profile button commented out - overlaps with logout button */}
              {/* <Link 
                href={`/bullish-alpha/profile/${user?.username}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#a1a1aa',
                  textDecoration: 'none',
                  transition: 'all 0.2s'
                }}
              >
                <Settings style={{ width: '16px', height: '16px' }} />
                <span>Profile</span>
              </Link> */}
            </div>
          </div>
        </div>
      </nav>

      <div
        style={{ maxWidth: "1280px", margin: "0 auto", padding: "32px 24px" }}
      >
        {/* Header */}
        <div
          style={{ marginBottom: "32px", animation: "fadeIn 0.6s ease-out" }}
        >
          <h1
            style={{
              fontSize: "36px",
              fontWeight: "bold",
              background:
                "linear-gradient(90deg, white 0%, #a3e635 50%, white 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              marginBottom: "8px",
            }}
          >
            The Feed
          </h1>
          <p style={{ color: "#a1a1aa" }}>
            Drops from Premium Creators and the iNEWS Community you follow
          </p>
        </div>

        {/* Personalized Feed & Oracle AI - Mobile First */}
        <div
          className="feed-oracle-container"
          style={{
            marginBottom: "32px",
            animation: "fadeInUp 0.6s ease-out 0.1s backwards",
          }}
        >
          {/* Feed Section */}
          <div style={{ marginBottom: "24px" }}>
            <PersonalizedFeed />
          </div>

          {/* Oracle AI */}
          <div style={{ marginBottom: "24px" }}>
            <div style={{ marginBottom: "16px" }}>
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: "700",
                  color: "#fff",
                  marginBottom: "4px",
                }}
              >
                Oracle AI
              </h2>
              <p style={{ fontSize: "14px", color: "#999" }}>
                Your intelligent assistant
              </p>
            </div>
            <OracleAI />
          </div>
        </div>

        <style jsx>{`
          @media (min-width: 1024px) {
            .feed-oracle-container {
              display: grid;
              grid-template-columns: 2fr 1fr;
              gap: 24px;
            }
            .feed-oracle-container > div {
              margin-bottom: 0 !important;
            }
          }
        `}</style>

        {/* Quick Actions */}
        {/* <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '32px',
          animation: 'fadeInUp 0.6s ease-out 0.1s backwards'
        }}>
          <Link
            href="/bullish-alpha/blog/create"
            style={{
              backdropFilter: 'blur(16px)',
              background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2) 0%, rgba(34, 197, 94, 0.1) 100%)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              borderRadius: '12px',
              padding: '20px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              transition: 'all 0.3s'
            }}
          >
            <div style={{
              width: '40px',
              height: '40px',
              background: 'linear-gradient(135deg, #a3e635 0%, #22c55e 100%)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Edit3 style={{ width: '20px', height: '20px', color: 'black' }} />
            </div>
            <div>
              <div style={{ fontWeight: 'bold', color: 'white' }}>Write Post</div>
              <div style={{ fontSize: '12px', color: '#FFD700' }}>Create content</div>
            </div>
          </Link>

          <div style={{
            backdropFilter: 'blur(16px)',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: 'not-allowed',
            opacity: 0.6
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <DollarSign style={{ width: '20px', height: '20px', color: '#71717a' }} />
            </div>
            <div>
              <div style={{ fontWeight: 'bold', color: '#71717a' }}>Withdraw</div>
              <div style={{ fontSize: '12px', color: '#52525b' }}>Coming soon</div>
            </div>
          </div>
        </div> */}

        {/* Recent Posts */}
        {/* <div style={{ animation: 'fadeInUp 0.6s ease-out 0.4s backwards' }}> 
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: 'white' }}>Recent Posts</h2>
            <Link href="/bullish-alpha/blog/my-posts" style={{ color: '#FFD700', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px' }}>
              View All
              <ChevronRight style={{ width: '16px', height: '16px' }} />
            </Link>
          </div>

          {posts.length === 0 ? (
            <div style={{
              backdropFilter: 'blur(16px)',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '16px',
              padding: '48px',
              textAlign: 'center'
            }}>
              <FileText style={{ width: '48px', height: '48px', color: '#52525b', margin: '0 auto 16px' }} />
              <p style={{ color: '#a1a1aa', marginBottom: '16px' }}>No posts yet. Start writing to earn USDx!</p>
              <Link
                href="/bullish-alpha/blog/create"
                style={{
                  display: 'inline-block',
                  padding: '12px 24px',
                  background: 'linear-gradient(90deg, #FFD700 0%, #22c55e 100%)',
                  color: 'black',
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  textDecoration: 'none'
                }}
              >
                Write Your First Post
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {posts.map((post, index) => (
                <Link
                  key={post.id}
                  href={`/bullish-alpha/blog/${post.slug}`}
                  style={{
                    backdropFilter: 'blur(16px)',
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '20px',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    transition: 'all 0.3s',
                    animation: `fadeInUp 0.4s ease-out ${0.5 + index * 0.1}s backwards`
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ fontWeight: 'bold', color: 'white', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {post.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '14px', color: '#71717a' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Eye style={{ width: '14px', height: '14px' }} />
                        <span>{post.views}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <ThumbsUp style={{ width: '14px', height: '14px' }} />
                        <span>{post.likes}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MessageCircle style={{ width: '14px', height: '14px' }} />
                        <span>{post.comment_count}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{
                    padding: '8px 16px',
                    background: 'linear-gradient(90deg, rgba(132, 204, 22, 0.2) 0%, rgba(34, 197, 94, 0.2) 100%)',
                    border: '1px solid rgba(132, 204, 22, 0.3)',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    color: '#FFD700',
                    fontSize: '14px',
                    whiteSpace: 'nowrap'
                  }}>
                    ${post.earnings.total.toFixed(2)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>*/}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes growUp {
          from {
            height: 0;
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
