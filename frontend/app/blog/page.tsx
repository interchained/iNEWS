'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api';
import AnimatedPatternBackground from '../components/AnimatedPatternBackground';
import MobileBottomNav from '../components/MobileBottomNav';
import Footer from '../components/Footer';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author_name: string;
  author_role: string;
  author_avatar_color: string;
  category: string;
  tags: string;
  likes_count: number;
  views_count: number;
  created_at: string;
  featured: boolean;
  meta_description: string;
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const data = await apiRequest('/api/blog/public/posts');
      setPosts(data);
    } catch (error) {
      console.error('Failed to fetch blog posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const categories = ['All', ...Array.from(new Set(posts.map(p => p.category)))];
  
  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         post.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         post.tags.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredPosts = filteredPosts.filter(p => p.featured);
  const regularPosts = filteredPosts.filter(p => !p.featured);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <AnimatedPatternBackground />
      
      {/* SEO Headers */}
      <title>Blog - Interchained Node Operators Protocol | Blockchain Infrastructure & DeFi</title>
      <meta name="description" content="Explore insights on decentralized finance platform, blockchain infrastructure rewards, and the global node network powering the distributed ecosystem." />
      <meta name="keywords" content="blockchain blog, decentralized finance platform, blockchain infrastructure rewards, community node operators, real-time crypto analytics" />

      {/* Hero Section */}
      <div className="relative overflow-hidden pt-24 pb-12">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 
            className="text-5xl md:text-6xl font-bold mb-6"
            style={{
              backgroundImage: 'linear-gradient(135deg, #ffffff, #fbbf24, #f59e0b)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            📝 INOP Blog
          </h1>
          <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-8">
            Insights on decentralized finance, blockchain infrastructure rewards, and building the global node network
          </p>
          
          {/* Search & Filter */}
          <div className="flex flex-col md:flex-row gap-4 max-w-3xl mx-auto">
            <input
              type="text"
              placeholder="🔍 Search blog posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-6 py-4 bg-slate-800/80 backdrop-blur-sm border border-slate-700 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-yellow-500 transition-all"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-6 py-4 bg-slate-800/80 backdrop-blur-sm border border-slate-700 rounded-xl text-white focus:outline-none focus:border-yellow-500 transition-all"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
            <p className="text-slate-400 mt-4">Loading blog posts...</p>
          </div>
        ) : (
          <>
            {/* Featured Posts */}
            {featuredPosts.length > 0 && (
              <div className="mb-16">
                <div className="flex items-center gap-3 mb-8">
                  <span className="text-3xl">⭐</span>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}
                  >
                    Featured Posts
                  </h2>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  {featuredPosts.map(post => (
                    <PremiumBlogCard key={post.id} post={post} featured />
                  ))}
                </div>
              </div>
            )}

            {/* Category Sections */}
            {selectedCategory === 'All' ? (
              categories.filter(cat => cat !== 'All').map(category => {
                const categoryPosts = regularPosts.filter(p => p.category === category);
                if (categoryPosts.length === 0) return null;
                
                return (
                  <div key={category} className="mb-16">
                    <div className="flex items-center gap-3 mb-8">
                      <h2 
                        className="text-2xl font-bold"
                        style={{
                          backgroundImage: 'linear-gradient(to right, #fbbf24, #f59e0b)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent'
                        }}
                      >
                        {category}
                      </h2>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {categoryPosts.map(post => (
                        <PremiumBlogCard key={post.id} post={post} />
                      ))}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {regularPosts.map(post => (
                  <PremiumBlogCard key={post.id} post={post} />
                ))}
              </div>
            )}

            {filteredPosts.length === 0 && (
              <div className="text-center py-20">
                <p className="text-slate-400 text-lg">No blog posts found</p>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
      
      {/* Mobile spacer */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>
      
      <MobileBottomNav />
    </div>
  );
}

function PremiumBlogCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`}>
      <div 
        className={`group h-full rounded-2xl p-6 transition-all duration-500 cursor-pointer overflow-hidden relative ${
          featured ? 'hover:scale-[1.02]' : 'hover:scale-105'
        }`}
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.5), rgba(15, 23, 42, 0.8))',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(71, 85, 105, 0.5)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}
      >
        {/* Hover Glow Effect */}
        <div 
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
          style={{
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.1))',
            border: '1px solid rgba(245, 158, 11, 0.3)'
          }}
        />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <span 
              className="px-3 py-1.5 text-sm font-semibold rounded-lg"
              style={{
                backgroundImage: 'linear-gradient(to right, rgba(245, 158, 11, 0.2), rgba(217, 119, 6, 0.2))',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                color: '#fbbf24'
              }}
            >
              {post.category}
            </span>
            {featured && (
              <span className="flex items-center gap-1 text-yellow-400 font-semibold">
                <span className="text-lg">⭐</span>
                <span className="text-sm">Featured</span>
              </span>
            )}
          </div>

          {/* Title */}
          <h3 
            className="text-xl md:text-2xl font-bold mb-3 group-hover:translate-x-1 transition-transform duration-300"
            style={{
              backgroundImage: 'linear-gradient(to right, #ffffff, #fbbf24)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            {post.title}
          </h3>

          {/* Subtitle */}
          {post.subtitle && (
            <p 
              className="mb-5 line-clamp-2 leading-relaxed"
              style={{
                backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              {post.subtitle}
            </p>
          )}

          {/* Author */}
          <div className="flex items-center gap-3 mb-5 pb-5 border-b border-slate-700/50">
            <div 
              className={`w-12 h-12 rounded-full bg-gradient-to-br ${post.author_avatar_color} flex items-center justify-center text-white font-bold text-lg shadow-lg`}
            >
              {post.author_name[0]}
            </div>
            <div className="flex-1">
              <p className="text-white font-semibold">{post.author_name}</p>
              <p 
                className="text-sm font-medium"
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

          {/* Footer Meta */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-3">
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
            <div className="flex items-center gap-1.5 text-xs">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="#f59e0b" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
              </svg>
              <span
                className="font-medium"
                style={{
                  backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}
              >
                {new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>

          {/* Read More Link */}
          <div className="mt-5 pt-5 border-t border-slate-700/50">
            <div 
              className="flex items-center gap-2 font-semibold group-hover:gap-3 transition-all duration-300"
              style={{
                backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
            >
              <span>Read Article</span>
              <svg className="w-4 h-4" fill="none" stroke="#f59e0b" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
