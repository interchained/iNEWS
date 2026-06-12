'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import NewsEpicModal from './NewsEpicModal';

interface FollowButtonProps {
  targetUsername: string;
  onFollowChange?: () => void;
}

export default function FollowButton({ targetUsername, onFollowChange }: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  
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

  // Check follow status on mount
  useEffect(() => {
    checkFollowStatus();
  }, [targetUsername]);

  const checkFollowStatus = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/profiles/${targetUsername}/is-following`,
        {
          withCredentials: true
        }
      );

      setIsFollowing(response.data.is_following);
    } catch (error) {
      // Silently fail if not authenticated
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    try {
      setProcessing(true);
      
      const endpoint = isFollowing ? 'unfollow' : 'follow';
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/profiles/${targetUsername}/${endpoint}`,
        {},
        {
          withCredentials: true
        }
      );

      setIsFollowing(!isFollowing);
      
      // Notify parent component to refresh follower counts
      if (onFollowChange) {
        onFollowChange();
      }
    } catch (error: any) {
      console.error('Error toggling follow:', error);
      
      if (error.response?.status === 401) {
        setModalState({
          isOpen: true,
          type: 'warning',
          title: '🔒 Login Required',
          message: 'You need to be logged in to follow users',
          details: 'Please sign in or create an account to connect with creators'
        });
      } else {
        setModalState({
          isOpen: true,
          type: 'error',
          title: '❌ Follow Failed',
          message: error.response?.data?.detail || 'Failed to update follow status',
          details: 'Please try again or check your connection'
        });
      }
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <button
        disabled
        style={{
          padding: '8px 24px',
          borderRadius: '20px',
          border: '1px solid rgba(132, 204, 22, 0.3)',
          background: 'rgba(20, 20, 20, 0.5)',
          color: '#C9B896',
          fontSize: '14px',
          fontWeight: '600',
          cursor: 'not-allowed',
          opacity: 0.6
        }}
      >
        Loading...
      </button>
    );
  }

  return (
    <>
      <button
        onClick={handleFollow}
        disabled={processing}
        style={{
          padding: '8px 24px',
          borderRadius: '20px',
          border: isFollowing ? '1px solid rgba(239, 68, 68, 0.5)' : '1px solid #C9B896',
          background: isFollowing 
            ? 'rgba(239, 68, 68, 0.1)' 
            : 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.05))',
          color: isFollowing ? '#ef4444' : '#C9B896',
          fontSize: '14px',
          fontWeight: '600',
          cursor: processing ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s ease',
          boxShadow: isFollowing 
            ? 'none' 
            : '0 0 20px rgba(132, 204, 22, 0.3)',
          opacity: processing ? 0.6 : 1,
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}
        onMouseEnter={(e) => {
          if (!processing) {
            if (isFollowing) {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
              e.currentTarget.style.transform = 'scale(1.02)';
            } else {
              e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.3), rgba(132, 204, 22, 0.1))';
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 0 30px rgba(132, 204, 22, 0.5)';
            }
          }
        }}
        onMouseLeave={(e) => {
          if (isFollowing) {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
            e.currentTarget.style.transform = 'scale(1)';
          } else {
            e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.05))';
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 0 20px rgba(132, 204, 22, 0.3)';
          }
        }}
      >
        {processing ? '...' : isFollowing ? 'Following' : 'Follow'}
      </button>

      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />
    </>
  );
}
