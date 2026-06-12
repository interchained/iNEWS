"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import {
  Eye,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  ChevronDown,
  BadgeCheck,
  Settings,
  Star,
  Edit3,
  Trash2,
  ExternalLink,
  Heart,
  Pin,
  PinOff,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";
import MarkdownRenderer from "@/components/iNEWS/MarkdownRenderer";
import ProfileAvatar from "@/app/components/iNEWS/ProfileAvatar";
import { TipButton } from "./TipButton";
import { useAuth } from '../context/AuthContext';

interface PostAuthor {
  username: string;
  display_name: string;
  avatar_url: string;
  selected_avatar?: number;
  role: string;
}

interface PostCardProps {
  id: string;
  title?: string;
  content: string;
  category?: string;
  created_at: string;
  views?: number;
  likes: number;
  dislikes?: number;
  author: PostAuthor;
  user_reaction?: "like" | "dislike" | null;
  onUpdate?: (updates: any) => void;
  slug?: string;
  onReaction?: (postId: string, reactionType: "like" | "dislike") => void;
  onDelete?: (postId: string) => void;
  onFeature?: (postId: string) => void;
  onEdit?: (postId: string) => void;
  onPin?: (postId: string) => void;
  isAdmin?: boolean;
  isPinned?: boolean;
  showViewFullPost?: boolean;
  type?: "feed" | "wall" | "blog";
}

