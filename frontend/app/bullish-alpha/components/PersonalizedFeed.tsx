"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import {
  Eye,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  ChevronDown,
  User,
  BadgeCheck,
  Settings,
  Star,
  Edit3,
  Trash2,
  Send,
  ExternalLink,
  LogOut,
  Clock,
  TrendingUp,
  Users,
  Rocket,
  Sparkles,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import MarkdownRenderer from "@/components/iNEWS/MarkdownRenderer";
import ProfileAvatar from "@/app/components/iNEWS/ProfileAvatar";
import NewsEpicModal from "./NewsEpicModal";
import PostCreateModal from "./PostCreateModal";
import PremiumUpsellModal from "./PremiumUpsellModal";
import PromotedPostCard from "./PromotedPostCard";

interface PostAuthor {
  username: string;
  display_name: string;
  avatar_url: string;
  selected_avatar?: number;
  role: string;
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
  user_reaction?: "like" | "dislike" | null;
}

interface PersonalizedFeedProps {
  mode?: "feed" | "drops";
}

type FeedFilter = "latest" | "trending" | "following" | "turbo" | "featured";

export default function PersonalizedFeed({
  mode = "feed",
}: PersonalizedFeedProps) {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [openMenus, setOpenMenus] = useState<Set<string>>(new Set());
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(
    new Set(),
  );
  const [premiumReactions, setPremiumReactions] = useState<{
    [key: string]: string;
  }>({});
  const [commentText, setCommentText] = useState<{ [key: string]: string }>({});
  const [submittingComment, setSubmittingComment] = useState<string | null>(
    null,
  );
  const [showToast, setShowToast] = useState(false);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("latest");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPremiumUpsell, setShowPremiumUpsell] = useState(false);
  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [flaggingPost, setFlaggingPost] = useState<string | null>(null);
  const [flagsRemaining, setFlagsRemaining] = useState(5);
  const [flaggedPosts, setFlaggedPosts] = useState<Set<string>>(new Set());
  const [viewedPosts, setViewedPosts] = useState<Set<string>>(new Set());

  // EPIC Modal State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: "success" | "error" | "info" | "warning";
    title: string;
    message: string;
    details?: string;
  }>({
    isOpen: false,
    type: "info",
    title: "",
    message: "",
  });

  const showModal = (
    type: "success" | "error" | "info" | "warning",
    title: string,
    message: string,
    details?: string,
  ) => {
    setModalState({ isOpen: true, type, title, message, details });
  };

  const closeModal = () => {
    setModalState({ ...modalState, isOpen: false });
  };

  useEffect(() => {
    loadFeed();

    // Load current user for both modes to check authentication
    loadCurrentUser();
  }, []);

  // Show Premium Upsell Modal for logged-in non-premium users (after delay)
  // Re-check subscription status on page visibility change (when user returns from subscription page)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && currentUser) {
        // User came back to this tab - check localStorage for subscription update flag
        const justSubscribed = localStorage.getItem("just_subscribed");
        if (justSubscribed) {
          localStorage.removeItem("just_subscribed");
          // Force close the modal immediately
          setShowPremiumUpsell(false);
          // Refresh the page to get updated user data
          window.location.reload();
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && !currentUser.is_premium) {
      const timer = setTimeout(() => {
        setShowPremiumUpsell(true);
      }, 5000); // Show after 5 seconds

      return () => clearTimeout(timer);
    } else if (currentUser && currentUser.is_premium) {
      // User is premium, make sure modal is closed
      setShowPremiumUpsell(false);
    }
  }, [currentUser]);

  // Reload feed when filter changes
  useEffect(() => {
    // Show loading shimmer immediately when filter changes
    setLoading(true);
    setPosts([]);
    setOffset(0);
    setHasMore(true);
    loadFeed();
  }, [feedFilter]);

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

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loadingMore, hasMore, offset]);

  // 👁️ AUTO VIEW TRACKING: Track views when posts become visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const postId = entry.target.getAttribute('data-post-id');
            const postType = entry.target.getAttribute('data-post-type'); // 'blog' or 'feed'
            
            if (postId && !viewedPosts.has(postId)) {
              // Mark as viewed immediately to prevent duplicate calls
              setViewedPosts(prev => new Set(prev).add(postId));
              
              // Determine correct endpoint based on post type
              // Blog posts (with slug) use blog endpoint, others use profile-posts endpoint
              const endpoint = postType === 'blog' 
                ? `${API_URL}/api/inews/blog/post/${postId}/view`
                : `${API_URL}/api/inews/profile-posts/${postId}/view`;
              
              // Track view in backend (counts towards quest!)
              axios.post(
                endpoint,
                {},
                { withCredentials: true }
              ).catch(err => {
                console.error(`Failed to track ${postType || 'unknown'} post view:`, err);
              });
            }
          }
        });
      },
      {
        threshold: 0.5, // Track when 50% of post is visible
        rootMargin: '0px'
      }
    );

    // Observe all post elements
    const postElements = document.querySelectorAll('[data-post-id]');
    postElements.forEach(el => observer.observe(el));

    return () => observer.disconnect();
  }, [posts, viewedPosts, API_URL]);

  const loadCurrentUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/inews/auth/me`, {
        withCredentials: true,
      });

      // Extract user from response (API returns { success: true, user: {...} })
      setCurrentUser(response.data.user || response.data);
    } catch (error) {
      // Silently fail if not authenticated
    }
  };

  // 💰 HELPER: Inject ad into posts array
  const injectAdIntoPosts = async (posts: FeedPost[]): Promise<FeedPost[]> => {
    try {
      // Fetch next ad from round-robin rotation
      const adResponse = await axios.get(`${API_URL}/api/inews/ads/next`);
      
      if (!adResponse.data?.success || !adResponse.data?.ad) {
        // No ads available, return posts as-is
        return posts;
      }

      const ad = adResponse.data.ad;
      
      // Create fake FeedPost for the ad
      const adPost: any = {
        id: ad.id,
        title: ad.title || "",
        content: ad.content || "",
        excerpt: ad.content?.substring(0, 150) || "",
        category: "Sponsored",
        created_at: ad.created_at || new Date().toISOString(),
        views: 0,
        likes: 0,
        dislikes: 0,
        comment_count: 0,
        featured: false,
        author: {
          username: ad.advertiser || "advertiser",
          display_name: ad.advertiser || "Advertiser",
          avatar_url: "",
          role: "user"
        },
        // Ad-specific fields
        is_ad: true,
        image_url: ad.image_url,
        cta_text: ad.cta_text,
        cta_url: ad.cta_url,
        advertiser: ad.advertiser,
        content_type: ad.content_type || "markdown"
      };

      // Inject ad at position 5 (after first 5 posts)
      const result = [...posts];
      if (result.length >= 5) {
        result.splice(5, 0, adPost);
      } else if (result.length > 0) {
        // If less than 5 posts, add at end
        result.push(adPost);
      }

      return result;
    } catch (error) {
      console.error("Error injecting ad:", error);
      // Return posts without ad if error occurs
      return posts;
    }
  };

  const loadFeed = async () => {
    try {
      // Use filter to determine endpoint (filter overrides mode)
      let endpoint = "";

      if (feedFilter === "trending") {
        endpoint = `${API_URL}/api/inews/profiles/feed/trending?limit=20&offset=0`;
      } else if (feedFilter === "following") {
        endpoint = `${API_URL}/api/inews/profiles/feed/personalized?limit=20&offset=0`;
      } else if (feedFilter === "turbo") {
        // Turbo: Existing personalized algorithm
        endpoint = `${API_URL}/api/inews/profiles/feed/personalized?limit=20&offset=0`;
      } else if (feedFilter === "featured") {
        // Featured: Admin-curated content only
        endpoint = `${API_URL}/api/inews/profiles/feed/featured?limit=20&offset=0`;
      } else {
        // Latest (default) - use drops endpoint if in drops mode, otherwise latest
        if (mode === "drops") {
          endpoint = `${API_URL}/api/inews/profiles/feed/drops?limit=20&offset=0`;
        } else {
          endpoint = `${API_URL}/api/inews/profiles/feed/latest?limit=20&offset=0`;
        }
      }

      const response = await axios.get(endpoint, { withCredentials: true });

      const newPosts = response.data.posts || [];

      // Load comment previews for ALL posts with comments (feed AND drops modes)
      const postsWithPreviews = await Promise.all(
        newPosts.map(async (post: FeedPost) => {
          if (post.comment_count > 0) {
            try {
              const commentsRes = await axios.get(
                `${API_URL}/api/inews/comments/post/${post.id}?limit=1`,
              );
              return { ...post, comments: commentsRes.data.comments || [] };
            } catch (error) {
              return post;
            }
          }
          return post;
        }),
      );

      // 💰 Inject ad into feed (every load)
      const postsWithAd = await injectAdIntoPosts(postsWithPreviews);

      setPosts(postsWithAd);
      setOffset(20);
      setHasMore(newPosts.length >= 20);
    } catch (error) {
      console.error("Error loading feed:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMorePosts = async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      // Use filter to determine endpoint (filter overrides mode)
      let endpoint = "";

      if (feedFilter === "trending") {
        endpoint = `${API_URL}/api/inews/profiles/feed/trending?limit=20&offset=${offset}`;
      } else if (feedFilter === "following") {
        endpoint = `${API_URL}/api/inews/profiles/feed/personalized?limit=20&offset=${offset}`;
      } else if (feedFilter === "turbo") {
        // Turbo: Existing personalized algorithm
        endpoint = `${API_URL}/api/inews/profiles/feed/personalized?limit=20&offset=${offset}`;
      } else if (feedFilter === "featured") {
        // Featured: Admin-curated content only
        endpoint = `${API_URL}/api/inews/profiles/feed/featured?limit=20&offset=${offset}`;
      } else {
        // Latest (default) - use drops endpoint if in drops mode, otherwise latest
        if (mode === "drops") {
          endpoint = `${API_URL}/api/inews/profiles/feed/drops?limit=20&offset=${offset}`;
        } else {
          endpoint = `${API_URL}/api/inews/profiles/feed/latest?limit=20&offset=${offset}`;
        }
      }

      const response = await axios.get(endpoint, { withCredentials: true });

      const newPosts = response.data.posts || [];

      // Load comment previews for new posts (both feed AND drops modes)
      const postsWithPreviews = await Promise.all(
        newPosts.map(async (post: FeedPost) => {
          if (post.comment_count > 0) {
            try {
              const commentsRes = await axios.get(
                `${API_URL}/api/inews/comments/post/${post.id}?limit=1`,
              );
              return { ...post, comments: commentsRes.data.comments || [] };
            } catch (error) {
              return post;
            }
          }
          return post;
        }),
      );

      if (postsWithPreviews.length > 0) {
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueNewPosts = postsWithPreviews.filter(
            (p) => !existingIds.has(p.id),
          );
          return [...prev, ...uniqueNewPosts];
        });
        setOffset((prev) => prev + 20);
        setHasMore(newPosts.length >= 20);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Error loading more posts:", error);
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
    const stripped = content.replace(/<[^>]*>/g, "");
    if (stripped.length <= limit) return stripped;
    return stripped.substring(0, limit) + "...";
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return "just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes === 1) return "1 minute ago";
    if (minutes < 60) return `${minutes} minutes ago`;

    const hours = Math.floor(minutes / 60);
    if (hours === 1) return "1 hour ago";
    if (hours < 24) return `${hours} hours ago`;

    const days = Math.floor(hours / 24);
    if (days === 1) return "1 day ago";
    if (days < 7) return `${days} days ago`;

    const weeks = Math.floor(days / 7);
    if (weeks === 1) return "1 week ago";
    if (weeks < 4) return `${weeks} weeks ago`;

    const months = Math.floor(days / 30);
    if (months === 1) return "1 month ago";
    if (months < 12) return `${months} months ago`;

    const years = Math.floor(days / 365);
    if (years === 1) return "1 year ago";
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
        `${API_URL}/api/inews/profiles/posts/${postId}/feature`,
        {},
        {
          withCredentials: true,
        },
      );

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, featured: response.data.featured } : p,
        ),
      );
      toggleMenu(postId);
      showModal(
        "success",
        "Post Featured",
        response.data.message,
        "This post will now appear prominently in the Drops feed.",
      );
    } catch (error: any) {
      console.error("Error featuring post:", error);
      showModal(
        "error",
        "Feature Failed",
        error.response?.data?.detail || "Failed to feature post",
        "Please try again or contact support if the issue persists.",
      );
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Are you sure you want to delete this post?")) return;

    try {
      await axios.delete(`${API_URL}/api/inews/blog/post/${postId}`, {
        withCredentials: true,
      });

      setPosts(posts.filter((p) => p.id !== postId));
      showModal(
        "success",
        "Post Deleted",
        "Your post has been permanently deleted",
        "This action cannot be undone.",
      );
    } catch (error) {
      console.error("Error deleting post:", error);
      showModal(
        "error",
        "Delete Failed",
        "Unable to delete post",
        "Please try again or contact support.",
      );
    }
  };

  const handleReaction = async (
    postId: string,
    reactionType: "like" | "dislike",
  ) => {
    try {
      console.log("Sending reaction:", { postId, reactionType });

      const response = await axios.post(
        `${API_URL}/api/inews/profiles/posts/${postId}/react`,
        { reaction: reactionType },
        { withCredentials: true },
      );

      console.log("Reaction response:", response.data);

      setPosts(
        posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                likes: response.data.likes,
                dislikes: response.data.dislikes,
                user_reaction: response.data.user_reaction,
              }
            : p,
        ),
      );
    } catch (error: any) {
      console.error("Error reacting to post:", error);
      console.error("Error details:", error.response?.data);

      if (error.response?.status === 401) {
        showModal(
          "warning",
          "Authentication Required",
          "Please log in to react to posts",
          "You will be redirected to the login page.",
        );
        setTimeout(() => router.push("/news/auth/login"), 2000);
      } else {
        showModal(
          "error",
          "Reaction Failed",
          `Unable to ${reactionType} post`,
          error.response?.data?.detail || "Please try again later.",
        );
      }
    }
  };

  const handleFlag = async (postId: string, reason: string) => {
    try {
      const response = await axios.post(
        `${API_URL}/api/inews/profiles/posts/${postId}/flag`,
        { reason },
        { withCredentials: true },
      );

      // Track this post as flagged
      setFlaggedPosts((prev) => new Set([...prev, postId]));
      setFlagsRemaining(response.data.flags_remaining);
      setFlagModalOpen(false);
      setFlaggingPost(null);

      showModal(
        "success",
        "Post Flagged",
        `Thank you for reporting this content.`,
        `You have ${response.data.flags_remaining} flags remaining today. Our team will review this post.`,
      );
    } catch (error: any) {
      console.error("Error flagging post:", error);
      setFlagModalOpen(false);
      setFlaggingPost(null);
      showModal(
        "error",
        "Flag Failed",
        error.response?.data?.detail || "Unable to flag post",
        "Please try again later.",
      );
    }
  };

  const handlePremiumReaction = async (postId: string, emoji: string) => {
    try {
      const response = await axios.post(
        `${API_URL}/api/inews/profiles/posts/${postId}/premium-react`,
        { emoji },
        { withCredentials: true },
      );

      // Update local state with the selected emoji
      setPremiumReactions((prev) => ({
        ...prev,
        [postId]: emoji,
      }));

      if (response.data.message) {
        // User already reacted with this emoji - no charge
        showModal(
          "info",
          "LFG!",
          response.data.message,
          `You already reacted to this post with ${emoji}`,
        );
      } else {
        // New reaction or emoji switch
        const cost = response.data.cost || 0;
        showModal(
          "success",
          "LFG!",
          `You reacted: ${emoji}`,
          cost > 0
            ? `Transaction: -$${cost.toFixed(4)} USDx`
            : "No charge (already reacted)",
        );
      }
    } catch (error: any) {
      console.error("Error adding premium reaction:", error);
      const errorDetail =
        error.response?.data?.detail || "Unable to add premium reaction";

      // Provide specific, user-friendly error messages
      let errorMessage = errorDetail;
      let errorSubtext = "";

      if (errorDetail.includes("own post")) {
        errorMessage = "You cannot react to your own posts";
        errorSubtext = "Try reacting to other users' content instead!";
      } else if (errorDetail.includes("Insufficient balance")) {
        errorMessage = errorDetail; // Already descriptive
        errorSubtext = "Add more USDx to your wallet to continue";
      } else if (errorDetail.includes("Premium reactions require")) {
        errorMessage = "Premium reactions are exclusive to subscribers";
        errorSubtext = "Upgrade to Premium to unlock premium emoji reactions!";
      } else {
        errorSubtext = "Please try again later.";
      }

      showModal("error", "Premium Reaction Failed", errorMessage, errorSubtext);
    }
  };

  const loadComments = async (postId: string) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/inews/comments/post/${postId}`,
      );

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: response.data.comments || [],
              }
            : p,
        ),
      );
    } catch (error) {
      console.error("Error loading comments:", error);
    }
  };

  const toggleComments = async (postId: string) => {
    const isExpanded = expandedComments.has(postId);
    const newExpanded = new Set(expandedComments);

    if (isExpanded) {
      newExpanded.delete(postId);
      setExpandedComments(newExpanded);
    } else {
      newExpanded.add(postId);
      setExpandedComments(newExpanded);

      // Always reload full comments when expanding (not just preview)
      await loadComments(postId);
    }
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
        avatar_url: currentUser.avatar_url || "",
        role: currentUser.role || "user",
      },
      content: text,
      created_at: new Date().toISOString(),
      likes: 0,
    };

    // Append comment to UI immediately
    setPosts(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [...(p.comments || []), tempComment],
              comment_count: p.comment_count + 1,
            }
          : p,
      ),
    );

    // Clear input
    setCommentText({ ...commentText, [postId]: "" });

    try {
      const response = await axios.post(
        `${API_URL}/api/inews/comments/create`,
        {
          post_id: postId,
          content: text,
        },
        { withCredentials: true },
      );

      // Reload comments from server to get latest data
      await loadComments(postId);
    } catch (error) {
      console.error("Error posting comment:", error);
      showModal(
        "error",
        "Comment Failed",
        "Unable to post your comment",
        "Please check your connection and try again.",
      );

      // Revert optimistic update on error
      setPosts(
        posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: (p.comments || []).filter(
                  (c) => c.id !== tempComment.id,
                ),
                comment_count: p.comment_count - 1,
              }
            : p,
        ),
      );
    } finally {
      setSubmittingComment(null);
    }
  };

  const handleRugged = async () => {
    setShowToast(true);
    setTimeout(async () => {
      // Call logout endpoint to clear HttpOnly cookie
      try {
        await axios.post(
          `${API_URL}/api/inews/auth/logout`,
          {},
          { withCredentials: true },
        );
      } catch (error) {
        console.error("Logout error:", error);
      }
      router.push("/news/auth/login");
    }, 1500);
  };

  const isAdmin =
    currentUser &&
    (currentUser.role === "admin" ||
      currentUser.role === "super_admin" ||
      currentUser.role === "moderator");

  // Debug: Log admin status EVERY render
  console.log("🔧 PersonalizedFeed Admin Check:", {
    currentUser: currentUser
      ? { username: currentUser.username, role: currentUser.role }
      : null,
    isAdmin,
    postsCount: posts.length,
  });

  if (loading) {
    return (
      <div
        style={{
          padding: "40px 16px",
          textAlign: "center",
          background: "rgba(0, 0, 0, 0.3)",
          borderRadius: "16px",
          border: "1px solid rgba(16, 185, 129, 0.2)",
        }}
      >
        <div
          style={{
            width: "40px",
            height: "40px",
            margin: "0 auto",
            border: "3px solid rgba(16, 185, 129, 0.2)",
            borderTop: "3px solid #10b981",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
          }}
        />
        <p style={{ marginTop: "16px", color: "#10b981", fontSize: "14px" }}>
          Loading your feed...
        </p>
        <style jsx>{`
          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div
        style={{
          padding: "48px 16px",
          textAlign: "center",
          background: "rgba(0, 0, 0, 0.3)",
          borderRadius: "16px",
          border: "1px solid rgba(16, 185, 129, 0.2)",
        }}
      >
        <div
          style={{
            width: "64px",
            height: "64px",
            margin: "0 auto 16px",
            background: "linear-gradient(135deg, #10b981, #059669)",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <User style={{ width: "32px", height: "32px", color: "#000" }} />
        </div>
        <h3
          style={{
            fontSize: "18px",
            fontWeight: "600",
            color: "#fff",
            marginBottom: "8px",
          }}
        >
          Your Feed is Empty
        </h3>
        <p style={{ color: "#999", fontSize: "14px", marginBottom: "16px" }}>
          Follow creators to see their posts here
        </p>
        <Link
          href="/bullish-alpha/discover"
          style={{
            display: "inline-block",
            padding: "10px 20px",
            background: "linear-gradient(135deg, #10b981, #059669)",
            color: "#000",
            fontSize: "14px",
            fontWeight: "600",
            borderRadius: "20px",
            textDecoration: "none",
          }}
        >
          Discover Creators
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Toast Notification */}
      {showToast && (
        <div
          style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 9999,
            background: "linear-gradient(135deg, #ef4444, #D4A017)",
            padding: "2rem 3rem",
            borderRadius: "20px",
            boxShadow: "0 20px 60px rgba(239, 68, 68, 0.8)",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            color: "#fff",
            fontSize: "2rem",
            fontWeight: "bold",
            animation: "toastPopIn 0.3s ease-out",
            pointerEvents: "none",
          }}
        >
          <span>Rugged 🥂</span>
        </div>
      )}

      {/* Rugged Button - Top Right */}
      <button
        onClick={handleRugged}
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          zIndex: 200,
          width: "56px",
          height: "56px",
          background: "linear-gradient(135deg, #ef4444, #D4A017)",
          border: "2px solid #ff0000",
          borderRadius: "16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.3s ease",
          boxShadow: "0 8px 30px rgba(239, 68, 68, 0.6)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "scale(1.1) rotate(5deg)";
          e.currentTarget.style.boxShadow =
            "0 12px 40px rgba(239, 68, 68, 0.8)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "scale(1) rotate(0deg)";
          e.currentTarget.style.boxShadow = "0 8px 30px rgba(239, 68, 68, 0.6)";
        }}
      >
        <LogOut size={28} style={{ color: "#fff" }} />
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

      {/* Feed Filter Buttons - Show in both feed and drops modes */}
      {(mode === "feed" || mode === "drops") && (
        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "20px",
            padding: "6px",
            background:
              "linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))",
            borderRadius: "16px",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            boxShadow:
              "0 4px 12px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
          }}
        >
          <button
            onClick={() => setFeedFilter("latest")}
            style={{
              flex: 1,
              padding: "10px 12px",
              background:
                feedFilter === "latest"
                  ? "linear-gradient(135deg, #10b981, #059669)"
                  : "transparent",
              color: feedFilter === "latest" ? "#000" : "#10b981",
              border:
                feedFilter === "latest"
                  ? "none"
                  : "1px solid rgba(16, 185, 129, 0.2)",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow:
                feedFilter === "latest"
                  ? "0 4px 12px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
                  : "none",
              textShadow:
                feedFilter === "latest"
                  ? "0 1px 2px rgba(0, 0, 0, 0.3)"
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => {
              if (feedFilter !== "latest") {
                e.currentTarget.style.background = "rgba(16, 185, 129, 0.1)";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.4)";
              }
            }}
            onMouseLeave={(e) => {
              if (feedFilter !== "latest") {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.2)";
              }
            }}
          >
            <Clock size={14} />
            Latest
          </button>
          <button
            onClick={() => setFeedFilter("trending")}
            style={{
              flex: 1,
              padding: "10px 12px",
              background:
                feedFilter === "trending"
                  ? "linear-gradient(135deg, #10b981, #059669)"
                  : "transparent",
              color: feedFilter === "trending" ? "#000" : "#10b981",
              border:
                feedFilter === "trending"
                  ? "none"
                  : "1px solid rgba(16, 185, 129, 0.2)",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow:
                feedFilter === "trending"
                  ? "0 4px 12px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
                  : "none",
              textShadow:
                feedFilter === "trending"
                  ? "0 1px 2px rgba(0, 0, 0, 0.3)"
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => {
              if (feedFilter !== "trending") {
                e.currentTarget.style.background = "rgba(16, 185, 129, 0.1)";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.4)";
              }
            }}
            onMouseLeave={(e) => {
              if (feedFilter !== "trending") {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.2)";
              }
            }}
          >
            <TrendingUp size={14} />
            Trending
          </button>
          <button
            onClick={() => setFeedFilter("following")}
            style={{
              flex: 1,
              padding: "10px 12px",
              background:
                feedFilter === "following"
                  ? "linear-gradient(135deg, #10b981, #059669)"
                  : "transparent",
              color: feedFilter === "following" ? "#000" : "#10b981",
              border:
                feedFilter === "following"
                  ? "none"
                  : "1px solid rgba(16, 185, 129, 0.2)",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow:
                feedFilter === "following"
                  ? "0 4px 12px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
                  : "none",
              textShadow:
                feedFilter === "following"
                  ? "0 1px 2px rgba(0, 0, 0, 0.3)"
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => {
              if (feedFilter !== "following") {
                e.currentTarget.style.background = "rgba(16, 185, 129, 0.1)";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.4)";
              }
            }}
            onMouseLeave={(e) => {
              if (feedFilter !== "following") {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.2)";
              }
            }}
          >
            <Users size={14} />
            Following
          </button>
          <button
            onClick={() => setFeedFilter("turbo")}
            style={{
              flex: 1,
              padding: "10px 12px",
              background:
                feedFilter === "turbo"
                  ? "linear-gradient(135deg, #10b981, #059669)"
                  : "transparent",
              color: feedFilter === "turbo" ? "#000" : "#10b981",
              border:
                feedFilter === "turbo"
                  ? "none"
                  : "1px solid rgba(16, 185, 129, 0.2)",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow:
                feedFilter === "turbo"
                  ? "0 4px 12px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
                  : "none",
              textShadow:
                feedFilter === "turbo"
                  ? "0 1px 2px rgba(0, 0, 0, 0.3)"
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => {
              if (feedFilter !== "turbo") {
                e.currentTarget.style.background = "rgba(16, 185, 129, 0.1)";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.4)";
              }
            }}
            onMouseLeave={(e) => {
              if (feedFilter !== "turbo") {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.2)";
              }
            }}
          >
            <Rocket size={14} />
            Turbo
          </button>
          <button
            onClick={() => setFeedFilter("featured")}
            style={{
              flex: 1,
              padding: "10px 12px",
              background:
                feedFilter === "featured"
                  ? "linear-gradient(135deg, #f59e0b, #d97706)"
                  : "transparent",
              color: feedFilter === "featured" ? "#000" : "#f59e0b",
              border:
                feedFilter === "featured"
                  ? "none"
                  : "1px solid rgba(245, 158, 11, 0.2)",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow:
                feedFilter === "featured"
                  ? "0 4px 12px rgba(245, 158, 11, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
                  : "none",
              textShadow:
                feedFilter === "featured"
                  ? "0 1px 2px rgba(0, 0, 0, 0.3)"
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
            onMouseEnter={(e) => {
              if (feedFilter !== "featured") {
                e.currentTarget.style.background = "rgba(245, 158, 11, 0.1)";
                e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.4)";
              }
            }}
            onMouseLeave={(e) => {
              if (feedFilter !== "featured") {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.2)";
              }
            }}
          >
            <Star size={14} />
            Featured
          </button>
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {posts.map((post) => {
          // 💰 Check if this is a promoted ad - render as full post
          if ((post as any).is_ad) {
            return (
              <PromotedPostCard
                key={post.id}
                ad={{
                  id: post.id,
                  title: (post as any).title || "",
                  content: post.content || "",
                  content_type: (post as any).content_type || "markdown",
                  image_url: (post as any).image_url,
                  cta_text: (post as any).cta_text,
                  cta_url: (post as any).cta_url,
                  advertiser: (post as any).advertiser || "",
                  created_at: post.created_at || new Date().toISOString(),
                }}
              />
            );
          }

          // Regular post rendering
          const isExpanded = expandedPosts.has(post.id);
          const contentPreview = getPreviewContent(post.content);
          const needsExpand = post.content.replace(/<[^>]*>/g, "").length > 140;

          return (
            <div
              key={post.id}
              data-post-id={post.id}
              data-post-type={post.slug ? "blog" : "feed"}
              style={{
                background:
                  "linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))",
                border: "1px solid rgba(16, 185, 129, 0.2)",
                borderRadius: "12px",
                padding: "16px",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.4)";
                e.currentTarget.style.boxShadow =
                  "0 4px 20px rgba(16, 185, 129, 0.1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.2)";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              {/* Header with Author and Admin Menu */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  marginBottom: "12px",
                  position: "relative",
                }}
              >
                <Link
                  href={`/bullish-alpha/profile/${post.author.username}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flex: 1,
                    minWidth: 0,
                    textDecoration: "none",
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
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "15px",
                          fontWeight: "600",
                          color: "#fff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {post.author.display_name ||
                          post.author.username ||
                          "Unknown"}
                      </span>
                      {post.author.role === "admin" && (
                        <BadgeCheck
                          style={{
                            width: "16px",
                            height: "16px",
                            color: "#10b981",
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "13px",
                        color: "#10b981",
                      }}
                    >
                      <span>@{post.author.username}</span>
                      <span style={{ color: "#666" }}>·</span>
                      <span style={{ color: "#666" }}>
                        {formatTimeAgo(post.created_at)}
                      </span>
                    </div>
                  </div>
                </Link>

                {/* EPIC Admin Gear Menu */}
                {isAdmin && (
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    <button
                      onClick={() => toggleMenu(post.id)}
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "8px",
                        background: openMenus.has(post.id)
                          ? "linear-gradient(135deg, #a855f7, #9333ea)"
                          : "rgba(168, 85, 247, 0.15)",
                        border: "2px solid rgba(168, 85, 247, 0.4)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                        transform: openMenus.has(post.id)
                          ? "rotate(180deg) scale(1.1)"
                          : "rotate(0deg) scale(1)",
                        boxShadow: openMenus.has(post.id)
                          ? "0 4px 20px rgba(168, 85, 247, 0.6), inset 0 0 20px rgba(255, 255, 255, 0.2)"
                          : "0 2px 10px rgba(168, 85, 247, 0.3)",
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        if (!openMenus.has(post.id)) {
                          e.currentTarget.style.background =
                            "rgba(168, 85, 247, 0.25)";
                          e.currentTarget.style.transform =
                            "scale(1.1) rotate(45deg)";
                          e.currentTarget.style.boxShadow =
                            "0 4px 16px rgba(168, 85, 247, 0.5)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!openMenus.has(post.id)) {
                          e.currentTarget.style.background =
                            "rgba(168, 85, 247, 0.15)";
                          e.currentTarget.style.transform =
                            "scale(1) rotate(0deg)";
                          e.currentTarget.style.boxShadow =
                            "0 2px 10px rgba(168, 85, 247, 0.3)";
                        }
                      }}
                    >
                      <Settings
                        style={{
                          width: "20px",
                          height: "20px",
                          color: openMenus.has(post.id) ? "#000" : "#a855f7",
                          transition: "color 0.3s ease",
                          filter: openMenus.has(post.id)
                            ? "none"
                            : "drop-shadow(0 0 4px rgba(168, 85, 247, 0.8))",
                        }}
                      />
                    </button>

                    {/* Dropdown Menu */}
                    {openMenus.has(post.id) && (
                      <div
                        style={{
                          position: "absolute",
                          top: "40px",
                          right: "0",
                          minWidth: "200px",
                          background:
                            "linear-gradient(135deg, rgba(15, 15, 15, 0.98), rgba(25, 25, 25, 0.98))",
                          border: "1px solid rgba(16, 185, 129, 0.3)",
                          borderRadius: "12px",
                          padding: "8px",
                          zIndex: 9999,
                          boxShadow:
                            "0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(16, 185, 129, 0.2)",
                          animation:
                            "slideDown 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                          backdropFilter: "blur(10px)",
                        }}
                      >
                        <button
                          onClick={() => handleFeaturePost(post.id)}
                          style={{
                            width: "100%",
                            padding: "12px 16px",
                            background: "transparent",
                            border: "none",
                            color: "#fff",
                            fontSize: "14px",
                            fontWeight: "500",
                            textAlign: "left",
                            cursor: "pointer",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            transition: "all 0.2s ease",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.1))";
                            e.currentTarget.style.transform = "translateX(4px)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "transparent";
                            e.currentTarget.style.transform = "translateX(0)";
                          }}
                        >
                          <Star
                            style={{
                              width: "16px",
                              height: "16px",
                              color: "#10b981",
                              fill: post.featured ? "#10b981" : "transparent",
                            }}
                          />
                          <span>
                            {post.featured
                              ? "Remove from Blog"
                              : "Feature on Blog"}
                          </span>
                        </button>

                        <button
                          onClick={() =>
                            (window.location.href = `/news/admin/blog/edit/${post.id}`)
                          }
                          style={{
                            width: "100%",
                            padding: "12px 16px",
                            background: "transparent",
                            border: "none",
                            color: "#fff",
                            fontSize: "14px",
                            fontWeight: "500",
                            textAlign: "left",
                            cursor: "pointer",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            transition: "all 0.2s ease",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.1))";
                            e.currentTarget.style.transform = "translateX(4px)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "transparent";
                            e.currentTarget.style.transform = "translateX(0)";
                          }}
                        >
                          <Edit3
                            style={{
                              width: "16px",
                              height: "16px",
                              color: "#3b82f6",
                            }}
                          />
                          <span>Edit Post</span>
                        </button>

                        <button
                          onClick={() => handleDeletePost(post.id)}
                          style={{
                            width: "100%",
                            padding: "12px 16px",
                            background: "transparent",
                            border: "none",
                            color: "#fff",
                            fontSize: "14px",
                            fontWeight: "500",
                            textAlign: "left",
                            cursor: "pointer",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            transition: "all 0.2s ease",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.1))";
                            e.currentTarget.style.transform = "translateX(4px)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "transparent";
                            e.currentTarget.style.transform = "translateX(0)";
                          }}
                        >
                          <Trash2
                            style={{
                              width: "16px",
                              height: "16px",
                              color: "#ef4444",
                            }}
                          />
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
              <div style={{ marginBottom: "12px" }}>
                {post.title && (
                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      color: "#fff",
                      marginBottom: "8px",
                      lineHeight: "1.4",
                    }}
                  >
                    {post.title}
                  </h3>
                )}
                <div
                  style={{
                    fontSize: "14px",
                    color: "#ddd",
                    lineHeight: "1.6",
                    wordBreak: "break-word",
                  }}
                >
                  <MarkdownRenderer
                    content={isExpanded ? post.content : contentPreview}
                  />
                </div>

                {needsExpand && (
                  <button
                    onClick={() => toggleExpand(post.id)}
                    style={{
                      marginTop: "8px",
                      padding: "6px 16px",
                      background:
                        "linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.1))",
                      border: "1px solid #10b981",
                      borderRadius: "16px",
                      color: "#10b981",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      transition: "all 0.2s ease",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      boxShadow: "0 0 15px rgba(16, 185, 129, 0.3)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(16, 185, 129, 0.15))";
                      e.currentTarget.style.transform = "scale(1.05)";
                      e.currentTarget.style.boxShadow =
                        "0 0 25px rgba(16, 185, 129, 0.5)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(16, 185, 129, 0.1))";
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow =
                        "0 0 15px rgba(16, 185, 129, 0.3)";
                    }}
                  >
                    {isExpanded ? "Show Less" : "Read More"}
                    <ChevronDown
                      style={{
                        width: "14px",
                        height: "14px",
                        transform: isExpanded ? "rotate(180deg)" : "rotate(0)",
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </button>
                )}
              </div>

              {/* Category Tag */}
              {post.category && (
                <div style={{ marginBottom: "12px" }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "4px 12px",
                      background: "rgba(16, 185, 129, 0.1)",
                      color: "#10b981",
                      fontSize: "11px",
                      fontWeight: "600",
                      borderRadius: "12px",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    {post.category}
                  </span>
                </div>
              )}

              {/* EPIC Interactive Engagement Section */}
              <div
                style={{
                  paddingTop: "12px",
                  borderTop: "1px solid rgba(16, 185, 129, 0.1)",
                }}
              >
                {/* Reaction & Stats Bar */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    marginBottom: "12px",
                  }}
                >
                  {/* Like Button */}
                  <button
                    onClick={() => handleReaction(post.id, "like")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 14px",
                      background:
                        post.user_reaction === "like"
                          ? "linear-gradient(135deg, #10b981, #059669)"
                          : "rgba(16, 185, 129, 0.1)",
                      border: `1px solid ${post.user_reaction === "like" ? "#10b981" : "rgba(16, 185, 129, 0.3)"}`,
                      borderRadius: "20px",
                      color: post.user_reaction === "like" ? "#000" : "#10b981",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                      transform: "scale(1)",
                      boxShadow:
                        post.user_reaction === "like"
                          ? "0 4px 15px rgba(16, 185, 129, 0.4)"
                          : "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "scale(1.05)";
                      e.currentTarget.style.boxShadow =
                        "0 4px 20px rgba(16, 185, 129, 0.4)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow =
                        post.user_reaction === "like"
                          ? "0 4px 15px rgba(16, 185, 129, 0.4)"
                          : "none";
                    }}
                  >
                    <ThumbsUp
                      style={{
                        width: "16px",
                        height: "16px",
                        fill:
                          post.user_reaction === "like"
                            ? "#000"
                            : "transparent",
                      }}
                    />
                    <span>{post.likes}</span>
                  </button>

                  {/* Dislike Button */}
                  <button
                    onClick={() => handleReaction(post.id, "dislike")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 14px",
                      background:
                        post.user_reaction === "dislike"
                          ? "linear-gradient(135deg, #ef4444, #D4A017)"
                          : "rgba(239, 68, 68, 0.1)",
                      border: `1px solid ${post.user_reaction === "dislike" ? "#ef4444" : "rgba(239, 68, 68, 0.3)"}`,
                      borderRadius: "20px",
                      color:
                        post.user_reaction === "dislike" ? "#fff" : "#ef4444",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                      transform: "scale(1)",
                      boxShadow:
                        post.user_reaction === "dislike"
                          ? "0 4px 15px rgba(239, 68, 68, 0.4)"
                          : "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "scale(1.05)";
                      e.currentTarget.style.boxShadow =
                        "0 4px 20px rgba(239, 68, 68, 0.4)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow =
                        post.user_reaction === "dislike"
                          ? "0 4px 15px rgba(239, 68, 68, 0.4)"
                          : "none";
                    }}
                  >
                    <ThumbsDown
                      style={{
                        width: "16px",
                        height: "16px",
                        fill:
                          post.user_reaction === "dislike"
                            ? "#fff"
                            : "transparent",
                      }}
                    />
                    <span>{post.dislikes}</span>
                  </button>

                  {/* Views (static) */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      color: "#666",
                      fontSize: "13px",
                    }}
                  >
                    <Eye style={{ width: "16px", height: "16px" }} />
                    <span>{post.views}</span>
                  </div>

                  {/* Flag Button (🚩) */}
                  <button
                    onClick={() => {
                      if (flaggedPosts.has(post.id)) return; // Already flagged
                      if (flagsRemaining <= 0) {
                        showModal(
                          "warning",
                          "Daily Limit Reached",
                          "You have used all 5 flags today",
                          "Flags reset daily at midnight UTC",
                        );
                        return;
                      }
                      setFlaggingPost(post.id);
                      setFlagModalOpen(true);
                    }}
                    disabled={flaggedPosts.has(post.id) || flagsRemaining <= 0}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 14px",
                      background: flaggedPosts.has(post.id)
                        ? "rgba(100, 116, 139, 0.1)"
                        : "rgba(249, 115, 22, 0.1)",
                      border: flaggedPosts.has(post.id)
                        ? "1px solid rgba(100, 116, 139, 0.3)"
                        : "1px solid rgba(249, 115, 22, 0.3)",
                      borderRadius: "20px",
                      color: flaggedPosts.has(post.id) ? "#64748b" : "#f97316",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor:
                        flaggedPosts.has(post.id) || flagsRemaining <= 0
                          ? "not-allowed"
                          : "pointer",
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                      transform: "scale(1)",
                      opacity:
                        flaggedPosts.has(post.id) || flagsRemaining <= 0
                          ? 0.5
                          : 1,
                    }}
                    onMouseEnter={(e) => {
                      if (!flaggedPosts.has(post.id) && flagsRemaining > 0) {
                        e.currentTarget.style.transform = "scale(1.05)";
                        e.currentTarget.style.boxShadow =
                          "0 4px 20px rgba(249, 115, 22, 0.4)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                    title={
                      flaggedPosts.has(post.id)
                        ? "You already flagged this post"
                        : flagsRemaining <= 0
                          ? "Daily flag limit reached (resets at midnight UTC)"
                          : `Report inappropriate content (${flagsRemaining} flags remaining today)`
                    }
                  >
                    🚩
                  </button>

                </div>

                {/* Premium Reactions Row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    marginTop: "12px",
                    paddingTop: "12px",
                    borderTop: "1px solid rgba(75, 85, 99, 0.2)",
                  }}
                >
                  <span style={{ color: "#666", fontSize: "12px", fontWeight: "600", marginRight: "8px" }}>
                    PREMIUM REACTIONS
                  </span>
                  <div
                    style={{ display: "flex", gap: "4px" }}
                  >
                    {["🔥", "💎", "⚡", "🚀", "👑"].map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => {
                          if (!currentUser?.is_premium) {
                            showModal(
                              "error",
                              "Premium Only",
                              `Premium reactions are exclusive to subscribers!`,
                              "Upgrade to Premium for just $9.99/month to unlock premium emoji reactions, 1.5x earnings multiplier, AI content tools, and more!",
                            );
                            return;
                          }
                          handlePremiumReaction(post.id, emoji);
                        }}
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "50%",
                          background:
                            premiumReactions[post.id] === emoji
                              ? "linear-gradient(135deg, #fbbf24, #f59e0b)"
                              : currentUser?.is_premium
                                ? "rgba(251, 191, 36, 0.1)"
                                : "rgba(100, 116, 139, 0.1)",
                          border: currentUser?.is_premium
                            ? "1px solid rgba(251, 191, 36, 0.3)"
                            : "1px solid rgba(100, 116, 139, 0.3)",
                          fontSize: "16px",
                          cursor: currentUser?.is_premium
                            ? "pointer"
                            : "not-allowed",
                          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                          transform: "scale(1)",
                          boxShadow:
                            premiumReactions[post.id] === emoji
                              ? "0 0 20px rgba(251, 191, 36, 0.6)"
                              : "none",
                          opacity: currentUser?.is_premium ? 1 : 0.5,
                        }}
                        onMouseEnter={(e) => {
                          if (currentUser?.is_premium) {
                            e.currentTarget.style.transform =
                              "scale(1.2) rotate(10deg)";
                            e.currentTarget.style.boxShadow =
                              "0 0 25px rgba(251, 191, 36, 0.8)";
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "scale(1)";
                          e.currentTarget.style.boxShadow =
                            premiumReactions[post.id] === emoji
                              ? "0 0 20px rgba(251, 191, 36, 0.6)"
                              : "none";
                        }}
                        title={
                          !currentUser?.is_premium
                            ? "👑 Premium Only - Upgrade to unlock!"
                            : ""
                        }
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                {/* EPIC View Full Post Button */}
                <div style={{ marginTop: "16px" }}>
                  <button
                    onClick={() => router.push(`/news/post/${post.slug}`)}
                    style={{
                      width: "100%",
                      padding: "14px 20px",
                      background:
                        "linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.05))",
                      border: "1px solid rgba(16, 185, 129, 0.4)",
                      borderRadius: "12px",
                      color: "#10b981",
                      fontSize: "15px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px",
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                      position: "relative",
                      overflow: "hidden",
                      boxShadow: "0 0 20px rgba(16, 185, 129, 0.1)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(16, 185, 129, 0.15))";
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow =
                        "0 6px 30px rgba(16, 185, 129, 0.3), inset 0 0 30px rgba(16, 185, 129, 0.1)";
                      e.currentTarget.style.borderColor = "#10b981";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.05))";
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow =
                        "0 0 20px rgba(16, 185, 129, 0.1)";
                      e.currentTarget.style.borderColor =
                        "rgba(16, 185, 129, 0.4)";
                    }}
                  >
                    <span>View Full Post</span>
                    <ExternalLink style={{ width: "18px", height: "18px" }} />
                    {/* Glowing effect on hover */}
                    <div
                      style={{
                        position: "absolute",
                        top: 0,
                        left: "-100%",
                        width: "100%",
                        height: "100%",
                        background:
                          "linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.3), transparent)",
                        transition: "left 0.6s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.left = "100%";
                      }}
                    />
                  </button>
                </div>

                {/* Comments Section - Always show comment button */}
                <div style={{ marginTop: "12px" }}>
                  {/* Comment Preview - FEED MODE ONLY */}
                  {mode === "feed" &&
                    post.comments &&
                    post.comments.length > 0 &&
                    !expandedComments.has(post.id) && (
                      <div
                        style={{
                          marginBottom: "12px",
                          padding: "12px",
                          background:
                            "linear-gradient(135deg, rgba(15, 15, 15, 0.6), rgba(25, 25, 25, 0.6))",
                          border: "1px solid rgba(16, 185, 129, 0.15)",
                          borderRadius: "12px",
                          backdropFilter: "blur(10px)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "10px",
                          }}
                        >
                          <ProfileAvatar
                            username={post.comments[0].author.username}
                            displayName={post.comments[0].author.display_name}
                            avatarUrl={post.comments[0].author.avatar_url}
                            selectedAvatar={
                              post.comments[0].author.selected_avatar
                            }
                            size={28}
                            isClickable={false}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                marginBottom: "4px",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "13px",
                                  fontWeight: "600",
                                  color: "#fff",
                                }}
                              >
                                {post.comments[0].author.display_name ||
                                  post.comments[0].author.username}
                              </span>
                              {post.comments[0].author.role === "admin" && (
                                <BadgeCheck
                                  style={{
                                    width: "12px",
                                    height: "12px",
                                    color: "#10b981",
                                  }}
                                />
                              )}
                              <span style={{ fontSize: "11px", color: "#666" }}>
                                {formatTimeAgo(post.comments[0].created_at)}
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: "13px",
                                color: "#ccc",
                                margin: 0,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                lineHeight: "1.4",
                              }}
                              className="markdown-content"
                            >
                              <MarkdownRenderer
                                content={
                                  post.comments[0].content.length > 120
                                    ? post.comments[0].content.substring(
                                        0,
                                        120,
                                      ) + "..."
                                    : post.comments[0].content
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                  <button
                    onClick={() => toggleComments(post.id)}
                    style={{
                      width: "100%",
                      padding: "10px 16px",
                      background: expandedComments.has(post.id)
                        ? "rgba(16, 185, 129, 0.1)"
                        : "rgba(16, 185, 129, 0.05)",
                      border: `1px solid ${expandedComments.has(post.id) ? "rgba(16, 185, 129, 0.4)" : "rgba(16, 185, 129, 0.2)"}`,
                      borderRadius: "12px",
                      color: "#10b981",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      transition: "all 0.2s ease",
                      textAlign: "left",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background =
                        "rgba(16, 185, 129, 0.1)";
                      e.currentTarget.style.borderColor =
                        "rgba(16, 185, 129, 0.4)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = expandedComments.has(
                        post.id,
                      )
                        ? "rgba(16, 185, 129, 0.1)"
                        : "rgba(16, 185, 129, 0.05)";
                      e.currentTarget.style.borderColor = expandedComments.has(
                        post.id,
                      )
                        ? "rgba(16, 185, 129, 0.4)"
                        : "rgba(16, 185, 129, 0.2)";
                    }}
                  >
                    <MessageCircle style={{ width: "16px", height: "16px" }} />
                    <span>
                      {post.comment_count === 0
                        ? expandedComments.has(post.id)
                          ? "Hide Comments"
                          : "Add Comment"
                        : `${expandedComments.has(post.id) ? "Hide" : "View"} ${post.comment_count} comment${post.comment_count !== 1 ? "s" : ""}`}
                    </span>
                    <ChevronDown
                      style={{
                        width: "14px",
                        height: "14px",
                        marginLeft: "auto",
                        transform: expandedComments.has(post.id)
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                        transition: "transform 0.3s ease",
                      }}
                    />
                  </button>

                  {/* Expanded Comments List + Input */}
                  {expandedComments.has(post.id) && (
                    <div style={{ marginTop: "12px" }}>
                      {/* EPIC Futuristic Comment Input - Show only if authenticated */}
                      {currentUser ? (
                        <div
                          style={{
                            position: "relative",
                            marginBottom: "16px",
                            padding: "16px",
                            background:
                              "linear-gradient(135deg, rgba(20, 20, 20, 0.6), rgba(30, 30, 30, 0.6))",
                            border: "1px solid rgba(16, 185, 129, 0.3)",
                            borderRadius: "16px",
                            backdropFilter: "blur(10px)",
                            boxShadow:
                              "0 0 30px rgba(16, 185, 129, 0.1), inset 0 0 20px rgba(16, 185, 129, 0.05)",
                          }}
                        >
                          {/* Glowing top accent */}
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              left: "50%",
                              transform: "translateX(-50%)",
                              width: "60%",
                              height: "2px",
                              background:
                                "linear-gradient(90deg, transparent, #10b981, transparent)",
                              boxShadow: "0 0 10px rgba(16, 185, 129, 0.5)",
                            }}
                          />

                          <div
                            style={{
                              display: "flex",
                              gap: "12px",
                              alignItems: "flex-start",
                            }}
                          >
                            {/* User Avatar */}
                            <ProfileAvatar
                              username={currentUser?.username || ""}
                              displayName={currentUser?.display_name || ""}
                              avatarUrl={currentUser?.avatar_url || ""}
                              selectedAvatar={currentUser?.selected_avatar}
                              size={36}
                              isClickable={false}
                            />

                            <div style={{ flex: 1 }}>
                              {/* Textarea with cyberpunk glow */}
                              <textarea
                                value={commentText[post.id] || ""}
                                onChange={(e) =>
                                  setCommentText({
                                    ...commentText,
                                    [post.id]: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleCommentSubmit(post.id);
                                  }
                                }}
                                placeholder="Share your thoughts... (Markdown supported: **bold**, *italic*, `code`, ```code blocks```, links auto-detected)"
                                disabled={submittingComment === post.id}
                                style={{
                                  width: "100%",
                                  minHeight: "60px",
                                  padding: "12px 16px",
                                  background: "rgba(0, 0, 0, 0.4)",
                                  border: "1px solid rgba(16, 185, 129, 0.2)",
                                  borderRadius: "12px",
                                  color: "#fff",
                                  fontSize: "14px",
                                  lineHeight: "1.5",
                                  fontFamily: "inherit",
                                  resize: "vertical",
                                  outline: "none",
                                  transition: "all 0.3s ease",
                                  boxShadow:
                                    "inset 0 2px 10px rgba(0, 0, 0, 0.3)",
                                }}
                                onFocus={(e) => {
                                  e.currentTarget.style.borderColor = "#10b981";
                                  e.currentTarget.style.boxShadow =
                                    "inset 0 2px 10px rgba(0, 0, 0, 0.3), 0 0 20px rgba(16, 185, 129, 0.2)";
                                }}
                                onBlur={(e) => {
                                  e.currentTarget.style.borderColor =
                                    "rgba(16, 185, 129, 0.2)";
                                  e.currentTarget.style.boxShadow =
                                    "inset 0 2px 10px rgba(0, 0, 0, 0.3)";
                                }}
                              />

                              {/* Submit Button */}
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "flex-end",
                                  marginTop: "8px",
                                }}
                              >
                                <button
                                  onClick={() => handleCommentSubmit(post.id)}
                                  disabled={
                                    !commentText[post.id]?.trim() ||
                                    submittingComment === post.id
                                  }
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    padding: "10px 20px",
                                    background: commentText[post.id]?.trim()
                                      ? "linear-gradient(135deg, #10b981, #059669)"
                                      : "rgba(16, 185, 129, 0.2)",
                                    border: "none",
                                    borderRadius: "10px",
                                    color: commentText[post.id]?.trim()
                                      ? "#000"
                                      : "#666",
                                    fontSize: "14px",
                                    fontWeight: "600",
                                    cursor: commentText[post.id]?.trim()
                                      ? "pointer"
                                      : "not-allowed",
                                    transition:
                                      "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                                    boxShadow: commentText[post.id]?.trim()
                                      ? "0 4px 20px rgba(16, 185, 129, 0.3)"
                                      : "none",
                                    opacity:
                                      submittingComment === post.id ? 0.6 : 1,
                                  }}
                                  onMouseEnter={(e) => {
                                    if (commentText[post.id]?.trim()) {
                                      e.currentTarget.style.transform =
                                        "translateY(-2px)";
                                      e.currentTarget.style.boxShadow =
                                        "0 6px 30px rgba(16, 185, 129, 0.5)";
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.transform =
                                      "translateY(0)";
                                    e.currentTarget.style.boxShadow =
                                      commentText[post.id]?.trim()
                                        ? "0 4px 20px rgba(16, 185, 129, 0.3)"
                                        : "none";
                                  }}
                                >
                                  <Send
                                    style={{ width: "16px", height: "16px" }}
                                  />
                                  {submittingComment === post.id
                                    ? "Sending..."
                                    : "Comment"}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          style={{
                            position: "relative",
                            marginBottom: "16px",
                            padding: "20px",
                            background:
                              "linear-gradient(135deg, rgba(20, 20, 20, 0.6), rgba(30, 30, 30, 0.6))",
                            border: "1px solid rgba(16, 185, 129, 0.3)",
                            borderRadius: "16px",
                            backdropFilter: "blur(10px)",
                            textAlign: "center",
                          }}
                        >
                          <MessageCircle
                            style={{
                              width: "32px",
                              height: "32px",
                              color: "#10b981",
                              margin: "0 auto 12px",
                            }}
                          />
                          <p
                            style={{
                              color: "#ccc",
                              fontSize: "14px",
                              marginBottom: "12px",
                            }}
                          >
                            Sign in to join the conversation
                          </p>
                          <Link
                            href="/bullish-alpha/auth/login"
                            style={{
                              display: "inline-block",
                              padding: "10px 24px",
                              background:
                                "linear-gradient(135deg, #10b981, #059669)",
                              color: "#000",
                              fontSize: "14px",
                              fontWeight: "700",
                              borderRadius: "10px",
                              textDecoration: "none",
                              transition: "all 0.3s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform =
                                "translateY(-2px)";
                              e.currentTarget.style.boxShadow =
                                "0 6px 30px rgba(16, 185, 129, 0.5)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = "translateY(0)";
                              e.currentTarget.style.boxShadow = "none";
                            }}
                          >
                            Sign In to Comment
                          </Link>
                        </div>
                      )}

                      {/* Comments List - Futuristic Chat Bubbles */}
                      {post.comments && post.comments.length > 0 && (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                          }}
                        >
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
                                  position: "relative",
                                  padding: "14px 16px",
                                  background:
                                    "linear-gradient(135deg, rgba(15, 15, 15, 0.8), rgba(25, 25, 25, 0.8))",
                                  border: "1px solid rgba(16, 185, 129, 0.15)",
                                  borderRadius: "16px",
                                  borderTopLeftRadius: "4px",
                                  backdropFilter: "blur(10px)",
                                  boxShadow: "0 4px 15px rgba(0, 0, 0, 0.3)",
                                  transition: "all 0.3s ease",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor =
                                    "rgba(16, 185, 129, 0.3)";
                                  e.currentTarget.style.boxShadow =
                                    "0 6px 20px rgba(0, 0, 0, 0.4), 0 0 15px rgba(16, 185, 129, 0.1)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor =
                                    "rgba(16, 185, 129, 0.15)";
                                  e.currentTarget.style.boxShadow =
                                    "0 4px 15px rgba(0, 0, 0, 0.3)";
                                }}
                              >
                              {/* Glowing accent line */}
                              <div
                                style={{
                                  position: "absolute",
                                  left: 0,
                                  top: 0,
                                  bottom: 0,
                                  width: "3px",
                                  background:
                                    "linear-gradient(180deg, #10b981, transparent)",
                                  borderRadius: "16px 0 0 16px",
                                  boxShadow: "0 0 10px rgba(16, 185, 129, 0.4)",
                                }}
                              />

                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  gap: "12px",
                                }}
                              >
                                <ProfileAvatar
                                  username={comment.author.username}
                                  displayName={comment.author.display_name}
                                  avatarUrl={comment.author.avatar_url}
                                  selectedAvatar={
                                    comment.author.selected_avatar
                                  }
                                  size={32}
                                  isClickable={true}
                                />

                                <div style={{ flex: 1 }}>
                                  {/* Author Info */}
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "8px",
                                      marginBottom: "6px",
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "4px",
                                      }}
                                    >
                                      <Link
                                        href={`/bullish-alpha/profile/${comment.author.username}`}
                                        style={{
                                          fontSize: "14px",
                                          fontWeight: "600",
                                          color: "#fff",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                        }}
                                        onMouseEnter={(e) => {
                                          e.currentTarget.style.color =
                                            "#10b981";
                                        }}
                                        onMouseLeave={(e) => {
                                          e.currentTarget.style.color = "#fff";
                                        }}
                                      >
                                        {comment.author.display_name ||
                                          comment.author.username ||
                                          "Unknown"}
                                      </Link>
                                      {comment.author.role === "admin" && (
                                        <BadgeCheck
                                          style={{
                                            width: "14px",
                                            height: "14px",
                                            color: "#10b981",
                                          }}
                                        />
                                      )}
                                    </div>
                                    <span
                                      style={{
                                        fontSize: "12px",
                                        color: "#666",
                                      }}
                                    >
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
                                        background: 'rgba(16, 185, 129, 0.1)',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(16, 185, 129, 0.2)'
                                      }}
                                    >
                                      <ThumbsUp style={{ width: '12px', height: '12px', color: '#10b981' }} />
                                      <span style={{ fontSize: '12px', color: '#10b981', fontWeight: '600' }}>{comment.likes}</span>
                                    </div>
                                    */}
                                  </div>

                                  {/* Comment Content with ULTRA EPIC MarkdownRenderer */}
                                  <div
                                    className="markdown-content"
                                    style={{
                                      fontSize: "14px",
                                      color: "#ddd",
                                      lineHeight: "1.6",
                                      wordBreak: "break-word",
                                      maxWidth: "100%",
                                      overflow: "hidden",
                                      overflowWrap: "break-word",
                                    }}
                                  >
                                    <MarkdownRenderer
                                      content={comment.content}
                                    />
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

        {/* a��� INFINITE SCROLL: Loading Indicator */}
        {loadingMore && (
          <div style={{ textAlign: "center", padding: "32px 16px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                margin: "0 auto",
                border: "3px solid rgba(16, 185, 129, 0.2)",
                borderTop: "3px solid #10b981",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
              }}
            />
            <p
              style={{
                marginTop: "16px",
                color: "#10b981",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Loading more posts...
            </p>
          </div>
        )}

        {/* 🏁 End of Feed Message */}
        {!hasMore && posts.length > 0 && !loadingMore && (
          <div style={{ textAlign: "center", padding: "32px 16px" }}>
            <div
              style={{
                display: "inline-block",
                padding: "12px 24px",
                background: "rgba(16, 185, 129, 0.1)",
                borderRadius: "20px",
                border: "1px solid rgba(16, 185, 129, 0.3)",
              }}
            >
              <p
                style={{
                  color: "#10b981",
                  fontSize: "14px",
                  fontWeight: "600",
                  margin: 0,
                }}
              >
                🎉 You're all caught up!
              </p>
            </div>
          </div>
        )}

        {/* 📱 Footer Spacer - Ensures scrollable area on mobile */}
        <div style={{ height: "120px" }} />

        {/* ✨ Floating Create Button - Only show for authenticated users */}
        {currentUser && (
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              position: "fixed",
              bottom: "100px",
              right: "24px",
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #10b981 0%, #22c55e 100%)",
              boxShadow:
                "0 8px 32px rgba(16, 185, 129, 0.4), 0 0 80px rgba(16, 185, 129, 0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              transition: "all 0.3s ease",
              border: "2px solid rgba(255, 255, 255, 0.2)",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.1) rotate(90deg)";
              e.currentTarget.style.boxShadow =
                "0 12px 48px rgba(16, 185, 129, 0.6), 0 0 120px rgba(16, 185, 129, 0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1) rotate(0deg)";
              e.currentTarget.style.boxShadow =
                "0 8px 32px rgba(16, 185, 129, 0.4), 0 0 80px rgba(16, 185, 129, 0.2)";
            }}
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#000"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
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

        {/* Post Create Modal */}
        <PostCreateModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onPostCreated={() => {
            setShowCreateModal(false);
            // Refresh the feed
            setLoading(true);
            setPosts([]);
            setOffset(0);
            setHasMore(true);
            loadFeed();
          }}
        />

        {/* Premium Upsell Modal */}
        <PremiumUpsellModal
          isOpen={showPremiumUpsell}
          onClose={() => setShowPremiumUpsell(false)}
          username={currentUser?.username}
        />

        {/* 🚩 Flag Reason Modal */}
        {flagModalOpen && flaggingPost && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.85)",
              backdropFilter: "blur(12px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
                border: "2px solid rgba(249, 115, 22, 0.3)",
                borderRadius: "24px",
                padding: "32px",
                maxWidth: "480px",
                width: "100%",
                boxShadow: "0 24px 80px rgba(0, 0, 0, 0.6)",
              }}
            >
              <h2
                style={{
                  fontSize: "24px",
                  fontWeight: "800",
                  color: "#ffffff",
                  marginBottom: "8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <span>🚩</span> Report Content
              </h2>
              <p
                style={{
                  color: "#94a3b8",
                  marginBottom: "20px",
                  fontSize: "15px",
                }}
              >
                Why are you reporting this post? ({flagsRemaining} flags
                remaining today)
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {[
                  { value: "spam", label: "Spam or Scam", icon: "🚫" },
                  {
                    value: "hate",
                    label: "Hate Speech or Harassment",
                    icon: "⚠️",
                  },
                  {
                    value: "misinformation",
                    label: "False Information",
                    icon: "❌",
                  },
                  { value: "other", label: "Other Violation", icon: "📋" },
                ].map((reason) => (
                  <button
                    key={reason.value}
                    onClick={() => handleFlag(flaggingPost, reason.value)}
                    style={{
                      width: "100%",
                      padding: "16px 20px",
                      background:
                        "linear-gradient(135deg, rgba(249, 115, 22, 0.15), rgba(249, 115, 22, 0.05))",
                      border: "1px solid rgba(249, 115, 22, 0.3)",
                      borderRadius: "12px",
                      color: "#f97316",
                      fontSize: "15px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      transition: "all 0.3s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(249, 115, 22, 0.3), rgba(249, 115, 22, 0.15))";
                      e.currentTarget.style.transform = "translateX(4px)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, rgba(249, 115, 22, 0.15), rgba(249, 115, 22, 0.05))";
                      e.currentTarget.style.transform = "translateX(0)";
                    }}
                  >
                    <span style={{ fontSize: "20px" }}>{reason.icon}</span>
                    <span>{reason.label}</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  setFlagModalOpen(false);
                  setFlaggingPost(null);
                }}
                style={{
                  width: "100%",
                  padding: "14px 20px",
                  background: "rgba(100, 116, 139, 0.1)",
                  border: "1px solid rgba(100, 116, 139, 0.3)",
                  borderRadius: "12px",
                  color: "#94a3b8",
                  fontSize: "15px",
                  fontWeight: "600",
                  cursor: "pointer",
                  marginTop: "16px",
                  transition: "all 0.3s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(100, 116, 139, 0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(100, 116, 139, 0.1)";
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
