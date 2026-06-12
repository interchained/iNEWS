'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Hash, Users, FileText, MessageSquare, Folder, Sparkles, Zap, TrendingUp, Eye, Heart, MessageCircle, Calendar } from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';
import gsap from 'gsap';
import { getApiUrl } from '@/lib/api';

const API_BASE = getApiUrl();

type SearchType = 'all' | 'posts' | 'users' | 'hashtags' | 'threads' | 'comments' | 'categories';

export default function ExplorePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchType>('all');
  const [results, setResults] = useState<any>({});
  const [total, setTotal] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);

  const performSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setHasSearched(true);
    
    try {
      const response = await axios.get(`${API_BASE}/api/inews/search`, {
        params: {
          q: searchQuery,
          type: searchType,
          limit: 50
        }
      });

      if (response.data.success) {
        setResults(response.data.results);
        setTotal(response.data.total);
        
        setTimeout(() => {
          if (resultsRef.current) {
            gsap.fromTo(
              resultsRef.current.children,
              { opacity: 0, y: 30 },
              { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out' }
            );
          }
        }, 100);
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      performSearch();
    }
  };

  useEffect(() => {
    if (searchBarRef.current) {
      gsap.fromTo(
        searchBarRef.current,
        { opacity: 0, scale: 0.95, y: -20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: 'power3.out' }
      );
    }
  }, []);

  const tabs = [
    { id: 'all', label: 'All', icon: Sparkles },
    { id: 'posts', label: 'Posts', icon: FileText },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'hashtags', label: 'Hashtags', icon: Hash },
    { id: 'threads', label: 'Threads', icon: MessageSquare },
    { id: 'comments', label: 'Comments', icon: Zap },
    { id: 'categories', label: 'Categories', icon: Folder }
  ];

  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  };

  return (
    <div 
      className="min-h-screen relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #000000 100%)'
      }}
    >
      {/* Animated Background Orbs - Pink Theme */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute top-20 left-20 w-96 h-96 rounded-full blur-[120px] animate-pulse"
          style={{ background: 'rgba(236, 72, 153, 0.15)' }}
        ></div>
        <div 
          className="absolute bottom-20 right-20 w-96 h-96 rounded-full blur-[120px] animate-pulse"
          style={{ background: 'rgba(168, 85, 247, 0.15)', animationDelay: '1s' }}
        ></div>
        <div 
          className="absolute top-1/2 left-1/2 w-96 h-96 rounded-full blur-[120px] animate-pulse"
          style={{ background: 'rgba(217, 70, 239, 0.15)', animationDelay: '2s' }}
        ></div>
      </div>

      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-700 ${hasSearched ? 'py-8' : 'py-20 md:py-32'}`}>
        
        {/* Hero Header */}
        <div className={`text-center transition-all duration-700 ${hasSearched ? 'mb-6' : 'mb-16'}`} ref={searchBarRef}>
          {!hasSearched && (
            <div className="mb-12 space-y-4">
              <div className="flex items-center justify-center gap-4 mb-6">
                <div className="relative">
                  <Search className="w-16 h-16 text-pink-400 relative z-10" />
                  <div 
                    className="absolute inset-0 rounded-full blur-2xl"
                    style={{ background: 'rgba(236, 72, 153, 0.4)' }}
                  ></div>
                </div>
                <h1 
                  className="text-6xl md:text-7xl font-black"
                  style={{
                    background: 'linear-gradient(135deg, #ec4899 0%, #d946ef 50%, #a855f7 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  iNEWS
                </h1>
              </div>
              <p className="text-xl md:text-2xl text-gray-400 font-light max-w-2xl mx-auto">
                Discover the future of decentralized intelligence
              </p>
            </div>
          )}

          {/* Premium Search Bar - Pink Theme */}
          <div className="relative max-w-4xl mx-auto group">
            <div 
              className="absolute -inset-1 rounded-3xl blur-lg opacity-20 group-hover:opacity-40 transition-opacity duration-500"
              style={{ background: 'linear-gradient(90deg, #ec4899 0%, #d946ef 50%, #a855f7 100%)' }}
            ></div>
            
            <div 
              className="relative rounded-3xl p-2 shadow-2xl"
              style={{
                background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(0, 0, 0, 0.95) 100%)',
                border: '1px solid rgba(236, 72, 153, 0.3)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 20px 60px rgba(236, 72, 153, 0.2)'
              }}
            >
              <div className="flex items-center gap-3">
                <div className="pl-6 flex items-center pointer-events-none">
                  <Search className="h-7 w-7 text-pink-400" style={{ opacity: 0.7 }} />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Search the decentralized web..."
                  className="flex-1 py-5 bg-transparent placeholder-gray-500 focus:outline-none text-lg md:text-xl font-light"
                  style={{ color: '#000000', WebkitTextFillColor: '#000000', caretColor: '#000000' }}
                />
                <button
                  onClick={performSearch}
                  disabled={!searchQuery.trim() || loading}
                  className="group/btn relative px-8 py-4 text-white font-bold rounded-2xl transition-all duration-300 hover:scale-105 disabled:hover:scale-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, #ec4899 0%, #d946ef 100%)',
                    boxShadow: '0 10px 30px rgba(236, 72, 153, 0.3)'
                  }}
                  onMouseEnter={(e) => !e.currentTarget.disabled && (e.currentTarget.style.boxShadow = '0 15px 40px rgba(236, 72, 153, 0.5)')}
                  onMouseLeave={(e) => !e.currentTarget.disabled && (e.currentTarget.style.boxShadow = '0 10px 30px rgba(236, 72, 153, 0.3)')}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Searching
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Search
                      <Sparkles className="w-5 h-5 group-hover/btn:rotate-12 transition-transform" />
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        {hasSearched && (
          <div className="flex flex-wrap gap-3 mb-8 justify-center">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const count = total[tab.id] || 0;
              const isActive = searchType === tab.id;
              
              const getTabColors = () => {
                if (tab.id === 'all') return { bg: '#ec4899', border: '#d946ef' };
                if (tab.id === 'posts') return { bg: '#ec4899', border: '#f472b6' };
                if (tab.id === 'users') return { bg: '#d946ef', border: '#a855f7' };
                if (tab.id === 'hashtags') return { bg: '#f43f5e', border: '#ec4899' };
                if (tab.id === 'threads') return { bg: '#a855f7', border: '#6366f1' };
                if (tab.id === 'comments') return { bg: '#ec4899', border: '#8b5cf6' };
                return { bg: '#d946ef', border: '#ec4899' };
              };
              
              const colors = getTabColors();
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setSearchType(tab.id as SearchType)}
                  className="relative flex items-center gap-2 px-5 py-3 rounded-2xl font-semibold transition-all duration-300"
                  style={isActive ? {
                    background: `linear-gradient(135deg, ${colors.bg} 0%, ${colors.border} 100%)`,
                    color: '#ffffff',
                    boxShadow: `0 10px 25px ${colors.bg}40`,
                    border: 'none'
                  } : {
                    background: 'rgba(17, 24, 39, 0.5)',
                    color: '#9ca3af',
                    border: '1px solid rgba(75, 85, 99, 0.5)',
                    backdropFilter: 'blur(4px)'
                  }}
                  onMouseEnter={(e) => !isActive && (e.currentTarget.style.borderColor = 'rgba(156, 163, 175, 0.5)', e.currentTarget.style.color = '#ffffff')}
                  onMouseLeave={(e) => !isActive && (e.currentTarget.style.borderColor = 'rgba(75, 85, 99, 0.5)', e.currentTarget.style.color = '#9ca3af')}
                >
                  {isActive && (
                    <div 
                      className="absolute -inset-0.5 rounded-2xl blur opacity-50"
                      style={{ background: `linear-gradient(135deg, ${colors.bg} 0%, ${colors.border} 100%)` }}
                    ></div>
                  )}
                  <Icon className="w-5 h-5 relative z-10" />
                  <span className="relative z-10">{tab.label}</span>
                  {count > 0 && (
                    <span 
                      className="relative z-10 px-2.5 py-0.5 rounded-full text-xs font-bold"
                      style={isActive ? {
                        background: 'rgba(255, 255, 255, 0.2)',
                        color: '#ffffff'
                      } : {
                        background: '#1f2937',
                        color: '#d1d5db'
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Results */}
        <div className="space-y-8" ref={resultsRef}>
          
          {/* Posts - ELITE Card Style */}
          {(searchType === 'all' || searchType === 'posts') && results.posts?.length > 0 && (
            <div className="relative group/section">
              <div 
                className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.3) 0%, rgba(217, 70, 239, 0.3) 100%)' }}
              ></div>
              <div 
                className="relative rounded-3xl p-8 shadow-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(0, 0, 0, 0.9) 100%)',
                  border: '2px solid rgba(236, 72, 153, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 25px 70px rgba(236, 72, 153, 0.2)'
                }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div 
                    className="p-3 rounded-2xl shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #ec4899 0%, #d946ef 100%)',
                      boxShadow: '0 10px 30px rgba(236, 72, 153, 0.4)'
                    }}
                  >
                    <FileText className="w-7 h-7 text-white" />
                  </div>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #ec4899 0%, #d946ef 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    Posts
                  </h2>
                  <div 
                    className="px-4 py-1.5 rounded-full text-sm font-bold"
                    style={{
                      background: 'rgba(236, 72, 153, 0.2)',
                      color: '#ec4899',
                      border: '1px solid rgba(236, 72, 153, 0.3)'
                    }}
                  >
                    {total.posts || 0}
                  </div>
                </div>
                <div className="space-y-5">
                  {results.posts.map((post: any) => (
                    <Link
                      key={post.id}
                      href={`/bullish-alpha/blog/${post.slug}`}
                      className="block group/card"
                    >
                      <div 
                        className="relative overflow-hidden rounded-2xl transition-all duration-300"
                        style={{
                          background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.08) 0%, rgba(168, 85, 247, 0.08) 100%)',
                          border: '1px solid rgba(236, 72, 153, 0.3)',
                          boxShadow: '0 8px 24px rgba(236, 72, 153, 0.1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(236, 72, 153, 0.5)';
                          e.currentTarget.style.boxShadow = '0 12px 32px rgba(236, 72, 153, 0.2)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(236, 72, 153, 0.3)';
                          e.currentTarget.style.boxShadow = '0 8px 24px rgba(236, 72, 153, 0.1)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <div className="relative p-6">
                          {/* Title */}
                          <h3 
                            className="text-2xl font-bold mb-3 line-clamp-2 transition-colors"
                            style={{ color: '#ffffff' }}
                            onMouseEnter={(e) => e.currentTarget.style.color = '#ec4899'}
                            onMouseLeave={(e) => e.currentTarget.style.color = '#ffffff'}
                          >
                            {post.title}
                          </h3>
                          
                          {/* Content Preview */}
                          {post.content && (
                            <p className="mb-4 line-clamp-2" style={{ color: '#9ca3af', fontSize: '0.875rem' }}>
                              {truncateText(post.content.replace(/[#*`]/g, ''), 150)}
                            </p>
                          )}
                          
                          {/* Metadata Row */}
                          <div className="flex items-center justify-between flex-wrap gap-4">
                            {/* Author & Date */}
                            <div className="flex items-center gap-4 text-sm" style={{ color: '#9ca3af' }}>
                              <div className="flex items-center gap-2">
                                <div 
                                  className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-lg"
                                  style={{
                                    background: 'linear-gradient(135deg, #ec4899 0%, #d946ef 100%)',
                                    boxShadow: '0 4px 12px rgba(236, 72, 153, 0.4)'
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
                                      background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.2) 0%, rgba(168, 85, 247, 0.2) 100%)',
                                      color: '#ec4899',
                                      border: '1px solid rgba(236, 72, 153, 0.4)'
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
                                <div className="flex items-center gap-1" style={{ color: '#9ca3af' }}>
                                  <Eye className="w-4 h-4" />
                                  <span className="font-medium">{post.views}</span>
                                </div>
                              )}
                              {post.likes !== undefined && (
                                <div className="flex items-center gap-1" style={{ color: '#ec4899' }}>
                                  <Heart className="w-4 h-4" />
                                  <span className="font-medium">{post.likes}</span>
                                </div>
                              )}
                              {post.comments_count !== undefined && (
                                <div className="flex items-center gap-1" style={{ color: '#d946ef' }}>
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
              </div>
            </div>
          )}

          {/* Users - Premium Style */}
          {(searchType === 'all' || searchType === 'users') && results.users?.length > 0 && (
            <div className="relative group/section">
              <div 
                className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(217, 70, 239, 0.3) 0%, rgba(168, 85, 247, 0.3) 100%)' }}
              ></div>
              <div 
                className="relative rounded-3xl p-8 shadow-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(0, 0, 0, 0.9) 100%)',
                  border: '2px solid rgba(217, 70, 239, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 25px 70px rgba(217, 70, 239, 0.2)'
                }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div 
                    className="p-3 rounded-2xl shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #d946ef 0%, #a855f7 100%)',
                      boxShadow: '0 10px 30px rgba(217, 70, 239, 0.4)'
                    }}
                  >
                    <Users className="w-7 h-7 text-white" />
                  </div>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #d946ef 0%, #a855f7 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    Users
                  </h2>
                  <div 
                    className="px-4 py-1.5 rounded-full text-sm font-bold"
                    style={{
                      background: 'rgba(217, 70, 239, 0.2)',
                      color: '#d946ef',
                      border: '1px solid rgba(217, 70, 239, 0.3)'
                    }}
                  >
                    {total.users || 0}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.users.map((user: any) => (
                    <Link
                      key={user.username}
                      href={`/bullish-alpha/profile/${user.username}`}
                      className="block group/card"
                    >
                      <div 
                        className="relative p-5 rounded-2xl transition-all duration-300 h-full"
                        style={{
                          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(147, 51, 234, 0.08) 100%)',
                          border: '1px solid rgba(168, 85, 247, 0.3)',
                          boxShadow: '0 8px 24px rgba(168, 85, 247, 0.1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(168, 85, 247, 0.5)';
                          e.currentTarget.style.transform = 'translateY(-4px)';
                          e.currentTarget.style.boxShadow = '0 12px 32px rgba(168, 85, 247, 0.2)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(168, 85, 247, 0.3)';
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 8px 24px rgba(168, 85, 247, 0.1)';
                        }}
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="relative">
                            <div 
                              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg"
                              style={{
                                background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                                boxShadow: '0 6px 16px rgba(168, 85, 247, 0.4)'
                              }}
                            >
                              {user.username?.[0]?.toUpperCase()}
                            </div>
                            <div 
                              className="absolute -inset-0.5 rounded-2xl blur opacity-50"
                              style={{ background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)' }}
                            ></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 
                              className="font-bold truncate transition-colors"
                              style={{ color: '#ffffff' }}
                              onMouseEnter={(e) => e.currentTarget.style.color = '#d946ef'}
                              onMouseLeave={(e) => e.currentTarget.style.color = '#ffffff'}
                            >
                              @{user.username}
                            </h3>
                            {user.display_name && (
                              <p className="text-sm truncate" style={{ color: '#9ca3af' }}>{user.display_name}</p>
                            )}
                          </div>
                        </div>
                        {user.bio && (
                          <p className="text-sm line-clamp-3" style={{ color: '#9ca3af' }}>{user.bio}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Hashtags - Premium Pills */}
          {(searchType === 'all' || searchType === 'hashtags') && results.hashtags?.length > 0 && (
            <div className="relative group/section">
              <div 
                className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.3) 0%, rgba(236, 72, 153, 0.3) 100%)' }}
              ></div>
              <div 
                className="relative rounded-3xl p-8 shadow-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(0, 0, 0, 0.9) 100%)',
                  border: '2px solid rgba(244, 63, 94, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 25px 70px rgba(244, 63, 94, 0.2)'
                }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div 
                    className="p-3 rounded-2xl shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
                      boxShadow: '0 10px 30px rgba(244, 63, 94, 0.4)'
                    }}
                  >
                    <Hash className="w-7 h-7 text-white" />
                  </div>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    Hashtags
                  </h2>
                  <div 
                    className="px-4 py-1.5 rounded-full text-sm font-bold"
                    style={{
                      background: 'rgba(244, 63, 94, 0.2)',
                      color: '#f43f5e',
                      border: '1px solid rgba(244, 63, 94, 0.3)'
                    }}
                  >
                    {total.hashtags || 0}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {results.hashtags.map((tag: any) => (
                    <Link
                      key={tag.hashtag}
                      href={`/bullish-alpha/hash/${tag.hashtag}`}
                      className="group/tag relative"
                    >
                      <div 
                        className="absolute -inset-0.5 rounded-2xl blur opacity-0 group-hover/tag:opacity-75 transition-opacity"
                        style={{ background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)' }}
                      ></div>
                      <div 
                        className="relative px-6 py-3 rounded-2xl font-semibold shadow-lg transition-all duration-300"
                        style={{
                          background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.2) 0%, rgba(236, 72, 153, 0.2) 100%)',
                          border: '1px solid rgba(244, 63, 94, 0.4)',
                          color: '#ec4899',
                          boxShadow: '0 6px 16px rgba(244, 63, 94, 0.2)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'scale(1.05)';
                          e.currentTarget.style.boxShadow = '0 8px 20px rgba(244, 63, 94, 0.3)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'scale(1)';
                          e.currentTarget.style.boxShadow = '0 6px 16px rgba(244, 63, 94, 0.2)';
                        }}
                      >
                        #{tag.hashtag}
                        <span style={{ color: 'rgba(244, 63, 94, 0.7)', fontSize: '0.875rem', fontWeight: 'normal', marginLeft: '0.5rem' }}>
                          ({tag.count})
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Threads */}
          {(searchType === 'all' || searchType === 'threads') && results.threads?.length > 0 && (
            <div className="relative group/section">
              <div 
                className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(99, 102, 241, 0.3) 100%)' }}
              ></div>
              <div 
                className="relative rounded-3xl p-8 shadow-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(0, 0, 0, 0.9) 100%)',
                  border: '2px solid rgba(168, 85, 247, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 25px 70px rgba(168, 85, 247, 0.2)'
                }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div 
                    className="p-3 rounded-2xl shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
                      boxShadow: '0 10px 30px rgba(168, 85, 247, 0.4)'
                    }}
                  >
                    <MessageSquare className="w-7 h-7 text-white" />
                  </div>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    Threads
                  </h2>
                  <div 
                    className="px-4 py-1.5 rounded-full text-sm font-bold"
                    style={{
                      background: 'rgba(168, 85, 247, 0.2)',
                      color: '#a855f7',
                      border: '1px solid rgba(168, 85, 247, 0.3)'
                    }}
                  >
                    {total.threads || 0}
                  </div>
                </div>
                <div className="space-y-4">
                  {results.threads.map((thread: any) => (
                    <Link
                      key={thread.slug}
                      href={`/bullish-alpha/t/${thread.slug}`}
                      className="block group/card"
                    >
                      <div 
                        className="relative p-6 rounded-2xl transition-all duration-300"
                        style={{
                          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(99, 102, 241, 0.08) 100%)',
                          border: '1px solid rgba(168, 85, 247, 0.3)',
                          boxShadow: '0 8px 24px rgba(168, 85, 247, 0.1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(168, 85, 247, 0.5)';
                          e.currentTarget.style.boxShadow = '0 12px 32px rgba(168, 85, 247, 0.2)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(168, 85, 247, 0.3)';
                          e.currentTarget.style.boxShadow = '0 8px 24px rgba(168, 85, 247, 0.1)';
                        }}
                      >
                        <h3 
                          className="text-xl font-bold mb-2 transition-colors"
                          style={{ color: '#ffffff' }}
                          onMouseEnter={(e) => e.currentTarget.style.color = '#a855f7'}
                          onMouseLeave={(e) => e.currentTarget.style.color = '#ffffff'}
                        >
                          {thread.name}
                        </h3>
                        {thread.description && (
                          <p className="text-sm line-clamp-2" style={{ color: '#9ca3af' }}>{thread.description}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Comments */}
          {(searchType === 'all' || searchType === 'comments') && results.comments?.length > 0 && (
            <div className="relative group/section">
              <div 
                className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.3) 0%, rgba(139, 92, 246, 0.3) 100%)' }}
              ></div>
              <div 
                className="relative rounded-3xl p-8 shadow-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(0, 0, 0, 0.9) 100%)',
                  border: '2px solid rgba(236, 72, 153, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 25px 70px rgba(236, 72, 153, 0.2)'
                }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div 
                    className="p-3 rounded-2xl shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
                      boxShadow: '0 10px 30px rgba(236, 72, 153, 0.4)'
                    }}
                  >
                    <Zap className="w-7 h-7 text-white" />
                  </div>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    Comments
                  </h2>
                  <div 
                    className="px-4 py-1.5 rounded-full text-sm font-bold"
                    style={{
                      background: 'rgba(236, 72, 153, 0.2)',
                      color: '#ec4899',
                      border: '1px solid rgba(236, 72, 153, 0.3)'
                    }}
                  >
                    {total.comments || 0}
                  </div>
                </div>
                <div className="space-y-5">
                  {results.comments.map((comment: any) => (
                    <Link
                      key={comment.id}
                      href={comment.post_slug ? `/news/blog/${comment.post_slug}#comment-${comment.id}` : '#'}
                      className="block group/card"
                    >
                      <div
                        className="relative p-6 rounded-2xl transition-all duration-300"
                        style={{
                          background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
                          border: '1px solid rgba(236, 72, 153, 0.3)',
                          boxShadow: '0 8px 24px rgba(236, 72, 153, 0.1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(236, 72, 153, 0.5)';
                          e.currentTarget.style.boxShadow = '0 12px 32px rgba(236, 72, 153, 0.2)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.border = '1px solid rgba(236, 72, 153, 0.3)';
                          e.currentTarget.style.boxShadow = '0 8px 24px rgba(236, 72, 153, 0.1)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        {/* Comment Content */}
                        <p 
                          className="text-lg mb-4 line-clamp-3"
                          style={{ color: '#e5e7eb' }}
                        >
                          "{comment.content}"
                        </p>
                        
                        {/* Author & Post Info */}
                        <div className="flex items-center justify-between flex-wrap gap-4">
                          {/* Author with Avatar */}
                          <div className="flex items-center gap-3 text-sm">
                            <div 
                              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-lg"
                              style={{
                                background: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
                                boxShadow: '0 4px 12px rgba(236, 72, 153, 0.4)'
                              }}
                            >
                              {comment.author?.[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium" style={{ color: '#f3f4f6' }}>
                                {comment.author}
                              </div>
                              {comment.post_title && (
                                <div className="flex items-center gap-1.5" style={{ color: '#9ca3af', fontSize: '0.75rem' }}>
                                  <MessageCircle className="w-3 h-3" />
                                  <span>on</span>
                                  <span 
                                    className="font-medium hover:underline"
                                    style={{ color: '#ec4899' }}
                                  >
                                    {truncateText(comment.post_title, 50)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Date */}
                          <div className="flex items-center gap-1 text-sm" style={{ color: '#9ca3af' }}>
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(comment.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Categories */}
          {(searchType === 'all' || searchType === 'categories') && results.categories?.length > 0 && (
            <div className="relative group/section">
              <div 
                className="absolute -inset-0.5 rounded-3xl blur opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(217, 70, 239, 0.3) 0%, rgba(236, 72, 153, 0.3) 100%)' }}
              ></div>
              <div 
                className="relative rounded-3xl p-8 shadow-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.9) 0%, rgba(0, 0, 0, 0.9) 100%)',
                  border: '2px solid rgba(217, 70, 239, 0.3)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 25px 70px rgba(217, 70, 239, 0.2)'
                }}
              >
                <div className="flex items-center gap-3 mb-6">
                  <div 
                    className="p-3 rounded-2xl shadow-lg"
                    style={{
                      background: 'linear-gradient(135deg, #d946ef 0%, #ec4899 100%)',
                      boxShadow: '0 10px 30px rgba(217, 70, 239, 0.4)'
                    }}
                  >
                    <Folder className="w-7 h-7 text-white" />
                  </div>
                  <h2 
                    className="text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #d946ef 0%, #ec4899 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    Categories
                  </h2>
                  <div 
                    className="px-4 py-1.5 rounded-full text-sm font-bold"
                    style={{
                      background: 'rgba(217, 70, 239, 0.2)',
                      color: '#d946ef',
                      border: '1px solid rgba(217, 70, 239, 0.3)'
                    }}
                  >
                    {total.categories || 0}
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {results.categories.map((cat: any) => (
                    <button
                      key={cat.category}
                      onClick={() => {
                        setSearchQuery(cat.category);
                        setSearchType('posts');
                        performSearch();
                      }}
                      className="relative p-6 rounded-2xl text-center transition-all duration-300"
                      style={{
                        background: 'linear-gradient(135deg, rgba(217, 70, 239, 0.15) 0%, rgba(236, 72, 153, 0.15) 100%)',
                        border: '1px solid rgba(217, 70, 239, 0.4)',
                        boxShadow: '0 6px 16px rgba(217, 70, 239, 0.1)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.boxShadow = '0 8px 20px rgba(217, 70, 239, 0.2)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 6px 16px rgba(217, 70, 239, 0.1)';
                      }}
                    >
                      <Folder className="w-8 h-8 mx-auto mb-3" style={{ color: '#d946ef' }} />
                      <div className="font-bold text-lg" style={{ color: '#ffffff' }}>{cat.category}</div>
                      <div className="text-sm mt-1" style={{ color: 'rgba(217, 70, 239, 0.7)' }}>{cat.count} posts</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* No Results */}
          {loading === false && hasSearched && Object.values(total).every((v) => v === 0) && (
            <div className="text-center py-24">
              <div className="relative inline-block mb-6">
                <Search className="w-24 h-24 text-gray-700 relative z-10" />
                <div className="absolute inset-0 bg-gray-700/20 blur-2xl rounded-full"></div>
              </div>
              <h3 className="text-3xl font-bold mb-3" style={{ color: '#9ca3af' }}>No Results Found</h3>
              <p className="text-lg" style={{ color: '#6b7280' }}>
                Try searching with different keywords or explore trending topics
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