export default function PostCard({
  id,
  title,
  content,
  category,
  created_at,
  views = 0,
  likes,
  dislikes = 0,
  author,
  user_reaction,
  slug,
  onReaction,
  onDelete,
  onFeature,
  onEdit,
  onPin,
  isAdmin = false,
  isPinned = false,
  showViewFullPost = false,
  type = "feed",
}: PostCardProps) {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [isExpanded, setIsExpanded] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

  // Check if post is bookmarked - only when auth is ready and user is authenticated
  useEffect(() => {
    if (authLoading) return; // Wait for auth to finish loading
    if (!isAuthenticated) return; // Skip if not authenticated

    const checkBookmark = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/inews/bookmarks/check/${id}`,
          { withCredentials: true }
        );

        if (response.data.success) {
          setIsBookmarked(response.data.is_bookmarked);
        }
      } catch (error) {
        // Silently fail if error occurs
      }
    };

    checkBookmark();
  }, [id, authLoading, isAuthenticated]);

  const handleBookmark = async () => {
    try {
      setBookmarkLoading(true);

      const endpoint = isBookmarked
        ? `${API_URL}/api/inews/bookmarks/remove`
        : `${API_URL}/api/inews/bookmarks/add`;

      const response = await axios.post(
        endpoint,
        { post_id: id },
        { withCredentials: true }
      );

      if (response.data.success) {
        setIsBookmarked(!isBookmarked);
      }
    } catch (error: any) {
      if (error.response?.status === 401) {
        router.push('/news/auth/login');
      } else {
        console.error('Bookmark error:', error);
      }
    } finally {
      setBookmarkLoading(false);
    }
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

  const getPreviewContent = (content: string, limit: number = 140) => {
    const stripped = content.replace(/<[^>]*>/g, "");
    if (stripped.length <= limit) return stripped;
    return stripped.substring(0, limit) + "...";
  };

  const contentPreview = getPreviewContent(content);
  const needsExpand = content.replace(/<[^>]*>/g, "").length > 140;

  return (
    <div
      style={{
        background:
          "linear-gradient(135deg, rgba(20, 20, 20, 0.9), rgba(30, 30, 30, 0.9))",
        border: "1px solid rgba(132, 204, 22, 0.2)",
        borderRadius: "12px",
        padding: "16px",
        transition: "all 0.2s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.4)";
        e.currentTarget.style.boxShadow = "0 4px 20px rgba(132, 204, 22, 0.1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.2)";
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
          href={`/bullish-alpha/profile/${author.username}`}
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
            username={author.username}
            displayName={author.display_name}
            avatarUrl={author.avatar_url}
            selectedAvatar={author.selected_avatar}
            size={40}
            isClickable={false}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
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
                {author.display_name || author.username || "Unknown"}
              </span>
              {author.role === "admin" && (
                <BadgeCheck
                  style={{
                    width: "16px",
                    height: "16px",
                    color: "#FFD700",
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
                color: "#FFD700",
              }}
            >
              <span>@{author.username}</span>
              <span style={{ color: "#666" }}>·</span>
              <span style={{ color: "#666" }}>{formatTimeAgo(created_at)}</span>
            </div>
          </div>
        </Link>

        {/* Admin Menu or Pin Button */}
        {(isAdmin || onPin) && (
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {onPin && (
              <button
                onClick={() => onPin(id)}
                style={{
                  padding: "6px 12px",
                  background: isPinned
                    ? "rgba(132, 204, 22, 0.2)"
                    : "rgba(132, 204, 22, 0.1)",
                  border: `1px solid ${isPinned ? "rgba(132, 204, 22, 0.4)" : "rgba(132, 204, 22, 0.3)"}`,
                  borderRadius: "12px",
                  color: "#FFD700",
                  fontSize: "12px",
                  fontWeight: "600",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(132, 204, 22, 0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isPinned
                    ? "rgba(132, 204, 22, 0.2)"
                    : "rgba(132, 204, 22, 0.1)";
                }}
              >
                {isPinned ? (
                  <>
                    <PinOff style={{ width: "14px", height: "14px" }} />
                    Unpin
                  </>
                ) : (
                  <>
                    <Pin style={{ width: "14px", height: "14px" }} />
                    Pin
                  </>
                )}
              </button>
            )}

            {isAdmin && (
              <div style={{ position: "relative" }}>
                <button
                  onClick={() => setOpenMenu(!openMenu)}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    background: openMenu
                      ? "linear-gradient(135deg, #a855f7, #9333ea)"
                      : "rgba(168, 85, 247, 0.15)",
                    border: "2px solid rgba(168, 85, 247, 0.4)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    transform: openMenu
                      ? "rotate(180deg) scale(1.1)"
                      : "rotate(0deg) scale(1)",
                    boxShadow: openMenu
                      ? "0 4px 20px rgba(168, 85, 247, 0.6), inset 0 0 20px rgba(255, 255, 255, 0.2)"
                      : "0 2px 10px rgba(168, 85, 247, 0.3)",
                    flexShrink: 0,
                  }}
                >
                  <Settings
                    style={{ width: "18px", height: "18px", color: "#fff" }}
                  />
                </button>

                {openMenu && (
                  <div
                    style={{
                      position: "absolute",
                      top: "44px",
                      right: 0,
                      background:
                        "linear-gradient(135deg, rgba(20, 20, 20, 0.98), rgba(30, 30, 30, 0.98))",
                      border: "2px solid rgba(168, 85, 247, 0.5)",
                      borderRadius: "12px",
                      padding: "8px",
                      minWidth: "180px",
                      zIndex: 9999,
                      boxShadow:
                        "0 8px 30px rgba(0, 0, 0, 0.8), 0 0 40px rgba(168, 85, 247, 0.3)",
                      backdropFilter: "blur(10px)",
                      animation: "slideDown 0.3s ease-out",
                    }}
                  >
                    {onFeature && (
                      <button
                        onClick={() => {
                          onFeature(id);
                          setOpenMenu(false);
                        }}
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
                            "linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(245, 158, 11, 0.1))";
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
                            color: "#fbbf24",
                          }}
                        />
                        <span>Feature Post</span>
                      </button>
                    )}

                    {onEdit && (
                      <button
                        onClick={() => {
                          onEdit(id);
                          setOpenMenu(false);
                        }}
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
                            "linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))";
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
                    )}

                    {onDelete && (
                      <button
                        onClick={() => {
                          onDelete(id);
                          setOpenMenu(false);
                        }}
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
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ marginBottom: "12px" }}>
        {title && (
          <h3
            style={{
              fontSize: "16px",
              fontWeight: "700",
              color: "#fff",
              marginBottom: "8px",
              lineHeight: "1.4",
            }}
          >
            {title}
          </h3>
        )}
        <div
          style={{
            fontSize: "14px",
            color: "#ddd",
            lineHeight: "1.6",
          }}
          className="markdown-content"
        >
          <MarkdownRenderer content={isExpanded ? content : contentPreview} />
        </div>

        {needsExpand && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            style={{
              marginTop: "8px",
              padding: "6px 16px",
              background:
                "linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))",
              border: "1px solid #FFD700",
              borderRadius: "16px",
              color: "#FFD700",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              transition: "all 0.2s ease",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              boxShadow: "0 0 15px rgba(132, 204, 22, 0.3)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background =
                "linear-gradient(135deg, rgba(132, 204, 22, 0.3), rgba(132, 204, 22, 0.15))";
              e.currentTarget.style.transform = "scale(1.05)";
              e.currentTarget.style.boxShadow =
                "0 0 25px rgba(132, 204, 22, 0.5)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background =
                "linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.1))";
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.boxShadow =
                "0 0 15px rgba(132, 204, 22, 0.3)";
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
      {category && (
        <div style={{ marginBottom: "12px" }}>
          <span
            style={{
              display: "inline-block",
              padding: "4px 12px",
              background: "rgba(132, 204, 22, 0.1)",
              color: "#FFD700",
              fontSize: "11px",
              fontWeight: "600",
              borderRadius: "12px",
              border: "1px solid rgba(132, 204, 22, 0.3)",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            {category}
          </span>
        </div>
      )}

      {/* Engagement Section */}
      <div
        style={{
          paddingTop: "12px",
          borderTop: "1px solid rgba(132, 204, 22, 0.1)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: showViewFullPost ? "12px" : 0,
          }}
        >
          {/* Like Button */}
          {onReaction && (
            <button
              onClick={() => onReaction(id, "like")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                background:
                  user_reaction === "like"
                    ? "linear-gradient(135deg, #FFD700, #65a30d)"
                    : "rgba(132, 204, 22, 0.1)",
                border: `1px solid ${user_reaction === "like" ? "#FFD700" : "rgba(132, 204, 22, 0.3)"}`,
                borderRadius: "20px",
                color: user_reaction === "like" ? "#000" : "#FFD700",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                transform: "scale(1)",
                boxShadow:
                  user_reaction === "like"
                    ? "0 4px 15px rgba(132, 204, 22, 0.4)"
                    : "none",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
                e.currentTarget.style.boxShadow =
                  "0 4px 20px rgba(132, 204, 22, 0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow =
                  user_reaction === "like"
                    ? "0 4px 15px rgba(132, 204, 22, 0.4)"
                    : "none";
              }}
            >
              <ThumbsUp
                style={{
                  width: "16px",
                  height: "16px",
                  fill: user_reaction === "like" ? "#000" : "transparent",
                }}
              />
              <span>{likes}</span>
            </button>
          )}

          {!onReaction && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#FFD700",
                fontSize: "13px",
              }}
            >
              <Heart
                style={{
                  width: "16px",
                  height: "16px",
                  fill: "rgba(132, 204, 22, 0.3)",
                }}
              />
              <span>{likes}</span>
            </div>
          )}

          {/* Dislike Button (only for feed posts) */}
          {onReaction && dislikes !== undefined && (
            <button
              onClick={() => onReaction(id, "dislike")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                background:
                  user_reaction === "dislike"
                    ? "linear-gradient(135deg, #ef4444, #D4A017)"
                    : "rgba(239, 68, 68, 0.1)",
                border: `1px solid ${user_reaction === "dislike" ? "#ef4444" : "rgba(239, 68, 68, 0.3)"}`,
                borderRadius: "20px",
                color: user_reaction === "dislike" ? "#fff" : "#ef4444",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                transform: "scale(1)",
                boxShadow:
                  user_reaction === "dislike"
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
                  user_reaction === "dislike"
                    ? "0 4px 15px rgba(239, 68, 68, 0.4)"
                    : "none";
              }}
            >
              <ThumbsDown
                style={{
                  width: "16px",
                  height: "16px",
                  fill: user_reaction === "dislike" ? "#fff" : "transparent",
                }}
              />
              <span>{dislikes}</span>
            </button>
          )}

          {/* Views */}
          {views > 0 && (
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
              <span>{views}</span>
            </div>
          )}

          {/* Bookmark Button */}
          <button
            onClick={handleBookmark}
            disabled={bookmarkLoading}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              background: isBookmarked
                ? "linear-gradient(135deg, #f59e0b, #d97706)"
                : "rgba(245, 158, 11, 0.1)",
              border: `1px solid ${isBookmarked ? "#f59e0b" : "rgba(245, 158, 11, 0.3)"}`,
              borderRadius: "20px",
              color: isBookmarked ? "#000" : "#f59e0b",
              fontSize: "13px",
              fontWeight: "600",
              cursor: bookmarkLoading ? "not-allowed" : "pointer",
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
              transform: "scale(1)",
              boxShadow: isBookmarked
                ? "0 4px 15px rgba(245, 158, 11, 0.4)"
                : "none",
              opacity: bookmarkLoading ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!bookmarkLoading) {
                e.currentTarget.style.transform = "scale(1.05)";
                e.currentTarget.style.boxShadow =
                  "0 4px 20px rgba(245, 158, 11, 0.4)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.boxShadow = isBookmarked
                ? "0 4px 15px rgba(245, 158, 11, 0.4)"
                : "none";
            }}
          >
            {isBookmarked ? (
              <BookmarkCheck
                style={{
                  width: "16px",
                  height: "16px",
                  fill: "#000",
                }}
              />
            ) : (
              <Bookmark
                style={{
                  width: "16px",
                  height: "16px",
                  fill: "transparent",
                }}
              />
            )}
            <span>{isBookmarked ? "Saved" : "Save"}</span>
          </button>

          {/* Settings Button - Hidden for wall posts */}
          {type !== "wall" && (
            <Link
              href="/bullish-alpha/settings"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                background: "rgba(132, 204, 22, 0.1)",
                border: "1px solid rgba(132, 204, 22, 0.3)",
                borderRadius: "20px",
                color: "#FFD700",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                textDecoration: "none",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                transform: "scale(1)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
                e.currentTarget.style.boxShadow =
                  "0 4px 20px rgba(132, 204, 22, 0.4)";
                e.currentTarget.style.background = "rgba(132, 204, 22, 0.2)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "none";
                e.currentTarget.style.background = "rgba(132, 204, 22, 0.1)";
              }}
            >
              <Settings
                style={{
                  width: "16px",
                  height: "16px",
                }}
              />
              <span>Settings</span>
            </Link>
          )}

          {/* Tip Button - Hidden for wall posts */}
          {type !== "wall" && (
            <div style={{ marginLeft: "auto" }}>
              <TipButton
                recipientUsername={author.username}
                postId={id}
                variant="post"
              />
            </div>
          )}
        </div>

        {/* View Full Post Button */}
        {showViewFullPost && slug && (
          <button
            onClick={() => router.push(`/news/blog/${slug}`)}
            style={{
              width: "100%",
              padding: "14px 20px",
              background:
                "linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(132, 204, 22, 0.05))",
              border: "1px solid rgba(132, 204, 22, 0.4)",
              borderRadius: "12px",
              color: "#FFD700",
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
              boxShadow: "0 0 20px rgba(132, 204, 22, 0.1)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background =
                "linear-gradient(135deg, rgba(132, 204, 22, 0.3), rgba(132, 204, 22, 0.15))";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow =
                "0 6px 30px rgba(132, 204, 22, 0.3), inset 0 0 30px rgba(132, 204, 22, 0.1)";
              e.currentTarget.style.borderColor = "#FFD700";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background =
                "linear-gradient(135deg, rgba(132, 204, 22, 0.15), rgba(132, 204, 22, 0.05))";
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow =
                "0 0 20px rgba(132, 204, 22, 0.1)";
              e.currentTarget.style.borderColor = "rgba(132, 204, 22, 0.4)";
            }}
          >
            <span>View Full Post</span>
            <ExternalLink style={{ width: "18px", height: "18px" }} />
          </button>
        )}
      </div>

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
  );
}
