"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import axios from "axios";
import { getApiUrl } from "@/lib/api";
import { ArrowLeft, Users, TrendingUp, Settings, UserPlus, UserMinus, Sparkles, Plus } from "lucide-react";
import PostCreateModal from "@/app/news/components/PostCreateModal";
import MarkdownRenderer from '@/components/iNEWS/MarkdownRenderer';
import NewsEpicModal from "../../components/NewsEpicModal";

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

interface Post {
  id: string;
  title: string;
  content: string;
  author: string;
  created_at: string;
  likes: number;
  comments_count: number;
  slug: string;
}

export default function ThreadPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const [thread, setThread] = useState<Thread | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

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
    loadThread();
    loadPosts();
    checkAuth();
  }, [slug]);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/auth/me`, {
        withCredentials: true,
      });
      setCurrentUser(response.data.username);
      const adminStatus = response.data.role === "admin" || response.data.role === "super_admin" || response.data.role === "moderator";
      setIsAdmin(adminStatus);
    } catch (error) {
      console.error("[ThreadDetail] Failed to check auth:", error);
    }
  };

  const loadThread = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/threads/${slug}`, {
        withCredentials: true,
      });
      setThread(response.data);
    } catch (error) {
      console.error("Failed to load thread:", error);
    }
  };

  const loadPosts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${getApiUrl()}/api/inews/blog/posts`, {
        params: { thread_slug: slug, limit: 50 },
      });
      setPosts(response.data.posts || []);
    } catch (error) {
      console.error("Failed to load posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const joinThread = async () => {
    try {
      await axios.post(
        `${getApiUrl()}/api/inews/threads/${slug}/join`,
        {},
        { withCredentials: true }
      );

      loadThread();
    } catch (error: any) {
      showModal('error', 'Join Failed', error.response?.data?.detail || 'Unable to join thread', 'Please try again or contact support if the issue persists.');
    }
  };

  const leaveThread = async () => {
    try {
      await axios.post(
        `${getApiUrl()}/api/inews/threads/${slug}/leave`,
        {},
        { withCredentials: true }
      );

      loadThread();
    } catch (error: any) {
      showModal('error', 'Leave Failed', error.response?.data?.detail || 'Unable to leave thread', 'Please try again or contact support.');
    }
  };

  if (!thread) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 50%, #0a0a0f 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            display: 'inline-block',
            width: '2rem',
            height: '2rem',
            border: '4px solid #a855f7',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }}></div>
          <p style={{ color: '#94a3b8', marginTop: '1rem' }}>Loading thread...</p>
        </div>
      </div>
    );
  }

  const isOwner = currentUser === thread.creator_username;
  const isModerator = thread.moderators.includes(currentUser || "");

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 25%, #0f0a1a 50%, #1a0a2e 75%, #0a0a0f 100%)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated gradient orbs */}
      <div style={{
        position: 'absolute',
        top: '10%',
        right: '15%',
        width: '500px',
        height: '500px',
        background: 'radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'float 20s ease-in-out infinite',
        pointerEvents: 'none'
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '20%',
        left: '10%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'floatReverse 25s ease-in-out infinite',
        pointerEvents: 'none'
      }}></div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem', position: 'relative', zIndex: 1 }}>
        <button
          onClick={() => router.push("/news/threads")}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#94a3b8',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.95rem',
            fontWeight: '600',
            marginBottom: '1.5rem',
            transition: 'all 0.2s',
            padding: '0.5rem',
            borderRadius: '0.5rem'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'white';
            e.currentTarget.style.background = 'rgba(168, 85, 247, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#94a3b8';
            e.currentTarget.style.background = 'none';
          }}
        >
          <ArrowLeft style={{ width: '1.25rem', height: '1.25rem' }} />
          Back to Threads
        </button>

        {thread.banner_url && (
          <div style={{
            width: '100%',
            height: '220px',
            borderRadius: '1rem',
            overflow: 'hidden',
            marginBottom: '2rem',
            border: '2px solid rgba(168, 85, 247, 0.3)',
            boxShadow: '0 10px 40px rgba(168, 85, 247, 0.2)'
          }}>
            <img src={thread.banner_url} alt={thread.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}

        {/* Thread Header Card */}
        <div style={{
          background: 'rgba(15, 10, 26, 0.7)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '2px solid',
          borderImage: 'linear-gradient(135deg, #a855f7, #3b82f6, #8b5cf6) 1',
          borderRadius: '1.25rem',
          padding: '2.5rem',
          marginBottom: '2.5rem',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(168, 85, 247, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
        }}>
          {/* Shimmer effect */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: '-100%',
            width: '100%',
            height: '100%',
            background: 'linear-gradient(90deg, transparent, rgba(168, 85, 247, 0.1), transparent)',
            animation: 'shimmer 3s infinite'
          }}></div>

          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ flex: 1, minWidth: '300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <h1 style={{
                  fontSize: '2.5rem',
                  fontWeight: '900',
                  color: 'white',
                  letterSpacing: '-0.02em',
                  margin: 0,
                  background: 'linear-gradient(135deg, #ffffff 0%, #a855f7 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>{thread.name}</h1>
                {thread.is_featured && <Sparkles style={{ width: '1.75rem', height: '1.75rem', color: '#fbbf24' }} />}
              </div>
              <p style={{ color: '#a855f7', fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.5rem' }}>/t/{thread.slug}</p>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                Created by <span style={{ color: '#3b82f6', fontWeight: '600' }}>{thread.creator_username}</span>
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{
                padding: '0.6rem 1.2rem',
                background: 'rgba(59, 130, 246, 0.15)',
                color: '#60a5fa',
                borderRadius: '9999px',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                fontSize: '0.875rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                {thread.category}
              </span>
              {thread.is_private && (
                <span style={{
                  padding: '0.6rem 1.2rem',
                  background: 'rgba(168, 85, 247, 0.15)',
                  color: '#c084fc',
                  borderRadius: '9999px',
                  border: '1px solid rgba(168, 85, 247, 0.4)',
                  fontSize: '0.875rem',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Private
                </span>
              )}
            </div>
          </div>

          <p style={{
            color: '#e2e8f0',
            fontSize: '1.125rem',
            lineHeight: '1.7',
            marginBottom: '2rem',
            fontWeight: '400'
          }}>{thread.description}</p>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#cbd5e1' }}>
                <Users style={{ width: '1.25rem', height: '1.25rem', color: '#a855f7' }} />
                <span style={{ fontWeight: '700', fontSize: '1rem' }}>{thread.member_count.toLocaleString()}</span>
                <span style={{ fontSize: '0.875rem', color: '#94a3b8' }}>members</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#cbd5e1' }}>
                <TrendingUp style={{ width: '1.25rem', height: '1.25rem', color: '#3b82f6' }} />
                <span style={{ fontWeight: '700', fontSize: '1rem' }}>{thread.post_count.toLocaleString()}</span>
                <span style={{ fontSize: '0.875rem', color: '#94a3b8' }}>posts</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {thread.is_member && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  style={{
                    display: 'none',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.875rem 1.75rem',
                    background: 'linear-gradient(135deg, #a855f7 0%, #3b82f6 50%, #8b5cf6 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.75rem',
                    fontWeight: '700',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    boxShadow: '0 8px 25px rgba(168, 85, 247, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 12px 35px rgba(168, 85, 247, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(168, 85, 247, 0.4)';
                  }}
                  className="hidden-mobile"
                >
                  <Plus style={{ width: '1.25rem', height: '1.25rem' }} />
                  Create Post
                </button>
              )}
              
              {(isOwner || isModerator || isAdmin) && (
                <button
                  onClick={() => router.push(`/news/t/${slug}/settings`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.25rem',
                    background: 'rgba(255, 255, 255, 0.06)',
                    color: '#cbd5e1',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '0.75rem',
                    fontWeight: '600',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                  }}
                >
                  <Settings style={{ width: '1.1rem', height: '1.1rem' }} />
                  Settings
                </button>
              )}

              {thread.is_member ? (
                <button
                  onClick={leaveThread}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.875rem 1.75rem',
                    background: 'rgba(255, 255, 255, 0.06)',
                    color: '#cbd5e1',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '0.75rem',
                    fontWeight: '700',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
                    e.currentTarget.style.color = '#fca5a5';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                    e.currentTarget.style.color = '#cbd5e1';
                  }}
                >
                  <UserMinus style={{ width: '1.25rem', height: '1.25rem' }} />
                  Leave Thread
                </button>
              ) : (
                <button
                  onClick={joinThread}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.875rem 1.75rem',
                    background: 'linear-gradient(135deg, #a855f7 0%, #3b82f6 50%, #8b5cf6 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.75rem',
                    fontWeight: '700',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    boxShadow: '0 8px 25px rgba(168, 85, 247, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 12px 35px rgba(168, 85, 247, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(168, 85, 247, 0.4)';
                  }}
                >
                  <UserPlus style={{ width: '1.25rem', height: '1.25rem' }} />
                  Join Thread
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Recent Posts Section */}
        <div style={{ marginBottom: '3rem' }}>
          <h2 style={{
            fontSize: '1.875rem',
            fontWeight: '900',
            color: 'white',
            marginBottom: '1.5rem',
            letterSpacing: '-0.01em',
            background: 'linear-gradient(135deg, #ffffff 0%, #a855f7 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>Recent Posts</h2>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem 0' }}>
              <div style={{
                display: 'inline-block',
                width: '2rem',
                height: '2rem',
                border: '4px solid #a855f7',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
              }}></div>
              <p style={{ color: '#94a3b8', marginTop: '1rem' }}>Loading posts...</p>
            </div>
          ) : posts.length === 0 ? (
            <div style={{
              background: 'rgba(15, 10, 26, 0.5)',
              backdropFilter: 'blur(20px)',
              border: '2px solid rgba(168, 85, 247, 0.2)',
              borderRadius: '1.25rem',
              padding: '4rem 2rem',
              textAlign: 'center'
            }}>
              <p style={{ color: '#cbd5e1', fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.75rem' }}>No posts yet</p>
              <p style={{ color: '#94a3b8', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                Be the first to post in this thread!
              </p>
              {thread.is_member && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  style={{
                    padding: '0.875rem 2rem',
                    background: 'linear-gradient(135deg, #a855f7 0%, #3b82f6 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.75rem',
                    fontWeight: '700',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    boxShadow: '0 8px 25px rgba(168, 85, 247, 0.4)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 12px 35px rgba(168, 85, 247, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(168, 85, 247, 0.4)';
                  }}
                >
                  Create Post
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {posts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => router.push(`/news/blog/${post.slug}`)}
                  style={{
                    background: 'rgba(15, 10, 26, 0.6)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: '1px solid rgba(168, 85, 247, 0.2)',
                    borderRadius: '1rem',
                    padding: '1.75rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.5)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 12px 40px rgba(168, 85, 247, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.2)';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem', gap: '1rem' }}>
                    <h3 style={{
                      fontSize: '1.35rem',
                      fontWeight: '800',
                      color: 'white',
                      margin: 0,
                      flex: 1,
                      lineHeight: '1.4',
                      letterSpacing: '-0.01em'
                    }}>{post.title}</h3>
                    <span style={{
                      fontSize: '0.85rem',
                      color: '#64748b',
                      whiteSpace: 'nowrap',
                      fontWeight: '600'
                    }}>
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div style={{
                    color: '#cbd5e1',
                    fontSize: '0.95rem',
                    marginBottom: '1.25rem',
                    lineHeight: '1.6',
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical'
                  }} className="thread-post-preview">
                    <MarkdownRenderer content={post.content.substring(0, 300)} />
                  </div>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.875rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', color: '#94a3b8', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '600' }}>by <span style={{ color: '#a855f7' }}>{post.author}</span></span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span>❤️</span>
                        <span style={{ fontWeight: '700', color: '#cbd5e1' }}>{post.likes}</span>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span>💬</span>
                        <span style={{ fontWeight: '700', color: '#cbd5e1' }}>{post.comments_count}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Floating Action Button (Mobile) */}
        {thread.is_member && (
          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              position: 'fixed',
              bottom: '6rem',
              right: '1.5rem',
              width: '4rem',
              height: '4rem',
              background: 'linear-gradient(135deg, #a855f7 0%, #3b82f6 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              boxShadow: '0 10px 40px rgba(168, 85, 247, 0.6), 0 0 20px rgba(59, 130, 246, 0.4)',
              cursor: 'pointer',
              transition: 'all 0.3s',
              zIndex: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.1)';
              e.currentTarget.style.boxShadow = '0 15px 50px rgba(168, 85, 247, 0.7), 0 0 30px rgba(59, 130, 246, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 10px 40px rgba(168, 85, 247, 0.6), 0 0 20px rgba(59, 130, 246, 0.4)';
            }}
            className="md-hidden-fab"
          >
            <Plus style={{ width: '2rem', height: '2rem' }} />
          </button>
        )}
      </div>

      {/* Post Create Modal */}
      <PostCreateModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        threadSlug={slug}
        threadName={thread.name}
        onPostCreated={() => {
          loadPosts();
          loadThread();
        }}
      />

      <style jsx>{`
        @keyframes shimmer {
          0%, 100% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
        }
        @keyframes float {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(30px, -30px); }
        }
        @keyframes floatReverse {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(-30px, 20px); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (min-width: 768px) {
          .hidden-mobile {
            display: flex !important;
          }
          .md-hidden-fab {
            display: none !important;
          }
        }
      `}</style>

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
