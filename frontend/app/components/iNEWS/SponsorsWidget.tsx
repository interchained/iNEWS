"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import axios from "axios";
import { getApiUrl } from "@/lib/api";

interface Ad {
  id: string;
  title: string;
  description: string;
  image_url: string;
  destination_url: string;
  sponsor_name: string;
}

export default function SponsorsWidget() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    fetchActiveAds();
  }, []);

  const fetchActiveAds = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/ads/active`);
      if (response.data && response.data.length > 0) {
        setAds(response.data);
      }
    } catch (error) {
      console.error("Failed to fetch ads:", error);
    } finally {
      setLoading(false);
    }
  };

  const trackImpression = async (adId: string) => {
    try {
      await axios.post(`${getApiUrl()}/api/inews/ads/${adId}/track-impression`, {}, { withCredentials: true });
    } catch (error) {
      console.error("Failed to track impression:", error);
    }
  };

  const handleNext = useCallback(() => {
    if (ads.length === 0 || isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex((prev) => {
      const nextIndex = (prev + 1) % ads.length;
      trackImpression(ads[nextIndex].id);
      return nextIndex;
    });
    setTimeout(() => setIsTransitioning(false), 300);
  }, [ads, isTransitioning]);

  const handlePrev = useCallback(() => {
    if (ads.length === 0 || isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex((prev) => {
      const prevIndex = prev === 0 ? ads.length - 1 : prev - 1;
      trackImpression(ads[prevIndex].id);
      return prevIndex;
    });
    setTimeout(() => setIsTransitioning(false), 300);
  }, [ads, isTransitioning]);

  useEffect(() => {
    if (ads.length === 0 || isHovered || isTransitioning) return;

    const interval = setInterval(() => {
      handleNext();
    }, 10000);

    return () => clearInterval(interval);
  }, [ads.length, isHovered, handleNext, isTransitioning]);

  useEffect(() => {
    if (ads.length > 0) {
      trackImpression(ads[currentIndex].id);
    }
  }, [ads, currentIndex]);

  if (loading) {
    return (
      <div
        style={{
          background: "linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.05))",
          border: "2px solid rgba(245, 158, 11, 0.3)",
          borderRadius: "24px",
          padding: "3rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "280px",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            border: "4px solid rgba(245, 158, 11, 0.2)",
            borderTop: "4px solid #f59e0b",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
          }}
        />
      </div>
    );
  }

  if (ads.length === 0) {
    return null;
  }

  const currentAd = ads[currentIndex];

  return (
    <div
      style={{
        position: "relative",
        background: "linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.05))",
        border: "2px solid rgba(245, 158, 11, 0.3)",
        borderRadius: "24px",
        padding: "2rem",
        overflow: "hidden",
        boxShadow: "0 8px 32px rgba(245, 158, 11, 0.15)",
        transition: "all 0.3s ease",
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Bloomberg Terminal Grid Background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(245, 158, 11, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(245, 158, 11, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: "20px 20px",
          pointerEvents: "none",
          opacity: 0.5,
        }}
      />

      {/* Sponsor Badge */}
      <div
        style={{
          position: "absolute",
          top: "1rem",
          left: "1rem",
          background: "linear-gradient(135deg, #f59e0b, #d97706)",
          padding: "0.5rem 1rem",
          borderRadius: "8px",
          fontSize: "0.75rem",
          fontWeight: "700",
          color: "#000",
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          boxShadow: "0 4px 12px rgba(245, 158, 11, 0.3)",
          zIndex: 2,
        }}
      >
        💰 Sponsored
      </div>

      {/* Ad Counter */}
      <div
        style={{
          position: "absolute",
          top: "1rem",
          right: "1rem",
          background: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(10px)",
          padding: "0.5rem 1rem",
          borderRadius: "8px",
          fontSize: "0.75rem",
          fontWeight: "600",
          color: "#f59e0b",
          border: "1px solid rgba(245, 158, 11, 0.3)",
          zIndex: 2,
        }}
      >
        {currentIndex + 1} / {ads.length}
      </div>

      {/* Main Content */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
          marginTop: "2.5rem",
          opacity: isTransitioning ? 0.5 : 1,
          transform: isTransitioning ? "scale(0.98)" : "scale(1)",
          transition: "all 0.3s ease",
        }}
      >
        {/* Ad Image */}
        {currentAd.image_url && (
          <div
            style={{
              width: "100%",
              height: "200px",
              borderRadius: "16px",
              overflow: "hidden",
              border: "2px solid rgba(245, 158, 11, 0.2)",
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
            }}
          >
            <img
              src={currentAd.image_url}
              alt={currentAd.title}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transition: "transform 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
            />
          </div>
        )}

        {/* Ad Details */}
        <div>
          <div
            style={{
              fontSize: "0.75rem",
              color: "#f59e0b",
              fontWeight: "600",
              marginBottom: "0.5rem",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            {currentAd.sponsor_name}
          </div>
          <h3
            style={{
              fontSize: "1.5rem",
              fontWeight: "bold",
              color: "#fff",
              marginBottom: "0.75rem",
              lineHeight: "1.3",
            }}
          >
            {currentAd.title}
          </h3>
          <p
            style={{
              color: "#9ca3af",
              fontSize: "0.95rem",
              lineHeight: "1.6",
              marginBottom: "1.25rem",
            }}
          >
            {currentAd.description}
          </p>

          {/* CTA Button */}
          <a
            href={currentAd.destination_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              axios.post(`${getApiUrl()}/api/inews/ads/${currentAd.id}/track-click`, {}, { withCredentials: true }).catch(console.error);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.875rem 1.75rem",
              background: "linear-gradient(135deg, #f59e0b, #d97706)",
              border: "none",
              borderRadius: "12px",
              color: "#000",
              fontSize: "0.9rem",
              fontWeight: "700",
              textDecoration: "none",
              boxShadow: "0 4px 20px rgba(245, 158, 11, 0.4)",
              transition: "all 0.3s ease",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 6px 30px rgba(245, 158, 11, 0.6)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 4px 20px rgba(245, 158, 11, 0.4)";
            }}
          >
            Learn More
            <ExternalLink size={16} />
          </a>
        </div>
      </div>

      {/* Navigation Buttons */}
      {ads.length > 1 && (
        <>
          <button
            onClick={handlePrev}
            disabled={isTransitioning}
            style={{
              position: "absolute",
              left: "1rem",
              top: "50%",
              transform: "translateY(-50%)",
              width: "48px",
              height: "48px",
              background: "rgba(0, 0, 0, 0.8)",
              backdropFilter: "blur(10px)",
              border: "2px solid rgba(245, 158, 11, 0.3)",
              borderRadius: "50%",
              color: "#f59e0b",
              cursor: isTransitioning ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.3s ease",
              opacity: isTransitioning ? 0.5 : 0.7,
              zIndex: 3,
            }}
            onMouseEnter={(e) => {
              if (!isTransitioning) {
                e.currentTarget.style.opacity = "1";
                e.currentTarget.style.borderColor = "#f59e0b";
                e.currentTarget.style.transform = "translateY(-50%) scale(1.1)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = "0.7";
              e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.3)";
              e.currentTarget.style.transform = "translateY(-50%) scale(1)";
            }}
          >
            <ChevronLeft size={24} />
          </button>

          <button
            onClick={handleNext}
            disabled={isTransitioning}
            style={{
              position: "absolute",
              right: "1rem",
              top: "50%",
              transform: "translateY(-50%)",
              width: "48px",
              height: "48px",
              background: "rgba(0, 0, 0, 0.8)",
              backdropFilter: "blur(10px)",
              border: "2px solid rgba(245, 158, 11, 0.3)",
              borderRadius: "50%",
              color: "#f59e0b",
              cursor: isTransitioning ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.3s ease",
              opacity: isTransitioning ? 0.5 : 0.7,
              zIndex: 3,
            }}
            onMouseEnter={(e) => {
              if (!isTransitioning) {
                e.currentTarget.style.opacity = "1";
                e.currentTarget.style.borderColor = "#f59e0b";
                e.currentTarget.style.transform = "translateY(-50%) scale(1.1)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = "0.7";
              e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.3)";
              e.currentTarget.style.transform = "translateY(-50%) scale(1)";
            }}
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
