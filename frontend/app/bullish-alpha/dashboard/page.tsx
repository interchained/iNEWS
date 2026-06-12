'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import PersonalizedFeed from '../components/PersonalizedFeed';
import Link from 'next/link';
import { Newspaper } from 'lucide-react';

export default function CreatorDashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      router.push('/news/auth/login');
      return;
    }
  }, [user, router, authLoading]);

  if (authLoading || !user) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#FFD700', fontSize: '18px' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
      paddingBottom: '100px'
    }}>
      {/* Header */}
      <div style={{
        background: '#000',
        borderBottom: '2px solid #222',
        padding: '20px 0',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(10px)'
      }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
            <Newspaper style={{ color: '#FFD700', width: '32px', height: '32px' }} />
            <h1 style={{ fontSize: '32px', fontWeight: '900', color: 'white', margin: 0 }}>
              THE FEED
            </h1>
          </div>
          <p style={{ fontSize: '14px', color: '#999', fontWeight: '600', margin: 0 }}>
            📰 Your personalized news feed from creators you follow
          </p>
        </div>
      </div>

      {/* Explore & Discover Navigation */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '20px 20px 0'
      }}>
        <div style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '16px'
        }}>
          <Link 
            href="/bullish-alpha/explore"
            style={{
              flex: 1,
              padding: '10px 12px',
              background: 'transparent',
              color: '#10b981',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: '12px',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
            }}
          >
            <span>🔍</span>
            EXPLORE
          </Link>
          
          <Link 
            href="/bullish-alpha/discover"
            style={{
              flex: 1,
              padding: '10px 12px',
              background: 'transparent',
              color: '#10b981',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: '12px',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
            }}
          >
            <span>✨</span>
            DISCOVER
          </Link>

          <Link 
            href="/bullish-alpha/advertise/create"
            style={{
              flex: 1,
              padding: '10px 12px',
              background: 'transparent',
              color: '#FFD700',
              border: '1px solid rgba(132, 204, 22, 0.2)',
              borderRadius: '12px',
              fontSize: '11px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
              e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.2)';
            }}
          >
            <span>💰</span>
            ADVERTISE
          </Link>
        </div>
      </div>

      {/* Feed Component with Feed Mode */}
      <PersonalizedFeed mode="feed" />
    </div>
  );
}
