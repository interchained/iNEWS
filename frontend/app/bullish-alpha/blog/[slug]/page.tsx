'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import BlogReactions from '@/components/iNEWS/BlogReactions';
import BlogComments from '@/components/iNEWS/BlogComments';
// import LiveCryptoTicker from '@/components/iNEWS/LiveCryptoTicker';
import BloombergTicker from '@/components/iNEWS/BloombergTicker';
import BlogSkeletonLoader from '@/components/iNEWS/BlogSkeletonLoader';
import LiveViewCounter from '@/components/iNEWS/LiveViewCounter';
import { TipButton } from '@/app/news/components/TipButton';
import INewsLogo from '@/app/news/components/INewsLogo';
import ProfileAvatar from '@/app/components/iNEWS/ProfileAvatar';
import { getApiUrl } from '@/lib/api';

const API_URL = getApiUrl();

interface AuthorData {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  selected_avatar?: number;
  total_posts: number;
  role: string;
  is_premium: boolean;
}

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  content: string;
  category: string;
  author: string;
  author_data?: AuthorData;
  created_at: string;
  updated_at: string;
  views: number;
  unique_views: number;
  likes: number;
  dislikes: number;
  tags?: string[];
}

// Calculate reading time (approx 200 words/min)
const calculateReadingTime = (content: string): number => {
  const words = content.trim().split(/\s+/).length;
  return Math.ceil(words / 200);
};

