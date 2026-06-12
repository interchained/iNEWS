'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import BlogReactions from '@/components/iNEWS/BlogReactions';
import BlogComments from '@/components/iNEWS/BlogComments';
import { getApiUrl } from '@/lib/api';

const API_URL = getApiUrl();

interface BlogPost {
  id: string;
  title: string;
  content: string;
  category: string;
  author_username: string;
  created_at: string;
  updated_at: string;
  views: number;
  unique_views: number;
  likes: number;
  dislikes: number;
}

export default function ViewBlogPage() {
  const params = useParams();
  const router = useRouter();
  const postId = params.slug as string;
  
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
    fetchPost();
  }, [postId]);

  const fetchPost = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/blog/post/${postId}`);
      
      if (response.data.success && response.data.post) {
        const postData = response.data.post;
        
        postData.views = parseInt(postData.views || '0');
        postData.unique_views = parseInt(postData.unique_views || '0');
        postData.likes = parseInt(postData.likes || '0');
        postData.dislikes = parseInt(postData.dislikes || '0');
        
        setPost(postData);
        trackView();
      } else {
        setError('Blog post not found or not published');
      }
    } catch (err: any) {
      setError('Blog post not found or not published');
    } finally {
      setLoading(false);
    }
  };

  const trackView = async () => {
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
    return colors[category] || '#666666';
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'white', fontSize: '18px', fontWeight: '700' }}>Loading...</div>
      </div>
    );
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
            <div style={{ fontSize: '28px', fontWeight: '900', letterSpacing: '-2px', color: 'white' }}>
              i<span style={{ color: 'white' }}>NEWS</span>
            </div>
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
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: '#D4A017',
        borderBottom: '3px solid #8B5CF6',
        padding: '15px 30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/bullish-alpha" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: '28px', fontWeight: '900', letterSpacing: '-2px', color: 'white' }}>
              i<span style={{ color: 'white' }}>NEWS</span>
            </div>
          </Link>
          <div style={{ fontSize: '11px', fontWeight: '800', color: 'white', letterSpacing: '1px' }}>
            BLOG
          </div>
        </div>
      </div>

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
          letterSpacing: '-1.5px'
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
          fontWeight: '600'
        }}>
          <div>
            By <span style={{ color: '#8B5CF6', fontWeight: '800' }}>{post.author_username}</span>
          </div>
          <div>
            Published {new Date(post.created_at).toLocaleDateString('en-US', { 
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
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
            postId={String(postId)}
            initialLikes={post.likes || 0}
            initialDislikes={post.dislikes || 0}
            isAuthenticated={isAuthenticated}
          />
          
          <div style={{
            fontSize: '13px',
            color: '#666666',
            fontWeight: '600',
            display: 'flex',
            gap: '20px'
          }}>
            <div>
              <span style={{ color: '#FFD700', fontWeight: '800' }}>{post.unique_views || 0}</span> unique views
            </div>
            <div>
              <span style={{ color: '#999999', fontWeight: '800' }}>{post.views || 0}</span> total views
            </div>
          </div>
        </div>

        {/* Article Body */}
        <div style={{
          fontSize: '17px',
          lineHeight: '1.8',
          color: '#e5e5e5',
          fontWeight: '400'
        }} className="markdown-content">
          <ReactMarkdown>{post.content}</ReactMarkdown>
        </div>

        {/* Author Info */}
        <div style={{
          marginTop: '60px',
          padding: '30px',
          background: '#1a1a1a',
          border: '1px solid #333333',
          borderLeft: `4px solid ${getCategoryColor(post.category)}`
        }}>
          <div style={{ fontSize: '13px', color: '#999999', marginBottom: '10px', fontWeight: '800', letterSpacing: '1px' }}>
            ARTICLE BY
          </div>
          <div style={{ fontSize: '24px', fontWeight: '900', color: '#8B5CF6' }}>
            {post.author_username}
          </div>
        </div>

        {/* Comments Section */}
        <BlogComments postId={String(postId)} currentUser={currentUser} isAuthenticated={isAuthenticated} />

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
