'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useNewsWebSocket } from '../news/useNewsWebSocket';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface NewsPost {
  id: string;
  title: string;
  content: string;
  category: string;
  author: string;
  slug: string;
  created_at: string;
}

interface TickerData {
  vwap: number;
  change_24h?: number;
}

export default function INewsWidget() {
  const websocketData = useNewsWebSocket();
  const { btc_usdt, eth_usdt, itc_usdt, connected } = websocketData;
  
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [displayedPosts, setDisplayedPosts] = useState<NewsPost[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch published blog posts
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const apiUrl = getApiUrl();
        const response = await fetch(`${apiUrl}/api/inews/blog/posts?limit=50`);
        const data = await response.json();
        
        if (data.success && data.posts.length > 0) {
          setPosts(data.posts);
          
          // Random start position
          const randomStart = Math.floor(Math.random() * data.posts.length);
          setCurrentIndex(randomStart);
          
          // Get initial 3 posts
          const initialPosts = [];
          const displayCount = Math.min(3, data.posts.length);
          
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

  // Rotate posts every 8 seconds
  useEffect(() => {
    if (posts.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 3) % posts.length;
        
        const nextPosts = [];
        const displayCount = Math.min(3, posts.length);
        
        for (let i = 0; i < displayCount; i++) {
          const postIndex = (nextIndex + i) % posts.length;
          nextPosts.push(posts[postIndex]);
        }
        
        setDisplayedPosts(nextPosts);
        return nextIndex;
      });
    }, 8000); // 8 seconds rotation

    return () => clearInterval(interval);
  }, [posts]);

  // Truncate text helper
  const truncateText = (text: string, maxLength: number = 100): string => {
    if (!text) return '';
    const stripped = text.replace(/<[^>]*>/g, '');
    if (stripped.length <= maxLength) return stripped;
    return stripped.substring(0, maxLength).trim() + '...';
  };

  // Category colors
  const getCategoryColor = (category: string): string => {
    const colors: { [key: string]: string } = {
      'Breaking': '#dc2626',
      'DeFi': '#84cc16',
      'Analysis': '#84cc16',
      'Market': '#3b82f6',
      'Bitcoin': '#f59e0b',
      'News': '#fef08a',
      'Opinion': '#a855f7',
      'Technology': '#06b6d4',
      'Regulation': '#f59e0b',
    };
    return colors[category] || '#84cc16';
  };

  // Format price helper
  const formatPrice = (price: number | undefined): string => {
    if (!price) return '---';
    if (price < 1) return `$${price.toFixed(6)}`;
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Format change helper
  const formatChange = (change: number | undefined): string => {
    if (change === undefined || change === null) return '0.00%';
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}%`;
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 27, 75, 0.95) 100%)',
      backdropFilter: 'blur(20px)',
      border: '2px solid rgba(168, 85, 247, 0.3)',
      borderRadius: '16px',
      overflow: 'hidden',
      boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3), 0 0 20px rgba(168, 85, 247, 0.15)',
    }}>
      {/* Market Ticker Bar */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(15, 23, 42, 0.8) 100%)',
        borderBottom: '1px solid rgba(168, 85, 247, 0.2)',
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        {/* BTC */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600' }}>BTC</span>
          <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '700' }}>
            {formatPrice((btc_usdt as TickerData)?.vwap)}
          </span>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            color: ((btc_usdt as TickerData)?.change_24h || 0) >= 0 ? '#10b981' : '#f87171',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            {((btc_usdt as TickerData)?.change_24h || 0) >= 0 ? (
              <TrendingUp style={{ width: '14px', height: '14px' }} />
            ) : (
              <TrendingDown style={{ width: '14px', height: '14px' }} />
            )}
            {formatChange((btc_usdt as TickerData)?.change_24h)}
          </div>
        </div>

        {/* ETH */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600' }}>ETH</span>
          <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '700' }}>
            {formatPrice((eth_usdt as TickerData)?.vwap)}
          </span>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            color: ((eth_usdt as TickerData)?.change_24h || 0) >= 0 ? '#10b981' : '#f87171',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            {((eth_usdt as TickerData)?.change_24h || 0) >= 0 ? (
              <TrendingUp style={{ width: '14px', height: '14px' }} />
            ) : (
              <TrendingDown style={{ width: '14px', height: '14px' }} />
            )}
            {formatChange((eth_usdt as TickerData)?.change_24h)}
          </div>
        </div>

        {/* ITC */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600' }}>ITC</span>
          <span style={{ color: '#ffffff', fontSize: '14px', fontWeight: '700' }}>
            {formatPrice((itc_usdt as TickerData)?.vwap)}
          </span>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            color: ((itc_usdt as TickerData)?.change_24h || 0) >= 0 ? '#10b981' : '#f87171',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            {((itc_usdt as TickerData)?.change_24h || 0) >= 0 ? (
              <TrendingUp style={{ width: '14px', height: '14px' }} />
            ) : (
              <TrendingDown style={{ width: '14px', height: '14px' }} />
            )}
            {formatChange((itc_usdt as TickerData)?.change_24h)}
          </div>
        </div>

        {/* Connection Status */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginLeft: 'auto'
        }}>
          <div style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: connected ? '#10b981' : '#64748b',
            boxShadow: connected ? '0 0 8px rgba(16, 185, 129, 0.6)' : 'none',
            animation: connected ? 'pulse 2s ease-in-out infinite' : 'none'
          }} />
          <span style={{
            color: '#64748b',
            fontSize: '11px',
            fontWeight: '500'
          }}>
            {connected ? 'LIVE' : 'CONNECTING'}
          </span>
        </div>
      </div>

      {/* News Feed Header */}
      <div style={{
        background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '2px solid rgba(168, 85, 247, 0.3)'
      }}>
        <div style={{
          fontSize: '13px',
          fontWeight: '900',
          letterSpacing: '1.5px',
          color: 'white'
        }}>
          LIVE FEED
        </div>
        <div style={{
          fontSize: '10px',
          fontWeight: '700',
          color: 'white',
          background: 'rgba(0,0,0,0.2)',
          padding: '3px 8px',
          borderRadius: '4px',
          letterSpacing: '1px'
        }}>
          ROTATING
        </div>
      </div>

      {/* News Stories */}
      <div style={{ padding: '0' }}>
        {loading ? (
          <div style={{ padding: '20px', color: '#64748b', fontSize: '13px', textAlign: 'center' }}>
            Loading latest news...
          </div>
        ) : displayedPosts.length === 0 ? (
          <div style={{ padding: '20px', color: '#64748b', fontSize: '13px', textAlign: 'center' }}>
            No news available
          </div>
        ) : (
          displayedPosts.map((post, index) => (
            <Link
              key={`${post.id}-${index}`}
              href={`/news/blog/view/${post.id}`}
              style={{
                display: 'block',
                padding: '16px 20px',
                borderBottom: index < displayedPosts.length - 1 ? '1px solid rgba(148, 163, 184, 0.1)' : 'none',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(168, 85, 247, 0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              {/* Category Tag */}
              <div style={{
                display: 'inline-block',
                background: getCategoryColor(post.category),
                color: post.category === 'News' ? '#000000' : '#ffffff',
                padding: '3px 8px',
                fontSize: '10px',
                fontWeight: '800',
                letterSpacing: '0.5px',
                marginBottom: '8px',
                textTransform: 'uppercase'
              }}>
                {post.category}
              </div>

              {/* Headline */}
              <div style={{
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '700',
                marginBottom: '6px',
                lineHeight: '1.4'
              }}>
                {post.title}
              </div>

              {/* Preview */}
              <div style={{
                color: '#94a3b8',
                fontSize: '12px',
                lineHeight: '1.5'
              }}>
                {truncateText(post.content, 120)}
              </div>
            </Link>
          ))
        )}
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}
