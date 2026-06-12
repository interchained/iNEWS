'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import PostCard from '../../components/PostCard';
import { Bookmark, TrendingUp, Hash } from 'lucide-react';
import { getApiUrl } from '@/lib/api';

interface Post {
  id: string;
  author: string;
  content: string;
  timestamp: number;
  likes: number;
  dislikes?: number;
  comments_count: number;
  liked: boolean;
  author_avatar?: string;
  author_display_name?: string;
  author_premium?: boolean;
  selected_avatar?: number;
  categories?: string[];
  hashtags?: string[];
}

export default function CategoryPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [totalPosts, setTotalPosts] = useState(0);

  useEffect(() => {
    if (slug) {
      fetchCategoryPosts();
    }
  }, [slug]);

  const fetchCategoryPosts = async () => {
    try {
      setLoading(true);
      setError('');
      
      const categoryDisplay = slug.replace(/-/g, ' ');
      setCategoryName(categoryDisplay);
      
      const response = await axios.get(`${getApiUrl()}/api/inews/search/search`, {
        params: {
          query: categoryDisplay,
          category: 'categories',
          limit: 100
        }
      });

      if (response.data.success && response.data.results.categories) {
        const categoryResults = response.data.results.categories;
        
        if (categoryResults.length > 0) {
          const matchedCategory = categoryResults.find(
            (cat: any) => cat.slug === slug || cat.name.toLowerCase() === categoryDisplay.toLowerCase()
          );
          
          if (matchedCategory) {
            setCategoryName(matchedCategory.name);
            setTotalPosts(matchedCategory.post_count || 0);
          }
        }
        
        const postResults = response.data.results.posts || [];
        setPosts(postResults);
      } else {
        setPosts([]);
      }
    } catch (err) {
      console.error('Failed to load category posts:', err);
      setError('Failed to load posts for this category');
    } finally {
      setLoading(false);
    }
  };

  const handlePostUpdate = (postId: string, updates: Partial<Post>) => {
    setPosts(prevPosts =>
      prevPosts.map(post =>
        post.id === postId ? { ...post, ...updates } : post
      )
    );
  };

  const handlePostDelete = (postId: string) => {
    setPosts(prevPosts => prevPosts.filter(post => post.id !== postId));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <button
            onClick={() => router.push('/news/explore')}
            className="text-emerald-400 hover:text-emerald-300 mb-4 flex items-center gap-2 transition-colors"
          >
            ← Back to Explore
          </button>

          <div className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 rounded-2xl p-8 border border-emerald-500/20 shadow-xl shadow-emerald-500/5">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Bookmark className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white capitalize">
                  {categoryName}
                </h1>
                <p className="text-slate-400 mt-1">
                  {totalPosts} {totalPosts === 1 ? 'post' : 'posts'} in this category
                </p>
              </div>
            </div>
            
            <p className="text-slate-300">
              Browse all posts tagged with <span className="text-emerald-400 font-semibold">{categoryName}</span>
            </p>
          </div>
        </div>

        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-12 text-center">
            <Bookmark className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-400 mb-2">
              No posts found
            </h3>
            <p className="text-slate-500">
              There are no posts in the <span className="text-emerald-400">{categoryName}</span> category yet.
            </p>
          </div>
        )}

        {!loading && posts.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-sm text-slate-400 mb-4">
              <TrendingUp className="w-4 h-4" />
              <span>Showing {posts.length} posts</span>
            </div>
            
            {posts.map((post) => (
              <PostCard
                key={post.id}
                id={post.id}
                content={post.content}
                created_at={new Date(post.timestamp * 1000).toISOString()}
                likes={post.likes}
                dislikes={post.dislikes || 0}
                author={{
                  username: post.author,
                  display_name: post.author_display_name || post.author,
                  avatar_url: post.author_avatar || '',
                  selected_avatar: post.selected_avatar,
                  role: 'user'
                }}
                user_reaction={post.liked ? 'like' : null}
                onUpdate={(updates) => handlePostUpdate(post.id, updates)}
                onDelete={() => handlePostDelete(post.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
