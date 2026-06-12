'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface NewsPost {
  id: string;
  title: string;
  content: string;
  category: string;
  author: string;
  slug: string;
  created_at: string;
}

export default function LiveNewsFeed() {
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [displayedPosts, setDisplayedPosts] = useState<NewsPost[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch published posts
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const apiUrl = getApiUrl();
        const response = await fetch(`${apiUrl}/api/inews/blog/posts?limit=50`);
        const data = await response.json();
        
        if (data.success && data.posts.length > 0) {
          setPosts(data.posts);
          
          // TRUE random start: pick ANY position from 0 to (length-1)
          const randomStart = Math.floor(Math.random() * data.posts.length);
          setCurrentIndex(randomStart);
          
          // Get initial posts with wraparound (handles any feed size)
          const initialPosts = [];
          const displayCount = Math.min(3, data.posts.length); // Show up to 3, or fewer if not enough posts
          
          for (let i = 0; i < displayCount; i++) {
            const postIndex = (randomStart + i) % data.posts.length;
            initialPosts.push(data.posts[postIndex]);
          }
          
          setDisplayedPosts(initialPosts);
        }
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch news posts:', error);
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  // Rotate posts every 6 seconds (middle of 5-7 range)
  useEffect(() => {
    if (posts.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        // Calculate next index with wraparound
        const nextIndex = (prevIndex + 3) % posts.length;
        
        // Get next posts (with wraparound, handles any feed size)
        const nextPosts = [];
        const displayCount = Math.min(3, posts.length); // Show up to 3, or fewer if not enough
        
        for (let i = 0; i < displayCount; i++) {
          const postIndex = (nextIndex + i) % posts.length;
          nextPosts.push(posts[postIndex]);
        }
        
        setDisplayedPosts(nextPosts);
        return nextIndex;
      });
    }, 6000); // 6 seconds rotation

    return () => clearInterval(interval);
  }, [posts]);

  // Truncate text with "Read more..."
  const truncateText = (text: string, maxLength: number = 120): string => {
    if (!text) return '';
    const stripped = text.replace(/<[^>]*>/g, ''); // Remove HTML tags
    if (stripped.length <= maxLength) return stripped;
    return stripped.substring(0, maxLength).trim() + '... Read more';
  };

  const getCategoryColor = (category: string): string => {
    const colors: { [key: string]: string } = {
      'Breaking': '#D4A017',
      'Analysis': '#FFD700',
      'Market': '#3b82f6',
      'News': '#8B5CF6',
      'Opinion': '#a855f7',
      'Technology': '#06b6d4',
      'Regulation': '#f59e0b',
    };
    return colors[category] || '#FFD700';
  };

  if (loading) {
    return (
      <div style={{
        background: '#1a1a1a',
        border: '2px solid #333333',
        borderTop: '4px solid #D4A017',
        padding: '20px'
      }}>
        <div style={{
          fontSize: '14px',
          fontWeight: '800',
          marginBottom: '15px',
          letterSpacing: '1.5px',
          color: '#D4A017'
        }}>
          LIVE FEED
        </div>
        <div style={{ color: '#666666', fontSize: '13px' }}>Loading latest news...</div>
      </div>
    );
  }

  if (displayedPosts.length === 0) {
    return null;
  }

  return (
    <div style={{
      background: '#1a1a1a',
      border: '2px solid #333333',
      borderTop: '4px solid #D4A017',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        background: '#D4A017',
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '2px solid #8B5CF6'
      }}>
        <div style={{
          fontSize: '14px',
          fontWeight: '900',
          letterSpacing: '2px',
          color: 'white'
        }}>
          LIVE FEED
        </div>
        <div style={{
          fontSize: '10px',
          fontWeight: '700',
          color: 'white',
          background: 'rgba(0,0,0,0.3)',
          padding: '4px 8px',
          letterSpacing: '1px'
        }}>
          ROTATING
        </div>
      </div>

      {/* News Stories */}
      <div style={{ padding: '0' }}>
        {displayedPosts.map((post, index) => (
          <Link
            key={`${post.id}-${index}`}
            href={`/bullish-alpha/blog/view/${post.id}`}
            style={{
              display: 'block',
              padding: '18px 20px',
              borderBottom: index < displayedPosts.length - 1 ? '1px solid #2a2a2a' : 'none',
              textDecoration: 'none',
              color: 'inherit',
              transition: 'background 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#222222';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            {/* Category Badge */}
            <div style={{
              fontSize: '9px',
              fontWeight: '900',
              letterSpacing: '1.5px',
              color: getCategoryColor(post.category),
              marginBottom: '8px'
            }}>
              {post.category.toUpperCase()}
            </div>

            {/* Title */}
            <h3 style={{
              fontSize: '15px',
              fontWeight: '800',
              lineHeight: '1.3',
              marginBottom: '8px',
              color: 'white'
            }}>
              {post.title}
            </h3>

            {/* Truncated Description */}
            <p style={{
              fontSize: '12px',
              color: '#999999',
              lineHeight: '1.5',
              marginBottom: '6px'
            }}>
              {truncateText(post.content, 100)}
            </p>

            {/* Meta Info */}
            <div style={{
              fontSize: '10px',
              color: '#666666',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>By {post.author}</span>
              <span>•</span>
              <span>{new Date(post.created_at).toLocaleDateString()}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* EPIC CTA Button */}
      <Link
        href="/bullish-alpha/blog/browse"
        style={{
          display: 'block',
          background: 'linear-gradient(135deg, #D4A017, #991b1b)',
          padding: '16px 20px',
          textAlign: 'center',
          borderTop: '2px solid #8B5CF6',
          textDecoration: 'none',
          transition: 'all 0.3s',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'linear-gradient(135deg, #ef4444, #D4A017)';
          e.currentTarget.style.transform = 'scale(1.02)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'linear-gradient(135deg, #D4A017, #991b1b)';
          e.currentTarget.style.transform = 'scale(1)';
        }}
      >
        <div style={{
          fontSize: '14px',
          fontWeight: '900',
          color: 'white',
          letterSpacing: '2px',
          marginBottom: '4px'
        }}>
          VIEW ALL STORIES
        </div>
        <div style={{
          fontSize: '10px',
          color: '#8B5CF6',
          fontWeight: '700',
          letterSpacing: '1px'
        }}>
          Browse {posts.length}+ Breaking News Articles →
        </div>
      </Link>

      {/* Bottom Bar with Animation Indicator */}
      <div style={{
        background: '#0a0a0a',
        padding: '10px 20px',
        borderTop: '1px solid #2a2a2a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{
          fontSize: '10px',
          color: '#666666',
          fontWeight: '700',
          letterSpacing: '1px'
        }}>
          Auto-rotating every 6 seconds
        </div>
        <div style={{
          display: 'flex',
          gap: '4px',
          alignItems: 'center'
        }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#D4A017',
                animation: `pulse 1.5s infinite ${i * 0.3}s`
              }}
            />
          ))}
        </div>
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(0.8); }
        }
      `}</style>
    </div>
  );
}
