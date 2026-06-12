'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import ProfileAvatar from '@/app/components/iNEWS/ProfileAvatar';

interface User {
  username: string;
  display_name: string;
  avatar_url: string;
  selected_avatar?: number;
  bio: string;
}

interface FollowersModalProps {
  username: string;
  tab: 'followers' | 'following';
  onClose: () => void;
}

export default function FollowersModal({ username, tab, onClose }: FollowersModalProps) {
  const [activeTab, setActiveTab] = useState<'followers' | 'following'>(tab);
  const [followers, setFollowers] = useState<User[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, [activeTab, username]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const endpoint = activeTab === 'followers' ? 'followers' : 'following';
      
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/profiles/${username}/${endpoint}`
      );

      if (activeTab === 'followers') {
        setFollowers(response.data.followers || []);
      } else {
        setFollowing(response.data.following || []);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const users = activeTab === 'followers' ? followers : following;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 9998,
          animation: 'fadeIn 0.2s ease-out'
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '90%',
          maxWidth: '600px',
          maxHeight: '80vh',
          background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.98), rgba(30, 30, 30, 0.98))',
          border: '1px solid rgba(132, 204, 22, 0.3)',
          borderRadius: '16px',
          boxShadow: '0 0 60px rgba(132, 204, 22, 0.3)',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'slideUp 0.3s ease-out'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px',
            borderBottom: '1px solid rgba(132, 204, 22, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: '700',
              color: '#fff',
              letterSpacing: '0.5px'
            }}
          >
            @{username}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFD700',
              fontSize: '24px',
              cursor: 'pointer',
              padding: '4px 8px',
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid rgba(132, 204, 22, 0.2)',
            background: 'rgba(0, 0, 0, 0.3)'
          }}
        >
          <button
            onClick={() => setActiveTab('followers')}
            style={{
              flex: 1,
              padding: '16px',
              background: activeTab === 'followers' 
                ? 'linear-gradient(180deg, rgba(132, 204, 22, 0.2), transparent)' 
                : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'followers' 
                ? '2px solid #FFD700' 
                : '2px solid transparent',
              color: activeTab === 'followers' ? '#FFD700' : '#999',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            Followers
          </button>
          <button
            onClick={() => setActiveTab('following')}
            style={{
              flex: 1,
              padding: '16px',
              background: activeTab === 'following' 
                ? 'linear-gradient(180deg, rgba(132, 204, 22, 0.2), transparent)' 
                : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'following' 
                ? '2px solid #FFD700' 
                : '2px solid transparent',
              color: activeTab === 'following' ? '#FFD700' : '#999',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            Following
          </button>
        </div>

        {/* User List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px'
          }}
        >
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#FFD700' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  margin: '0 auto',
                  border: '3px solid rgba(132, 204, 22, 0.2)',
                  borderTop: '3px solid #FFD700',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}
              />
              <p style={{ marginTop: '16px', fontSize: '14px' }}>Loading...</p>
            </div>
          ) : users.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <p style={{ fontSize: '14px' }}>
                No {activeTab} yet
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {users.map((user) => (
                <Link
                  key={user.username}
                  href={`/bullish-alpha/profile/${user.username}`}
                  onClick={onClose}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    background: 'rgba(132, 204, 22, 0.05)',
                    border: '1px solid rgba(132, 204, 22, 0.2)',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                    e.currentTarget.style.boxShadow = '0 0 20px rgba(132, 204, 22, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.05)';
                    e.currentTarget.style.transform = 'translateX(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {/* Avatar */}
                  <ProfileAvatar
                    username={user.username}
                    displayName={user.display_name}
                    avatarUrl={user.avatar_url}
                    selectedAvatar={user.selected_avatar}
                    size={48}
                    isClickable={false}
                  />

                  {/* User Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '16px',
                        fontWeight: '600',
                        color: '#fff',
                        marginBottom: '2px'
                      }}
                    >
                      {user.display_name}
                    </div>
                    <div
                      style={{
                        fontSize: '14px',
                        color: '#FFD700',
                        marginBottom: user.bio ? '4px' : 0
                      }}
                    >
                      @{user.username}
                    </div>
                    {user.bio && (
                      <div
                        style={{
                          fontSize: '13px',
                          color: '#999',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {user.bio}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Animations */}
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translate(-50%, -40%);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%);
          }
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
