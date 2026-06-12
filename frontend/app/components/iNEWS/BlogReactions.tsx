'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import axios from 'axios';

interface BlogReactionsProps {
  postId: string;
  initialLikes: number;
  initialDislikes: number;
  isAuthenticated: boolean;
}

export default function BlogReactions({
  postId,
  initialLikes,
  initialDislikes,
  isAuthenticated
}: BlogReactionsProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [dislikes, setDislikes] = useState(initialDislikes);
  const [userReaction, setUserReaction] = useState<'like' | 'dislike' | null>(null);
  const [loading, setLoading] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  

  useEffect(() => {
    if (isAuthenticated) {
      fetchUserReaction();
    }
  }, [isAuthenticated]);

  const fetchUserReaction = async () => {
    try {
      const token = localStorage.getItem('inews_token');
      if (!token) return;

      const response = await axios.get(
        `${getApiUrl()}/api/inews/blog/post/${postId}/my-reaction`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setUserReaction(response.data.reaction);
      }
    } catch (error) {
      console.error('Failed to fetch user reaction:', error);
    }
  };

  const handleReaction = async (type: 'like' | 'dislike') => {
    if (!isAuthenticated) {
      setShowLoginPrompt(true);
      setTimeout(() => setShowLoginPrompt(false), 3000);
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('inews_token');
      if (!token) {
        setShowLoginPrompt(true);
        setTimeout(() => setShowLoginPrompt(false), 3000);
        return;
      }

      const response = await axios.post(
        `${getApiUrl()}/api/inews/blog/post/${postId}/react`,
        { reaction_type: type },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setLikes(response.data.likes);
        setDislikes(response.data.dislikes);

        if (response.data.change === 'removed') {
          setUserReaction(null);
        } else {
          setUserReaction(type);
        }
      }
    } catch (error) {
      console.error('Failed to react:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <button
        onClick={() => handleReaction('like')}
        disabled={loading}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
          userReaction === 'like'
            ? 'bg-lime-500/20 text-lime-400 border border-lime-500/30'
            : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-lime-400 border border-white/10'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <ThumbsUp
          className={`w-5 h-5 ${
            userReaction === 'like' ? 'fill-lime-400' : ''
          }`}
        />
        <span className="font-semibold">{likes}</span>
      </button>

      <button
        onClick={() => handleReaction('dislike')}
        disabled={loading}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
          userReaction === 'dislike'
            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
            : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-red-400 border border-white/10'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <ThumbsDown
          className={`w-5 h-5 ${
            userReaction === 'dislike' ? 'fill-red-400' : ''
          }`}
        />
        <span className="font-semibold">{dislikes}</span>
      </button>

      {showLoginPrompt && (
        <div className="fixed top-4 right-4 bg-gradient-to-br from-lime-500/20 to-emerald-500/20 backdrop-blur-sm border border-lime-500/30 rounded-lg px-6 py-3 z-50">
          <p className="text-lime-400 font-medium">
            Please{' '}
            <Link href="/news/auth/login" className="underline">
              log in
            </Link>{' '}
            to react
          </p>
        </div>
      )}
    </div>
  );
}
