"use client";

import { useState, useEffect, useRef } from "react";
import { X, Sparkles, Eye, EyeOff, Send } from "lucide-react";
import { getApiUrl } from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import gsap from "gsap";
import MentionTextarea from "@/app/components/iNEWS/MentionTextarea";

interface PostCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  threadSlug?: string;
  threadName?: string;
  onPostCreated?: () => void;
}

export default function PostCreateModal({
  isOpen,
  onClose,
  threadSlug,
  threadName,
  onPostCreated,
}: PostCreateModalProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("News");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/blog/create`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          content,
          category,
          ...(threadSlug && { thread_slug: threadSlug }),
          tags: [],
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to create post");
      }

      // Success animation
      setTitle("");
      setContent("");
      setCategory("News");

      if (onPostCreated) onPostCreated();
      handleClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const titleLength = title.length;
  const contentLength = content.length;
  const titleMax = 200;
  const contentMax = 10000;

  return (
    <div
      style={{
        position: "fixed",
        inset: "0",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(0, 0, 0, 0.92)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        animation: "fadeIn 0.3s ease-out",
      }}
      onClick={handleClose}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "56rem",
          maxHeight: "90vh",
          overflow: "hidden",
          borderRadius: "1.5rem",
          background:
            "linear-gradient(135deg, rgba(20, 20, 40, 0.98) 0%, rgba(10, 10, 20, 0.99) 100%)",
          border: "2px solid transparent",
          backgroundImage:
            "linear-gradient(135deg, rgba(20, 20, 40, 0.98), rgba(10, 10, 20, 0.99)), linear-gradient(135deg, rgba(168, 85, 247, 0.6) 0%, rgba(59, 130, 246, 0.6) 50%, rgba(147, 51, 234, 0.6) 100%)",
          backgroundOrigin: "border-box",
          backgroundClip: "padding-box, border-box",
          boxShadow:
            "0 0 80px rgba(168, 85, 247, 0.5), 0 0 120px rgba(59, 130, 246, 0.3), 0 25px 50px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.15)",
          animation: "modalSlideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Shimmer effect */}
        <div
          style={{
            position: "absolute",
            inset: "0",
            pointerEvents: "none",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(168, 85, 247, 0.2) 50%, transparent 100%)",
            animation: "shimmer 3s infinite",
          }}
        />

        {/* Floating gradient orb - Purple */}
        <div
          style={{
            position: "absolute",
            pointerEvents: "none",
            top: "-30%",
            right: "-10%",
            width: "400px",
            height: "400px",
            background:
              "radial-gradient(circle, rgba(168, 85, 247, 0.5) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(90px)",
            opacity: 0.6,
            animation: "float 8s ease-in-out infinite",
          }}
        />

        {/* Secondary orb - Blue */}
        <div
          style={{
            position: "absolute",
            pointerEvents: "none",
            bottom: "-20%",
            left: "-10%",
            width: "350px",
            height: "350px",
            background:
              "radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(80px)",
            opacity: 0.5,
            animation: "floatReverse 10s ease-in-out infinite",
          }}
        />

        {/* Content */}
        <div
          style={{
            position: "relative",
            zIndex: 10,
            display: "flex",
            flexDirection: "column",
            maxHeight: "90vh",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "1.5rem",
              borderBottom: "1px solid rgba(168, 85, 247, 0.2)",
              background: "rgba(0, 0, 0, 0.3)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
            >
              <div
                style={{
                  padding: "0.75rem",
                  borderRadius: "0.75rem",
                  background:
                    "linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(59, 130, 246, 0.3) 100%)",
                  boxShadow:
                    "0 0 30px rgba(168, 85, 247, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
                  border: "1px solid rgba(168, 85, 247, 0.4)",
                }}
              >
                <Sparkles
                  style={{
                    width: "1.5rem",
                    height: "1.5rem",
                    color: "#a855f7",
                  }}
                />
              </div>
              <div>
                <h2
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: "bold",
                    background:
                      "linear-gradient(135deg, #a855f7 0%, #3b82f6 50%, #8b5cf6 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    filter: "drop-shadow(0 0 20px rgba(168, 85, 247, 0.6))",
                  }}
                >
                  Create Post
                </h2>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#9ca3af",
                    marginTop: "0.25rem",
                  }}
                >
                  Posting to{" "}
                  <span style={{ color: "#a855f7", fontWeight: "500" }}>
                    {threadName || "Feed"}
                  </span>
                </p>
              </div>
            </div>

            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                style={{
                  padding: "0.5rem",
                  borderRadius: "0.5rem",
                  border: showPreview
                    ? "1px solid rgba(168, 85, 247, 0.5)"
                    : "1px solid transparent",
                  background: showPreview
                    ? "rgba(168, 85, 247, 0.15)"
                    : "transparent",
                  transition: "all 0.2s",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(168, 85, 247, 0.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = showPreview
                    ? "rgba(168, 85, 247, 0.15)"
                    : "transparent";
                }}
              >
                {showPreview ? (
                  <EyeOff
                    style={{
                      width: "1.25rem",
                      height: "1.25rem",
                      color: "#a855f7",
                    }}
                  />
                ) : (
                  <Eye
                    style={{
                      width: "1.25rem",
                      height: "1.25rem",
                      color: "#9ca3af",
                    }}
                  />
                )}
              </button>

              <button
                onClick={handleClose}
                style={{
                  padding: "0.5rem",
                  borderRadius: "0.5rem",
                  transition: "all 0.2s",
                  cursor: "pointer",
                  border: "none",
                  background: "transparent",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <X
                  style={{
                    width: "1.25rem",
                    height: "1.25rem",
                    color: "#9ca3af",
                  }}
                />
              </button>
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "1.5rem",
            }}
          >
            {error && (
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "0.75rem",
                  background: "rgba(239, 68, 68, 0.15)",
                  border: "1px solid rgba(239, 68, 68, 0.4)",
                  boxShadow: "0 0 30px rgba(239, 68, 68, 0.3)",
                  color: "#f87171",
                }}
              >
                {error}
              </div>
            )}

            {/* Title */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "0.5rem",
                }}
              >
                <label
                  style={{
                    fontSize: "0.875rem",
                    fontWeight: "500",
                    color: "#d1d5db",
                  }}
                >
                  Title
                </label>
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: titleLength > titleMax ? "#f87171" : "#6b7280",
                  }}
                >
                  {titleLength}/{titleMax}
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter an epic title..."
                required
                maxLength={titleMax}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  borderRadius: "0.75rem",
                  color: "#fff",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(168, 85, 247, 0.25)",
                  boxShadow: "0 0 25px rgba(168, 85, 247, 0.15)",
                  outline: "none",
                  transition: "all 0.3s",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid rgba(168, 85, 247, 0.6)";
                  e.target.style.boxShadow = "0 0 35px rgba(168, 85, 247, 0.4)";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid rgba(168, 85, 247, 0.25)";
                  e.target.style.boxShadow =
                    "0 0 25px rgba(168, 85, 247, 0.15)";
                }}
              />
            </div>

            {/* Category */}
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.875rem",
                  fontWeight: "500",
                  color: "#d1d5db",
                  marginBottom: "0.5rem",
                }}
              >
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  borderRadius: "0.75rem",
                  color: "#fff",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(168, 85, 247, 0.25)",
                  boxShadow: "0 0 25px rgba(168, 85, 247, 0.15)",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option value="News">📰 News</option>
                <option value="Analysis">📊 Analysis</option>
                <option value="Tutorial">📚 Tutorial</option>
                <option value="Opinion">💭 Opinion</option>
                <option value="Market Update">📈 Market Update</option>
              </select>
            </div>

            {/* Content - Editor or Preview */}
            {!showPreview ? (
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "0.5rem",
                  }}
                >
                  <label
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: "500",
                      color: "#d1d5db",
                    }}
                  >
                    Content
                  </label>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: contentLength > contentMax ? "#f87171" : "#6b7280",
                    }}
                  >
                    {contentLength}/{contentMax}
                  </span>
                </div>
                <MentionTextarea
                  value={content}
                  onChange={setContent}
                  placeholder="Write your content... Type @ to mention users (Markdown supported ✨)"
                  maxLength={contentMax}
                  minHeight="400px"
                  style={{
                    fontFamily: "monospace",
                    fontSize: "0.875rem",
                  }}
                />
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "#6b7280",
                    marginTop: "0.5rem",
                  }}
                >
                  💡 Markdown formatting supported - **bold**, *italic*, `code`,
                  and more
                </p>
              </div>
            ) : (
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.875rem",
                    fontWeight: "500",
                    color: "#d1d5db",
                    marginBottom: "0.5rem",
                  }}
                >
                  Preview
                </label>
                <div
                  style={{
                    width: "100%",
                    padding: "1rem",
                    borderRadius: "0.75rem",
                    overflowY: "auto",
                    background: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(168, 85, 247, 0.2)",
                    boxShadow: "0 0 25px rgba(168, 85, 247, 0.12)",
                    minHeight: "400px",
                    maxHeight: "400px",
                  }}
                >
                  <div className="prose prose-invert max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {content || "*Nothing to preview yet...*"}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </form>

          {/* Footer */}
          <div
            style={{
              padding: "1.5rem",
              borderTop: "1px solid rgba(168, 85, 247, 0.2)",
              background: "rgba(0, 0, 0, 0.3)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "0.75rem 1.5rem",
                  borderRadius: "0.75rem",
                  color: "white",
                  fontWeight: "500",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  transition: "all 0.2s",
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1,
                }}
                onMouseEnter={(e) => {
                  if (!loading)
                    e.currentTarget.style.background =
                      "rgba(255, 255, 255, 0.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background =
                    "rgba(255, 255, 255, 0.06)";
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "0.75rem 1.5rem",
                  borderRadius: "0.75rem",
                  color: "white",
                  fontWeight: "500",
                  background:
                    "linear-gradient(135deg, #a855f7 0%, #3b82f6 50%, #8b5cf6 100%)",
                  border: "none",
                  boxShadow: "0 8px 30px rgba(168, 85, 247, 0.5)",
                  transition: "all 0.3s",
                  cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform =
                      "scale(1.02) translateY(-2px)";
                    e.currentTarget.style.boxShadow =
                      "0 12px 40px rgba(168, 85, 247, 0.6)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1) translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 30px rgba(168, 85, 247, 0.5)";
                }}
              >
                {loading ? (
                  <>
                    <div
                      style={{
                        width: "1.25rem",
                        height: "1.25rem",
                        border: "2px solid rgba(255, 255, 255, 0.3)",
                        borderTopColor: "white",
                        borderRadius: "50%",
                        animation: "spin 0.8s linear infinite",
                      }}
                    ></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <Send style={{ width: "1.25rem", height: "1.25rem" }} />
                    Create Post ✨
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0%,
          100% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(100%);
          }
        }
        @keyframes float {
          0%,
          100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(30px, -30px);
          }
        }
        @keyframes floatReverse {
          0%,
          100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(-30px, 20px);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
