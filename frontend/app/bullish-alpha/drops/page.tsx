'use client';

import PersonalizedFeed from '../components/PersonalizedFeed';
import Link from 'next/link';
import { Droplets } from 'lucide-react';
import INewsLogo from '@/app/news/components/INewsLogo';

export default function DropsPublicFeed() {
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
            <Droplets style={{ color: '#FFD700', width: '32px', height: '32px' }} />
            <h1 style={{ fontSize: '32px', fontWeight: '900', color: 'white', margin: 0 }}>
              DROPS
            </h1>
          </div>
          <p style={{ fontSize: '14px', color: '#999', fontWeight: '600', margin: 0 }}>
            🎁 Curated premium content from admins and subscribers
          </p>
          
          {/* Sign In CTA */}
          <div style={{
            marginTop: '15px',
            padding: '12px 16px',
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1), rgba(220, 38, 38, 0.1))',
            border: '1px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '15px',
            flexWrap: 'wrap'
          }}>
            <span style={{ fontSize: '13px', color: '#ccc', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
              Want to create content and earn? Join <INewsLogo size="small" /> today!
            </span>
            <Link href="/bullish-alpha/auth/login" style={{
              padding: '8px 20px',
              background: '#FFD700',
              color: '#000',
              fontWeight: '800',
              fontSize: '13px',
              borderRadius: '6px',
              textDecoration: 'none',
              whiteSpace: 'nowrap'
            }}>
              SIGN IN
            </Link>
          </div>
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
            <span>🌟</span>
            DISCOVER
          </Link>
        </div>
      </div>

      {/* Feed Component with Drops Mode */}
      <PersonalizedFeed mode="drops" />
    </div>
  );
}
