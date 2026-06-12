'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import NewsEpicModal from '@/app/news/components/NewsEpicModal';
import INewsLogo from '@/app/news/components/INewsLogo';



interface BlogPost {
  id: string;
  slug: string;
  title: string;
  content: string;
  category: string;
  author: string;
  status: 'pending' | 'published' | 'rejected';
  created_at: string;
  views?: number;
  likes?: number;
}

export default function ManageBlogPostsPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // EPIC Modal state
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

  useEffect(() => {
    fetchMyPosts();
  }, []);

  const fetchMyPosts = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/blog/my-posts`, {
        withCredentials: true
      });

      if (response.data.success) {
        setPosts(response.data.posts);
      }
    } catch (err: any) {
      console.error('Failed to fetch posts:', err);
      setError(err.response?.data?.detail || 'Failed to load your posts');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
      await axios.delete(`${getApiUrl()}/api/inews/blog/post/${postId}`, {
        withCredentials: true
      });

      // Remove from state
      setPosts(posts.filter(p => p.id !== postId));
    } catch (err: any) {
      setModalState({
        isOpen: true,
        type: 'error',
        title: '❌ Delete Failed',
        message: err.response?.data?.detail || 'Failed to delete post',
        details: 'Please try again or contact support if the issue persists'
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return '#00D46A';
      case 'pending':
        return '#FFA500';
      case 'rejected':
        return '#FF453A';
      default:
        return '#999';
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: any = {
      Analysis: '#FFD700',
      News: '#D4A017',
      Tutorial: '#3b82f6',
      Opinion: '#8B5CF6',
      Research: '#a855f7'
    };
    return colors[category] || '#666666';
  };

  const pendingPosts = posts.filter(p => p.status === 'pending');
  const publishedPosts = posts.filter(p => p.status === 'published');
  const rejectedPosts = posts.filter(p => p.status === 'rejected');

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#0D0D0D', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#00D46A' }}>Loading your posts...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0D0D0D', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* Header */}
      <div style={{ 
        background: '#1a1a1a',
        borderBottom: '1px solid #333',
        padding: '20px 30px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ maxWidth: '1600px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <Link href="/bullish-alpha/dashboard" style={{ textDecoration: 'none' }}>
              <INewsLogo size="medium" />
            </Link>
            <div style={{ fontSize: '20px', fontWeight: '800', color: 'white' }}>
              Manage Blog Posts
            </div>
          </div>

          <Link href="/bullish-alpha/blog/create" style={{ textDecoration: 'none' }}>
            <button style={{
              padding: '12px 24px',
              background: '#00D46A',
              border: 'none',
              borderRadius: '8px',
              color: '#000',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer'
            }}>
              + New Post
            </button>
          </Link>
        </div>
      </div>

      <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 30px' }}>
        
        {error && (
          <div style={{ 
            background: '#FF453A20', 
            border: '1px solid #FF453A', 
            padding: '16px', 
            borderRadius: '8px', 
            marginBottom: '24px',
            color: '#FF453A'
          }}>
            {error}
          </div>
        )}

        {posts.length === 0 && !error && (
          <div style={{ 
            textAlign: 'center', 
            padding: '80px 20px',
            background: '#1a1a1a',
            borderRadius: '12px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📝</div>
            <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px' }}>No posts yet</h2>
            <p style={{ color: '#999', marginBottom: '24px' }}>Start creating content to see it here</p>
            <Link href="/bullish-alpha/blog/create" style={{ textDecoration: 'none' }}>
              <button style={{
                padding: '14px 28px',
                background: '#00D46A',
                border: 'none',
                borderRadius: '8px',
                color: '#000',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer'
              }}>
                Create Your First Post
              </button>
            </Link>
          </div>
        )}

        {posts.length > 0 && (
          <>
            {/* Stats */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '20px',
              marginBottom: '40px'
            }}>
              <div style={{ background: '#1a1a1a', padding: '20px', borderRadius: '12px', border: '1px solid #00D46A' }}>
                <div style={{ fontSize: '32px', fontWeight: '900', color: '#00D46A' }}>{publishedPosts.length}</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#999', textTransform: 'uppercase' }}>Published</div>
              </div>
              <div style={{ background: '#1a1a1a', padding: '20px', borderRadius: '12px', border: '1px solid #FFA500' }}>
                <div style={{ fontSize: '32px', fontWeight: '900', color: '#FFA500' }}>{pendingPosts.length}</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#999', textTransform: 'uppercase' }}>Pending</div>
              </div>
              <div style={{ background: '#1a1a1a', padding: '20px', borderRadius: '12px', border: '1px solid #FF453A' }}>
                <div style={{ fontSize: '32px', fontWeight: '900', color: '#FF453A' }}>{rejectedPosts.length}</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#999', textTransform: 'uppercase' }}>Rejected</div>
              </div>
              <div style={{ background: '#1a1a1a', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
                <div style={{ fontSize: '32px', fontWeight: '900', color: 'white' }}>{posts.length}</div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#999', textTransform: 'uppercase' }}>Total Posts</div>
              </div>
            </div>

            {/* Kanban Board */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', 
              gap: '24px' 
            }}>
              
              {/* Published Column */}
              <div>
                <div style={{ 
                  background: '#00D46A20', 
                  padding: '16px', 
                  borderRadius: '12px 12px 0 0',
                  border: '2px solid #00D46A',
                  borderBottom: 'none'
                }}>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#00D46A', textTransform: 'uppercase' }}>
                    ✓ Published ({publishedPosts.length})
                  </div>
                </div>
                <div style={{ 
                  background: '#1a1a1a', 
                  border: '2px solid #00D46A',
                  borderTop: 'none',
                  borderRadius: '0 0 12px 12px',
                  minHeight: '400px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  {publishedPosts.map(post => (
                    <PostCard key={post.id} post={post} onDelete={handleDelete} getCategoryColor={getCategoryColor} />
                  ))}
                  {publishedPosts.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                      No published posts
                    </div>
                  )}
                </div>
              </div>

              {/* Pending Column */}
              <div>
                <div style={{ 
                  background: '#FFA50020', 
                  padding: '16px', 
                  borderRadius: '12px 12px 0 0',
                  border: '2px solid #FFA500',
                  borderBottom: 'none'
                }}>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#FFA500', textTransform: 'uppercase' }}>
                    ⏳ Pending Review ({pendingPosts.length})
                  </div>
                </div>
                <div style={{ 
                  background: '#1a1a1a', 
                  border: '2px solid #FFA500',
                  borderTop: 'none',
                  borderRadius: '0 0 12px 12px',
                  minHeight: '400px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  {pendingPosts.map(post => (
                    <PostCard key={post.id} post={post} onDelete={handleDelete} getCategoryColor={getCategoryColor} />
                  ))}
                  {pendingPosts.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                      No pending posts
                    </div>
                  )}
                </div>
              </div>

              {/* Rejected Column */}
              <div>
                <div style={{ 
                  background: '#FF453A20', 
                  padding: '16px', 
                  borderRadius: '12px 12px 0 0',
                  border: '2px solid #FF453A',
                  borderBottom: 'none'
                }}>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#FF453A', textTransform: 'uppercase' }}>
                    ✕ Rejected ({rejectedPosts.length})
                  </div>
                </div>
                <div style={{ 
                  background: '#1a1a1a', 
                  border: '2px solid #FF453A',
                  borderTop: 'none',
                  borderRadius: '0 0 12px 12px',
                  minHeight: '400px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  {rejectedPosts.map(post => (
                    <PostCard key={post.id} post={post} onDelete={handleDelete} getCategoryColor={getCategoryColor} />
                  ))}
                  {rejectedPosts.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                      No rejected posts
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* EPIC Modal */}
      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />
    </div>
  );
}

function PostCard({ 
  post, 
  onDelete, 
  getCategoryColor 
}: { 
  post: BlogPost; 
  onDelete: (id: string) => void;
  getCategoryColor: (cat: string) => string;
}) {
  return (
    <div style={{ 
      background: '#0D0D0D', 
      border: '1px solid #333',
      borderRadius: '8px',
      padding: '16px',
      transition: 'all 0.2s'
    }}>
      <div style={{ display: 'flex', alignItems: 'start', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ 
          background: getCategoryColor(post.category), 
          color: post.category === 'Opinion' ? '#000' : '#fff',
          padding: '4px 12px', 
          borderRadius: '6px',
          fontSize: '11px',
          fontWeight: '800',
          textTransform: 'uppercase'
        }}>
          {post.category}
        </div>
        <div style={{ fontSize: '11px', color: '#666', fontWeight: '600' }}>
          {new Date(post.created_at).toLocaleDateString()}
        </div>
      </div>

      <h3 style={{ 
        fontSize: '16px', 
        fontWeight: '700', 
        marginBottom: '8px',
        lineHeight: '1.4',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }}>
        {post.title}
      </h3>

      <p style={{ 
        fontSize: '13px', 
        color: '#999', 
        marginBottom: '16px',
        lineHeight: '1.5',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }}>
        {post.content.replace(/<[^>]*>/g, '').substring(0, 120)}...
      </p>

      {post.status === 'published' && (
        <div style={{ 
          display: 'flex', 
          gap: '16px', 
          marginBottom: '16px',
          paddingBottom: '16px',
          borderBottom: '1px solid #222'
        }}>
          <div style={{ fontSize: '12px', color: '#999', fontWeight: '600' }}>
            👁️ {post.views || 0} views
          </div>
          <div style={{ fontSize: '12px', color: '#999', fontWeight: '600' }}>
            ❤️ {post.likes || 0} likes
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px' }}>
        {post.status === 'published' && post.slug && (
          <Link href={`/bullish-alpha/blog/${post.slug}`} target="_blank" style={{ textDecoration: 'none', flex: 1 }}>
            <button style={{
              width: '100%',
              padding: '10px',
              background: 'transparent',
              border: '1px solid #00D46A',
              borderRadius: '6px',
              color: '#00D46A',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer'
            }}>
              View
            </button>
          </Link>
        )}
        <Link href={`/bullish-alpha/blog/edit/${post.id}`} style={{ textDecoration: 'none', flex: 1 }}>
          <button style={{
            width: '100%',
            padding: '10px',
            background: 'transparent',
            border: '1px solid #666',
            borderRadius: '6px',
            color: '#999',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer'
          }}>
            Edit
          </button>
        </Link>
        <button 
          onClick={() => onDelete(post.id)}
          style={{
            padding: '10px 16px',
            background: 'transparent',
            border: '1px solid #FF453A',
            borderRadius: '6px',
            color: '#FF453A',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
