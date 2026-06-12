'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author_name: string;
  author_avatar_color: string;
  category: string;
  views_count: number;
  likes_count: number;
  created_at: string;
}

export default function BlogWidget() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const data = await apiRequest('/api/blog/public/posts');
      // Get 3 most recent posts
      setPosts(data.slice(0, 3));
    } catch (error) {
      console.error('Failed to fetch blog posts:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="py-20 px-4 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Latest <span className="text-yellow-400">Insights</span>
            </h2>
            <p className="text-xl text-slate-300">
              Stay updated with the latest from our blog
            </p>
          </div>
          <div className="flex justify-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 md:py-20 px-4 bg-gradient-to-b from-slate-900 to-slate-800">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 md:mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 md:mb-4">
            Latest <span style={{ backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Insights</span>
          </h2>
          <p className="text-lg md:text-xl text-slate-300 mb-6 md:mb-8 px-4">
            Exploring decentralized finance, blockchain infrastructure, and the global node network
          </p>
        </div>

        {/* Blog Post Tiles - 1 Column Mobile, 2 Columns Tablet, 3 Columns Desktop */}
        {posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-400 text-lg">No blog posts yet. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8 md:mb-12">
          {posts.map((post, index) => (
            <Link key={post.id} href={`/blog/${post.slug}`}>
              <div 
                className="group relative bg-slate-800/40 backdrop-blur-md border border-slate-700/50 rounded-2xl p-5 md:p-6 hover:border-yellow-500/50 transition-all duration-300 hover:scale-[1.02] cursor-pointer h-full flex flex-col overflow-hidden"
                style={{ 
                  animationDelay: `${index * 100}ms`,
                  boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)'
                }}
              >
                {/* Gradient Glow Effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                
                {/* Category Badge */}
                <div className="mb-3 relative z-10">
                  <span 
                    className="inline-block px-3 py-1 text-xs md:text-sm rounded-full font-medium"
                    style={{
                      backgroundImage: 'linear-gradient(to right, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.15))',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      color: '#fbbf24'
                    }}
                  >
                    {post.category}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base md:text-lg font-bold text-white mb-2 group-hover:text-yellow-400 transition-colors line-clamp-3 flex-grow relative z-10">
                  {post.title}
                </h3>

                {/* Subtitle - Hidden on mobile, shown on larger screens */}
                {post.subtitle && (
                  <p className="hidden md:block text-slate-400 mb-3 line-clamp-2 text-sm relative z-10">
                    {post.subtitle}
                  </p>
                )}

                {/* Meta Info */}
                <div className="flex items-center gap-3 text-sm mb-3 relative z-10">
                  <div className="flex items-center gap-1.5">
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="#f59e0b" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span
                      className="font-semibold"
                      style={{
                        backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                      }}
                    >
                      {post.views_count}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="#f59e0b" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                    </svg>
                    <span
                      className="font-semibold"
                      style={{
                        backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                      }}
                    >
                      {post.likes_count}
                    </span>
                  </div>
                </div>

                {/* Read More with Gold Gradient */}
                <div 
                  className="mt-auto flex items-center text-sm font-semibold group-hover:translate-x-1 transition-transform relative z-10"
                  style={{
                    backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  Read More
                  <svg className="w-4 h-4 ml-1" fill="none" stroke="#f59e0b" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>

                {/* Bottom Gradient Line */}
                <div 
                  className="absolute bottom-0 left-0 right-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{
                    backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)'
                  }}
                />
              </div>
            </Link>
          ))}
          </div>
        )}

        {/* View All Button with Gold Gradient - Only show if we have posts */}
        {posts.length > 0 && (
          <div className="text-center">
          <Link href="/blog">
            <button 
              className="px-8 py-4 text-white rounded-xl font-semibold hover:scale-105 transition-transform shadow-lg"
              style={{
                backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                boxShadow: '0 10px 40px rgba(245, 158, 11, 0.3)'
              }}
            >
              View All Blog Posts →
            </button>
          </Link>
          </div>
        )}
      </div>
    </section>
  );
}
