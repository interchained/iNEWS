"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { getApiUrl } from "@/lib/api";
import { Search, Plus, TrendingUp, Clock, Users, Sparkles, MessageSquare } from "lucide-react";
import CreateThreadModal from "@/app/news/components/CreateThreadModal";
import NewsEpicModal from "../components/NewsEpicModal";

interface Thread {
  slug: string;
  name: string;
  description: string;
  creator_username: string;
  created_at: string;
  member_count: number;
  post_count: number;
  category: string;
  banner_url: string | null;
  is_featured: boolean;
  is_private: boolean;
  moderators: string[];
  is_member: boolean | null;
}

export default function ThreadsPage() {
  const router = useRouter();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [featuredThreads, setFeaturedThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"newest" | "popular" | "trending">("popular");
  const [categories, setCategories] = useState<string[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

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

  useEffect(() => {
    trackQuestVisit();
    checkUserStatus();
    loadCategories();
    loadFeaturedThreads();
    loadThreads();
  }, [selectedCategory, sortBy]);

  // Track quest page visit
  const trackQuestVisit = async () => {
    try {
      await axios.post(
        `${getApiUrl()}/api/inews/quest/track-visit/drops`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      // Silently fail if not authenticated or quest tracking unavailable
    }
  };

  const checkUserStatus = async () => {
    try {
      // Check premium status (same as mobile nav)
      const subResponse = await axios.get(`${getApiUrl()}/api/inews/subscription/status`, {
        withCredentials: true,
      });
      console.log("[Threads] Subscription response:", subResponse.data);
      setIsPremium(subResponse.data.status?.is_premium || false);

      // Check admin status
      const authResponse = await axios.get(`${getApiUrl()}/api/inews/auth/me`, {
        withCredentials: true,
      });
      console.log("[Threads] Auth response:", authResponse.data);
      const adminStatus = authResponse.data.role === "admin" || authResponse.data.role === "super_admin" || authResponse.data.role === "moderator";
      console.log("[Threads] Is admin:", adminStatus);
      setIsAdmin(adminStatus);
    } catch (error) {
      console.error("[Threads] Failed to check user status:", error);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/threads/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  };

  const loadFeaturedThreads = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/threads/featured?limit=5`, {
        withCredentials: true,
      });
      setFeaturedThreads(response.data);
    } catch (error) {
      console.error("Failed to load featured threads:", error);
    }
  };

  const loadThreads = async () => {
    try {
      setLoading(true);
      const params: any = { sort_by: sortBy, limit: 50 };
      if (selectedCategory) params.category = selectedCategory;

      const response = await axios.get(`${getApiUrl()}/api/inews/threads/browse`, {
        withCredentials: true,
        params,
      });
      setThreads(response.data);
    } catch (error) {
      console.error("Failed to load threads:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadThreads();
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get(`${getApiUrl()}/api/inews/threads/search`, {
        withCredentials: true,
        params: { q: searchQuery, limit: 50 },
      });
      setThreads(response.data);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const joinThread = async (slug: string) => {
    try {
      await axios.post(
        `${getApiUrl()}/api/inews/threads/${slug}/join`,
        {},
        { withCredentials: true }
      );

      setThreads((prev) =>
        prev.map((t) => (t.slug === slug ? { ...t, is_member: true, member_count: t.member_count + 1 } : t))
      );
      setFeaturedThreads((prev) =>
        prev.map((t) => (t.slug === slug ? { ...t, is_member: true, member_count: t.member_count + 1 } : t))
      );
    } catch (error: any) {
      showModal('error', 'Join Failed', error.response?.data?.detail || 'Unable to join thread', 'Please try again or contact support if the issue persists.');
    }
  };

  const leaveThread = async (slug: string) => {
    try {
      await axios.post(
        `${getApiUrl()}/api/inews/threads/${slug}/leave`,
        {},
        { withCredentials: true }
      );

      setThreads((prev) =>
        prev.map((t) => (t.slug === slug ? { ...t, is_member: false, member_count: t.member_count - 1 } : t))
      );
      setFeaturedThreads((prev) =>
        prev.map((t) => (t.slug === slug ? { ...t, is_member: false, member_count: t.member_count - 1 } : t))
      );
    } catch (error: any) {
      showModal('error', 'Leave Failed', error.response?.data?.detail || 'Unable to leave thread', 'Please try again or contact support.');
    }
  };

  const ThreadCard = ({ thread }: { thread: Thread }) => (
    <div
      onClick={() => router.push(`/news/t/${thread.slug}`)}
      style={{
        background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.8), rgba(10, 10, 10, 0.6))',
        backdropFilter: 'blur(20px)',
        border: '1px solid #333',
        borderRadius: '12px',
        padding: '24px',
        cursor: 'pointer',
        transition: 'all 0.3s ease'
      }}
      className="hover:border-lime-500/50 group"
    >
      {thread.banner_url && (
        <div className="w-full h-32 rounded-lg mb-4 overflow-hidden">
          <img src={thread.banner_url} alt={thread.name} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-xl font-bold text-white group-hover:text-lime-400 transition-colors">
              {thread.name}
            </h3>
            {thread.is_featured && (
              <Sparkles className="w-5 h-5 text-yellow-400" />
            )}
          </div>
          <p className="text-sm text-slate-400">/t/{thread.slug}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full border border-blue-500/30">
            {thread.category}
          </span>
          {thread.is_private && (
            <span className="px-3 py-1 bg-purple-500/20 text-purple-400 text-xs rounded-full border border-purple-500/30">
              Private
            </span>
          )}
        </div>
      </div>

      <p className="text-slate-300 text-sm mb-4 line-clamp-2">{thread.description}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            <span>{thread.member_count.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <TrendingUp className="w-4 h-4" />
            <span>{thread.post_count.toLocaleString()} posts</span>
          </div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            if (thread.is_member) {
              leaveThread(thread.slug);
            } else {
              joinThread(thread.slug);
            }
          }}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            thread.is_member
              ? "bg-slate-700 text-slate-300 hover:bg-slate-600"
              : "bg-blue-500 text-white hover:bg-blue-600"
          }`}
        >
          {thread.is_member ? "Joined" : "Join"}
        </button>
      </div>
    </div>
  );

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: '#000',
        borderBottom: '2px solid #222',
        padding: '20px 0',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(10px)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
            <MessageSquare style={{ color: '#84cc16', width: '32px', height: '32px' }} />
            <h1 style={{ fontSize: '32px', fontWeight: '900', color: 'white', margin: 0 }}>
              THREADS
            </h1>
          </div>
          <p style={{ fontSize: '14px', color: '#999', fontWeight: '600', margin: 0 }}>
            💬 Explore communities and join conversations
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">

        {featuredThreads.length > 0 && (
          <div className="mb-8">
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '20px',
              padding: '15px 20px',
              background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.1), rgba(234, 179, 8, 0.05))',
              borderLeft: '4px solid #eab308',
              borderRadius: '8px'
            }}>
              <Sparkles style={{ color: '#eab308', width: '24px', height: '24px' }} />
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'white', margin: 0 }}>
                FEATURED THREADS
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredThreads.map((thread) => (
                <ThreadCard key={thread.slug} thread={thread} />
              ))}
            </div>
          </div>
        )}

        <div style={{
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(20px)',
          border: '1px solid #333',
          borderRadius: '12px',
          padding: '24px',
          marginBottom: '24px'
        }}>
          {/* Create Thread Button - Premium OR Admin Only */}
          {(isPremium || isAdmin) && (
            <button
              onClick={() => {
                console.log('Create Thread button clicked!');
                console.log('Current showCreateModal:', showCreateModal);
                setShowCreateModal(true);
                console.log('Set showCreateModal to true');
              }}
              style={{
                width: '100%',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '16px 24px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: '16px',
                border: '2px solid rgba(16, 185, 129, 0.3)',
                boxShadow: '0 4px 20px rgba(16, 185, 129, 0.4), 0 0 30px rgba(16, 185, 129, 0.2)',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, #059669, #047857)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 25px rgba(16, 185, 129, 0.5), 0 0 40px rgba(16, 185, 129, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'linear-gradient(135deg, #10b981, #059669)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(16, 185, 129, 0.4), 0 0 30px rgba(16, 185, 129, 0.2)';
              }}
            >
              <Plus className="w-5 h-5" />
              Create Thread
            </button>
          )}

          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Search threads..."
                className="w-full pl-10 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                style={{
                  color: '#000'
                }}
              />
            </div>

            <button
              onClick={handleSearch}
              style={{
                padding: '12px 24px',
                background: '#10b981',
                color: '#fff',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '15px',
                border: '2px solid rgba(16, 185, 129, 0.3)',
                boxShadow: '0 2px 10px rgba(16, 185, 129, 0.3)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#059669';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(16, 185, 129, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#10b981';
                e.currentTarget.style.boxShadow = '0 2px 10px rgba(16, 185, 129, 0.3)';
              }}
            >
              Search
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => setSelectedCategory(null)}
              style={{
                padding: '8px 16px',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: selectedCategory === null ? '#10b981' : 'rgba(0, 0, 0, 0.4)',
                color: selectedCategory === null ? '#fff' : '#999',
                border: selectedCategory === null ? '2px solid rgba(16, 185, 129, 0.3)' : '1px solid #333',
                boxShadow: selectedCategory === null ? '0 2px 10px rgba(16, 185, 129, 0.3)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (selectedCategory === null) {
                  e.currentTarget.style.background = '#059669';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)';
                  e.currentTarget.style.color = '#bbb';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedCategory === null) {
                  e.currentTarget.style.background = '#10b981';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.4)';
                  e.currentTarget.style.color = '#999';
                }
              }}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textTransform: 'capitalize' as const,
                  background: selectedCategory === cat ? '#10b981' : 'rgba(0, 0, 0, 0.4)',
                  color: selectedCategory === cat ? '#fff' : '#999',
                  border: selectedCategory === cat ? '2px solid rgba(16, 185, 129, 0.3)' : '1px solid #333',
                  boxShadow: selectedCategory === cat ? '0 2px 10px rgba(16, 185, 129, 0.3)' : 'none'
                }}
                onMouseEnter={(e) => {
                  if (selectedCategory === cat) {
                    e.currentTarget.style.background = '#059669';
                  } else {
                    e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)';
                    e.currentTarget.style.color = '#bbb';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedCategory === cat) {
                    e.currentTarget.style.background = '#10b981';
                  } else {
                    e.currentTarget.style.background = 'rgba(0, 0, 0, 0.4)';
                    e.currentTarget.style.color = '#999';
                  }
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setSortBy("popular")}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: sortBy === "popular" ? '#10b981' : 'rgba(0, 0, 0, 0.4)',
                color: sortBy === "popular" ? '#fff' : '#999',
                border: sortBy === "popular" ? '2px solid rgba(16, 185, 129, 0.3)' : '1px solid #333',
                boxShadow: sortBy === "popular" ? '0 2px 10px rgba(16, 185, 129, 0.3)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (sortBy === "popular") {
                  e.currentTarget.style.background = '#059669';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)';
                  e.currentTarget.style.color = '#bbb';
                }
              }}
              onMouseLeave={(e) => {
                if (sortBy === "popular") {
                  e.currentTarget.style.background = '#10b981';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.4)';
                  e.currentTarget.style.color = '#999';
                }
              }}
            >
              <Users className="w-4 h-4" />
              Popular
            </button>
            <button
              onClick={() => setSortBy("trending")}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: sortBy === "trending" ? '#10b981' : 'rgba(0, 0, 0, 0.4)',
                color: sortBy === "trending" ? '#fff' : '#999',
                border: sortBy === "trending" ? '2px solid rgba(16, 185, 129, 0.3)' : '1px solid #333',
                boxShadow: sortBy === "trending" ? '0 2px 10px rgba(16, 185, 129, 0.3)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (sortBy === "trending") {
                  e.currentTarget.style.background = '#059669';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)';
                  e.currentTarget.style.color = '#bbb';
                }
              }}
              onMouseLeave={(e) => {
                if (sortBy === "trending") {
                  e.currentTarget.style.background = '#10b981';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.4)';
                  e.currentTarget.style.color = '#999';
                }
              }}
            >
              <TrendingUp className="w-4 h-4" />
              Trending
            </button>
            <button
              onClick={() => setSortBy("newest")}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: sortBy === "newest" ? '#10b981' : 'rgba(0, 0, 0, 0.4)',
                color: sortBy === "newest" ? '#fff' : '#999',
                border: sortBy === "newest" ? '2px solid rgba(16, 185, 129, 0.3)' : '1px solid #333',
                boxShadow: sortBy === "newest" ? '0 2px 10px rgba(16, 185, 129, 0.3)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (sortBy === "newest") {
                  e.currentTarget.style.background = '#059669';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.6)';
                  e.currentTarget.style.color = '#bbb';
                }
              }}
              onMouseLeave={(e) => {
                if (sortBy === "newest") {
                  e.currentTarget.style.background = '#10b981';
                } else {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.4)';
                  e.currentTarget.style.color = '#999';
                }
              }}
            >
              <Clock className="w-4 h-4" />
              Newest
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div className="inline-block w-8 h-8 border-4 border-lime-500 border-t-transparent rounded-full animate-spin"></div>
            <p style={{ color: '#999', marginTop: '16px', fontSize: '14px' }}>Loading threads...</p>
          </div>
        ) : threads.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            background: 'rgba(0, 0, 0, 0.4)',
            borderRadius: '12px',
            border: '1px solid #333'
          }}>
            <MessageSquare style={{ width: '48px', height: '48px', color: '#555', margin: '0 auto 16px' }} />
            <p style={{ color: '#999', fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>No threads found</p>
            <p style={{ color: '#666', fontSize: '14px' }}>Try adjusting your filters or search query</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {threads.map((thread) => (
              <ThreadCard key={thread.slug} thread={thread} />
            ))}
          </div>
        )}
      </div>

      {/* Create Thread Modal */}
      <CreateThreadModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onThreadCreated={() => {
          loadThreads();
          loadFeaturedThreads();
        }}
      />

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
