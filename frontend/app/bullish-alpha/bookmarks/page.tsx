'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import axios from 'axios';
import PostCard from '@/app/news/components/PostCard';
import { Bookmark, Trash2 } from 'lucide-react';

interface Post {
  id: string;
  author: string;
  content: string;
  timestamp: number;
  likes: number;
  comments_count: number;
  liked: boolean;
  author_avatar?: string;
  author_display_name?: string;
  author_premium?: boolean;
  categories?: string[];
  hashtags?: string[];
}

export default function BookmarksPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalBookmarks, setTotalBookmarks] = useState(0);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      router.push('/news/auth/login');
      return;
    }
    
    fetchBookmarks();
  }, [user, router, authLoading]);

  const fetchBookmarks = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await axios.get(`${API_URL}/api/inews/bookmarks/my-bookmarks`, {
        withCredentials: true,
        params: { limit: 100, offset: 0 }
      });

      if (response.data.success) {
        setPosts(response.data.posts || []);
        setTotalBookmarks(response.data.total || 0);
      }
    } catch (err: any) {
      console.error('Failed to load bookmarks:', err);
      setError(err.response?.data?.detail || 'Failed to load bookmarks');
    } finally {
      setLoading(false);
    }
  };

  const handlePostUpdate = (postId: string, updates: any) => {
    setPosts(prevPosts =>
      prevPosts.map(post =>
        post.id === postId ? { ...post, ...updates } : post
      )
    );
  };

  const handlePostDelete = (postId: string) => {
    setPosts(prevPosts => prevPosts.filter(post => post.id !== postId));
    setTotalBookmarks(prev => Math.max(0, prev - 1));
  };

  const handleClearAll = async () => {
    if (!confirm('Are you sure you want to remove all bookmarks? This cannot be undone.')) {
      return;
    }

    try {
      // Remove all bookmarks one by one
      for (const post of posts) {
        await axios.post(
          `${API_URL}/api/inews/bookmarks/remove`,
          { post_id: post.id },
          { withCredentials: true }
        );
      }

      setPosts([]);
      setTotalBookmarks(0);
    } catch (err) {
      console.error('Failed to clear bookmarks:', err);
      alert('Failed to clear all bookmarks');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/news/feed')}
            className="text-amber-400 hover:text-amber-300 mb-4 flex items-center gap-2 transition-colors"
          >
            ← Back to Feed
          </button>

          <div className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 rounded-2xl p-8 border border-amber-500/20 shadow-xl shadow-amber-500/5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
                  <Bookmark className="w-8 h-8 text-white fill-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">
                    My Bookmarks
                  </h1>
                  <p className="text-slate-400 mt-1">
                    {totalBookmarks} {totalBookmarks === 1 ? 'post' : 'posts'} saved
                  </p>
                </div>
              </div>

              {posts.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear All
                </button>
              )}
            </div>
            
            <p className="text-slate-300">
              Your saved posts appear here. Click the bookmark icon on any post to save it for later.
            </p>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && posts.length === 0 && (
          <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-12 text-center">
            <Bookmark className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-400 mb-2">
              No bookmarks yet
            </h3>
            <p className="text-slate-500 mb-4">
              Start saving posts by clicking the bookmark icon
            </p>
            <button
              onClick={() => router.push('/news/feed')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl hover:from-amber-600 hover:to-orange-600 transition-all shadow-lg shadow-amber-500/20"
            >
              Browse Feed
            </button>
          </div>
        )}

        {/* Bookmarks List */}
        {!loading && posts.length > 0 && (
          <div className="space-y-6">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                id={post.id}
                content={post.content}
                created_at={new Date(post.timestamp * 1000).toISOString()}
                likes={post.likes}
                author={{
                  username: post.author,
                  display_name: post.author_display_name || post.author,
                  avatar_url: post.author_avatar || '',
                  role: post.author_premium ? 'premium' : 'user'
                }}
                user_reaction={post.liked ? 'like' : null}
                type="feed"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