export default function ViewBlogPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/auth/me`, { withCredentials: true });
      setIsAuthenticated(true);
      setCurrentUser(response.data.username);
    } catch (error) {
      setIsAuthenticated(false);
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    if (slug) {
      fetchPost();
    }
  }, [slug]);

  const fetchPost = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/blog/post/${slug}`);
      
      if (response.data.success && response.data.post) {
        const postData = response.data.post;
        
        postData.views = parseInt(postData.views || '0');
        postData.unique_views = parseInt(postData.unique_views || '0');
        postData.likes = parseInt(postData.likes || '0');
        postData.dislikes = parseInt(postData.dislikes || '0');
        
        setPost(postData);
        trackView(postData.id);
      } else {
        setError('Blog post not found or not published');
      }
    } catch (err: any) {
      setError('Blog post not found or not published');
    } finally {
      setLoading(false);
    }
  };

  const trackView = async (postId: string) => {
    try {
      await axios.post(`${API_URL}/api/inews/blog/post/${postId}/view`, {}, { withCredentials: true });
    } catch (error) {
      console.error('Failed to track view:', error);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: any = {
      analysis: '#FFD700',
      news: '#D4A017',
      tutorial: '#3b82f6',
      opinion: '#8B5CF6',
      research: '#a855f7'
    };
    return colors[category.toLowerCase()] || '#666666';
  };

  if (loading) {
    return <BlogSkeletonLoader />;
  }

  if (error || !post) {
    return (
      <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ 
          background: '#D4A017',
          borderBottom: '3px solid #8B5CF6',
          padding: '15px 30px'
        }}>
          <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
            <INewsLogo size="medium" />
          </Link>
        </div>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '100px 30px', textAlign: 'center' }}>
          <div style={{ fontSize: '72px', marginBottom: '25px', opacity: 0.3 }}>❌</div>
          <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '15px' }}>
            Blog Post Not Found
          </h1>
          <p style={{ color: '#999999', fontSize: '16px', marginBottom: '30px', fontWeight: '600' }}>
            This post doesn't exist or hasn't been published yet
          </p>
          <Link href="/bullish-alpha/blog/browse" style={{ textDecoration: 'none' }}>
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
              ← BROWSE ALL POSTS
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'radial-gradient(ellipse at top, #0a0a0a 0%, #000000 100%)',
      color: 'white', 
      fontFamily: 'system-ui, -apple-system, sans-serif',
      position: 'relative'
    }}>
      {/* Ambient Glow */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        width: '600px',
        height: '600px',
        background: 'radial-gradient(circle, rgba(132, 204, 22, 0.03) 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0
      }} />
      
      {/* TOP BAR */}
      <div style={{ 
        background: 'linear-gradient(135deg, #D4A017 0%, #b91c1c 100%)',
        borderBottom: '3px solid #8B5CF6',
        padding: '15px 30px',
        boxShadow: '0 4px 20px rgba(220, 38, 38, 0.3)'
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

      {/* LIVE CRYPTO TICKER */}
      {/* <LiveCryptoTicker /> */}
      <BloombergTicker />

      {/* Article Content */}
      <article style={{ maxWidth: '900px', margin: '0 auto', padding: '60px 30px' }}>
        
        {/* Category Badge */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{
            display: 'inline-block',
            background: getCategoryColor(post.category),
            color: post.category === 'opinion' ? '#000' : post.category === 'research' ? '#fff' : '#000',
            padding: '8px 20px',
            fontSize: '12px',
            fontWeight: '900',
            letterSpacing: '1px',
            textTransform: 'uppercase'
          }}>
            {post.category}
          </div>
        </div>

        {/* Title */}
        <h1 style={{
          fontSize: '48px',
          fontWeight: '900',
          lineHeight: '1.1',
          marginBottom: '25px',
          letterSpacing: '-1.5px',
          background: 'linear-gradient(135deg, #ffffff 0%, #e5e5e5 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          {post.title}
        </h1>

        {/* Meta Info */}
        <div style={{
          display: 'flex',
          gap: '25px',
          paddingBottom: '30px',
          marginBottom: '20px',
          borderBottom: '2px solid #222222',
          fontSize: '14px',
          color: '#999999',
          fontWeight: '600',
          flexWrap: 'wrap'
        }}>
          <div>
            By <span style={{ color: '#8B5CF6', fontWeight: '800' }}>
              {post.author_data?.display_name || post.author}
            </span>
            {post.author_data?.is_premium && (
              <span style={{ 
                marginLeft: '8px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#000',
                padding: '2px 8px',
                fontSize: '10px',
                fontWeight: '900',
                borderRadius: '3px'
              }}>
                PREMIUM
              </span>
            )}
          </div>
          <div>
            Published {new Date(post.created_at).toLocaleDateString('en-US', { 
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </div>
          <div>
            {calculateReadingTime(post.content)} min read
          </div>
        </div>

        {/* Engagement Stats & Reactions */}
        <div style={{
          marginBottom: '40px',
          display: 'flex',
          alignItems: 'center',
          gap: '30px',
          flexWrap: 'wrap'
        }}>
          <BlogReactions
            postId={post.id}
            initialLikes={post.likes || 0}
            initialDislikes={post.dislikes || 0}
            isAuthenticated={isAuthenticated}
          />
          
          {/* Tip Creator Button */}
          {isAuthenticated && currentUser !== post.author && (
            <TipButton 
              recipientUsername={post.author} 
              postId={post.id}
              variant="post"
            />
          )}
          
          <LiveViewCounter 
            initialViews={post.views || 0}
            initialUniqueViews={post.unique_views || 0}
          />
        </div>

        {/* Article Body */}
        <div style={{
          fontSize: '17px',
          lineHeight: '1.8',
          color: '#e5e5e5',
          fontWeight: '400'
        }} className="markdown-content">
          <ReactMarkdown 
            remarkPlugins={[remarkGfm]}
            components={{
              code: ({node, inline, className, children, ...props}: any) => {
                return inline ? (
                  <code
                    style={{
                      background: '#000000',
                      border: '1px solid #FFD700',
                      color: '#FFD700',
                      padding: '3px 8px',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      fontWeight: '600'
                    }}
                    {...props}
                  >
                    {children}
                  </code>
                ) : (
                  <pre
                    style={{
                      background: '#000000',
                      border: '2px solid #FFD700',
                      borderLeft: '5px solid #FFD700',
                      padding: '25px',
                      margin: '25px 0',
                      overflow: 'auto',
                      fontSize: '15px',
                      lineHeight: '1.7'
                    }}
                  >
                    <code
                      style={{
                        color: '#FFD700',
                        fontFamily: 'monospace',
                        fontWeight: '600'
                      }}
                      {...props}
                    >
                      {children}
                    </code>
                  </pre>
                );
              },
              a: ({node, children, ...props}: any) => (
                <a
                  {...props}
                  style={{
                    color: '#FFD700',
                    textDecoration: 'underline',
                    fontWeight: '700'
                  }}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {children}
                </a>
              ),
              h1: ({node, children, ...props}: any) => (
                <h1 
                  style={{ 
                    fontSize: '36px', 
                    fontWeight: '900', 
                    margin: '40px 0 20px 0',
                    color: '#ffffff',
                    letterSpacing: '-1px'
                  }} 
                  {...props}
                >
                  {children}
                </h1>
              ),
              h2: ({node, children, ...props}: any) => (
                <h2 
                  style={{ 
                    fontSize: '28px', 
                    fontWeight: '800', 
                    margin: '35px 0 18px 0',
                    color: '#8B5CF6',
                    letterSpacing: '-0.5px'
                  }} 
                  {...props}
                >
                  {children}
                </h2>
              ),
              h3: ({node, children, ...props}: any) => (
                <h3 
                  style={{ 
                    fontSize: '22px', 
                    fontWeight: '700', 
                    margin: '30px 0 15px 0',
                    color: '#e5e5e5'
                  }} 
                  {...props}
                >
                  {children}
                </h3>
              ),
              p: ({node, children, ...props}: any) => (
                <p style={{ margin: '15px 0' }} {...props}>{children}</p>
              ),
              ul: ({node, children, ...props}: any) => (
                <ul style={{ margin: '15px 0', paddingLeft: '30px', listStyleType: 'disc' }} {...props}>{children}</ul>
              ),
              ol: ({node, children, ...props}: any) => (
                <ol style={{ margin: '15px 0', paddingLeft: '30px' }} {...props}>{children}</ol>
              ),
              li: ({node, children, ...props}: any) => (
                <li style={{ margin: '8px 0' }} {...props}>{children}</li>
              ),
              blockquote: ({node, children, ...props}: any) => (
                <blockquote
                  style={{
                    borderLeft: '5px solid #8B5CF6',
                    paddingLeft: '25px',
                    margin: '25px 0',
                    color: '#8B5CF6',
                    fontStyle: 'italic',
                    fontSize: '18px'
                  }}
                  {...props}
                >
                  {children}
                </blockquote>
              ),
              table: ({node, children, ...props}: any) => (
                <div style={{ overflow: 'auto', margin: '25px 0' }}>
                  <table
                    style={{
                      borderCollapse: 'collapse',
                      width: '100%',
                      border: '2px solid #333333'
                    }}
                    {...props}
                  >
                    {children}
                  </table>
                </div>
              ),
              th: ({node, children, ...props}: any) => (
                <th
                  style={{
                    border: '1px solid #333333',
                    padding: '12px 15px',
                    background: '#1a1a1a',
                    fontWeight: '800',
                    color: '#FFD700',
                    textAlign: 'left'
                  }}
                  {...props}
                >
                  {children}
                </th>
              ),
              td: ({node, children, ...props}: any) => (
                <td
                  style={{
                    border: '1px solid #333333',
                    padding: '12px 15px'
                  }}
                  {...props}
                >
                  {children}
                </td>
              ),
              hr: ({node, ...props}: any) => (
                <hr
                  style={{
                    border: 'none',
                    borderTop: '2px solid #333333',
                    margin: '30px 0'
                  }}
                  {...props}
                />
              ),
              strong: ({node, children, ...props}: any) => (
                <strong style={{ fontWeight: '800', color: '#ffffff' }} {...props}>{children}</strong>
              ),
              em: ({node, children, ...props}: any) => (
                <em style={{ fontStyle: 'italic', color: '#8B5CF6' }} {...props}>{children}</em>
              )
            }}
          >
            {post.content}
          </ReactMarkdown>
        </div>

        {/* Author Profile Card */}
        <div style={{
          marginTop: '60px',
          padding: '40px',
          background: 'linear-gradient(135deg, #1a1a1a 0%, #0a0a0a 100%)',
          border: '2px solid #333333',
          borderLeft: `5px solid #10b981`,
          borderRadius: '8px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)'
        }}>
          <div style={{ fontSize: '11px', color: '#666', marginBottom: '20px', fontWeight: '800', letterSpacing: '2px' }}>
            AUTHOR
          </div>
          
          <div style={{ display: 'flex', gap: '25px', alignItems: 'start', flexWrap: 'wrap' }}>
            {/* Avatar */}
            <Link 
              href={`/bullish-alpha/profile/${post.author}`}
              style={{ textDecoration: 'none' }}
            >
              <div style={{
                border: '4px solid #10b981',
                borderRadius: '50%',
                cursor: 'pointer',
                transition: 'transform 0.2s'
              }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                <ProfileAvatar
                  username={post.author}
                  displayName={post.author_data?.display_name}
                  avatarUrl={post.author_data?.avatar_url}
                  selectedAvatar={post.author_data?.selected_avatar}
                  size={100}
                />
              </div>
            </Link>

            {/* Author Info */}
            <div style={{ flex: 1, minWidth: '250px' }}>
              <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <Link 
                  href={`/bullish-alpha/profiles/${post.author}`}
                  style={{ textDecoration: 'none' }}
                >
                  <h3 style={{ 
                    fontSize: '28px', 
                    fontWeight: '900', 
                    color: '#ffffff',
                    margin: 0,
                    cursor: 'pointer'
                  }}>
                    {post.author_data?.display_name || post.author}
                  </h3>
                </Link>
                
                {post.author_data?.is_premium && (
                  <span style={{ 
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#000',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: '900',
                    borderRadius: '4px',
                    letterSpacing: '0.5px'
                  }}>
                    ⚡ PREMIUM
                  </span>
                )}
                
                {(post.author_data?.role === 'super_admin' || post.author_data?.role === 'moderator') && (
                  <span style={{ 
                    background: '#D4A017',
                    color: '#fff',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: '900',
                    borderRadius: '4px',
                    letterSpacing: '0.5px'
                  }}>
                    STAFF
                  </span>
                )}
              </div>
              
              {post.author_data?.bio && (
                <p style={{ 
                  fontSize: '15px', 
                  color: '#999', 
                  lineHeight: '1.6',
                  marginBottom: '15px'
                }}>
                  {post.author_data.bio}
                </p>
              )}
              
              <div style={{ 
                display: 'flex', 
                gap: '25px', 
                fontSize: '13px',
                color: '#666',
                fontWeight: '700'
              }}>
                <div>
                  <span style={{ color: '#10b981', fontWeight: '900' }}>
                    {post.author_data?.total_posts || 0}
                  </span> articles published
                </div>
              </div>
              
              <Link 
                href={`/bullish-alpha/profiles/${post.author}`}
                style={{ textDecoration: 'none' }}
              >
                <button style={{
                  marginTop: '20px',
                  padding: '12px 24px',
                  background: 'transparent',
                  border: '2px solid #10b981',
                  color: '#10b981',
                  fontSize: '12px',
                  fontWeight: '800',
                  letterSpacing: '1px',
                  cursor: 'pointer',
                  borderRadius: '4px',
                  transition: 'all 0.3s'
                }}>
                  VIEW PROFILE →
                </button>
              </Link>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <BlogComments postId={post.id} currentUser={currentUser} isAuthenticated={isAuthenticated} />

        {/* Navigation */}
        <div style={{ marginTop: '50px', display: 'flex', gap: '20px' }}>
          <Link href="/bullish-alpha/blog/browse" style={{ textDecoration: 'none' }}>
            <button style={{
              padding: '15px 35px',
              background: 'transparent',
              border: '2px solid #666666',
              color: '#cccccc',
              fontSize: '13px',
              fontWeight: '800',
              letterSpacing: '0.5px',
              cursor: 'pointer'
            }}>
              ← BROWSE ALL POSTS
            </button>
          </Link>
          <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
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
              BACK TO NEWS
            </button>
          </Link>
        </div>
      </article>

      {/* Footer Spacer - Mobile Navigation Safe Zone */}
      <div style={{ height: '120px' }} />

      {/* Markdown Styles */}
      <style jsx global>{`
        .markdown-content h1 {
          font-size: 32px;
          font-weight: 900;
          margin-top: 40px;
          margin-bottom: 20px;
          color: white;
        }
        .markdown-content h2 {
          font-size: 28px;
          font-weight: 800;
          margin-top: 35px;
          margin-bottom: 18px;
          color: white;
        }
        .markdown-content h3 {
          font-size: 22px;
          font-weight: 700;
          margin-top: 30px;
          margin-bottom: 15px;
          color: #cccccc;
        }
        .markdown-content p {
          margin-bottom: 20px;
        }
        .markdown-content ul, .markdown-content ol {
          margin-bottom: 20px;
          padding-left: 30px;
        }
        .markdown-content li {
          margin-bottom: 10px;
        }
        .markdown-content a {
          color: #FFD700;
          text-decoration: underline;
          font-weight: 600;
        }
        .markdown-content a:hover {
          color: #a3e635;
        }
        .markdown-content strong {
          font-weight: 800;
          color: white;
        }
        .markdown-content em {
          font-style: italic;
          color: #8B5CF6;
        }
        .markdown-content code {
          background: #1a1a1a;
          padding: 3px 8px;
          border-radius: 4px;
          font-family: 'Courier New', monospace;
          font-size: 15px;
          color: #FFD700;
        }
        .markdown-content pre {
          background: #0a0a0a;
          border: 1px solid #333333;
          padding: 20px;
          overflow-x: auto;
          margin-bottom: 20px;
          border-radius: 6px;
        }
        .markdown-content pre code {
          background: none;
          padding: 0;
        }
        .markdown-content blockquote {
          border-left: 4px solid #D4A017;
          padding-left: 20px;
          margin: 25px 0;
          color: #999999;
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
