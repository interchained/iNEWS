"use client";

import { useState, useEffect } from "react";
import { X, Sparkles, Hash } from "lucide-react";
import { getApiUrl } from "@/lib/api";

interface CreateThreadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onThreadCreated?: () => void;
}

const CATEGORIES = [
  { value: "crypto", label: "₿ Crypto", emoji: "₿" },
  { value: "trading", label: "📈 Trading", emoji: "📈" },
  { value: "defi", label: "🏦 DeFi", emoji: "🏦" },
  { value: "memes", label: "🎭 Memes", emoji: "🎭" },
  { value: "general", label: "💬 General", emoji: "💬" },
  { value: "news", label: "📰 News", emoji: "📰" },
  { value: "analysis", label: "📊 Analysis", emoji: "📊" },
  { value: "community", label: "👥 Community", emoji: "👥" },
];

export default function CreateThreadModal({
  isOpen,
  onClose,
  onThreadCreated,
}: CreateThreadModalProps) {
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    console.log("[CreateThreadModal] isOpen changed to:", isOpen);
    if (isOpen) {
      console.log("[CreateThreadModal] Setting overflow to hidden");
      document.body.style.overflow = "hidden";
    } else {
      console.log("[CreateThreadModal] Setting overflow to unset");
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  console.log("[CreateThreadModal] Rendering, isOpen:", isOpen);

  if (!isOpen) {
    console.log("[CreateThreadModal] isOpen is false, returning null");
    return null;
  }

  console.log("[CreateThreadModal] Modal should be visible now!");

  const handleClose = () => {
    onClose();
  };

  const handleSlugChange = (value: string) => {
    // Auto-format slug: lowercase, replace spaces with hyphens, remove special chars
    const formatted = value
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .substring(0, 30);
    setSlug(formatted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${getApiUrl()}/api/inews/threads/create`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug,
          name,
          description,
          category,
          is_private: isPrivate,
          banner_url: null,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to create thread");
      }

      // Success
      setSlug("");
      setName("");
      setDescription("");
      setCategory("general");
      setIsPrivate(false);

      if (onThreadCreated) onThreadCreated();
      handleClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const slugLength = slug.length;
  const nameLength = name.length;
  const descLength = description.length;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
      onClick={handleClose}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "672px",
          maxHeight: "90vh",
          overflow: "hidden",
          borderRadius: "24px",
          background:
            "linear-gradient(135deg, rgba(13, 13, 13, 0.95) 0%, rgba(0, 0, 0, 0.98) 100%)",
          border: "2px solid rgba(147, 51, 234, 0.5)",
          boxShadow:
            "0 0 60px rgba(147, 51, 234, 0.4), 0 20px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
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
              padding: "24px",
              borderBottom: "1px solid rgba(147, 51, 234, 0.2)",
              background: "rgba(0, 0, 0, 0.2)",
              backdropFilter: "blur(4px)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  padding: "12px",
                  borderRadius: "12px",
                  background:
                    "linear-gradient(135deg, rgba(147, 51, 234, 0.2) 0%, rgba(59, 130, 246, 0.2) 100%)",
                  boxShadow: "0 0 20px rgba(147, 51, 234, 0.3)",
                  border: "1px solid rgba(147, 51, 234, 0.3)",
                }}
              >
                <Sparkles
                  style={{ width: "24px", height: "24px", color: "#c084fc" }}
                />
              </div>
              <div>
                <h2
                  style={{
                    fontSize: "24px",
                    fontWeight: "bold",
                    background:
                      "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    textShadow: "0 0 30px rgba(147, 51, 234, 0.5)",
                  }}
                >
                  Create Thread
                </h2>
                <p
                  style={{
                    fontSize: "14px",
                    color: "#9ca3af",
                    marginTop: "4px",
                  }}
                >
                  Build your own micro-community
                </p>
              </div>
            </div>

            <button
              onClick={handleClose}
              style={{
                padding: "8px",
                borderRadius: "8px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <X style={{ width: "20px", height: "20px", color: "#9ca3af" }} />
            </button>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            {error && (
              <div
                style={{
                  padding: "16px",
                  borderRadius: "12px",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  background: "rgba(239, 68, 68, 0.1)",
                  boxShadow: "0 0 20px rgba(239, 68, 68, 0.2)",
                  color: "#f87171",
                }}
              >
                {error}
              </div>
            )}

            {/* Thread Name */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                }}
              >
                <label
                  style={{
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#d1d5db",
                  }}
                >
                  Thread Name
                </label>
                <span
                  style={{
                    fontSize: "12px",
                    color: nameLength > 50 ? "#f87171" : "#6b7280",
                  }}
                >
                  {nameLength}/50
                </span>
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Crypto Trading Strategies"
                required
                maxLength={50}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: "12px",
                  color: "#fff",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(147, 51, 234, 0.2)",
                  boxShadow: "0 0 20px rgba(147, 51, 234, 0.1)",
                  outline: "none",
                  transition: "all 0.2s",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid rgba(147, 51, 234, 0.5)";
                  e.target.style.boxShadow = "0 0 30px rgba(147, 51, 234, 0.3)";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid rgba(147, 51, 234, 0.2)";
                  e.target.style.boxShadow = "0 0 20px rgba(147, 51, 234, 0.1)";
                }}
              />
            </div>

            {/* Slug */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                }}
              >
                <label
                  style={{
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#d1d5db",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Hash style={{ width: "16px", height: "16px" }} />
                  Slug (URL)
                </label>
                <span
                  style={{
                    fontSize: "12px",
                    color:
                      slugLength < 3 || slugLength > 30 ? "#f87171" : "#6b7280",
                  }}
                >
                  {slugLength}/30 {slugLength < 3 && "(min 3)"}
                </span>
              </div>
              <input
                type="text"
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="crypto-trading"
                required
                minLength={3}
                maxLength={30}
                pattern="[a-z0-9-]+"
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: "12px",
                  color: "#fff",
                  fontFamily: "monospace",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(147, 51, 234, 0.2)",
                  boxShadow: "0 0 20px rgba(147, 51, 234, 0.1)",
                  outline: "none",
                  transition: "all 0.2s",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid rgba(147, 51, 234, 0.5)";
                  e.target.style.boxShadow = "0 0 30px rgba(147, 51, 234, 0.3)";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid rgba(147, 51, 234, 0.2)";
                  e.target.style.boxShadow = "0 0 20px rgba(147, 51, 234, 0.1)";
                }}
              />
              <p
                style={{ fontSize: "12px", color: "#6b7280", marginTop: "8px" }}
              >
                {slug
                  ? `URL will be: /news/t/${slug}`
                  : "Lowercase, hyphens only"}
              </p>
            </div>

            {/* Category */}
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "500",
                  color: "#d1d5db",
                  marginBottom: "8px",
                }}
              >
                Category
              </label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "12px",
                }}
              >
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: "12px",
                      fontWeight: "500",
                      transition: "all 0.2s",
                      background:
                        category === cat.value
                          ? "rgba(147, 51, 234, 0.3)"
                          : "rgba(255, 255, 255, 0.05)",
                      border:
                        category === cat.value
                          ? "1px solid rgba(147, 51, 234, 0.5)"
                          : "1px solid rgba(107, 114, 128, 0.5)",
                      boxShadow:
                        category === cat.value
                          ? "0 0 20px rgba(147, 51, 234, 0.3)"
                          : "none",
                      color: category === cat.value ? "#d8b4fe" : "#9ca3af",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => {
                      if (category !== cat.value) {
                        e.currentTarget.style.background =
                          "rgba(255, 255, 255, 0.1)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (category !== cat.value) {
                        e.currentTarget.style.background =
                          "rgba(255, 255, 255, 0.05)";
                      }
                    }}
                  >
                    <span style={{ fontSize: "18px" }}>{cat.emoji}</span>
                    <div style={{ fontSize: "12px", marginTop: "4px" }}>
                      {cat.value}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                }}
              >
                <label
                  style={{
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "#d1d5db",
                  }}
                >
                  Description
                </label>
                <span
                  style={{
                    fontSize: "12px",
                    color: descLength > 200 ? "#f87171" : "#6b7280",
                  }}
                >
                  {descLength}/200
                </span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what this thread is about..."
                required
                rows={4}
                maxLength={200}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: "12px",
                  color: "#000",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(147, 51, 234, 0.2)",
                  boxShadow: "0 0 20px rgba(147, 51, 234, 0.1)",
                  outline: "none",
                  resize: "none",
                  transition: "all 0.2s",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid rgba(147, 51, 234, 0.5)";
                  e.target.style.boxShadow = "0 0 30px rgba(147, 51, 234, 0.3)";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid rgba(147, 51, 234, 0.2)";
                  e.target.style.boxShadow = "0 0 20px rgba(147, 51, 234, 0.1)";
                }}
              />
            </div>

            {/* Privacy */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "16px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(107, 114, 128, 0.5)",
              }}
            >
              <input
                type="checkbox"
                id="isPrivate"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                style={{ width: "20px", height: "20px", cursor: "pointer" }}
              />
              <label
                htmlFor="isPrivate"
                style={{
                  fontSize: "14px",
                  color: "#d1d5db",
                  flex: 1,
                  cursor: "pointer",
                }}
              >
                <span style={{ fontWeight: "500" }}>Private Thread</span>
                <p
                  style={{
                    fontSize: "12px",
                    color: "#6b7280",
                    marginTop: "4px",
                  }}
                >
                  Only members can see posts (invite-only)
                </p>
              </label>
            </div>
          </form>

          {/* Footer */}
          <div
            style={{
              padding: "24px",
              borderTop: "1px solid rgba(147, 51, 234, 0.2)",
              background: "rgba(0, 0, 0, 0.2)",
              backdropFilter: "blur(4px)",
            }}
          >
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: "12px 24px",
                  borderRadius: "12px",
                  color: "white",
                  fontWeight: "500",
                  transition: "all 0.2s",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  opacity: loading ? 0.5 : 1,
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={loading || slugLength < 3}
                style={{
                  flex: 1,
                  padding: "12px 24px",
                  borderRadius: "12px",
                  color: "white",
                  fontWeight: "500",
                  transition: "all 0.2s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  background:
                    "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
                  boxShadow: "0 6px 25px rgba(147, 51, 234, 0.4)",
                  opacity: loading || slugLength < 3 ? 0.5 : 1,
                  cursor: loading || slugLength < 3 ? "not-allowed" : "pointer",
                  border: "none",
                }}
                onMouseEnter={(e) => {
                  if (!loading && slugLength >= 3) {
                    e.currentTarget.style.transform =
                      "scale(1.02) translateY(-2px)";
                    e.currentTarget.style.boxShadow =
                      "0 8px 35px rgba(147, 51, 234, 0.5)";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1) translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 6px 25px rgba(147, 51, 234, 0.4)";
                }}
              >
                {loading ? (
                  <>
                    <div
                      style={{
                        width: "20px",
                        height: "20px",
                        border: "2px solid rgba(255, 255, 255, 0.3)",
                        borderTopColor: "white",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite",
                      }}
                    ></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <Sparkles style={{ width: "20px", height: "20px" }} />
                    Create Thread ✨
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
          33% {
            transform: translate(20px, -20px);
          }
          66% {
            transform: translate(-20px, 10px);
          }
        }
      `}</style>
    </div>
  );
}
