'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Eye, 
  ThumbsUp, 
  ThumbsDown, 
  MessageCircle, 
  Share2, 
  Twitter, 
  Facebook, 
  Linkedin, 
  Link2,
  BadgeCheck,
  Calendar,
  Clock,
  TrendingUp
} from 'lucide-react';
import { TipButton } from '@/app/news/components/TipButton';
import MarkdownRenderer from '@/components/iNEWS/MarkdownRenderer';
import ProfileAvatar from '@/app/components/iNEWS/ProfileAvatar';
import MentionTextarea from '@/app/components/iNEWS/MentionTextarea';
import PromotedPostCard from '@/app/news/components/PromotedPostCard';

interface PostAuthor {
  username: string;
  display_name: string;
  avatar_url: string;
  selected_avatar?: number;
  role: string;
}

interface Post {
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
  user_reaction?: 'like' | 'dislike' | null;
}

export default function PostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;
  
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (slug) {
      loadPost();
    }
  }, [slug]);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/auth/me`, { withCredentials: true });
      setIsAuthenticated(true);
      setCurrentUser(response.data.username);
    } catch (error) {
      setIsAuthenticated(false);
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    if (post?.id) {
      loadComments();
    }
  }, [post?.id]);

  const loadPost = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/blog/post/${slug}`,
        { withCredentials: true }
      );
      // API returns {success: true, post: {...}}
      setPost(response.data.post || response.data);
    } catch (error) {
      console.error('Error loading post:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    if (!post?.id) return;
    
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/comments/post/${post.id}`
      );
      if (response.data.success) {
        setComments(response.data.comments || []);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
    }
  };

  const handleSubmitComment = async () => {
    if (!post || !newComment.trim()) return;
    
    try {
      setSubmittingComment(true);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/comments/create`,
        {
          post_id: post.id,
          content: newComment.trim(),
          parent_id: null
        },
        { withCredentials: true }
      );

      if (response.data.success) {
        setComments([response.data.comment, ...comments]);
        setNewComment('');
      }
    } catch (error) {
      console.error('Error submitting comment:', error);
      alert('Failed to post comment. Please try again.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReaction = async (reactionType: 'like' | 'dislike') => {
    if (!post) return;
    
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/blog/post/${post.id}/react`,
        { reaction_type: reactionType },
        { withCredentials: true }
      );

      if (response.data.success) {
        setPost({
          ...post,
          likes: response.data.likes,
          dislikes: response.data.dislikes,
          user_reaction: response.data.change === 'removed' ? null : reactionType
        });
      }
    } catch (error: any) {
      console.error('Error reacting to post:', error);
      console.error('Error response:', error.response?.data);
      alert(error.response?.data?.error || error.response?.data?.detail || 'Failed to react to post. Please try again.');
    }
  };

  const linkifyText = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);
    
    return parts.map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: '#FFD700',
              textDecoration: 'underline',
              wordBreak: 'break-all'
            }}
          >
            {part}
          </a>
        );
      }
      return part;
    });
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

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareTitle = post?.title || '';
  const shareDescription = post?.excerpt || '';

  // Update page metadata dynamically
  useEffect(() => {
    if (post) {
      document.title = `${post.title} | iNEWS`;
      
      // Update meta tags
      const updateMetaTag = (property: string, content: string) => {
        let tag = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
        if (!tag) {
          tag = document.querySelector(`meta[name="${property}"]`) as HTMLMetaElement;
        }
        if (!tag) {
          tag = document.createElement('meta');
          tag.setAttribute('property', property);
          document.head.appendChild(tag);
        }
        tag.content = content;
      };

      updateMetaTag('description', post.excerpt);
      updateMetaTag('og:type', 'article');
      updateMetaTag('og:url', shareUrl);
      updateMetaTag('og:title', post.title);
      updateMetaTag('og:description', post.excerpt);
      updateMetaTag('og:image', post.featured_image || '/images/default-og.png');
      updateMetaTag('twitter:card', 'summary_large_image');
      updateMetaTag('twitter:url', shareUrl);
      updateMetaTag('twitter:title', post.title);
      updateMetaTag('twitter:description', post.excerpt);
      updateMetaTag('twitter:image', post.featured_image || '/images/default-og.png');
    }
  }, [post, shareUrl]);

  const handleShare = (platform: string) => {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedTitle = encodeURIComponent(shareTitle);
    const encodedDesc = encodeURIComponent(shareDescription);

    const urls: { [key: string]: string } = {
      twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    };

    if (urls[platform]) {
      const newWindow = window.open(urls[platform], '_blank', 'noopener,noreferrer,width=600,height=400');
      if (!newWindow) {
        window.location.href = urls[platform];
      }
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div
          style={{
            width: '60px',
            height: '60px',
            border: '4px solid rgba(132, 204, 22, 0.1)',
            borderTop: '4px solid #FFD700',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            boxShadow: '0 0 30px rgba(132, 204, 22, 0.3)'
          }}
        />
        <style jsx>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!post) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '48px', color: '#FFD700', marginBottom: '16px', textShadow: '0 0 20px rgba(132, 204, 22, 0.5)' }}>
            404
          </h1>
          <p style={{ color: '#999', fontSize: '18px', marginBottom: '24px' }}>Post not found</p>
          <Link
            href="/alpha-desk/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #FFD700, #65a30d)',
              color: '#000',
              fontSize: '16px',
              fontWeight: '600',
              borderRadius: '8px',
              textDecoration: 'none',
              boxShadow: '0 4px 20px rgba(132, 204, 22, 0.3)'
            }}
          >
            <ArrowLeft style={{ width: '20px', height: '20px' }} />
            Back to Feed
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 50%, #000000 100%)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* EPIC Cyberpunk Background Effects */}
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 50% 0%, rgba(132, 204, 22, 0.03) 0%, transparent 50%)',
            pointerEvents: 'none',
            zIndex: 0
          }}
        />
        <div
          style={{
            position: 'fixed',
            top: '20%',
            left: '-10%',
            width: '400px',
            height: '400px',
            background: 'radial-gradient(circle, rgba(239, 68, 68, 0.08) 0%, transparent 70%)',
            filter: 'blur(60px)',
            pointerEvents: 'none',
            zIndex: 0,
            animation: 'float 20s ease-in-out infinite'
          }}
        />
        <div
          style={{
            position: 'fixed',
            bottom: '10%',
            right: '-5%',
            width: '500px',
            height: '500px',
            background: 'radial-gradient(circle, rgba(132, 204, 22, 0.06) 0%, transparent 70%)',
            filter: 'blur(80px)',
            pointerEvents: 'none',
            zIndex: 0,
            animation: 'float 25s ease-in-out infinite reverse'
          }}
        />

        <style jsx>{`
          @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(50px, -50px) scale(1.1); }
          }
        `}</style>

        {/* Content Container */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            maxWidth: '900px',
            margin: '0 auto',
            padding: '40px 20px'
          }}
        >
          {/* Back Button */}
          <Link
            href="/alpha-desk/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: 'rgba(132, 204, 22, 0.1)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              borderRadius: '8px',
              color: '#FFD700',
              fontSize: '14px',
              fontWeight: '600',
              textDecoration: 'none',
              marginBottom: '32px',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              backdropFilter: 'blur(10px)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
              e.currentTarget.style.borderColor = '#FFD700';
              e.currentTarget.style.transform = 'translateX(-4px)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(132, 204, 22, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
              e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.3)';
              e.currentTarget.style.transform = 'translateX(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <ArrowLeft style={{ width: '16px', height: '16px' }} />
            Back to Feed
          </Link>

          {/* Article Header */}
          <article>
            {/* Category Badge */}
            <div
              style={{
                display: 'inline-block',
                padding: '6px 16px',
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.2))',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '20px',
                color: '#ef4444',
                fontSize: '12px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '24px',
                boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)'
              }}
            >
              {post.category}
            </div>

            {/* Title - EPIC Cyberpunk Style */}
            <h1
              style={{
                fontSize: 'clamp(32px, 5vw, 56px)',
                fontWeight: '900',
                lineHeight: '1.1',
                marginBottom: '24px',
                background: 'linear-gradient(135deg, #ffffff 0%, #FFD700 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                textShadow: '0 0 40px rgba(132, 204, 22, 0.3)',
                letterSpacing: '-0.02em'
              }}
            >
              {post.title}
            </h1>

            {/* Excerpt */}
            <p
              style={{
                fontSize: '20px',
                lineHeight: '1.6',
                color: '#999',
                marginBottom: '32px',
                fontWeight: '400'
              }}
            >
              {post.excerpt}
            </p>

            {/* Author & Meta Bar - CNN Professional Style */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                paddingBottom: '24px',
                borderBottom: '2px solid rgba(132, 204, 22, 0.2)',
                marginBottom: '40px'
              }}
            >
              {post.author ? (
                <Link
                  href={`/alpha-desk/profile/${typeof post.author === 'string' ? post.author : post.author.username}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    textDecoration: 'none'
                  }}
                >
                  <ProfileAvatar
                    username={typeof post.author === 'string' ? post.author : post.author.username}
                    displayName={typeof post.author === 'string' ? post.author : post.author.display_name}
                    avatarUrl={typeof post.author === 'object' ? post.author.avatar_url : ''}
                    selectedAvatar={typeof post.author === 'object' ? post.author.selected_avatar : undefined}
                    size={48}
                    isClickable={false}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '16px', fontWeight: '600', color: '#fff' }}>
                        {typeof post.author === 'string' ? post.author : post.author.display_name}
                      </span>
                      {(typeof post.author === 'object' && post.author.role === 'admin') && (
                        <BadgeCheck style={{ width: '18px', height: '18px', color: '#FFD700' }} />
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#666' }}>
                      <span style={{ color: '#FFD700' }}>
                        @{typeof post.author === 'string' ? post.author : post.author.username}
                      </span>
                      <span>·</span>
                      <span>{formatTimeAgo(post.created_at)}</span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div style={{ fontSize: '13px', color: '#666' }}>
                  {formatTimeAgo(post.created_at)}
                </div>
              )}

              {/* Stats & Share */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginLeft: 'auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#666', fontSize: '14px' }}>
                  <Eye style={{ width: '16px', height: '16px' }} />
                  <span>{post.views.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#FFD700', fontSize: '14px' }}>
                  <TrendingUp style={{ width: '16px', height: '16px' }} />
                  <span>{post.likes}</span>
                </div>

                {/* Tip Jar */}
                {isAuthenticated && currentUser !== (typeof post.author === 'string' ? post.author : post.author.username) && (
                  <TipButton 
                    recipientUsername={typeof post.author === 'string' ? post.author : post.author.username}
                    postId={post.id}
                    variant="compact"
                  />
                )}
                
                {/* Share Button */}
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setShareMenuOpen(!shareMenuOpen)}
                    style={{
                      padding: '8px 16px',
                      background: 'linear-gradient(135deg, #FFD700, #65a30d)',
                      border: 'none',
                      borderRadius: '20px',
                      color: '#000',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 4px 15px rgba(132, 204, 22, 0.3)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 25px rgba(132, 204, 22, 0.5)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 15px rgba(132, 204, 22, 0.3)';
                    }}
                  >
                    <Share2 style={{ width: '16px', height: '16px' }} />
                    Share
                  </button>

                  {/* Share Dropdown */}
                  {shareMenuOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '50px',
                        right: '0',
                        minWidth: '200px',
                        background: 'linear-gradient(135deg, rgba(15, 15, 15, 0.98), rgba(25, 25, 25, 0.98))',
                        border: '1px solid rgba(132, 204, 22, 0.3)',
                        borderRadius: '12px',
                        padding: '12px',
                        zIndex: 1000,
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(132, 204, 22, 0.2)',
                        backdropFilter: 'blur(10px)'
                      }}
                    >
                      <button
                        onClick={() => handleShare('twitter')}
                        style={{
                          width: '100%',
                          padding: '12px',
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
                          marginBottom: '4px',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Twitter style={{ width: '18px', height: '18px', color: '#1DA1F2' }} />
                        Twitter
                      </button>
                      <button
                        onClick={() => handleShare('facebook')}
                        style={{
                          width: '100%',
                          padding: '12px',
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
                          marginBottom: '4px',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Facebook style={{ width: '18px', height: '18px', color: '#4267B2' }} />
                        Facebook
                      </button>
                      <button
                        onClick={() => handleShare('linkedin')}
                        style={{
                          width: '100%',
                          padding: '12px',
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
                          marginBottom: '4px',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Linkedin style={{ width: '18px', height: '18px', color: '#0077B5' }} />
                        LinkedIn
                      </button>
                      <div
                        style={{
                          height: '1px',
                          background: 'rgba(132, 204, 22, 0.2)',
                          margin: '8px 0'
                        }}
                      />
                      <button
                        onClick={copyLink}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: 'transparent',
                          border: 'none',
                          color: copied ? '#FFD700' : '#fff',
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
                          e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Link2 style={{ width: '18px', height: '18px' }} />
                        {copied ? 'Copied!' : 'Copy Link'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Featured Image */}
            {post.featured_image && (
              <div
                style={{
                  width: '100%',
                  height: '500px',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  marginBottom: '48px',
                  border: '1px solid rgba(132, 204, 22, 0.2)',
                  boxShadow: '0 8px 40px rgba(0, 0, 0, 0.5), 0 0 60px rgba(132, 204, 22, 0.1)'
                }}
              >
                <img
                  src={post.featured_image}
                  alt={post.title}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              </div>
            )}

            {/* Article Content - Professional Markdown Rendering */}
            <div
              className="markdown-content"
              style={{
                fontSize: '19px',
                lineHeight: '1.8',
                color: '#ddd',
                fontFamily: 'Georgia, serif',
                marginBottom: '48px'
              }}
            >
              <MarkdownRenderer content={post.content} />
            </div>

            {/* Engagement Bar - EPIC Cyberpunk */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '24px',
                background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.8), rgba(30, 30, 30, 0.8))',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '16px',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), inset 0 0 40px rgba(132, 204, 22, 0.05)'
              }}
            >
              {/* Like Button */}
              <button
                onClick={() => handleReaction('like')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '14px 24px',
                  background: post.user_reaction === 'like' 
                    ? 'linear-gradient(135deg, #FFD700, #65a30d)'
                    : 'rgba(132, 204, 22, 0.1)',
                  border: `2px solid ${post.user_reaction === 'like' ? '#FFD700' : 'rgba(132, 204, 22, 0.3)'}`,
                  borderRadius: '12px',
                  color: post.user_reaction === 'like' ? '#000' : '#FFD700',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: post.user_reaction === 'like' 
                    ? '0 4px 20px rgba(132, 204, 22, 0.5)'
                    : 'none'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
                  e.currentTarget.style.boxShadow = '0 6px 30px rgba(132, 204, 22, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = post.user_reaction === 'like' 
                    ? '0 4px 20px rgba(132, 204, 22, 0.5)'
                    : 'none';
                }}
              >
                <ThumbsUp 
                  style={{ 
                    width: '20px', 
                    height: '20px',
                    fill: post.user_reaction === 'like' ? '#000' : 'transparent'
                  }} 
                />
                <span>{post.likes.toLocaleString()}</span>
              </button>

              {/* Dislike Button */}
              <button
                onClick={() => handleReaction('dislike')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '14px 24px',
                  background: post.user_reaction === 'dislike' 
                    ? 'linear-gradient(135deg, #ef4444, #D4A017)'
                    : 'rgba(239, 68, 68, 0.1)',
                  border: `2px solid ${post.user_reaction === 'dislike' ? '#ef4444' : 'rgba(239, 68, 68, 0.3)'}`,
                  borderRadius: '12px',
                  color: post.user_reaction === 'dislike' ? '#fff' : '#ef4444',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: post.user_reaction === 'dislike' 
                    ? '0 4px 20px rgba(239, 68, 68, 0.5)'
                    : 'none'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
                  e.currentTarget.style.boxShadow = '0 6px 30px rgba(239, 68, 68, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = post.user_reaction === 'dislike' 
                    ? '0 4px 20px rgba(239, 68, 68, 0.5)'
                    : 'none';
                }}
              >
                <ThumbsDown 
                  style={{ 
                    width: '20px', 
                    height: '20px',
                    fill: post.user_reaction === 'dislike' ? '#fff' : 'transparent'
                  }} 
                />
                <span>{post.dislikes.toLocaleString()}</span>
              </button>

              {/* Comment Count */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '14px 24px',
                  background: 'rgba(132, 204, 22, 0.05)',
                  border: '2px solid rgba(132, 204, 22, 0.2)',
                  borderRadius: '12px',
                  color: '#FFD700',
                  fontSize: '16px',
                  fontWeight: '700'
                }}
              >
                <MessageCircle style={{ width: '20px', height: '20px' }} />
                <span>{comments.length}</span>
              </div>

              {/* TIP JAR - EPIC 🏺 */}
              {isAuthenticated && currentUser !== post.author.username && (
                <div style={{ marginLeft: 'auto' }}>
                  <TipButton 
                    recipientUsername={post.author.username} 
                    postId={post.id}
                    variant="post"
                  />
                </div>
              )}
            </div>

            {/* Comments Section */}
            <div style={{ marginTop: '60px' }}>
            <h2 style={{ fontSize: '28px', fontWeight: '700', color: '#fff', marginBottom: '32px' }}>
              Comments ({comments.length})
            </h2>

            {/* Comment Form */}
            <div style={{ marginBottom: '40px' }}>
              <MentionTextarea
                value={newComment}
                onChange={setNewComment}
                placeholder="Share your thoughts... Type @ to mention users"
                maxLength={1000}
                minHeight="120px"
                disabled={submittingComment}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '2px solid rgba(132, 204, 22, 0.2)',
                }}
              />
              <button
                onClick={handleSubmitComment}
                disabled={!newComment.trim() || submittingComment}
                style={{
                  marginTop: '12px',
                  padding: '12px 32px',
                  background: newComment.trim() && !submittingComment
                    ? 'linear-gradient(135deg, #FFD700, #65a30d)'
                    : 'rgba(132, 204, 22, 0.3)',
                  border: 'none',
                  borderRadius: '8px',
                  color: newComment.trim() && !submittingComment ? '#000' : '#666',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: newComment.trim() && !submittingComment ? 'pointer' : 'not-allowed',
                  transition: 'all 0.3s ease'
                }}
              >
                {submittingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </div>

            {/* Comments List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {comments.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
                  No comments yet. Be the first to comment!
                </div>
              ) : (
                comments.map((comment) => {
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
                  
                  // Regular comment
                  return (
                    <div
                      key={comment.id}
                      style={{
                        padding: '20px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(132, 204, 22, 0.1)',
                        borderRadius: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                        <ProfileAvatar
                          username={typeof comment.author === 'string' ? comment.author : comment.author?.username || 'Unknown'}
                          displayName={typeof comment.author === 'string' ? comment.author : comment.author?.display_name || ''}
                          avatarUrl={typeof comment.author === 'object' ? comment.author?.avatar_url || '' : ''}
                          selectedAvatar={typeof comment.author === 'object' ? comment.author?.selected_avatar : undefined}
                          size={40}
                          isClickable={false}
                        />
                        <div>
                          <div style={{ color: '#FFD700', fontWeight: '600', fontSize: '15px' }}>
                            {typeof comment.author === 'string' 
                              ? `@${comment.author}`
                              : `@${comment.author?.username || 'Unknown'}`
                            }
                          </div>
                          <div style={{ color: '#666', fontSize: '13px' }}>
                            {formatTimeAgo(comment.created_at)}
                          </div>
                        </div>
                      </div>
                      <div style={{ color: '#ddd', fontSize: '15px', lineHeight: '1.6' }}>
                        <MarkdownRenderer content={comment.content} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          </article>
        </div>

        {/* Footer Spacer - Mobile Navigation Safe Zone */}
        <div style={{ height: '120px' }} />
      </div>
  );
}
