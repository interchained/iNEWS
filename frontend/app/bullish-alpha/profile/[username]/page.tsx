'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';
import { TipButton } from '@/app/news/components/TipButton';
import FollowButton from '@/app/news/components/FollowButton';
import FollowersModal from '@/app/news/components/FollowersModal';
import PostCard from '@/app/news/components/PostCard';
import ProfileFeed from '@/app/news/components/ProfileFeed';
import NewsEpicModal from '@/app/news/components/NewsEpicModal';
import PremiumBadge from '@/app/news/components/PremiumBadge';
import ProfileAvatar from '@/app/components/iNEWS/ProfileAvatar';
import MarkdownRenderer from '@/components/iNEWS/MarkdownRenderer';
import MentionTextarea from '@/app/components/iNEWS/MentionTextarea';
import EditProfile from '@/app/news/components/EditProfile';
import { 
  User, MapPin, Link as LinkIcon, Calendar, TrendingUp, 
  Eye, ThumbsUp, MessageCircle, DollarSign, Award, Settings,
  Twitter, Github, Linkedin, Edit2, Lock, Unlock, FileText,
  Edit3, BarChart3, Target, Zap, Send, Pin, PinOff, Heart,
  ChevronRight, Sparkles
} from 'lucide-react';



interface CreatorProfile {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  selected_avatar?: number;
  location: string;
  website: string;
  twitter: string;
  github: string;
  telegram: string;
  linkedin: string;
  show_earnings: boolean;
  role: string;
  created_at: string;
  post_count: number;
  follower_count: number;
  following_count: number;
  total_earnings?: number;
  balance?: number;
}

interface DashboardStats {
  earnings: {
    balance: number;
    total_earned: number;
    total_penalized: number;
    total_withdrawn: number;
    net_earnings: number;
  };
  content: {
    total_posts: number;
    total_views: number;
    total_likes: number;
    total_dislikes: number;
    total_comments: number;
    engagement_rate: number;
  };
  recent: {
    last_7_days_earnings: number;
  };
}

interface ChartData {
  date: string;
  earnings: number;
  label: string;
}

interface ProfilePost {
  id: string;
  from_username: string;
  from_display_name: string;
  from_avatar_url: string;
  to_username: string;
  content: string;
  created_at: string;
  likes: number;
  liked_by_current_user?: boolean;
}

interface FeedPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  featured_image: string;
  category: string;
  created_at: string;
  views: number;
  likes: number;
  dislikes: number;
  comment_count: number;
}

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  content: string;
  category: string;
  status: 'pending' | 'published' | 'rejected';
  author: string;
  created_at: string;
  views: number;
  likes: number;
}

