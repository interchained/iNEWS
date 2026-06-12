'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiUrl } from '@/lib/api';
import { Calendar, Clock, TrendingUp } from 'lucide-react';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  author_name: string;
  category: string;
  tags: string;
  views_count: number;
  likes_count: number;
  created_at: string;
  featured: boolean;
}

export default function BlogGridWidget() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBlogPosts();
  }, []);

  const fetchBlogPosts = async () => {
    try {
      setLoading(true);
      const response = await fetch(apiUrl('/api/blog/public/posts'));
      if (response.ok) {
        const data = await response.json();
        // Get latest 4 published posts
        setPosts(data.slice(0, 4));
      }
    } catch (error) {
      console.error('[Blog Widget] Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'Recent';
    }
  };

  const shimmerStyle: React.CSSProperties = {
    background: 'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.15) 50%, rgba(255, 255, 255, 0.05) 100%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.5s infinite',
    borderRadius: '8px',
  };

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.9) 100%)',
        borderRadius: '24px',
        border: '1px solid rgba(250, 204, 21, 0.2)',
        boxShadow: '0 0 40px rgba(250, 204, 21, 0.15), 0 20px 50px -12px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        WebkitBackdropFilter: 'blur(20px)',
        backdropFilter: 'blur(20px)',
        padding: '1.5rem',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
        }}
      >
        <h3
          style={{
            fontSize: '16px',
            fontWeight: '800',
            background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
          }}
        >
          Latest from Blog
        </h3>
        <Link href="/blog">
          <span
            style={{
              fontSize: '11px',
              color: 'rgba(250, 204, 21, 0.9)',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'rgb(250, 204, 21)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(250, 204, 21, 0.9)')}
          >
            View All →
          </span>
        </Link>
      </div>

      {/* Blog Posts Grid - 2x2 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.75rem',
        }}
      >
        {loading ? (
          // Loading shimmer cards
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              style={{
                ...shimmerStyle,
                height: '120px',
              }}
            />
          ))
        ) : posts.length === 0 ? (
          // No posts state
          <div
            style={{
              gridColumn: '1 / -1',
              textAlign: 'center',
              padding: '2rem 1rem',
              color: 'rgba(255, 255, 255, 0.5)',
              fontSize: '13px',
            }}
          >
            No blog posts yet
          </div>
        ) : (
          // Blog post cards
          posts.map((post) => (
            <Link key={post.id} href={`/blog/${post.slug}`}>
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.6) 0%, rgba(51, 65, 85, 0.4) 100%)',
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  padding: '0.875rem',
                  height: '120px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  overflow: 'hidden',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.borderColor = 'rgba(250, 204, 21, 0.4)';
                  e.currentTarget.style.boxShadow = '0 8px 24px -8px rgba(250, 204, 21, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Category Badge */}
                <div>
                  <div
                    style={{
                      display: 'inline-block',
                      background: 'rgba(250, 204, 21, 0.15)',
                      border: '1px solid rgba(250, 204, 21, 0.3)',
                      borderRadius: '6px',
                      padding: '2px 8px',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '8px',
                        fontWeight: '700',
                        color: 'rgb(250, 204, 21)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {post.category}
                    </span>
                  </div>

                  {/* Title */}
                  <h4
                    style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      color: 'white',
                      lineHeight: '1.3',
                      marginBottom: '0.375rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {post.title}
                  </h4>
                </div>

                {/* Meta Info */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '9px',
                    color: 'rgba(255, 255, 255, 0.5)',
                    fontWeight: '500',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Calendar style={{ width: '10px', height: '10px' }} />
                    <span>{formatDate(post.created_at)}</span>
                  </div>
                  <span style={{ color: 'rgba(255, 255, 255, 0.2)' }}>•</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <TrendingUp style={{ width: '10px', height: '10px' }} />
                    <span>{post.views_count} views</span>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}
