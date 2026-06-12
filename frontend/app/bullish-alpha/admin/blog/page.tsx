'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';



interface BlogPost {
  id: string;
  title: string;
  content: string;
  category: string;
  status: 'pending' | 'approved' | 'rejected';
  author_username: string;
  created_at: string;
  updated_at: string;
}

export default function AdminBlogPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    // Auth check is now handled by AuthContext via HttpOnly cookies
    fetchAllPosts();
  }, []);

  const fetchAllPosts = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/blog/admin/all`, {
        withCredentials: true
      });

      setPosts(response.data.posts || []);
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        router.push('/news/auth/login');
      } else {
        setError('Failed to load blog posts');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (postId: string) => {
    try {
      await axios.post(`${getApiUrl()}/api/inews/blog/admin/approve/${postId}`, {}, {
        withCredentials: true
      });
      
      fetchAllPosts();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to approve post');
    }
  };

  const handleReject = async (postId: string) => {
    const reason = prompt('Enter rejection reason (optional):');
    
    try {
      await axios.post(`${getApiUrl()}/api/inews/blog/admin/reject/${postId}`, 
        { reason },
        { withCredentials: true }
      );
      
      fetchAllPosts();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to reject post');
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this blog post? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`${getApiUrl()}/api/inews/blog/post/${postId}`, {
        withCredentials: true
      });
      
      fetchAllPosts();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete post');
    }
  };

  const filteredPosts = posts.filter(post => {
    if (filter === 'all') return true;
    return post.status === filter;
  });

  const getStatusBadge = (status: string) => {
    const styles: any = {
      pending: { bg: '#8B5CF6', color: '#000', text: '⏳ PENDING' },
      approved: { bg: '#FFD700', color: '#000', text: '✓ APPROVED' },
      rejected: { bg: '#D4A017', color: '#fff', text: '✗ REJECTED' }
    };

    const style = styles[status] || styles.pending;

    return (
      <div style={{
        display: 'inline-block',
        background: style.bg,
        color: style.color,
        padding: '6px 15px',
        fontSize: '11px',
        fontWeight: '900',
        letterSpacing: '0.5px'
      }}>
        {style.text}
      </div>
    );
  };

  const getCategoryColor = (category: string) => {
    const colors: any = {
      analysis: '#FFD700',
      news: '#D4A017',
      tutorial: '#3b82f6',
      opinion: '#8B5CF6',
      research: '#a855f7'
    };
    return colors[category] || '#666666';
  };

  const pendingCount = posts.filter(p => p.status === 'pending').length;
  const approvedCount = posts.filter(p => p.status === 'approved').length;
  const rejectedCount = posts.filter(p => p.status === 'rejected').length;

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: '#D4A017',
        borderBottom: '3px solid #8B5CF6',
        padding: '15px 30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/bullish-alpha/admin" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: '28px', fontWeight: '900', letterSpacing: '-2px', color: 'white' }}>
              i<span style={{ color: 'white' }}>NEWS</span>
            </div>
          </Link>
          <div style={{ fontSize: '11px', fontWeight: '800', color: 'white', letterSpacing: '1px' }}>
            BLOG MANAGEMENT
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '40px 30px' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '35px' }}>
          <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
            Blog Post Management
          </h1>
          <p style={{ color: '#999999', fontSize: '15px', fontWeight: '600' }}>
            Review, approve, and manage all user-submitted blog posts
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '35px' }}>
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            borderTop: '3px solid #666666',
            padding: '25px'
          }}>
            <div style={{ fontSize: '11px', color: '#999999', marginBottom: '10px', fontWeight: '800', letterSpacing: '1px' }}>
              TOTAL POSTS
            </div>
            <div style={{ fontSize: '36px', fontWeight: '900' }}>{posts.length}</div>
          </div>

          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            borderTop: '3px solid #8B5CF6',
            padding: '25px'
          }}>
            <div style={{ fontSize: '11px', color: '#999999', marginBottom: '10px', fontWeight: '800', letterSpacing: '1px' }}>
              PENDING REVIEW
            </div>
            <div style={{ fontSize: '36px', fontWeight: '900', color: '#8B5CF6' }}>{pendingCount}</div>
          </div>

          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            borderTop: '3px solid #FFD700',
            padding: '25px'
          }}>
            <div style={{ fontSize: '11px', color: '#999999', marginBottom: '10px', fontWeight: '800', letterSpacing: '1px' }}>
              APPROVED
            </div>
            <div style={{ fontSize: '36px', fontWeight: '900', color: '#FFD700' }}>{approvedCount}</div>
          </div>

          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            borderTop: '3px solid #D4A017',
            padding: '25px'
          }}>
            <div style={{ fontSize: '11px', color: '#999999', marginBottom: '10px', fontWeight: '800', letterSpacing: '1px' }}>
              REJECTED
            </div>
            <div style={{ fontSize: '36px', fontWeight: '900', color: '#D4A017' }}>{rejectedCount}</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', borderBottom: '2px solid #222222' }}>
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              style={{
                padding: '15px 30px',
                background: filter === tab ? '#D4A017' : 'transparent',
                border: 'none',
                borderBottom: filter === tab ? '3px solid #D4A017' : '3px solid transparent',
                color: filter === tab ? 'white' : '#666666',
                fontSize: '13px',
                fontWeight: '800',
                letterSpacing: '0.5px',
                cursor: 'pointer',
                textTransform: 'uppercase',
                marginBottom: '-2px'
              }}
            >
              {tab} ({tab === 'all' ? posts.length : tab === 'pending' ? pendingCount : tab === 'approved' ? approvedCount : rejectedCount})
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(220, 38, 38, 0.1)',
            border: '1px solid #D4A017',
            borderLeft: '4px solid #D4A017',
            padding: '15px 20px',
            marginBottom: '25px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#D4A017'
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#999999' }}>
              Loading posts...
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredPosts.length === 0 && (
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            padding: '80px 40px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '72px', marginBottom: '20px', opacity: 0.3 }}>📝</div>
            <div style={{ fontSize: '20px', fontWeight: '800', color: '#999999' }}>
              No {filter !== 'all' ? filter : ''} posts found
            </div>
          </div>
        )}

        {/* Posts List */}
        {!loading && filteredPosts.length > 0 && (
          <div style={{ display: 'grid', gap: '25px' }}>
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #333333',
                  borderTop: `3px solid ${getCategoryColor(post.category)}`
                }}
              >
                <div style={{ padding: '30px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '15px', marginBottom: '12px', alignItems: 'center' }}>
                        {getStatusBadge(post.status)}
                        <div style={{ fontSize: '13px', color: '#666666', fontWeight: '700' }}>
                          By: <span style={{ color: '#8B5CF6' }}>{post.author_username}</span>
                        </div>
                      </div>
                      <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '12px', lineHeight: '1.3' }}>
                        {post.title}
                      </h2>
                      <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: '#666666', fontWeight: '600' }}>
                        <div style={{ 
                          color: getCategoryColor(post.category),
                          fontSize: '12px',
                          fontWeight: '800',
                          letterSpacing: '0.5px',
                          textTransform: 'uppercase'
                        }}>
                          {post.category}
                        </div>
                        <div>Created: {new Date(post.created_at).toLocaleDateString()}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{
                    fontSize: '14px',
                    color: '#cccccc',
                    lineHeight: '1.7',
                    marginBottom: '20px',
                    maxHeight: '100px',
                    overflow: 'hidden',
                    fontWeight: '500'
                  }}>
                    {post.content.substring(0, 300)}...
                  </div>

                  <div style={{ display: 'flex', gap: '15px', paddingTop: '20px', borderTop: '1px solid #333333', flexWrap: 'wrap' }}>
                    {post.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(post.id)}
                          style={{
                            padding: '12px 25px',
                            background: '#FFD700',
                            border: 'none',
                            color: 'black',
                            fontSize: '12px',
                            fontWeight: '800',
                            letterSpacing: '0.5px',
                            cursor: 'pointer'
                          }}
                        >
                          ✓ APPROVE & PUBLISH
                        </button>

                        <button
                          onClick={() => handleReject(post.id)}
                          style={{
                            padding: '12px 25px',
                            background: 'transparent',
                            border: '2px solid #D4A017',
                            color: '#D4A017',
                            fontSize: '12px',
                            fontWeight: '800',
                            letterSpacing: '0.5px',
                            cursor: 'pointer'
                          }}
                        >
                          ✗ REJECT
                        </button>
                      </>
                    )}

                    {post.status === 'approved' && (
                      <Link href={`/bullish-alpha/blog/view/${post.id}`} style={{ textDecoration: 'none' }}>
                        <button style={{
                          padding: '12px 25px',
                          background: '#3b82f6',
                          border: 'none',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: '800',
                          letterSpacing: '0.5px',
                          cursor: 'pointer'
                        }}>
                          VIEW PUBLISHED
                        </button>
                      </Link>
                    )}

                    <Link href={`/bullish-alpha/admin/blog/edit/${post.id}`} style={{ textDecoration: 'none' }}>
                      <button style={{
                        padding: '12px 25px',
                        background: 'transparent',
                        border: '2px solid #FFD700',
                        color: '#FFD700',
                        fontSize: '12px',
                        fontWeight: '800',
                        letterSpacing: '0.5px',
                        cursor: 'pointer'
                      }}>
                        ✏️ EDIT
                      </button>
                    </Link>

                    <button
                      onClick={() => handleDelete(post.id)}
                      style={{
                        padding: '12px 25px',
                        background: 'transparent',
                        border: '2px solid #666666',
                        color: '#999999',
                        fontSize: '12px',
                        fontWeight: '800',
                        letterSpacing: '0.5px',
                        cursor: 'pointer'
                      }}
                    >
                      🗑️ DELETE
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