export default function CreatorProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const username = params?.username as string;
  
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [referralStats, setReferralStats] = useState<any>(null);
  const [profilePosts, setProfilePosts] = useState<ProfilePost[]>([]);
  const [pinnedPosts, setPinnedPosts] = useState<any[]>([]);
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const [showError, setShowError] = useState(false);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [followersModalTab, setFollowersModalTab] = useState<'followers' | 'following'>('followers');
  const [subscription, setSubscription] = useState<any>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [launchpadKycStatus, setLaunchpadKycStatus] = useState<any>(null);
  
  // Wall post creation
  const [wallPostContent, setWallPostContent] = useState('');
  const [submittingWallPost, setSubmittingWallPost] = useState(false);
  const [copied, setCopied] = useState(false);
  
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
  
  const isOwnProfile = user?.username === username;

  useEffect(() => {
    setMounted(true);
    trackQuestVisit();
  }, []);

  useEffect(() => {
    if (username && mounted) {
      fetchAllData();
    }
  }, [username, user, isOwnProfile, mounted]);

  // 15-second timeout to show error if loading takes too long
  useEffect(() => {
    if (loading) {
      const timeout = setTimeout(() => {
        if (loading && !profile) {
          setShowError(true);
          setError('Creator not found - request timed out');
          setLoading(false);
        }
      }, 15000); // 15 seconds

      return () => clearTimeout(timeout);
    }
  }, [loading, profile]);

  // Track quest page visit
  const trackQuestVisit = async () => {
    try {
      const response = await fetch(
        `${getApiUrl()}/api/inews/quest/track-visit/profile`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' }
        }
      );
    } catch (error) {
      // Silently fail if not authenticated or quest tracking unavailable
    }
  };

  const fetchAllData = async () => {
    try {
      // Fetch profile
      const profileEndpoint = isOwnProfile
        ? `${getApiUrl()}/api/inews/profiles/${username}/own`
        : `${getApiUrl()}/api/inews/profiles/${username}`;
      
      const profileRes = await fetch(profileEndpoint, { credentials: 'include' });
      
      if (profileRes.ok) {
        const data = await profileRes.json();
        setProfile(data);
      } else {
        setError('Creator not found');
        setShowError(true);
        setLoading(false);
        return;
      }

      // Fetch dashboard stats (only for own profile)
      if (isOwnProfile) {
        const [statsRes, chartRes, referralRes, kycRes] = await Promise.all([
          fetch(`${getApiUrl()}/api/inews/dashboard/stats`, { credentials: 'include' }),
          fetch(`${getApiUrl()}/api/inews/dashboard/earnings-chart?days=7`, { credentials: 'include' }),
          fetch(`${getApiUrl()}/api/inews/auth/referral-stats`, { credentials: 'include' }),
          fetch(`${getApiUrl()}/api/launchpad/kyc/status`, { credentials: 'include' })
        ]);

        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data.stats);
        }

        if (chartRes.ok) {
          const data = await chartRes.json();
          setChartData(data.chart_data);
        }

        if (referralRes.ok) {
          const data = await referralRes.json();
          setReferralStats(data);
        }

        if (kycRes.ok) {
          const data = await kycRes.json();
          setLaunchpadKycStatus(data.kyc);
        }
      }

      // Fetch wall data + blog posts
      const [profilePostsRes, pinnedRes, feedPostsRes, blogPostsRes] = await Promise.all([
        fetch(`${getApiUrl()}/api/inews/profile-posts/${username}?limit=20`, { credentials: 'include' }),
        fetch(`${getApiUrl()}/api/inews/profile-posts/pinned/${username}`, { credentials: 'include' }),
        fetch(`${getApiUrl()}/api/inews/profile-posts/feed/${username}?limit=12`, { credentials: 'include' }),
        fetch(`${getApiUrl()}/api/inews/blog/posts-by-author/${username}?limit=12`, { credentials: 'include' })
      ]);

      if (profilePostsRes.ok) {
        const data = await profilePostsRes.json();
        setProfilePosts(data.posts);
      }

      if (pinnedRes.ok) {
        const data = await pinnedRes.json();
        setPinnedPosts(data.posts || []);
      }

      if (feedPostsRes.ok) {
        const data = await feedPostsRes.json();
        setFeedPosts(data.posts);
      }

      if (blogPostsRes.ok) {
        const data = await blogPostsRes.json();
        setBlogPosts(data.posts || []);
      }

      // Fetch subscription status (if authenticated)
      try {
        const subRes = await fetch(`${getApiUrl()}/api/inews/subscription/status`, {
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        if (subRes.ok) {
          const data = await subRes.json();
          setSubscription(data.status);
        }
      } catch (err) {
        console.error('Failed to load subscription:', err);
      }

      setLoading(false);
    } catch (err) {
      setError('Failed to load profile');
      setShowError(true);
      setLoading(false);
    }
  };

  const handleFollowChange = () => {
    fetchAllData();
  };

  const openFollowersModal = (tab: 'followers' | 'following') => {
    setFollowersModalTab(tab);
    setShowFollowersModal(true);
  };

  const submitWallPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallPostContent.trim() || !user) return;

    setSubmittingWallPost(true);
    try {
      const response = await fetch(`${getApiUrl()}/api/inews/profile-posts/create`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          profile_username: username,
          content: wallPostContent 
        })
      });

      if (response.ok) {
        setWallPostContent('');
        // Refresh profile posts
        const profilePostsRes = await fetch(`${getApiUrl()}/api/inews/profile-posts/${username}?limit=20`, {
          credentials: 'include'
        });
        if (profilePostsRes.ok) {
          const data = await profilePostsRes.json();
          setProfilePosts(data.posts);
        }
      }
    } catch (err) {
      console.error('Failed to post:', err);
    } finally {
      setSubmittingWallPost(false);
    }
  };

  const handleWallPostLike = async (postId: string, reactionType: 'like' | 'dislike') => {
    // Wall posts only support likes, ignore dislikes
    if (reactionType === 'dislike') return;

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/profile-posts/${postId}/like`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setProfilePosts(profilePosts.map(p => p.id === postId ? {
          ...p,
          likes: data.likes,
          liked_by_current_user: data.liked
        } : p));
      }
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const toggleLike = async (postId: string) => {
    if (!user) return;
    
    try {
      const token = localStorage.getItem('inews_token');
      const response = await fetch(`${getApiUrl()}/api/inews/profile-posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        // Refresh profile posts
        const profilePostsRes = await fetch(`${getApiUrl()}/api/inews/profile-posts/${username}?limit=20`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (profilePostsRes.ok) {
          const data = await profilePostsRes.json();
          setProfilePosts(data.posts);
        }
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  const togglePin = async (postType: string, postId: string, currentlyPinned: boolean) => {
    if (!user) return;
    
    try {
      const token = localStorage.getItem('inews_token');
      const endpoint = currentlyPinned
        ? `${getApiUrl()}/api/inews/profile-posts/pin/${postType}/${postId}`
        : `${getApiUrl()}/api/inews/profile-posts/pin`;
      
      const response = await fetch(endpoint, {
        method: currentlyPinned ? 'DELETE' : 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: currentlyPinned ? undefined : JSON.stringify({
          post_id: postId,
          post_type: postType
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        // Refresh pinned posts
        const pinnedRes = await fetch(`${getApiUrl()}/api/inews/profile-posts/pinned/${username}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (pinnedRes.ok) {
          const data = await pinnedRes.json();
          setPinnedPosts(data.posts || []);
        }
        
        // Show success modal
        setModalState({
          isOpen: true,
          type: 'success',
          title: currentlyPinned ? '📌 Post Unpinned' : '📌 Post Pinned',
          message: currentlyPinned 
            ? 'Post removed from pinned section'
            : result.message || 'Post pinned to your profile',
          details: currentlyPinned 
            ? undefined
            : `${result.pinned_count || 1}/${result.max_pins || 1} pins used`
        });
      } else {
        const error = await response.json();
        setModalState({
          isOpen: true,
          type: 'error',
          title: '❌ Pin Failed',
          message: error.detail || 'Failed to pin/unpin post',
          details: 'Please try again or contact support if the issue persists'
        });
      }
    } catch (err) {
      console.error('Failed to toggle pin:', err);
    }
  };

  const copyReferralLink = () => {
    if (referralStats?.invite_code) {
      const link = `${window.location.origin}/news/auth/register?ref=${referralStats.invite_code}`;
      navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Show loading shimmer
  if (loading && !showError) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
        color: 'white'
      }}>
        {/* Navigation Shimmer */}
        <nav style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(16px)',
          background: 'rgba(0, 0, 0, 0.5)',
          position: 'sticky',
          top: 0,
          zIndex: 40
        }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  animation: 'pulse 2s ease-in-out infinite'
                }}></div>
                <div style={{
                  width: '80px',
                  height: '20px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '4px',
                  animation: 'pulse 2s ease-in-out infinite'
                }}></div>
              </div>
            </div>
          </div>
        </nav>

        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px' }}>
          {/* Hero Shimmer */}
          <div style={{ position: 'relative', marginBottom: '32px' }}>
            <div style={{
              height: '256px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '24px',
              marginBottom: '-80px',
              animation: 'pulse 2s ease-in-out infinite'
            }}></div>

            <div style={{
              position: 'relative',
              backdropFilter: 'blur(16px)',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '16px',
              padding: '32px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
            }}>
              <div style={{ display: 'flex', gap: '24px', alignItems: 'start' }}>
                {/* Avatar Shimmer */}
                <div style={{
                  width: '128px',
                  height: '128px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '50%',
                  animation: 'pulse 2s ease-in-out infinite'
                }}></div>

                {/* Info Shimmer */}
                <div style={{ flex: 1 }}>
                  <div style={{
                    width: '60%',
                    height: '36px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    marginBottom: '12px',
                    animation: 'pulse 2s ease-in-out infinite'
                  }}></div>
                  <div style={{
                    width: '40%',
                    height: '20px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '4px',
                    marginBottom: '16px',
                    animation: 'pulse 2s ease-in-out infinite'
                  }}></div>
                  <div style={{
                    width: '80%',
                    height: '16px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '4px',
                    marginBottom: '8px',
                    animation: 'pulse 2s ease-in-out infinite'
                  }}></div>
                  <div style={{
                    width: '70%',
                    height: '16px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '4px',
                    animation: 'pulse 2s ease-in-out infinite'
                  }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Content Shimmer */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '16px',
                padding: '24px',
                height: '200px',
                animation: 'pulse 2s ease-in-out infinite',
                animationDelay: `${i * 0.2}s`
              }}></div>
            ))}
          </div>
        </div>

        <style>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
      </div>
    );
  }

  // Show error if actually failed
  if (showError && error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}>
        <div style={{
          backdropFilter: 'blur(16px)',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
          maxWidth: '448px'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <User style={{ width: '32px', height: '32px', color: 'white' }} />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: 'white', marginBottom: '8px' }}>
            Creator Not Found
          </h1>
          <p style={{ color: '#a1a1aa', marginBottom: '24px' }}>{error}</p>
          <Link 
            href="/bullish-alpha"
            style={{
              display: 'inline-block',
              padding: '12px 24px',
              background: 'linear-gradient(90deg, #FFD700 0%, #22c55e 100%)',
              color: 'black',
              fontWeight: 'bold',
              borderRadius: '8px',
              textDecoration: 'none'
            }}
          >
            Back to News
          </Link>
        </div>
      </div>
    );
  }

  // If no profile after loading completes, show error
  if (!profile) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}>
        <div style={{
          backdropFilter: 'blur(16px)',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
          maxWidth: '448px'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <User style={{ width: '32px', height: '32px', color: 'white' }} />
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: 'white', marginBottom: '8px' }}>
            Creator Not Found
          </h1>
          <p style={{ color: '#a1a1aa', marginBottom: '24px' }}>Unable to load profile</p>
          <Link 
            href="/bullish-alpha"
            style={{
              display: 'inline-block',
              padding: '12px 24px',
              background: 'linear-gradient(90deg, #FFD700 0%, #22c55e 100%)',
              color: 'black',
              fontWeight: 'bold',
              borderRadius: '8px',
              textDecoration: 'none'
            }}
          >
            Back to News
          </Link>
        </div>
      </div>
    );
  }

  const joinDate = new Date(profile.created_at).toLocaleDateString('en-US', { 
    month: 'short', 
    year: 'numeric' 
  });

  const maxEarnings = chartData.length > 0 ? Math.max(...chartData.map(d => d.earnings), 1) : 1;

  const isPostPinned = (postType: string, postId: string) => {
    return pinnedPosts?.some(p => p.post_type === postType && p.post_id === postId) || false;
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
      color: 'white'
    }}>
      {/* Navigation */}
      <nav style={{
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(16px)',
        background: 'rgba(0, 0, 0, 0.5)',
        position: 'sticky',
        top: 0,
        zIndex: 40
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
            <Link href="/bullish-alpha" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
              <div style={{
                width: '32px',
                height: '32px',
                background: 'linear-gradient(135deg, #a3e635 0%, #22c55e 100%)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'transform 0.2s'
              }}>
                <span style={{ color: 'black', fontWeight: 'bold', fontSize: '14px' }}>iN</span>
              </div>
              <span style={{ fontWeight: 'bold', color: 'white' }}>iNEWS</span>
            </Link>
            
            {isOwnProfile && (
              <Link 
                href="/bullish-alpha/settings"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: 'white',
                  transition: 'background 0.2s'
                }}
              >
                <Settings style={{ width: '16px', height: '16px' }} />
                <span>Settings</span>
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px' }}>
        {/* EPIC Hero Section */}
        <div style={{ position: 'relative', marginBottom: '32px', animation: 'fadeIn 0.8s ease-out' }}>
          {/* Cover gradient */}
          <div style={{
            height: '256px',
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2) 0%, rgba(239, 68, 68, 0.2) 50%, rgba(168, 85, 247, 0.2) 100%)',
            borderRadius: '24px',
            marginBottom: '-80px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'url(/grid.svg)',
              opacity: 0.1
            }}></div>
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,1) 0%, transparent 50%, transparent 100%)'
            }}></div>
          </div>

          {/* Profile Card */}
          <div style={{
            position: 'relative',
            backdropFilter: 'blur(16px)',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Avatar with Picker */}
              <div style={{ position: 'relative', width: 'fit-content' }}>
                <div style={{
                  position: 'absolute',
                  inset: '-4px',
                  background: 'linear-gradient(90deg, #FFD700 0%, #ef4444 50%, #FFD700 100%)',
                  borderRadius: '50%',
                  filter: 'blur(8px)',
                  opacity: 0.75,
                  animation: 'pulse 2s ease-in-out infinite'
                }}></div>
                <div style={{ position: 'relative' }}>
                  <ProfileAvatar
                    username={profile.username}
                    displayName={profile.display_name}
                    avatarUrl={profile.avatar_url}
                    selectedAvatar={profile.selected_avatar}
                    size={128}
                    isClickable={true}
                    currentUsername={user?.username}
                    onAvatarChange={(avatarId) => {
                      setProfile(prev => prev ? { ...prev, selected_avatar: avatarId } : null);
                    }}
                  />
                </div>
              </div>

              {/* Info */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: '16px', marginBottom: '12px' }}>
                  <div>
                    <h1 style={{
                      fontSize: '36px',
                      fontWeight: 'bold',
                      background: 'linear-gradient(90deg, white 0%, #a3e635 50%, white 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      marginBottom: '4px'
                    }}>
                      {profile.display_name || profile.username}
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#a1a1aa', flexWrap: 'wrap' }}>
                      <span>@{profile.username}</span>
                      {subscription?.is_premium && (
                        <PremiumBadge size="small" />
                      )}
                      {profile.role === 'admin' && (
                        <span style={{
                          padding: '2px 8px',
                          background: 'linear-gradient(90deg, #ef4444 0%, #f97316 100%)',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          borderRadius: '9999px'
                        }}>
                          ADMIN
                        </span>
                      )}
                      {profile.show_earnings ? (
                        <Unlock style={{ width: '16px', height: '16px', color: '#FFD700' }} />
                      ) : (
                        <Lock style={{ width: '16px', height: '16px', color: '#71717a' }} />
                      )}
                    </div>
                  </div>
                </div>

                {profile.bio && (
                  <p style={{ color: '#d4d4d8', marginBottom: '16px', maxWidth: '100%', lineHeight: '1.625' }}>
                    {profile.bio}
                  </p>
                )}

                {/* Meta Info */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '14px', color: '#a1a1aa', marginBottom: '16px', alignItems: 'center' }}>
                  {profile.location && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin style={{ width: '16px', height: '16px' }} />
                      <span>{profile.location}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar style={{ width: '16px', height: '16px' }} />
                    <span>Joined {joinDate}</span>
                  </div>
                  
                  {/* Edit Profile Button - Only show on own profile */}
                  {isOwnProfile && (
                    <>
                      <button
                        onClick={() => setShowEditProfile(true)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.15) 100%)',
                          border: '1.5px solid #10b981',
                          borderRadius: '20px',
                          color: '#10b981',
                          fontSize: '13px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(5, 150, 105, 0.25) 100%)';
                          e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.4)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.15) 100%)';
                          e.currentTarget.style.boxShadow = '0 0 15px rgba(16, 185, 129, 0.2)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <Edit2 style={{ width: '14px', height: '14px' }} />
                        Edit Profile
                      </button>
                      
                      <Link
                        href="/launchpad/kyc"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          background: launchpadKycStatus?.status === 'approved' 
                            ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.15) 100%)'
                            : launchpadKycStatus?.status === 'pending'
                            ? 'linear-gradient(135deg, rgba(240, 185, 11, 0.15) 0%, rgba(202, 138, 4, 0.15) 100%)'
                            : 'linear-gradient(135deg, rgba(240, 185, 11, 0.15) 0%, rgba(202, 138, 4, 0.15) 100%)',
                          border: launchpadKycStatus?.status === 'approved'
                            ? '1.5px solid #10b981'
                            : '1.5px solid #f0b90b',
                          borderRadius: '20px',
                          color: launchpadKycStatus?.status === 'approved' ? '#10b981' : '#f0b90b',
                          fontSize: '13px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: launchpadKycStatus?.status === 'approved'
                            ? '0 0 15px rgba(16, 185, 129, 0.2)'
                            : '0 0 15px rgba(240, 185, 11, 0.2)',
                          textDecoration: 'none'
                        }}
                      >
                        <Sparkles style={{ width: '14px', height: '14px' }} />
                        {launchpadKycStatus?.status === 'approved' 
                          ? '✅ iLaunch Fundraiser KYC Verified'
                          : launchpadKycStatus?.status === 'pending'
                          ? '⏳ iLaunch Fundraiser KYC Pending'
                          : '🚀 Submit iLaunch Fundraiser KYC'}
                      </Link>
                    </>
                  )}
                </div>

                {/* Social Links - Bloomberg Terminal 3.0 Style */}
                {(profile.website || profile.twitter || profile.github || profile.telegram || profile.linkedin) && (
                  <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    {profile.website && (
                      <a 
                        href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{
                          padding: '10px',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '10px',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 0 10px rgba(16, 185, 129, 0.15)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)';
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.boxShadow = '0 0 10px rgba(16, 185, 129, 0.15)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <LinkIcon style={{ width: '18px', height: '18px', color: '#10b981' }} />
                      </a>
                    )}
                    {profile.twitter && (
                      <a 
                        href={`https://twitter.com/${profile.twitter.replace('@', '')}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{
                          padding: '10px',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '10px',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 0 10px rgba(16, 185, 129, 0.15)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)';
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.boxShadow = '0 0 10px rgba(16, 185, 129, 0.15)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <Twitter style={{ width: '18px', height: '18px', color: '#10b981' }} />
                      </a>
                    )}
                    {profile.github && (
                      <a 
                        href={`https://github.com/${profile.github.replace('@', '')}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{
                          padding: '10px',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '10px',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 0 10px rgba(16, 185, 129, 0.15)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)';
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.boxShadow = '0 0 10px rgba(16, 185, 129, 0.15)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <Github style={{ width: '18px', height: '18px', color: '#10b981' }} />
                      </a>
                    )}
                    {profile.telegram && (
                      <a 
                        href={`https://t.me/${profile.telegram.replace('@', '')}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{
                          padding: '10px',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '10px',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 0 10px rgba(16, 185, 129, 0.15)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)';
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.boxShadow = '0 0 10px rgba(16, 185, 129, 0.15)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <Send style={{ width: '18px', height: '18px', color: '#10b981' }} />
                      </a>
                    )}
                    {profile.linkedin && (
                      <a 
                        href={`https://linkedin.com/in/${profile.linkedin}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        style={{
                          padding: '10px',
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '10px',
                          transition: 'all 0.2s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 0 10px rgba(16, 185, 129, 0.15)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.2) 100%)';
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                          e.currentTarget.style.boxShadow = '0 0 10px rgba(16, 185, 129, 0.15)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <Linkedin style={{ width: '18px', height: '18px', color: '#10b981' }} />
                      </a>
                    )}
                  </div>
                )}
                
                {/* Follow & Tip Buttons - Only show for other users */}
                {!isOwnProfile && user && (
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <FollowButton 
                      targetUsername={profile.username} 
                      onFollowChange={handleFollowChange}
                    />
                    <TipButton recipientUsername={profile.username} variant="profile" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions - Own Profile Only */}
        {isOwnProfile && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '32px',
            animation: 'fadeInUp 0.6s ease-out 0.1s backwards'
          }}>
            <Link
              href="/bullish-alpha/blog/create"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '12px',
                textDecoration: 'none',
                transition: 'all 0.3s',
                gap: '8px'
              }}
            >
              <Edit3 style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              <span style={{ color: 'white', fontWeight: 'bold' }}>Create Post</span>
            </Link>

            <Link
              href="/bullish-alpha/blog/manage"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(96, 165, 250, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
                border: '1px solid rgba(96, 165, 250, 0.3)',
                borderRadius: '12px',
                textDecoration: 'none',
                transition: 'all 0.3s',
                gap: '8px'
              }}
            >
              <FileText style={{ width: '24px', height: '24px', color: '#60a5fa' }} />
              <span style={{ color: 'white', fontWeight: 'bold' }}>Manage Posts</span>
            </Link>

            <Link
              href="/bullish-alpha/settings"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(147, 51, 234, 0.05) 100%)',
                border: '1px solid rgba(168, 85, 247, 0.3)',
                borderRadius: '12px',
                textDecoration: 'none',
                transition: 'all 0.3s',
                gap: '8px'
              }}
            >
              <Settings style={{ width: '24px', height: '24px', color: '#a855f7' }} />
              <span style={{ color: 'white', fontWeight: 'bold' }}>Settings</span>
            </Link>
          </div>
        )}

        {/* EPIC Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px',
          marginBottom: '32px',
          animation: 'fadeInUp 0.6s ease-out 0.2s backwards'
        }}>
          {/* Posts */}
          <div style={{
            backdropFilter: 'blur(16px)',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            padding: '24px',
            transition: 'all 0.3s'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <Edit2 style={{ width: '20px', height: '20px', color: '#FFD700' }} />
              <TrendingUp style={{ width: '16px', height: '16px', color: '#71717a' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>{profile.post_count}</div>
            <div style={{ fontSize: '14px', color: '#a1a1aa' }}>Posts</div>
          </div>

          {/* Followers */}
          <div 
            onClick={() => openFollowersModal('followers')}
            style={{
              backdropFilter: 'blur(16px)',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              padding: '24px',
              transition: 'all 0.3s',
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <User style={{ width: '20px', height: '20px', color: '#a78bfa' }} />
              <TrendingUp style={{ width: '16px', height: '16px', color: '#71717a' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>{profile.follower_count}</div>
            <div style={{ fontSize: '14px', color: '#a1a1aa' }}>Followers</div>
          </div>

          {/* Following */}
          <div 
            onClick={() => openFollowersModal('following')}
            style={{
              backdropFilter: 'blur(16px)',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              padding: '24px',
              transition: 'all 0.3s',
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <User style={{ width: '20px', height: '20px', color: '#60a5fa' }} />
              <TrendingUp style={{ width: '16px', height: '16px', color: '#71717a' }} />
            </div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>{profile.following_count}</div>
            <div style={{ fontSize: '14px', color: '#a1a1aa' }}>Following</div>
          </div>

          {/* Additional Stats for Own Profile */}
          {isOwnProfile && stats && (
            <>
              {/* Balance - Clickable to Wallet */}
              <Link
                href="/bullish-alpha/wallet"
                style={{
                  textDecoration: 'none',
                  display: 'block',
                  backdropFilter: 'blur(16px)',
                  background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2) 0%, rgba(34, 197, 94, 0.1) 100%)',
                  border: '1px solid rgba(132, 204, 22, 0.3)',
                  borderRadius: '12px',
                  padding: '24px',
                  transition: 'all 0.3s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(132, 204, 22, 0.3)';
                  e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <DollarSign style={{ width: '20px', height: '20px', color: '#FFD700' }} />
                  <Zap style={{ width: '16px', height: '16px', color: '#FFD700' }} />
                </div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: 'bold',
                  background: 'linear-gradient(90deg, #a3e635 0%, #22c55e 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  marginBottom: '4px'
                }}>
                  ${(stats?.earnings?.balance || 0).toFixed(2)} <span style={{ fontSize: '20px', opacity: 0.8 }}>USDx</span>
                </div>
                <div style={{ fontSize: '14px', color: 'rgba(132, 204, 22, 0.8)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Balance
                  <ChevronRight style={{ width: '14px', height: '14px', opacity: 0.7 }} />
                </div>
              </Link>

              {/* Total Earned */}
              <div style={{
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2) 0%, rgba(22, 163, 74, 0.1) 100%)',
                border: '1px solid rgba(34, 197, 94, 0.3)',
                borderRadius: '12px',
                padding: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Award style={{ width: '20px', height: '20px', color: '#22c55e' }} />
                  <TrendingUp style={{ width: '16px', height: '16px', color: '#22c55e' }} />
                </div>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#22c55e', marginBottom: '4px' }}>
                  ${(stats?.earnings?.total_earned || 0).toFixed(2)} <span style={{ fontSize: '20px', opacity: 0.8 }}>USDx</span>
                </div>
                <div style={{ fontSize: '14px', color: 'rgba(34, 197, 94, 0.8)' }}>Total Earned</div>
              </div>

              {/* Total Views */}
              <div style={{
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(96, 165, 250, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
                border: '1px solid rgba(96, 165, 250, 0.2)',
                borderRadius: '12px',
                padding: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Eye style={{ width: '20px', height: '20px', color: '#60a5fa' }} />
                  <TrendingUp style={{ width: '16px', height: '16px', color: '#71717a' }} />
                </div>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>
                  {(stats?.content?.total_views || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '14px', color: '#a1a1aa' }}>Total Views</div>
              </div>

              {/* Total Likes */}
              <div style={{
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.05) 100%)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '12px',
                padding: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <ThumbsUp style={{ width: '20px', height: '20px', color: '#ef4444' }} />
                  <Heart style={{ width: '16px', height: '16px', color: '#ef4444' }} />
                </div>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>
                  {(stats?.content?.total_likes || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '14px', color: '#a1a1aa' }}>Total Likes</div>
              </div>

              {/* Engagement Rate */}
              <div style={{
                backdropFilter: 'blur(16px)',
                background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(147, 51, 234, 0.05) 100%)',
                border: '1px solid rgba(168, 85, 247, 0.2)',
                borderRadius: '12px',
                padding: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <Target style={{ width: '20px', height: '20px', color: '#a855f7' }} />
                  <Sparkles style={{ width: '16px', height: '16px', color: '#a855f7' }} />
                </div>
                <div style={{ fontSize: '32px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>
                  {(stats?.content?.engagement_rate || 0).toFixed(1)}%
                </div>
                <div style={{ fontSize: '14px', color: '#a1a1aa' }}>Engagement</div>
              </div>
            </>
          )}

          {/* Public Earnings for Others */}
          {!isOwnProfile && (profile.show_earnings && profile.total_earnings !== undefined) && (
            <div style={{
              backdropFilter: 'blur(16px)',
              background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2) 0%, rgba(34, 197, 94, 0.1) 100%)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              borderRadius: '12px',
              padding: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <DollarSign style={{ width: '20px', height: '20px', color: '#FFD700' }} />
                <Award style={{ width: '16px', height: '16px', color: '#FFD700' }} />
              </div>
              <div style={{
                fontSize: '32px',
                fontWeight: 'bold',
                background: 'linear-gradient(90deg, #a3e635 0%, #22c55e 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: '4px'
              }}>
                ${profile.total_earnings.toFixed(2)}
              </div>
              <div style={{ fontSize: '14px', color: 'rgba(132, 204, 22, 0.8)' }}>Total Earned</div>
            </div>
          )}
        </div>

        {/* Earnings Chart - Own Profile Only */}
        {isOwnProfile && chartData.length > 0 && (
          <div style={{
            backdropFilter: 'blur(16px)',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '32px',
            animation: 'fadeInUp 0.6s ease-out 0.3s backwards'
          }}>
            <h2 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: 'white',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <BarChart3 style={{ width: '24px', height: '24px', color: '#FFD700' }} />
              Earnings (Last 7 Days)
            </h2>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', height: '200px' }}>
              {chartData.map((day, idx) => (
                <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    width: '100%'
                  }}>
                    <div
                      style={{
                        height: `${(day.earnings / maxEarnings) * 100}%`,
                        background: day.earnings > 0
                          ? 'linear-gradient(to top, #FFD700, #a3e635)'
                          : 'rgba(255, 255, 255, 0.1)',
                        borderRadius: '4px',
                        minHeight: '4px',
                        position: 'relative',
                        transition: 'all 0.3s'
                      }}
                      title={`$${day.earnings.toFixed(2)}`}
                    >
                      {day.earnings > 0 && (
                        <div style={{
                          position: 'absolute',
                          top: '-24px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          color: '#FFD700',
                          whiteSpace: 'nowrap'
                        }}>
                          ${day.earnings.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '12px', color: '#71717a', textAlign: 'center' }}>
                    {day.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Referral Program - Own Profile Only */}
        {isOwnProfile && referralStats && (
          <div style={{
            backdropFilter: 'blur(16px)',
            background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
            border: '2px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '16px',
            padding: '32px',
            marginBottom: '32px',
            position: 'relative',
            overflow: 'hidden',
            animation: 'fadeInUp 0.6s ease-out 0.4s backwards'
          }}>
            <div style={{
              position: 'absolute',
              top: '-50%',
              right: '-10%',
              width: '400px',
              height: '400px',
              background: 'radial-gradient(circle, rgba(132, 204, 22, 0.1) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}></div>

            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <div style={{
                  padding: '12px',
                  background: 'linear-gradient(135deg, #FFD700 0%, #22c55e 100%)',
                  borderRadius: '12px',
                  boxShadow: '0 0 24px rgba(132, 204, 22, 0.4)'
                }}>
                  <Zap style={{ width: '24px', height: '24px', color: 'black' }} />
                </div>
                <div>
                  <h3 style={{
                    fontSize: '24px',
                    fontWeight: 'bold',
                    background: 'linear-gradient(90deg, #a3e635 0%, #22c55e 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}>
                    Referral Program
                  </h3>
                  <p style={{ fontSize: '14px', color: 'rgba(132, 204, 22, 0.7)' }}>
                    Invite creators and earn rewards
                  </p>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '16px',
                marginBottom: '24px'
              }}>
                <div style={{
                  padding: '16px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  borderRadius: '12px',
                  border: '1px solid rgba(132, 204, 22, 0.2)'
                }}>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#FFD700', marginBottom: '4px' }}>
                    {referralStats?.total_referrals || 0}
                  </div>
                  <div style={{ fontSize: '13px', color: 'rgba(132, 204, 22, 0.7)' }}>
                    Total Referrals
                  </div>
                </div>

                <div style={{
                  padding: '16px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  borderRadius: '12px',
                  border: '1px solid rgba(132, 204, 22, 0.2)'
                }}>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#22c55e', marginBottom: '4px' }}>
                    ${referralStats.total_referral_earnings?.toFixed(2) || '0.00'}
                  </div>
                  <div style={{ fontSize: '13px', color: 'rgba(34, 197, 94, 0.7)' }}>
                    Earnings from Referrals
                  </div>
                </div>
              </div>

              <div style={{
                padding: '16px',
                background: 'rgba(0, 0, 0, 0.4)',
                borderRadius: '12px',
                border: '1px solid rgba(132, 204, 22, 0.3)'
              }}>
                <div style={{ fontSize: '13px', color: 'rgba(132, 204, 22, 0.7)', marginBottom: '8px' }}>
                  Your Referral Link
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/news/auth/register?ref=${referralStats?.invite_code || ''}`}
                    style={{
                      flex: 1,
                      padding: '12px',
                      background: 'rgba(0, 0, 0, 0.5)',
                      border: '1px solid rgba(132, 204, 22, 0.3)',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '14px'
                    }}
                  />
                  <button
                    onClick={copyReferralLink}
                    style={{
                      padding: '12px 24px',
                      background: copied
                        ? 'linear-gradient(90deg, #22c55e 0%, #16a34a 100%)'
                        : 'linear-gradient(90deg, #FFD700 0%, #22c55e 100%)',
                      color: 'black',
                      fontWeight: 'bold',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {copied ? '✓ Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========== EPIC PROFILE WALL ========== */}
        <div style={{
          backdropFilter: 'blur(16px)',
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '32px',
          animation: 'fadeInUp 0.6s ease-out 0.5s backwards'
        }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            background: 'linear-gradient(90deg, white 0%, #a3e635 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Sparkles style={{ width: '24px', height: '24px', color: '#FFD700' }} />
            Profile Wall
          </h2>

          {/* Post Creation Form - For logged in users only */}
          {user && (
            <form onSubmit={submitWallPost} style={{ marginBottom: '32px' }}>
              <div style={{
                backdropFilter: 'blur(8px)',
                background: 'rgba(132, 204, 22, 0.05)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                borderRadius: '12px',
                padding: '20px'
              }}>
                <MentionTextarea
                  value={wallPostContent}
                  onChange={setWallPostContent}
                  placeholder={isOwnProfile ? `Share something on your wall... Type @ to mention users` : `Leave a message on @${profile.username}'s wall... Type @ to mention users`}
                  maxLength={500}
                  minHeight="100px"
                  style={{
                    marginBottom: '12px'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: '#71717a' }}>
                    {wallPostContent.length}/500
                  </span>
                  <button
                    type="submit"
                    disabled={!wallPostContent.trim() || submittingWallPost}
                    style={{
                      padding: '10px 20px',
                      background: wallPostContent.trim() && !submittingWallPost
                        ? 'linear-gradient(90deg, #FFD700 0%, #22c55e 100%)'
                        : 'rgba(255, 255, 255, 0.1)',
                      color: wallPostContent.trim() && !submittingWallPost ? 'black' : '#71717a',
                      fontWeight: 'bold',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: wallPostContent.trim() && !submittingWallPost ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'all 0.2s'
                    }}
                  >
                    <Send style={{ width: '16px', height: '16px' }} />
                    {submittingWallPost ? 'Posting...' : 'Post'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Pinned Posts Section */}
          {pinnedPosts && pinnedPosts.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#FFD700',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Pin style={{ width: '18px', height: '18px' }} />
                Pinned
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {pinnedPosts.map((pinned) => {
                  if (pinned.post_type === 'profile' && pinned.profile_post) {
                    const post = pinned.profile_post;
                    return (
                      <div
                        key={`pinned-profile-${post.id}`}
                        style={{
                          padding: '20px',
                          background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
                          border: '2px solid rgba(132, 204, 22, 0.3)',
                          borderRadius: '12px',
                          position: 'relative'
                        }}
                      >
                        <div style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          padding: '4px 8px',
                          background: 'rgba(132, 204, 22, 0.2)',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          color: '#FFD700',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <Pin style={{ width: '12px', height: '12px' }} />
                          PINNED
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                          <ProfileAvatar
                            username={post.from_username}
                            displayName={post.from_display_name}
                            avatarUrl={post.from_avatar_url}
                            selectedAvatar={post.from_selected_avatar}
                            size={48}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                              <Link
                                href={`/bullish-alpha/profile/${post.from_username}`}
                                style={{
                                  fontWeight: 'bold',
                                  color: 'white',
                                  textDecoration: 'none',
                                  fontSize: '15px'
                                }}
                              >
                                {post.from_display_name || post.from_username}
                              </Link>
                              <span style={{ fontSize: '13px', color: '#71717a' }}>
                                @{post.from_username}
                              </span>
                            </div>
                            <div style={{ color: '#d4d4d8', lineHeight: '1.5', marginBottom: '12px' }}>
                              <MarkdownRenderer content={post.content} />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', color: '#71717a' }}>
                              <button
                                onClick={() => toggleLike(post.id)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: post.liked_by_current_user ? '#ef4444' : '#71717a',
                                  cursor: user ? 'pointer' : 'default',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  transition: 'color 0.2s'
                                }}
                                disabled={!user}
                              >
                                <Heart
                                  style={{
                                    width: '16px',
                                    height: '16px',
                                    fill: post.liked_by_current_user ? '#ef4444' : 'none'
                                  }}
                                />
                                <span>{post.likes}</span>
                              </button>
                              <span>{new Date(post.created_at).toLocaleDateString()}</span>
                              {isOwnProfile && (
                                <button
                                  onClick={() => togglePin('profile', post.id, true)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#FFD700',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '13px',
                                    fontWeight: 'bold'
                                  }}
                                >
                                  <PinOff style={{ width: '14px', height: '14px' }} />
                                  Unpin
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  } else if (pinned.post_type === 'feed' && pinned.feed_post) {
                    const post = pinned.feed_post;
                    return (
                      <Link
                        key={`pinned-feed-${post.id}`}
                        href={`/bullish-alpha/blog/${post.slug}`}
                        style={{
                          display: 'block',
                          padding: '20px',
                          background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(34, 197, 94, 0.05) 100%)',
                          border: '2px solid rgba(132, 204, 22, 0.3)',
                          borderRadius: '12px',
                          textDecoration: 'none',
                          position: 'relative',
                          transition: 'all 0.3s'
                        }}
                      >
                        <div style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          padding: '4px 8px',
                          background: 'rgba(132, 204, 22, 0.2)',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          color: '#FFD700',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <Pin style={{ width: '12px', height: '12px' }} />
                          PINNED
                        </div>

                        {post.featured_image && (
                          <div style={{
                            aspectRatio: '16/9',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            marginBottom: '16px'
                          }}>
                            <img
                              src={post.featured_image}
                              alt={post.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                        )}

                        <div style={{
                          display: 'inline-block',
                          padding: '4px 12px',
                          background: 'rgba(132, 204, 22, 0.2)',
                          color: '#FFD700',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          borderRadius: '9999px',
                          marginBottom: '12px'
                        }}>
                          {post.category}
                        </div>

                        <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: 'white', marginBottom: '8px' }}>
                          {post.title}
                        </h3>

                        {post.excerpt && (
                          <div style={{ fontSize: '14px', color: '#a1a1aa', marginBottom: '12px' }}>
                            <MarkdownRenderer content={post.excerpt} />
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', color: '#71717a' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Eye style={{ width: '14px', height: '14px' }} />
                            <span>{post.views}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <ThumbsUp style={{ width: '14px', height: '14px' }} />
                            <span>{post.likes}</span>
                          </div>
                          {isOwnProfile && (
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                togglePin('feed', post.id, true);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#FFD700',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '13px',
                                fontWeight: 'bold',
                                marginLeft: 'auto'
                              }}
                            >
                              <PinOff style={{ width: '14px', height: '14px' }} />
                              Unpin
                            </button>
                          )}
                        </div>
                      </Link>
                    );
                  }
                  return null;
                })}
              </div>
            </div>
          )}

          {/* Profile Posts Timeline */}
          {profilePosts.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: 'white',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <MessageCircle style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
                Wall Messages
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {profilePosts
                  .filter(post => !isPostPinned('profile', post.id))
                  .map((post) => (
                    <PostCard
                      key={post.id}
                      id={post.id}
                      content={post.content}
                      created_at={post.created_at}
                      likes={post.likes}
                      author={{
                        username: post.from_username,
                        display_name: post.from_display_name || post.from_username,
                        avatar_url: post.from_avatar_url || '',
                        selected_avatar: undefined,
                        role: 'user'
                      }}
                      onReaction={handleWallPostLike}
                      onPin={isOwnProfile ? (postId) => togglePin('profile', postId, isPostPinned('profile', post.id)) : undefined}
                      isPinned={isPostPinned('profile', post.id)}
                      type="wall"
                    />
                  ))}
              </div>
            </div>
          )}

          {/* User's Content Feed (Blog + Feed Posts) */}
          <div style={{ marginBottom: '32px' }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              background: 'linear-gradient(90deg, white 0%, #a3e635 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Edit3 style={{ width: '20px', height: '20px', color: '#FFD700' }} />
              {isOwnProfile ? 'My Content' : `@${username}'s Content`}
            </h3>
            <ProfileFeed username={username} />
          </div>

          {/* REMOVED: Separate feed posts section */}
          {false && feedPosts.length > 0 && (
            <div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: 'bold',
                color: 'white',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Edit2 style={{ width: '18px', height: '18px', color: '#a855f7' }} />
                {isOwnProfile ? 'My Feed Posts' : 'Feed Posts'}
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '20px'
              }}>
                {feedPosts.map((post, index) => (
                  <Link
                    key={post.id}
                    href={`/bullish-alpha/blog/${post.slug}`}
                    style={{
                      display: 'block',
                      backdropFilter: 'blur(8px)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      textDecoration: 'none',
                      transition: 'all 0.3s',
                      animation: `fadeInUp 0.5s ease-out ${index * 0.1}s backwards`
                    }}
                  >
                    {post.featured_image && (
                      <div style={{
                        aspectRatio: '16/9',
                        background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2) 0%, rgba(168, 85, 247, 0.2) 100%)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}>
                        <img 
                          src={post.featured_image} 
                          alt={post.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(0,0,0,1) 0%, transparent 50%, transparent 100%)'
                        }}></div>
                        <div style={{ position: 'absolute', top: '12px', left: '12px' }}>
                          <span style={{
                            padding: '6px 12px',
                            background: 'rgba(0, 0, 0, 0.8)',
                            backdropFilter: 'blur(4px)',
                            color: '#FFD700',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            borderRadius: '9999px',
                            border: '1px solid rgba(132, 204, 22, 0.3)'
                          }}>
                            {post.category}
                          </span>
                        </div>
                      </div>
                    )}

                    <div style={{ padding: '20px' }}>
                      <h3 style={{ fontWeight: 'bold', color: 'white', marginBottom: '8px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {post.title}
                      </h3>
                      
                      {post.excerpt && (
                        <p style={{ fontSize: '14px', color: '#a1a1aa', marginBottom: '16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {post.excerpt}
                        </p>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', color: '#71717a' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Eye style={{ width: '14px', height: '14px' }} />
                            <span>{post.views}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <ThumbsUp style={{ width: '14px', height: '14px' }} />
                            <span>{post.likes}</span>
                          </div>
                        </div>
                        {isOwnProfile && !isPostPinned('feed', post.id) && (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              togglePin('feed', post.id, false);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#71717a',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '12px',
                              transition: 'color 0.2s'
                            }}
                          >
                            <Pin style={{ width: '14px', height: '14px' }} />
                            Pin
                          </button>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {(profilePosts?.length === 0 || !profilePosts) && (feedPosts?.length === 0 || !feedPosts) && (pinnedPosts?.length === 0 || !pinnedPosts) && (blogPosts?.length === 0 || !blogPosts) && (
            <div style={{
              padding: '48px',
              textAlign: 'center',
              color: '#71717a'
            }}>
              <MessageCircle style={{ width: '48px', height: '48px', margin: '0 auto 16px', opacity: 0.5 }} />
              <p>No posts yet on this wall</p>
              {!isOwnProfile && user && (
                <p style={{ fontSize: '14px', marginTop: '8px' }}>
                  Be the first to leave a message!
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Followers/Following Modal */}
      {showFollowersModal && (
        <FollowersModal
          username={username}
          tab={followersModalTab}
          onClose={() => setShowFollowersModal(false)}
        />
      )}

      {/* EPIC Modal */}
      <NewsEpicModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState({ ...modalState, isOpen: false })}
        type={modalState.type}
        title={modalState.title}
        message={modalState.message}
        details={modalState.details}
      />

      {/* Edit Profile Modal */}
      {isOwnProfile && (
        <EditProfile
          isOpen={showEditProfile}
          onClose={() => setShowEditProfile(false)}
          currentProfile={{
            bio: profile?.bio || '',
            location: profile?.location || '',
            website: profile?.website || '',
            github: profile?.github || '',
            twitter: profile?.twitter || '',
            telegram: profile?.telegram || ''
          }}
          onUpdate={() => {
            setShowEditProfile(false);
            fetchAllData();
          }}
        />
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.75; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
