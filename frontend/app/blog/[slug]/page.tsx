'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { apiRequest } from '@/lib/api';
import AnimatedPatternBackground from '../../components/AnimatedPatternBackground';
import MobileBottomNav from '../../components/MobileBottomNav';
import Footer from '../../components/Footer';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author_name: string;
  author_role: string;
  author_avatar_color: string;
  content: string;
  category: string;
  tags: string;
  likes_count: number;
  views_count: number;
  created_at: string;
  updated_at: string;
  meta_description: string;
  meta_keywords: string;
}

export default function BlogPostPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    if (slug) {
      fetchPost();
      incrementViews();
    }
  }, [slug]);

  const fetchPost = async () => {
    try {
      const data = await apiRequest(`/api/blog/public/posts/${slug}`);
      setPost(data);
      
      // Fetch related posts (same category)
      const allPosts = await apiRequest('/api/blog/public/posts');
      const related = allPosts
        .filter((p: BlogPost) => p.category === data.category && p.slug !== slug)
        .slice(0, 3);
      setRelatedPosts(related);
    } catch (error) {
      console.error('Failed to fetch blog post:', error);
      router.push('/blog');
    } finally {
      setLoading(false);
    }
  };

  const incrementViews = async () => {
    try {
      await apiRequest(`/api/blog/public/posts/${slug}/view`, { method: 'POST' });
    } catch (error) {
      console.error('Failed to increment views:', error);
    }
  };

  const handleLike = async () => {
    if (liked) return;
    
    try {
      const result = await apiRequest(`/api/blog/public/posts/${slug}/like`, { method: 'POST' });
      if (post) {
        setPost({ ...post, likes_count: result.likes });
      }
      setLiked(true);
      localStorage.setItem(`blog_liked_${slug}`, 'true');
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  useEffect(() => {
    setLiked(localStorage.getItem(`blog_liked_${slug}`) === 'true');
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <AnimatedPatternBackground />
        <div className="text-center relative z-10">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
          <p className="text-slate-400 mt-4">Loading blog post...</p>
        </div>
      </div>
    );
  }

  if (!post) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <AnimatedPatternBackground />
      
      {/* SEO Meta Tags */}
      <title>{post.title} | INOP Blog</title>
      <meta name="description" content={post.meta_description} />
      <meta name="keywords" content={post.meta_keywords} />
      
      {/* Open Graph */}
      <meta property="og:title" content={post.title} />
      <meta property="og:description" content={post.meta_description} />
      <meta property="og:type" content="article" />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={post.title} />
      <meta name="twitter:description" content={post.meta_description} />

      {/* Back Button */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
        <Link 
          href="/blog" 
          className="inline-flex items-center gap-2 font-semibold hover:translate-x-[-4px] transition-transform"
          style={{
            backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          <svg className="w-5 h-5" fill="none" stroke="#f59e0b" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Blog
        </Link>
      </div>

      {/* Article Container with Glassmorphism */}
      <article className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div 
          className="bg-slate-800/30 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6 md:p-12 shadow-2xl"
          style={{ boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)' }}
        >
          {/* Category Badge */}
          <div className="mb-6">
            <span 
              className="inline-block px-4 py-2 text-sm md:text-base rounded-full font-medium"
              style={{
                backgroundImage: 'linear-gradient(to right, rgba(245, 158, 11, 0.2), rgba(217, 119, 6, 0.2))',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                color: '#fbbf24'
              }}
            >
              {post.category}
            </span>
          </div>

          {/* Title with Gold Gradient */}
          <h1 
            className="text-3xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight"
            style={{
              backgroundImage: 'linear-gradient(to right, #ffffff, #fbbf24)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            {post.title}
          </h1>

          {post.subtitle && (
            <p className="text-lg md:text-2xl text-slate-300 mb-8 font-light leading-relaxed">
              {post.subtitle}
            </p>
          )}

          {/* Author & Meta */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-10 pb-8 border-b border-slate-700/50">
            <div className="flex items-center gap-4 mb-4 md:mb-0">
              <div 
                className={`w-14 h-14 rounded-full bg-gradient-to-br ${post.author_avatar_color} flex items-center justify-center text-white font-bold text-xl shadow-lg`}
              >
                {post.author_name[0]}
              </div>
              <div>
                <p className="text-white font-semibold text-lg">{post.author_name}</p>
                <p 
                  className="font-medium"
                  style={{
                    backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  {post.author_role}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{new Date(post.created_at).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'short', 
                  day: 'numeric' 
                })}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span>{post.views_count} views</span>
              </div>
            </div>
          </div>

          {/* Content with Custom Styling */}
          <div className="prose prose-invert prose-lg md:prose-xl max-w-none mb-12">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {post.content}
            </ReactMarkdown>
          </div>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-10">
            {post.tags.split(',').map(tag => (
              <span 
                key={tag.trim()} 
                className="px-4 py-2 text-sm rounded-full font-medium"
                style={{
                  background: 'rgba(71, 85, 105, 0.4)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#cbd5e1'
                }}
              >
                #{tag.trim()}
              </span>
            ))}
          </div>

          {/* Like Button - Premium Styled */}
          <div className="flex items-center justify-center py-12">
            <button
              onClick={handleLike}
              disabled={liked}
              className={`group relative px-12 py-5 rounded-2xl font-bold text-xl transition-all duration-500 overflow-hidden ${
                liked
                  ? 'cursor-not-allowed'
                  : 'hover:scale-110 hover:shadow-2xl active:scale-95'
              }`}
              style={
                liked
                  ? {
                      background: 'linear-gradient(135deg, rgba(220, 38, 38, 0.2), rgba(239, 68, 68, 0.2))',
                      border: '2px solid rgba(239, 68, 68, 0.4)',
                      color: '#ef4444',
                      boxShadow: '0 0 30px rgba(239, 68, 68, 0.2)'
                    }
                  : {
                      backgroundImage: 'linear-gradient(135deg, #f59e0b 0%, #d97706 50%, #b45309 100%)',
                      border: '2px solid rgba(245, 158, 11, 0.5)',
                      color: '#ffffff',
                      boxShadow: '0 10px 50px rgba(245, 158, 11, 0.4), 0 0 20px rgba(245, 158, 11, 0.2)',
                      animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                    }
              }
            >
              {/* Shimmer Effect */}
              {!liked && (
                <div 
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{
                    background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.3) 50%, transparent 100%)',
                    animation: 'shimmer 2s infinite'
                  }}
                />
              )}
              
              {/* Glow Effect on Hover */}
              {!liked && (
                <div 
                  className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    zIndex: -1
                  }}
                />
              )}
              
              {/* Button Content */}
              <span className="relative z-10 flex items-center gap-3">
                <span className="text-3xl">{liked ? '❤️' : '🤍'}</span>
                <span className="tracking-wide">
                  {liked ? 'Liked!' : 'Love this post'}
                </span>
                <span 
                  className="px-3 py-1 rounded-full text-base font-semibold"
                  style={{
                    background: liked 
                      ? 'rgba(239, 68, 68, 0.3)' 
                      : 'rgba(255, 255, 255, 0.2)',
                    backdropFilter: 'blur(8px)'
                  }}
                >
                  {post.likes_count}
                </span>
              </span>
            </button>
          </div>

          {/* CSS Styles */}
          <style jsx global>{`
            /* Override ALL link colors to gold gradient EXCEPT share buttons */
            a:not(.share-button), a:not(.share-button):link, a:not(.share-button):visited, a:not(.share-button):hover, a:not(.share-button):active {
              background-image: linear-gradient(to right, #f59e0b, #d97706) !important;
              -webkit-background-clip: text !important;
              -webkit-text-fill-color: transparent !important;
              background-clip: text !important;
              text-decoration: none !important;
            }
            
            /* Keep share buttons as normal white text links */
            .share-button, .share-button:link, .share-button:visited, .share-button:hover, .share-button:active {
              color: #ffffff !important;
              background-image: none !important;
              -webkit-background-clip: unset !important;
              -webkit-text-fill-color: unset !important;
              background-clip: unset !important;
              text-decoration: none !important;
            }
            
            .share-button:hover {
              background-color: rgba(245, 158, 11, 0.2) !important;
              border-color: #f59e0b !important;
            }
            
            .prose h1, .prose h2 {
              background-image: linear-gradient(to right, #f59e0b, #d97706);
              -webkit-background-clip: text;
              -webkit-text-fill-color: transparent;
              font-weight: 700;
            }
            .prose h3, .prose h4 {
              color: #fbbf24;
              font-weight: 600;
            }
            .prose a, .prose a:link, .prose a:visited, .prose a:hover, .prose a:active {
              background-image: linear-gradient(to right, #f59e0b, #d97706) !important;
              -webkit-background-clip: text !important;
              -webkit-text-fill-color: transparent !important;
              background-clip: text !important;
              text-decoration: none !important;
              border-bottom: 2px solid rgba(245, 158, 11, 0.3);
              transition: all 0.2s;
            }
            .prose a:hover {
              border-bottom-color: #f59e0b;
            }
            .prose code {
              background: rgba(245, 158, 11, 0.1);
              color: #fbbf24;
              padding: 0.2em 0.4em;
              border-radius: 0.375rem;
              font-size: 0.9em;
            }
            .prose pre {
              background: rgba(15, 23, 42, 0.8);
              border: 1px solid rgba(245, 158, 11, 0.2);
              border-radius: 0.75rem;
              padding: 1.5rem;
            }
            .prose pre code {
              background: none;
              padding: 0;
            }
            .prose blockquote {
              border-left: 4px solid #f59e0b;
              background: rgba(245, 158, 11, 0.05);
              padding: 1rem 1.5rem;
              border-radius: 0.5rem;
            }
            .prose ul, .prose ol {
              color: #cbd5e1;
            }
            .prose strong {
              color: #fbbf24;
              font-weight: 600;
            }
            @keyframes shimmer {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(100%); }
            }
            @keyframes pulse {
              0%, 100% { 
                box-shadow: 0 10px 50px rgba(245, 158, 11, 0.4), 0 0 20px rgba(245, 158, 11, 0.2);
              }
              50% { 
                box-shadow: 0 10px 60px rgba(245, 158, 11, 0.6), 0 0 30px rgba(245, 158, 11, 0.4);
              }
            }
          `}</style>

          {/* Share Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 py-8 border-t border-slate-700/50">
            <p 
              className="font-semibold mb-2 sm:mb-0"
              style={{
                backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              Share:
            </p>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="share-button px-6 py-3 bg-slate-800/50 backdrop-blur-sm rounded-xl hover:scale-105 transition-all border border-slate-700/50 font-medium"
              style={{
                color: '#ffffff',
                backgroundImage: 'none',
                WebkitBackgroundClip: 'unset',
                WebkitTextFillColor: 'unset'
              }}
            >
              𝕏 Twitter
            </a>
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}&text=${encodeURIComponent(`${post.title}\n\n${typeof window !== 'undefined' ? window.location.href : ''}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="share-button px-6 py-3 bg-slate-800/50 backdrop-blur-sm rounded-xl hover:scale-105 transition-all border border-slate-700/50 font-medium"
              style={{
                color: '#ffffff',
                backgroundImage: 'none',
                WebkitBackgroundClip: 'unset',
                WebkitTextFillColor: 'unset'
              }}
            >
              📱 Telegram
            </a>
          </div>
        </div>
      </article>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-700">
          <h2 className="text-2xl font-bold text-white mb-6">Related Posts</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {relatedPosts.map(related => (
              <Link key={related.id} href={`/blog/${related.slug}`}>
                <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6 hover:border-yellow-500 transition-all duration-300 hover:scale-105 cursor-pointer">
                  <h3 className="text-lg font-bold text-white mb-2 hover:text-yellow-400 transition-colors">
                    {related.title}
                  </h3>
                  <p className="text-slate-400 text-sm mb-4 line-clamp-2">
                    {related.subtitle}
                  </p>
                  <div className="text-xs text-slate-500">
                    {new Date(related.created_at).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <Footer />
      
      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>
      
      <MobileBottomNav />
    </div>
  );
}
