'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { Hash, TrendingUp, ArrowLeft, Eye, Heart, MessageCircle, Calendar, Zap } from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';
import gsap from 'gsap';
import { getApiUrl } from '@/lib/api';

const API_BASE = getApiUrl();

export default function HashtagPage() {
  const params = useParams();
  const hashtag = params.slug as string;
  
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const postsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchHashtagPosts = async () => {
      try {
        const response = await axios.get(
          `${API_BASE}/api/inews/search/hashtag/${hashtag}`
        );

        if (response.data.success) {
          setPosts(response.data.posts);
          
          setTimeout(() => {
            if (postsRef.current) {
              gsap.fromTo(
                postsRef.current.children,
                { opacity: 0, y: 30 },
                { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out' }
              );
            }
          }, 100);
        } else {
          setError('Failed to load posts');
        }
      } catch (err) {
        console.error('Error fetching hashtag posts:', err);
        setError('Failed to load posts');
      } finally {
        setLoading(false);
      }
    };

    fetchHashtagPosts();
  }, [hashtag]);

  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-orange-500/30 border-t-orange-500 rounded-full animate-spin"></div>
          <div className="absolute inset-0 bg-orange-500/20 blur-xl rounded-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black relative overflow-hidden">
      {/* Animated Bitcoin Orange Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-96 h-96 bg-orange-500/10 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-amber-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-yellow-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        
        {/* Premium Back Button */}
        <Link
          href="/bullish-alpha/explore"
          className="inline-flex items-center gap-2 mb-6 group"
          style={{
            color: '#d1d5db',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#f97316'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#d1d5db'}
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium">Back to Explore</span>
        </Link>

        {/* ELITE Bitcoin Orange Header */}
        <div className="mb-8 relative group/header">
          {/* Glow Effect */}
          <div 
            className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/header:opacity-100 transition-opacity duration-500"
            style={{
              background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.3) 0%, rgba(251, 191, 36, 0.3) 100%)'
            }}
          ></div>
          
          <div 
            className="relative rounded-3xl p-8 backdrop-blur-xl shadow-2xl"
            style={{
              background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.8) 0%, rgba(0, 0, 0, 0.8) 100%)',
              border: '1px solid rgba(249, 115, 22, 0.2)',
              boxShadow: '0 20px 60px rgba(249, 115, 22, 0.15)'
            }}
          >
            <div className="flex items-center gap-4 mb-4">
              {/* Bitcoin Orange Icon */}
              <div className="relative">
                <div 
                  className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg"
                  style={{
                    background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)'
                  }}
                >
                  <Hash className="w-10 h-10 text-white" />
                </div>
                <div 
                  className="absolute -inset-1 rounded-2xl blur opacity-50"
                  style={{
                    background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)'
                  }}
                ></div>
              </div>
              
              <div className="flex-1">
                <h1 
                  className="text-5xl font-black mb-2"
                  style={{
                    background: 'linear-gradient(135deg, #f97316 0%, #fb923c 50%, #fbbf24 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  #{hashtag}
                </h1>
                <p className="text-gray-400 text-lg">
                  {posts.length} {posts.length === 1 ? 'post' : 'posts'} tagged
                </p>
              </div>
            </div>
            
            {posts.length > 0 && (
              <div 
                className="flex items-center gap-2 px-4 py-2 rounded-xl inline-flex"
                style={{
                  background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(251, 191, 36, 0.15) 100%)',
                  border: '1px solid rgba(249, 115, 22, 0.3)'
                }}
              >
                <Zap className="w-5 h-5 text-orange-400" />
                <span className="font-semibold text-orange-400">Trending Hashtag</span>
              </div>
            )}
          </div>
        </div>

        {/* ELITE Bitcoin Orange Post Cards */}
        {posts.length > 0 ? (
          <div className="space-y-6" ref={postsRef}>
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/bullish-alpha/blog/${post.slug}`}
                className="block group/card"
              >
                <div 
                  className="relative overflow-hidden rounded-2xl transition-all duration-300"
                  style={{
                    background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.03) 0%, rgba(251, 191, 36, 0.03) 100%)',
                    border: '1px solid rgba(249, 115, 22, 0.1)',
                  }}
                >
                  {/* Hover Glow Effect */}
                  <div 
                    className="absolute inset-0 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300"
                    style={{
                      background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.05) 0%, rgba(251, 191, 36, 0.05) 100%)'
                    }}
                  ></div>
                  
                  <div className="relative p-6">
                    {/* Title */}
                    <h3 
                      className="text-2xl font-bold text-white group-hover/card:text-orange-400 transition-colors mb-3 line-clamp-2"
                    >
                      {post.title}
                    </h3>
                    
                    {/* Content Preview */}
                    {post.content && (
                      <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                        {truncateText(post.content.replace(/[#*`]/g, ''), 150)}
                      </p>
                    )}
                    
                    {/* Metadata Row */}
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      {/* Author & Date */}
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-lg"
                            style={{
                              background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)'
                            }}
                          >
                            {post.author?.[0]?.toUpperCase()}
                          </div>
                          <span className="font-medium">{post.author}</span>
                        </div>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(post.created_at).toLocaleDateString()}
                        </div>
                        {post.category && (
                          <>
                            <span>•</span>
                            <span 
                              className="px-3 py-1 rounded-full text-xs font-semibold"
                              style={{
                                background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(251, 191, 36, 0.15) 100%)',
                                color: '#f97316',
                                border: '1px solid rgba(249, 115, 22, 0.3)'
                              }}
                            >
                              {post.category}
                            </span>
                          </>
                        )}
                      </div>
                      
                      {/* Engagement Metrics */}
                      <div className="flex items-center gap-4 text-sm">
                        {post.views !== undefined && (
                          <div className="flex items-center gap-1 text-gray-400">
                            <Eye className="w-4 h-4" />
                            <span className="font-medium">{post.views}</span>
                          </div>
                        )}
                        {post.likes !== undefined && (
                          <div className="flex items-center gap-1 text-orange-400">
                            <Heart className="w-4 h-4" />
                            <span className="font-medium">{post.likes}</span>
                          </div>
                        )}
                        {post.comments_count !== undefined && (
                          <div className="flex items-center gap-1 text-amber-400">
                            <MessageCircle className="w-4 h-4" />
                            <span className="font-medium">{post.comments_count}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 relative">
            <div 
              className="rounded-3xl p-12 backdrop-blur-xl"
              style={{
                background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.6) 0%, rgba(0, 0, 0, 0.6) 100%)',
                border: '1px solid rgba(249, 115, 22, 0.2)'
              }}
            >
              <div className="relative inline-block mb-6">
                <Hash className="w-24 h-24 text-gray-700 relative z-10" />
                <div className="absolute inset-0 bg-orange-500/10 blur-2xl rounded-full"></div>
              </div>
              <h3 className="text-3xl font-bold text-gray-400 mb-3">No Posts Found</h3>
              <p className="text-gray-500 text-lg mb-8">
                No posts have been tagged with #{hashtag} yet
              </p>
              <Link
                href="/bullish-alpha/explore"
                className="inline-block px-8 py-4 font-bold rounded-2xl transition-all duration-300 shadow-lg hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)',
                  color: 'white',
                  boxShadow: '0 10px 30px rgba(249, 115, 22, 0.3)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(135deg, #fb923c 0%, #fbbf24 100%)';
                  e.currentTarget.style.boxShadow = '0 15px 40px rgba(249, 115, 22, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)';
                  e.currentTarget.style.boxShadow = '0 10px 30px rgba(249, 115, 22, 0.3)';
                }}
              >
                Explore Other Hashtags
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
