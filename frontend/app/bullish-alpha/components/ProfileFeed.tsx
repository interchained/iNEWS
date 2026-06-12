'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import { Eye, ThumbsUp, ThumbsDown, MessageCircle, ChevronDown, User, BadgeCheck, Settings, Star, Edit3, Trash2, Send, ExternalLink, LogOut } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import MarkdownRenderer from '@/components/iNEWS/MarkdownRenderer';
import ProfileAvatar from '@/app/components/iNEWS/ProfileAvatar';
import NewsEpicModal from './NewsEpicModal';
import PromotedPostCard from './PromotedPostCard';

interface PostAuthor {
  username: string;
  display_name: string;
  avatar_url: string;
  role: string;
  selected_avatar?: number;
}

interface Comment {
  id: string;
  author: PostAuthor;
  content: string;
  created_at: string;
  likes: number;
}

interface FeedPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featured_image: string;
  category: string;
  created_at: string;
  views: number;
  likes: number;
  dislikes: number;
  comment_count: number;
  author: PostAuthor;
  featured?: boolean;
  comments?: Comment[];
  user_reaction?: 'like' | 'dislike' | null;
}

interface ProfileFeedProps {
  username: string;
}

export default function ProfileFeed({ username }: ProfileFeedProps) {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || '';
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [openMenus, setOpenMenus] = useState<Set<string>>(new Set());
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [premiumReactions, setPremiumReactions] = useState<{[key: string]: string}>({});
  const [commentText, setCommentText] = useState<{[key: string]: string}>({});
  const [submittingComment, setSubmittingComment] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);

  // EPIC Modal State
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

  const showModal = (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string, details?: string) => {
    setModalState({ isOpen: true, type, title, message, details });
  };

  const closeModal = () => {
    setModalState({ ...modalState, isOpen: false });
  };

  useEffect(() => {
    loadFeed();
    loadCurrentUser();
  }, [username]);

  // 🔥 INFINITE SCROLL: Detect when user scrolls near bottom
  useEffect(() => {
    const handleScroll = () => {
      // Check if user scrolled near bottom (500px threshold)
      const scrollPosition = window.innerHeight + window.scrollY;
      const bottomPosition = document.documentElement.scrollHeight - 500;
      
      if (scrollPosition >= bottomPosition && !loadingMore && hasMore) {
        loadMorePosts();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadingMore, hasMore, offset]);

  const loadCurrentUser = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/auth/me`,
        {
          withCredentials: true
        }
      );

      setCurrentUser(response.data);
    } catch (error) {
      // Silently fail if not authenticated
    }
  };

  const loadFeed = async () => {
    try {
      // Load only blog posts and feed posts (wall posts are shown separately on profile page)
      const [blogPostsRes, feedPostsRes] = await Promise.all([
        axios.get(`${API_URL}/api/inews/blog/posts-by-author/${username}?limit=20`, { withCredentials: true }).catch(() => ({ data: { posts: [] } })),
        axios.get(`${API_URL}/api/inews/profile-posts/feed/${username}?limit=20`, { withCredentials: true }).catch(() => ({ data: { posts: [] } }))
      ]);
      // Format blog posts - author is just a username string, convert to proper object
      const blogPosts = (blogPostsRes.data.posts || []).map((post: any) => ({
        ...post,
        type: 'blog',
        comment_count: parseInt(post.comments_count || post.comment_count || '0'),
        comments: post.comments || [],
        author: typeof post.author === 'string' ? {
          username: post.author,
          display_name: post.author,
          avatar_url: '',
          role: 'user',
          selected_avatar: post.author_selected_avatar
        } : post.author
      }));
      const feedPosts = (feedPostsRes.data.posts || []).map((post: any) => ({
        ...post,
        type: 'feed',
        comment_count: parseInt(post.comments_count || post.comment_count || '0'),
        comments: post.comments || []
      }));

      // Combine blog and feed posts (wall posts excluded to avoid duplication)
      const allPosts = [...blogPosts, ...feedPosts];
      const sortedPosts = allPosts.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      // 🎯 EPIC FEATURE: Auto-load first comment for preview on posts with comments
      const postsWithCommentPreview = await Promise.all(
        sortedPosts.map(async (post) => {
          if (post.comment_count > 0 && (!post.comments || post.comments.length === 0)) {
            try {
              const response = await axios.get(
                `${API_URL}/api/inews/comments/post/${post.id}?limit=1`
              );
              return {
                ...post,
                comments: response.data.comments || []
              };
            } catch (error) {
              return post;
            }
          }
          return post;
        })
      );

      setPosts(postsWithCommentPreview);
      setOffset(20);
      setHasMore(sortedPosts.length >= 20);
    } catch (error) {
      console.error('Error loading profile feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMorePosts = async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/profile-posts/feed/${username}?limit=20&offset=${offset}`,
        { withCredentials: true }
      );

      const newPosts = response.data.posts || [];
      
      if (newPosts.length > 0) {
        setPosts(prev => [...prev, ...newPosts]);
        setOffset(prev => prev + 20);
        setHasMore(newPosts.length >= 20);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Error loading more posts:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  const toggleExpand = (postId: string) => {
    const newExpanded = new Set(expandedPosts);
    if (newExpanded.has(postId)) {
      newExpanded.delete(postId);
    } else {
      newExpanded.add(postId);
    }
    setExpandedPosts(newExpanded);
  };

  const getPreviewContent = (content: string, limit: number = 140) => {
    // Strip HTML tags for preview
    const stripped = content.replace(/<[^>]*>/g, '');
    if (stripped.length <= limit) return stripped;
    return stripped.substring(0, limit) + '...';
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'just now';
    
    const minutes = Math.floor(seconds / 60);
    if (minutes === 1) return '1 minute ago';
    if (minutes < 60) return `${minutes} minutes ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return '1 hour ago';
    if (hours < 24) return `${hours} hours ago`;
    
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    if (days < 7) return `${days} days ago`;
    
    const weeks = Math.floor(days / 7);
    if (weeks === 1) return '1 week ago';
    if (weeks < 4) return `${weeks} weeks ago`;
    
    const months = Math.floor(days / 30);
    if (months === 1) return '1 month ago';
    if (months < 12) return `${months} months ago`;
    
    const years = Math.floor(days / 365);
    if (years === 1) return '1 year ago';
    return `${years} years ago`;
  };

  const toggleMenu = (postId: string) => {
    const newMenus = new Set(openMenus);
    if (newMenus.has(postId)) {
      newMenus.delete(postId);
    } else {
      newMenus.add(postId);
    }
    setOpenMenus(newMenus);
  };

  const handleFeaturePost = async (postId: string) => {
    try {
      const response = await axios.post(
        `${API_URL}/api/inews/blog/admin/feature/${postId}`,
        {},
        {
          withCredentials: true
        }
      );

      setPosts(prevPosts => prevPosts.map(p => p.id === postId ? { ...p, featured: response.data.featured } : p));
      toggleMenu(postId);
      showModal('success', 'Post Featured', response.data.message, 'This post will now appear prominently in the Drops feed.');
    } catch (error) {
      console.error('Error featuring post:', error);
      showModal('error', 'Feature Failed', 'Unable to feature post', 'Please try again or contact support.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
      await axios.delete(
        `${API_URL}/api/inews/blog/post/${postId}`,
        {
          withCredentials: true
        }
      );

      setPosts(posts.filter(p => p.id !== postId));
      showModal('success', 'Post Deleted', 'Your post has been permanently deleted', 'This action cannot be undone.');
    } catch (error) {
      console.error('Error deleting post:', error);
      showModal('error', 'Delete Failed', 'Unable to delete post', 'Please try again or contact support.');
    }
  };

  const handleReaction = async (postId: string, reactionType: 'like' | 'dislike') => {
    try {
      console.log('Sending reaction:', { postId, reactionType });
      
      const response = await axios.post(
        `${API_URL}/api/inews/profiles/posts/${postId}/react`,
        { reaction: reactionType },
        { withCredentials: true }
      );

      console.log('Reaction response:', response.data);

      setPosts(prevPosts => prevPosts.map(p => p.id === postId ? {
        ...p,
        likes: response.data.likes,
        dislikes: response.data.dislikes,
        user_reaction: response.data.user_reaction
      } : p));
    } catch (error: any) {
      console.error('Error reacting to post:', error);
      console.error('Error details:', error.response?.data);
      
      if (error.response?.status === 401) {
        showModal('warning', 'Authentication Required', 'Please log in to react to posts', 'You will be redirected to the login page.');
        setTimeout(() => router.push('/news/auth/login'), 2000);
      } else {
        showModal('error', 'Reaction Failed', `Unable to ${reactionType} post`, error.response?.data?.detail || 'Please try again later.');
      }
    }
  };

  const loadComments = async (postId: string) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/comments/post/${postId}?limit=1000`
      );

      setPosts(prevPosts => prevPosts.map(p => p.id === postId ? {
        ...p,
        comments: response.data.comments || []
      } : p));
    } catch (error) {
      console.error('Error loading comments:', error);
    }
  };

  const toggleComments = async (postId: string) => {
    const isExpanded = expandedComments.has(postId);
    const newExpanded = new Set(expandedComments);
    
    if (isExpanded) {
      newExpanded.delete(postId);
    } else {
      newExpanded.add(postId);
      // Load comments if not fully loaded yet
      const post = posts.find(p => p.id === postId);
      if (!post?.comments || post.comments.length < post.comment_count) {
        await loadComments(postId);
      }
    }
    
    setExpandedComments(newExpanded);
  };

  const handleCommentSubmit = async (postId: string) => {
    const text = commentText[postId]?.trim();
    if (!text || !currentUser) return;

    setSubmittingComment(postId);
    
    // 🚀 OPTIMISTIC UI: Create temporary comment immediately
    const tempComment: Comment = {
      id: `temp-${Date.now()}`,
      author: {
        username: currentUser.username,
        display_name: currentUser.display_name || currentUser.username,
        avatar_url: currentUser.avatar_url || '',
        role: currentUser.role || 'user'
      },
      content: text,
      created_at: new Date().toISOString(),
      likes: 0
    };

    // Append comment to UI immediately
    setPosts(prevPosts => prevPosts.map(p => p.id === postId ? {
      ...p,
      comments: [...(p.comments || []), tempComment],
      comment_count: p.comment_count + 1
    } : p));

    // Clear input
    setCommentText({ ...commentText, [postId]: '' });

    try {
      const response = await axios.post(
        `${API_URL}/api/inews/comments/create`,
        { 
          post_id: postId,
          content: text 
        },
        { withCredentials: true }
      );

      // Reload comments from server to get latest data
      await loadComments(postId);
    } catch (error) {
      console.error('Error posting comment:', error);
      showModal('error', 'Comment Failed', 'Unable to post your comment', 'Please check your connection and try again.');
      
      // Revert optimistic update on error
      setPosts(prevPosts => prevPosts.map(p => p.id === postId ? {
        ...p,
        comments: (p.comments || []).filter(c => c.id !== tempComment.id),
        comment_count: p.comment_count - 1
      } : p));
    } finally {
      setSubmittingComment(null);
    }
  };

  const handleRugged = async () => {
    setShowToast(true);
    setTimeout(async () => {
      // Call logout endpoint to clear HttpOnly cookie
      try {
        await axios.post(`${API_URL}/api/inews/auth/logout`, {}, { withCredentials: true });
      } catch (error) {
        console.error('Logout error:', error);
      }
      router.push('/news/auth/login');
    }, 1500);
  };

  const isAdmin = currentUser && (currentUser.role === 'admin' || currentUser.role === 'super_admin' || currentUser.role === 'moderator');
  
  // Debug: Log admin status
  if (currentUser) {
    console.log('🔧 Admin Check:', { username: currentUser.username, role: currentUser.role, isAdmin });
  }

  if (loading) {
    return (
      <div
        style={{
          padding: '40px 16px',
          textAlign: 'center',
          background: 'rgba(0, 0, 0, 0.3)',
          borderRadius: '16px',
          border: '1px solid rgba(132, 204, 22, 0.2)'
        }}
      >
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
        <p style={{ marginTop: '16px', color: '#FFD700', fontSize: '14px' }}>
          Loading your feed...
        </p>
        <style jsx>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div
        style={{
          padding: '48px 16px',
          textAlign: 'center',
          background: 'rgba(0, 0, 0, 0.3)',
          borderRadius: '16px',
          border: '1px solid rgba(132, 204, 22, 0.2)'
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #FFD700, #65a30d)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <User style={{ width: '32px', height: '32px', color: '#000' }} />
        </div>
        <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#fff', marginBottom: '8px' }}>
          No Posts Yet
        </h3>
        <p style={{ color: '#999', fontSize: '14px', marginBottom: '16px' }}>
          {currentUser?.username === username 
            ? "Start creating content to see it here" 
            : `@${username} hasn't posted anything yet`}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Toast Notification */}
      {showToast && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          background: 'linear-gradient(135deg, #ef4444, #D4A017)',
          padding: '2rem 3rem',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(239, 68, 68, 0.8)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          color: '#fff',
          fontSize: '2rem',
          fontWeight: 'bold',
          animation: 'toastPopIn 0.3s ease-out'
        }}>
          <span>Rugged 🥂</span>
        </div>
      )}

      {/* Rugged Button - Top Right */}
      <button
        onClick={handleRugged}
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 200,
          width: '56px',
          height: '56px',
          background: 'linear-gradient(135deg, #ef4444, #D4A017)',
          border: '2px solid #ff0000',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          boxShadow: '0 8px 30px rgba(239, 68, 68, 0.6)'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1) rotate(5deg)';
          e.currentTarget.style.boxShadow = '0 12px 40px rgba(239, 68, 68, 0.8)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
          e.currentTarget.style.boxShadow = '0 8px 30px rgba(239, 68, 68, 0.6)';
        }}
      >
        <LogOut size={28} style={{ color: '#fff' }} />
      </button>

      <style>{`
        @keyframes toastPopIn {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.5);
          }
          100% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }
      `}</style>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {posts.map((post) => {
        const isExpanded = expandedPosts.has(post.id);
        const contentPreview = getPreviewContent(post.content);
        const needsExpand = post.content.replace(/<[^>]*>/g, '').length > 140;

        return (
          <div
            key={post.id}
            style={{
              background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))',
              border: '1px solid rgba(132, 204, 22, 0.2)',
              borderRadius: '12px',
              padding: '16px',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.4)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(132, 204, 22, 0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.2)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            {/* Header with Author and Admin Menu */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px', position: 'relative' }}>
            <Link
              href={`/bullish-alpha/profile/${post.author.username}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                flex: 1,
                minWidth: 0,
                textDecoration: 'none'
              }}
            >
              <ProfileAvatar
                username={post.author.username}
                displayName={post.author.display_name}
                avatarUrl={post.author.avatar_url}
                selectedAvatar={post.author.selected_avatar}
                size={40}
                isClickable={false}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: '600',
                      color: '#fff',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {post.author.display_name || post.author.username || 'Unknown'}
                  </span>
                  {post.author.role === 'admin' && (
                    <BadgeCheck style={{ width: '16px', height: '16px', color: '#FFD700', flexShrink: 0 }} />
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: '#FFD700' }}>
                  <span>@{post.author.username}</span>
                  <span style={{ color: '#666' }}>·</span>
                  <span style={{ color: '#666' }}>{formatTimeAgo(post.created_at)}</span>
                </div>
              </div>
            </Link>

            {/* EPIC Admin Gear Menu */}
            {isAdmin && (
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => toggleMenu(post.id)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: openMenus.has(post.id) 
                      ? 'linear-gradient(135deg, #a855f7, #9333ea)'
                      : 'rgba(168, 85, 247, 0.15)',
                    border: '2px solid rgba(168, 85, 247, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: openMenus.has(post.id) ? 'rotate(180deg) scale(1.1)' : 'rotate(0deg) scale(1)',
                    boxShadow: openMenus.has(post.id) 
                      ? '0 4px 20px rgba(168, 85, 247, 0.6), inset 0 0 20px rgba(255, 255, 255, 0.2)'
                      : '0 2px 10px rgba(168, 85, 247, 0.3)',
                    flexShrink: 0
                  }}
                  onMouseEnter={(e) => {
                    if (!openMenus.has(post.id)) {
                      e.currentTarget.style.background = 'rgba(168, 85, 247, 0.25)';
                      e.currentTarget.style.transform = 'scale(1.1) rotate(45deg)';
                      e.currentTarget.style.boxShadow = '0 4px 16px rgba(168, 85, 247, 0.5)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!openMenus.has(post.id)) {
                      e.currentTarget.style.background = 'rgba(168, 85, 247, 0.15)';
                      e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
                      e.currentTarget.style.boxShadow = '0 2px 10px rgba(168, 85, 247, 0.3)';
                    }
                  }}
                >
                  <Settings 
                    style={{ 
                      width: '20px', 
                      height: '20px', 
                      color: openMenus.has(post.id) ? '#000' : '#a855f7',
                      transition: 'color 0.3s ease',
                      filter: openMenus.has(post.id) 
                        ? 'none'
                        : 'drop-shadow(0 0 4px rgba(168, 85, 247, 0.8))'
                    }} 
                  />
                </button>

                {/* Dropdown Menu */}
                {openMenus.has(post.id) && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '40px',
                      right: '0',
                      minWidth: '200px',
                      background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.98), rgba(25, 25, 25, 0.98))',
                      border: '1px solid rgba(132, 204, 22, 0.3)',
                      borderRadius: '12px',
                      padding: '8px',
                      zIndex: 9999,
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(132, 204, 22, 0.2)',
                      animation: 'slideDown 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      backdropFilter: 'blur(10px)'
                    }}
                  >
                    <button
                      onClick={() => handleFeaturePost(post.id)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        background: 'transparent',
                        border: 'none',
                        color: '#fff',
                        fontSize: '14px',
                        fontWeight: '500',
                        textAlign: 'left',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))';
                        e.currentTarget.style.transform = 'translateX(4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      <Star 
                        style={{ 
                          width: '16px', 
                          height: '16px', 
                          color: '#FFD700',
                          fill: post.featured ? '#FFD700' : 'transparent'
                        }} 
                      />
                      <span>{post.featured ? 'Remove from Blog' : 'Feature on Blog'}</span>
                    </button>

                    <button
                      onClick={() => window.location.href = `/news/admin/blog/edit/${post.id}`}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        background: 'transparent',
                        border: 'none',
                        color: '#fff',
                        fontSize: '14px',
                        fontWeight: '500',
                        textAlign: 'left',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))';
                        e.currentTarget.style.transform = 'translateX(4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      <Edit3 style={{ width: '16px', height: '16px', color: '#3b82f6' }} />
                      <span>Edit Post</span>
                    </button>

                    <button
                      onClick={() => handleDeletePost(post.id)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        background: 'transparent',
                        border: 'none',
                        color: '#fff',
                        fontSize: '14px',
                        fontWeight: '500',
                        textAlign: 'left',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.1))';
                        e.currentTarget.style.transform = 'translateX(4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      <Trash2 style={{ width: '16px', height: '16px', color: '#ef4444' }} />
                      <span>Delete Post</span>
                    </button>

                    {/* Animation CSS */}
                    <style jsx>{`
                      @keyframes slideDown {
                        from {
                          opacity: 0;
                          transform: translateY(-10px);
                        }
                        to {
                          opacity: 1;
                          transform: translateY(0);
                        }
                      }
                    `}</style>
                  </div>
                )}
              </div>
            )}
            </div>

            {/* Content */}
            <div style={{ marginBottom: '12px' }}>
              {post.title && (
                <h3
                  style={{
                    fontSize: '16px',
                    fontWeight: '700',
                    color: '#fff',
                    marginBottom: '8px',
                    lineHeight: '1.4'
                  }}
                >
                  {post.title}
                </h3>
              )}
              <div
                style={{
                  fontSize: '14px',
                  color: '#ddd',
                  lineHeight: '1.6',
                  wordBreak: 'break-word'
                }}
                className="markdown-content"
              >
                <MarkdownRenderer content={isExpanded ? post.content : contentPreview} />
              </div>
              
              {needsExpand && (
                <button
                  onClick={() => toggleExpand(post.id)}
                  style={{
                    marginTop: '8px',
                    padding: '6px 16px',
                    background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))',
                    border: '1px solid #FFD700',
                    borderRadius: '16px',
                    color: '#FFD700',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    boxShadow: '0 0 15px rgba(132, 204, 22, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.3), rgba(132, 204, 22, 0.15))';
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 0 25px rgba(132, 204, 22, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))';
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 0 15px rgba(132, 204, 22, 0.3)';
                  }}
                >
                  {isExpanded ? 'Show Less' : 'Read More'}
                  <ChevronDown
                    style={{
                      width: '14px',
                      height: '14px',
                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)',
                      transition: 'transform 0.2s ease'
                    }}
                  />
                </button>
              )}
            </div>

            {/* Category Tag */}
            {post.category && (
              <div style={{ marginBottom: '12px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    background: 'rgba(132, 204, 22, 0.1)',
                    color: '#FFD700',
                    fontSize: '11px',
                    fontWeight: '600',
                    borderRadius: '12px',
                    border: '1px solid rgba(132, 204, 22, 0.3)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}
                >
                  {post.category}
                </span>
              </div>
            )}

            {/* EPIC Interactive Engagement Section */}
            <div
              style={{
                paddingTop: '12px',
                borderTop: '1px solid rgba(132, 204, 22, 0.1)'
              }}
            >
              {/* Reaction & Stats Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                {/* Like Button */}
                <button
                  onClick={() => handleReaction(post.id, 'like')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    background: post.user_reaction === 'like' 
                      ? 'linear-gradient(135deg, #FFD700, #65a30d)'
                      : 'rgba(132, 204, 22, 0.1)',
                    border: `1px solid ${post.user_reaction === 'like' ? '#FFD700' : 'rgba(132, 204, 22, 0.3)'}`,
                    borderRadius: '20px',
                    color: post.user_reaction === 'like' ? '#000' : '#FFD700',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: 'scale(1)',
                    boxShadow: post.user_reaction === 'like' 
                      ? '0 4px 15px rgba(132, 204, 22, 0.4)'
                      : 'none'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(132, 204, 22, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = post.user_reaction === 'like' 
                      ? '0 4px 15px rgba(132, 204, 22, 0.4)'
                      : 'none';
                  }}
                >
                  <ThumbsUp 
                    style={{ 
                      width: '16px', 
                      height: '16px',
                      fill: post.user_reaction === 'like' ? '#000' : 'transparent'
                    }} 
                  />
                  <span>{post.likes}</span>
                </button>

                {/* Dislike Button */}
                <button
                  onClick={() => handleReaction(post.id, 'dislike')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    background: post.user_reaction === 'dislike' 
                      ? 'linear-gradient(135deg, #ef4444, #D4A017)'
                      : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${post.user_reaction === 'dislike' ? '#ef4444' : 'rgba(239, 68, 68, 0.3)'}`,
                    borderRadius: '20px',
                    color: post.user_reaction === 'dislike' ? '#fff' : '#ef4444',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: 'scale(1)',
                    boxShadow: post.user_reaction === 'dislike' 
                      ? '0 4px 15px rgba(239, 68, 68, 0.4)'
                      : 'none'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(239, 68, 68, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = post.user_reaction === 'dislike' 
                      ? '0 4px 15px rgba(239, 68, 68, 0.4)'
                      : 'none';
                  }}
                >
                  <ThumbsDown 
                    style={{ 
                      width: '16px', 
                      height: '16px',
                      fill: post.user_reaction === 'dislike' ? '#fff' : 'transparent'
                    }} 
                  />
                  <span>{post.dislikes}</span>
                </button>

                {/* Views (static) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#666', fontSize: '13px' }}>
                  <Eye style={{ width: '16px', height: '16px' }} />
                  <span>{post.views}</span>
                </div>

                {/* Premium Emoji Reactions */}
                {currentUser?.subscription_tier && (
                  <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto' }}>
                    {['🔥', '💎', '⚡', '🚀', '👑'].map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => {
                          // TODO: Add premium reaction handler
                          showModal('info', 'Premium Feature', `Premium reaction ${emoji} coming soon!`, 'Advanced reactions will be available in a future update for Premium+ subscribers.');
                        }}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: premiumReactions[post.id] === emoji
                            ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                            : 'rgba(251, 191, 36, 0.1)',
                          border: '1px solid rgba(251, 191, 36, 0.3)',
                          fontSize: '16px',
                          cursor: 'pointer',
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          transform: 'scale(1)',
                          boxShadow: premiumReactions[post.id] === emoji
                            ? '0 0 20px rgba(251, 191, 36, 0.6)'
                            : 'none'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'scale(1.2) rotate(10deg)';
                          e.currentTarget.style.boxShadow = '0 0 25px rgba(251, 191, 36, 0.8)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'scale(1)';
                          e.currentTarget.style.boxShadow = premiumReactions[post.id] === emoji
                            ? '0 0 20px rgba(251, 191, 36, 0.6)'
                            : 'none';
                        }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* EPIC View Full Post Button */}
              <div style={{ marginTop: '16px' }}>
                <button
                  onClick={() => router.push(`/news/post/${post.slug}`)}
                  style={{
                    width: '100%',
                    padding: '14px 20px',
                    background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(132, 204, 22, 0.05))',
                    border: '1px solid rgba(132, 204, 22, 0.4)',
                    borderRadius: '12px',
                    color: '#FFD700',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 0 20px rgba(132, 204, 22, 0.1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.3), rgba(132, 204, 22, 0.15))';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 30px rgba(132, 204, 22, 0.3), inset 0 0 30px rgba(132, 204, 22, 0.1)';
                    e.currentTarget.style.borderColor = '#FFD700';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(132, 204, 22, 0.05))';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 0 20px rgba(132, 204, 22, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.4)';
                  }}
                >
                  <span>View Full Post</span>
                  <ExternalLink style={{ width: '18px', height: '18px' }} />
                  {/* Glowing effect on hover */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '-100%',
                      width: '100%',
                      height: '100%',
                      background: 'linear-gradient(90deg, transparent, rgba(132, 204, 22, 0.3), transparent)',
                      transition: 'left 0.6s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.left = '100%';
                    }}
                  />
                </button>
              </div>

              {/* 🎯 EPIC Comments Section with Auto-Preview */}
              <div style={{ marginTop: '12px' }}>
                {/* 🔥 First Comment Preview - Shows automatically when comments exist */}
                {post.comment_count > 0 && !expandedComments.has(post.id) && post.comments && post.comments.length > 0 && (
                  <div
                    style={{
                      marginBottom: '8px',
                      padding: '12px',
                      background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.6), rgba(25, 25, 25, 0.6))',
                      border: '1px solid rgba(132, 204, 22, 0.15)',
                      borderRadius: '12px',
                      borderTopLeftRadius: '4px',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                      e.currentTarget.style.boxShadow = '0 4px 15px rgba(132, 204, 22, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.15)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    {/* Comment Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <ProfileAvatar
                        username={post.comments[0].author.username}
                        displayName={post.comments[0].author.display_name}
                        avatarUrl={post.comments[0].author.avatar_url}
                        selectedAvatar={post.comments[0].author.selected_avatar}
                        size={24}
                        isClickable={false}
                      />
                      <span style={{ fontSize: '13px', fontWeight: '600', color: '#fff' }}>
                        {post.comments[0].author.display_name}
                      </span>
                      <span style={{ fontSize: '11px', color: '#666' }}>{formatTimeAgo(post.comments[0].created_at)}</span>
                    </div>
                    {/* Comment Content with ULTRA EPIC MarkdownRenderer */}
                    <div
                      style={{
                        fontSize: '13px',
                        color: '#ddd',
                        lineHeight: '1.5',
                        paddingLeft: '32px'
                      }}
                      className="markdown-content"
                    >
                      <MarkdownRenderer 
                        content={post.comments[0].content.length > 120 
                          ? post.comments[0].content.substring(0, 120) + '...' 
                          : post.comments[0].content
                        } 
                      />
                    </div>
                  </div>
                )}

                <button
                  onClick={() => toggleComments(post.id)}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: expandedComments.has(post.id) 
                      ? 'rgba(132, 204, 22, 0.1)'
                      : 'rgba(132, 204, 22, 0.05)',
                    border: `1px solid ${expandedComments.has(post.id) ? 'rgba(132, 204, 22, 0.4)' : 'rgba(132, 204, 22, 0.2)'}`,
                    borderRadius: '12px',
                    color: '#FFD700',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = expandedComments.has(post.id) 
                      ? 'rgba(132, 204, 22, 0.1)'
                      : 'rgba(132, 204, 22, 0.05)';
                    e.currentTarget.style.borderColor = expandedComments.has(post.id)
                      ? 'rgba(132, 204, 22, 0.4)'
                      : 'rgba(132, 204, 22, 0.2)';
                  }}
                >
                  <MessageCircle style={{ width: '16px', height: '16px' }} />
                  <span>
                    {post.comment_count === 0 
                      ? 'Add Comment'
                      : expandedComments.has(post.id)
                        ? 'Hide Comments'
                        : post.comment_count === 1
                          ? 'View 1 comment & add yours'
                          : `View all ${post.comment_count} comments`
                    }
                  </span>
                  <ChevronDown 
                    style={{ 
                      width: '14px', 
                      height: '14px', 
                      marginLeft: 'auto',
                      transform: expandedComments.has(post.id) ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s ease'
                    }} 
                  />
                </button>

                {/* Expanded Comments List + Input */}
                {expandedComments.has(post.id) && (
                  <div style={{ marginTop: '12px' }}>
                      {/* EPIC Futuristic Comment Input */}
                      <div
                        style={{
                          position: 'relative',
                          marginBottom: '16px',
                          padding: '16px',
                          background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.6), rgba(30, 30, 30, 0.6))',
                          border: '1px solid rgba(132, 204, 22, 0.3)',
                          borderRadius: '16px',
                          backdropFilter: 'blur(10px)',
                          boxShadow: '0 0 30px rgba(132, 204, 22, 0.1), inset 0 0 20px rgba(132, 204, 22, 0.05)'
                        }}
                      >
                        {/* Glowing top accent */}
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '60%',
                            height: '2px',
                            background: 'linear-gradient(90deg, transparent, #FFD700, transparent)',
                            boxShadow: '0 0 10px rgba(132, 204, 22, 0.5)'
                          }}
                        />
                        
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                          <ProfileAvatar
                            username={currentUser?.username || ''}
                            displayName={currentUser?.display_name || ''}
                            avatarUrl={currentUser?.avatar_url}
                            selectedAvatar={currentUser?.selected_avatar}
                            size={36}
                            isClickable={false}
                          />

                          <div style={{ flex: 1 }}>
                            {/* Textarea with cyberpunk glow */}
                            <textarea
                              value={commentText[post.id] || ''}
                              onChange={(e) => setCommentText({ ...commentText, [post.id]: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleCommentSubmit(post.id);
                                }
                              }}
                              placeholder="Share your thoughts... (Markdown supported: **bold**, *italic*, `code`, ```code blocks```, links auto-detected)"
                              disabled={submittingComment === post.id}
                              style={{
                                width: '100%',
                                minHeight: '60px',
                                padding: '12px 16px',
                                background: 'rgba(0, 0, 0, 0.4)',
                                border: '1px solid rgba(132, 204, 22, 0.2)',
                                borderRadius: '12px',
                                color: '#fff',
                                fontSize: '14px',
                                lineHeight: '1.5',
                                fontFamily: 'inherit',
                                resize: 'vertical',
                                outline: 'none',
                                transition: 'all 0.3s ease',
                                boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.3)'
                              }}
                              onFocus={(e) => {
                                e.currentTarget.style.borderColor = '#FFD700';
                                e.currentTarget.style.boxShadow = 'inset 0 2px 10px rgba(0, 0, 0, 0.3), 0 0 20px rgba(132, 204, 22, 0.2)';
                              }}
                              onBlur={(e) => {
                                e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.2)';
                                e.currentTarget.style.boxShadow = 'inset 0 2px 10px rgba(0, 0, 0, 0.3)';
                              }}
                            />

                            {/* Submit Button */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                              <button
                                onClick={() => handleCommentSubmit(post.id)}
                                disabled={!commentText[post.id]?.trim() || submittingComment === post.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  padding: '10px 20px',
                                  background: commentText[post.id]?.trim() 
                                    ? 'linear-gradient(135deg, #FFD700, #65a30d)'
                                    : 'rgba(132, 204, 22, 0.2)',
                                  border: 'none',
                                  borderRadius: '10px',
                                  color: commentText[post.id]?.trim() ? '#000' : '#666',
                                  fontSize: '14px',
                                  fontWeight: '600',
                                  cursor: commentText[post.id]?.trim() ? 'pointer' : 'not-allowed',
                                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                  boxShadow: commentText[post.id]?.trim() 
                                    ? '0 4px 20px rgba(132, 204, 22, 0.3)'
                                    : 'none',
                                  opacity: submittingComment === post.id ? 0.6 : 1
                                }}
                                onMouseEnter={(e) => {
                                  if (commentText[post.id]?.trim()) {
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                    e.currentTarget.style.boxShadow = '0 6px 30px rgba(132, 204, 22, 0.5)';
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = 'translateY(0)';
                                  e.currentTarget.style.boxShadow = commentText[post.id]?.trim() 
                                    ? '0 4px 20px rgba(132, 204, 22, 0.3)'
                                    : 'none';
                                }}
                              >
                                <Send style={{ width: '16px', height: '16px' }} />
                                {submittingComment === post.id ? 'Sending...' : 'Comment'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Comments List - Futuristic Chat Bubbles */}
                      {post.comments && post.comments.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {post.comments.map((comment: any) => {
                            // 💰 Check if this is a promoted ad
                            if (comment.is_ad) {
                              return (
                                <PromotedPostCard
                                  key={comment.id}
                                  ad={{
                                    id: comment.id,
                                    title: comment.title || '',
                                    content: comment.content || '',
                                    content_type: comment.content_type || 'markdown',
                                    image_url: comment.image_url,
                                    cta_text: comment.cta_text,
                                    cta_url: comment.cta_url,
                                    advertiser: comment.advertiser || '',
                                    created_at: comment.created_at || new Date().toISOString(),
                                  }}
                                />
                              );
                            }
                            
                            // Regular comment rendering
                            return (
                              <div
                                key={comment.id}
                                style={{
                                  position: 'relative',
                                  padding: '14px 16px',
                                  background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.8), rgba(25, 25, 25, 0.8))',
                                  border: '1px solid rgba(132, 204, 22, 0.15)',
                                  borderRadius: '16px',
                                  borderTopLeftRadius: '4px',
                                  backdropFilter: 'blur(10px)',
                                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)',
                                  transition: 'all 0.3s ease'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.4), 0 0 15px rgba(132, 204, 22, 0.1)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.15)';
                                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.3)';
                                }}
                              >
                                {/* Glowing accent line */}
                                <div
                                  style={{
                                    position: 'absolute',
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: '3px',
                                    background: 'linear-gradient(180deg, #FFD700, transparent)',
                                    borderRadius: '16px 0 0 16px',
                                    boxShadow: '0 0 10px rgba(132, 204, 22, 0.4)'
                                  }}
                                />

                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                  <ProfileAvatar
                                    username={comment.author.username}
                                    displayName={comment.author.display_name}
                                    avatarUrl={comment.author.avatar_url}
                                    selectedAvatar={comment.author.selected_avatar}
                                    size={32}
                                    isClickable={true}
                                  />

                                  <div style={{ flex: 1 }}>
                                    {/* Author Info */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <Link 
                                          href={`/bullish-alpha/profile/${comment.author.username}`}
                                          style={{ 
                                            fontSize: '14px', 
                                            fontWeight: '600', 
                                            color: '#fff',
                                            textDecoration: 'none',
                                            cursor: 'pointer'
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.color = '#FFD700';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.color = '#fff';
                                          }}
                                        >
                                          {comment.author.display_name || comment.author.username || 'Unknown'}
                                        </Link>
                                        {comment.author.role === 'admin' && (
                                          <BadgeCheck style={{ width: '14px', height: '14px', color: '#FFD700' }} />
                                        )}
                                      </div>
                                      <span style={{ fontSize: '12px', color: '#666' }}>
                                        {formatTimeAgo(comment.created_at)}
                                      </span>
                                      {/* COMMENTED OUT: Comment like button
                                      <div 
                                        style={{ 
                                          marginLeft: 'auto',
                                          display: 'flex', 
                                          alignItems: 'center', 
                                          gap: '4px', 
                                          padding: '4px 10px',
                                          background: 'rgba(132, 204, 22, 0.1)',
                                          borderRadius: '12px',
                                          border: '1px solid rgba(132, 204, 22, 0.2)'
                                        }}
                                      >
                                        <ThumbsUp style={{ width: '12px', height: '12px', color: '#FFD700' }} />
                                        <span style={{ fontSize: '12px', color: '#FFD700', fontWeight: '600' }}>{comment.likes}</span>
                                      </div>
                                      */}
                                    </div>

                                    {/* Comment Content with Markdown Support */}
                                    <div 
                                      className="markdown-content"
                                      style={{ 
                                        fontSize: '14px', 
                                        color: '#ddd', 
                                        lineHeight: '1.6',
                                        wordBreak: 'break-word',
                                        maxWidth: '100%',
                                        overflow: 'hidden',
                                        overflowWrap: 'break-word'
                                      }}
                                    >
                                      <MarkdownRenderer content={comment.content} />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
            </div>
          </div>
        );
      })}

      {/* 🔥 INFINITE SCROLL: Loading Indicator */}
      {loadingMore && (
        <div style={{ textAlign: 'center', padding: '32px 16px' }}>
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
          <p style={{ marginTop: '16px', color: '#FFD700', fontSize: '14px', fontWeight: '600' }}>
            Loading more posts...
          </p>
        </div>
      )}

      {/* 🏁 End of Feed Message */}
      {!hasMore && posts.length > 0 && !loadingMore && (
        <div style={{ textAlign: 'center', padding: '32px 16px' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '12px 24px',
              background: 'rgba(132, 204, 22, 0.1)',
              borderRadius: '20px',
              border: '1px solid rgba(132, 204, 22, 0.3)'
            }}
          >
            <p style={{ color: '#FFD700', fontSize: '14px', fontWeight: '600', margin: 0 }}>
              🎉 You're all caught up!
            </p>
          </div>
        </div>
      )}

      {/* EPIC Bloomberg Terminal Modal */}
      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />
    </div>
    </>
  );
}
