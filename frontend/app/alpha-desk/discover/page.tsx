'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import { User, BadgeCheck, Crown, TrendingUp, Users, Sparkles } from 'lucide-react';
import NewsEpicModal from '@/app/news/components/NewsEpicModal';

interface Creator {
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  role: string;
  followers_count: number;
  following_count: number;
  posts_count: number;
  is_premium?: boolean;
  total_tips_received?: number;
}

export default function DiscoverCreators() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || '';
  
  const [premiumCreators, setPremiumCreators] = useState<Creator[]>([]);
  const [freeCreators, setFreeCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [followedUsers, setFollowedUsers] = useState<Set<string>>(new Set());
  
  // EPIC Modal state
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message: string;
    details?: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
  });

  useEffect(() => {
    loadCreators();
    loadCurrentUser();
    loadFollowingList();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/auth/me`,
        { withCredentials: true }
      );

      setCurrentUser(response.data);
    } catch (error) {
      // Silently fail if not authenticated
    }
  };

  const loadFollowingList = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/profiles/me/following`,
        { withCredentials: true }
      );
      
      const followingUsernames = (response.data.following || []).map((u: any) => u.username);
      setFollowedUsers(new Set(followingUsernames));
    } catch (error) {
      // Silently fail if not authenticated
    }
  };

  const loadCreators = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/profiles/discover/creators`,
        { withCredentials: true }
      );

      const creators = response.data.creators || [];
      
      // Separate premium and free creators
      const premium = creators.filter((c: Creator) => c.is_premium);
      const free = creators.filter((c: Creator) => !c.is_premium);
      
      setPremiumCreators(premium);
      setFreeCreators(free);
    } catch (error) {
      console.error('Error loading creators:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (username: string) => {
    const isCurrentlyFollowing = followedUsers.has(username);
    
    try {
      if (isCurrentlyFollowing) {
        await axios.delete(
          `${API_URL}/api/inews/profiles/${username}/follow`,
          { withCredentials: true }
        );
        setFollowedUsers(prev => {
          const next = new Set(prev);
          next.delete(username);
          return next;
        });
      } else {
        await axios.post(
          `${API_URL}/api/inews/profiles/${username}/follow`,
          {},
          { withCredentials: true }
        );
        setFollowedUsers(prev => new Set(prev).add(username));
      }

      // Reload to update follow counts
      loadCreators();
    } catch (error: any) {
      setModalState({
        isOpen: true,
        type: 'error',
        title: isCurrentlyFollowing ? '❌ Unfollow Failed' : '❌ Follow Failed',
        message: error.response?.data?.detail || `Failed to ${isCurrentlyFollowing ? 'unfollow' : 'follow'} creator`,
        details: 'Please try again or check your connection'
      });
    }
  };

  const CreatorCard = ({ creator, isPremium }: { creator: Creator; isPremium: boolean }) => (
    <div
      style={{
        background: isPremium 
          ? 'linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(101, 163, 13, 0.1))'
          : 'linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))',
        border: `1px solid ${isPremium ? 'rgba(132, 204, 22, 0.4)' : 'rgba(132, 204, 22, 0.2)'}`,
        borderRadius: '16px',
        padding: '20px',
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'hidden'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.6)';
        e.currentTarget.style.boxShadow = '0 8px 32px rgba(132, 204, 22, 0.2)';
        e.currentTarget.style.transform = 'translateY(-4px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = isPremium ? 'rgba(132, 204, 22, 0.4)' : 'rgba(132, 204, 22, 0.2)';
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Premium Badge */}
      {isPremium && (
        <div
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'linear-gradient(135deg, #FFD700, #65a30d)',
            padding: '6px 12px',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '11px',
            fontWeight: '700',
            color: '#000',
            boxShadow: '0 4px 12px rgba(132, 204, 22, 0.4)'
          }}
        >
          <Crown style={{ width: '12px', height: '12px' }} />
          PREMIUM
        </div>
      )}

      {/* Avatar */}
      <Link
        href={`/alpha-desk/profile/${creator.username}`}
        style={{ textDecoration: 'none' }}
      >
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <div
            style={{
              width: '80px',
              height: '80px',
              margin: '0 auto 12px',
              borderRadius: '50%',
              background: creator.avatar_url
                ? `url(${creator.avatar_url})`
                : 'linear-gradient(135deg, #FFD700, #65a30d)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              border: `3px solid ${isPremium ? '#FFD700' : 'rgba(132, 204, 22, 0.3)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              fontWeight: '700',
              color: '#000',
              boxShadow: isPremium ? '0 0 20px rgba(132, 204, 22, 0.4)' : 'none'
            }}
          >
            {!creator.avatar_url && (creator.display_name?.charAt(0) || creator.username?.charAt(0) || 'U').toUpperCase()}
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '4px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#fff', margin: 0 }}>
              {creator.display_name || creator.username}
            </h3>
            {creator.role === 'admin' && (
              <BadgeCheck style={{ width: '18px', height: '18px', color: '#FFD700' }} />
            )}
          </div>
          
          <p style={{ fontSize: '14px', color: '#FFD700', margin: '0 0 8px' }}>
            @{creator.username}
          </p>
          
          {creator.bio && (
            <p
              style={{
                fontSize: '13px',
                color: '#999',
                margin: '0 0 16px',
                lineHeight: '1.4',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical'
              }}
            >
              {creator.bio}
            </p>
          )}
        </div>
      </Link>

      {/* Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '12px',
          marginBottom: '16px',
          padding: '12px',
          background: 'rgba(0, 0, 0, 0.2)',
          borderRadius: '12px',
          border: '1px solid rgba(132, 204, 22, 0.1)'
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#FFD700' }}>
            {creator.posts_count || 0}
          </div>
          <div style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase', marginTop: '2px' }}>
            Posts
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#FFD700' }}>
            {creator.followers_count || 0}
          </div>
          <div style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase', marginTop: '2px' }}>
            Followers
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#FFD700' }}>
            {creator.total_tips_received || 0}
          </div>
          <div style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase', marginTop: '2px' }}>
            Tips
          </div>
        </div>
      </div>

      {/* Follow Button */}
      <button
        onClick={() => handleFollow(creator.username)}
        disabled={currentUser?.username === creator.username}
        style={{
          width: '100%',
          padding: '12px',
          background: currentUser?.username === creator.username
            ? 'rgba(212, 175, 100, 0.1)'
            : followedUsers.has(creator.username)
              ? 'rgba(212, 175, 100, 0.2)'
              : 'linear-gradient(135deg, #D4AF63, #B8965A)',
          border: followedUsers.has(creator.username) ? '1px solid #D4AF63' : 'none',
          borderRadius: '12px',
          color: currentUser?.username === creator.username ? '#666' : followedUsers.has(creator.username) ? '#D4AF63' : '#000',
          fontSize: '14px',
          fontWeight: '700',
          cursor: currentUser?.username === creator.username ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s ease',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}
        onMouseEnter={(e) => {
          if (currentUser?.username !== creator.username) {
            e.currentTarget.style.transform = 'scale(1.02)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(212, 175, 100, 0.4)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        {currentUser?.username === creator.username ? 'You' : followedUsers.has(creator.username) ? 'Unfollow' : 'Follow'}
      </button>
    </div>
  );

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a, #1a1a1a)', padding: '80px 16px 40px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <div
            style={{
              width: '60px',
              height: '60px',
              margin: '0 auto',
              border: '4px solid rgba(132, 204, 22, 0.2)',
              borderTop: '4px solid #FFD700',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}
          />
          <p style={{ marginTop: '24px', color: '#FFD700', fontSize: '16px' }}>
            Loading creators...
          </p>
          <style jsx>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0a, #1a1a1a)', padding: '80px 16px 40px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '48px', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1), rgba(101, 163, 13, 0.05))',
              borderRadius: '30px',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              marginBottom: '24px'
            }}
          >
            <Sparkles style={{ width: '24px', height: '24px', color: '#FFD700' }} />
            <h1
              style={{
                fontSize: '32px',
                fontWeight: '900',
                background: 'linear-gradient(135deg, #FFD700, #65a30d)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                margin: 0
              }}
            >
              DISCOVER CREATORS
            </h1>
          </div>
          <p style={{ fontSize: '16px', color: '#999', maxWidth: '600px', margin: '0 auto' }}>
            Explore premium creators and rising stars in the iNEWS community
          </p>
        </div>

        {/* Premium Creators Section */}
        {premiumCreators.length > 0 && (
          <div style={{ marginBottom: '64px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '24px',
                padding: '16px 20px',
                background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(101, 163, 13, 0.1))',
                borderRadius: '16px',
                border: '1px solid rgba(132, 204, 22, 0.3)'
              }}
            >
              <Crown style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#fff', margin: 0 }}>
                PREMIUM CREATORS
              </h2>
              <div
                style={{
                  marginLeft: 'auto',
                  padding: '6px 16px',
                  background: 'linear-gradient(135deg, #FFD700, #65a30d)',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#000'
                }}
              >
                {premiumCreators.length}
              </div>
            </div>
            
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '20px'
              }}
            >
              {premiumCreators.map((creator) => (
                <CreatorCard key={creator.username} creator={creator} isPremium={true} />
              ))}
            </div>
          </div>
        )}

        {/* Free Creators Section */}
        {freeCreators.length > 0 && (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '24px',
                padding: '16px 20px',
                background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))',
                borderRadius: '16px',
                border: '1px solid rgba(132, 204, 22, 0.2)'
              }}
            >
              <Users style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#fff', margin: 0 }}>
                COMMUNITY CREATORS
              </h2>
              <div
                style={{
                  marginLeft: 'auto',
                  padding: '6px 16px',
                  background: 'rgba(132, 204, 22, 0.2)',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#FFD700'
                }}
              >
                {freeCreators.length}
              </div>
            </div>
            
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '20px'
              }}
            >
              {freeCreators.map((creator) => (
                <CreatorCard key={creator.username} creator={creator} isPremium={false} />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {premiumCreators.length === 0 && freeCreators.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <Users style={{ width: '64px', height: '64px', color: '#333', margin: '0 auto 24px' }} />
            <h3 style={{ fontSize: '24px', fontWeight: '700', color: '#666', marginBottom: '12px' }}>
              No Creators Found
            </h3>
            <p style={{ color: '#999', fontSize: '16px' }}>
              Be the first to join the community!
            </p>
          </div>
        )}
      </div>

      {/* EPIC Modal */}
      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />
    </div>
  );
}
