'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import INewsLogo from '@/app/news/components/INewsLogo';



interface BlogPost {
  id: string;
  slug: string;
  title: string;
  content: string;
  category: string;
  author: string;
  created_at: string;
}

export default function BrowseBlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check authentication via backend
    checkAuth();
    fetchPosts();
  }, []);

  const checkAuth = async () => {
    try {
      await axios.get(`${getApiUrl()}/api/inews/auth/me`, { withCredentials: true });
      setIsAuthenticated(true);
    } catch (error) {
      setIsAuthenticated(false);
    }
  };

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/blog/posts`);
      if (response.data.success && response.data.posts) {
        setPosts(response.data.posts);
      }
    } catch (err) {
      console.error('Failed to load blog posts');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: any = {
      analysis: '#FFD700',
      news: '#D4A017',
      tutorial: '#3b82f6',
      opinion: '#8B5CF6',
      research: '#a855f7',
      technology: '#10b981',
      markets: '#f59e0b',
      defi: '#8b5cf6',
      bitcoin: '#f97316'
    };
    return colors[category] || '#666666';
  };

  const filteredPosts = filter === 'all' 
    ? posts 
    : posts.filter(post => post.category === filter);

  const categories = ['all', 'analysis', 'news', 'tutorial', 'opinion', 'research', 'technology', 'markets', 'defi', 'bitcoin'];

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: '#D4A017',
        borderBottom: '3px solid #8B5CF6',
        padding: '15px 30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
            <INewsLogo size="medium" />
          </Link>
          <div style={{ fontSize: '11px', fontWeight: '800', color: 'white', letterSpacing: '1px' }}>
            BLOG
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px 30px' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '35px' }}>
          <h1 style={{ fontSize: '42px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
            Community Blog
          </h1>
          <p style={{ color: '#999999', fontSize: '16px', fontWeight: '600' }}>
            Market analysis, insights, and expert opinions from our community
          </p>
        </div>

        {/* Category Filters */}
        <div style={{ 
          display: 'flex', 
          gap: '12px', 
          marginBottom: '40px',
          paddingBottom: '20px',
          borderBottom: '2px solid #222222',
          overflowX: 'auto',
          flexWrap: 'wrap'
        }}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              style={{
                padding: '12px 25px',
                background: filter === cat ? getCategoryColor(cat === 'all' ? 'analysis' : cat) : 'transparent',
                border: `2px solid ${filter === cat ? getCategoryColor(cat === 'all' ? 'analysis' : cat) : '#333333'}`,
                color: filter === cat ? (cat === 'opinion' ? '#000' : cat === 'all' || cat === 'analysis' ? '#000' : '#fff') : '#999999',
                fontSize: '12px',
                fontWeight: '800',
                letterSpacing: '0.5px',
                cursor: 'pointer',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap'
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#999999' }}>
              Loading blog posts...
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
            <div style={{ fontSize: '72px', marginBottom: '25px', opacity: 0.3 }}>📝</div>
            <div style={{ fontSize: '24px', fontWeight: '900', marginBottom: '15px' }}>
              No Posts Yet
            </div>
            <div style={{ fontSize: '15px', color: '#999999', marginBottom: '30px', fontWeight: '600' }}>
              Be the first to share your market insights!
            </div>
            <Link href={isAuthenticated ? "/news/blog/create" : "/news/auth/login"} style={{ textDecoration: 'none' }}>
              <button style={{
                padding: '15px 35px',
                background: '#D4A017',
                border: 'none',
                color: 'white',
                fontSize: '13px',
                fontWeight: '800',
                letterSpacing: '0.5px',
                cursor: 'pointer'
              }}>
                {isAuthenticated ? "CREATE POST" : "SIGN IN TO POST"}
              </button>
            </Link>
          </div>
        )}

        {/* Posts Grid */}
        {!loading && filteredPosts.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '30px' }}>
            {filteredPosts.map((post) => (
              <Link key={post.id} href={`/bullish-alpha/blog/${post.slug || post.id}`} style={{ textDecoration: 'none' }}>
                <div
                  style={{
                    background: '#1a1a1a',
                    border: '1px solid #333333',
                    borderTop: `4px solid ${getCategoryColor(post.category)}`,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.2s, border-color 0.2s',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.borderColor = getCategoryColor(post.category);
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = '#333333';
                  }}
                >
                  <div style={{ padding: '30px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {/* Category Badge */}
                    <div style={{ marginBottom: '15px' }}>
                      <div style={{
                        display: 'inline-block',
                        background: getCategoryColor(post.category),
                        color: post.category === 'opinion' ? '#000' : post.category === 'research' ? '#fff' : '#000',
                        padding: '5px 12px',
                        fontSize: '10px',
                        fontWeight: '900',
                        letterSpacing: '1px',
                        textTransform: 'uppercase'
                      }}>
                        {post.category}
                      </div>
                    </div>

                    {/* Title */}
                    <h2 style={{
                      fontSize: '22px',
                      fontWeight: '900',
                      lineHeight: '1.3',
                      marginBottom: '15px',
                      color: 'white'
                    }}>
                      {post.title}
                    </h2>

                    {/* Excerpt */}
                    <p style={{
                      fontSize: '14px',
                      color: '#999999',
                      lineHeight: '1.6',
                      marginBottom: '20px',
                      flex: 1,
                      fontWeight: '500'
                    }}>
                      {post.content.substring(0, 150)}...
                    </p>

                    {/* Meta */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '15px',
                      borderTop: '1px solid #333333',
                      fontSize: '12px',
                      color: '#666666',
                      fontWeight: '600'
                    }}>
                      <div>
                        By <span style={{ color: '#8B5CF6', fontWeight: '700' }}>{post.author}</span>
                      </div>
                      <div>
                        {new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
