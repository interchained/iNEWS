'use client';

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import MarkdownRenderer from '@/components/iNEWS/MarkdownRenderer';
import { ExternalLink } from 'lucide-react';

interface PromotedPostProps {
  ad: {
    id: string;
    title: string;
    content: string;
    content_type: string;
    image_url?: string;
    cta_text?: string;
    cta_url?: string;
    advertiser: string;
    created_at: string;
  };
}

export default function PromotedPostCard({ ad }: PromotedPostProps) {
  const [impressionTracked, setImpressionTracked] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Track impression when ad enters viewport
  useEffect(() => {
    if (impressionTracked) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !impressionTracked) {
            trackImpression();
            setImpressionTracked(true);
          }
        });
      },
      { threshold: 0.5 } // At least 50% visible
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => {
      if (cardRef.current) {
        observer.unobserve(cardRef.current);
      }
    };
  }, [impressionTracked]);

  const trackImpression = async () => {
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/ads/${ad.id}/track-impression`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error('[PromotedPost] Failed to track impression:', error);
    }
  };

  const handleClick = async () => {
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/inews/ads/${ad.id}/track-click`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error('[PromotedPost] Failed to track click:', error);
    }

    // Navigate to CTA URL if provided
    if (ad.cta_url) {
      window.open(ad.cta_url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      ref={cardRef}
      style={{
        position: 'relative',
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(5, 150, 105, 0.03) 100%)',
        border: '2px solid #10b981',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '20px',
        boxShadow: '0 0 30px rgba(16, 185, 129, 0.15)',
        overflow: 'hidden'
      }}
    >
      {/* PROMOTED Badge */}
      <div style={{
        position: 'absolute',
        top: '16px',
        right: '16px',
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#fff',
        padding: '6px 16px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: 700,
        letterSpacing: '0.5px',
        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
        zIndex: 10
      }}>
        ✨ PROMOTED
      </div>

      {/* Content Type: Markdown */}
      {ad.content_type === 'markdown' && (
        <div>
          <h3 style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#10b981',
            marginBottom: '16px',
            marginRight: '120px' // Space for badge
          }}>
            {ad.title}
          </h3>
          
          <div style={{
            color: '#e5e7eb',
            fontSize: '15px',
            lineHeight: '1.7'
          }}>
            <MarkdownRenderer content={ad.content} />
          </div>
        </div>
      )}

      {/* Content Type: Image Only */}
      {ad.content_type === 'image' && (
        <div>
          <h3 style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#10b981',
            marginBottom: '16px',
            marginRight: '120px' // Space for badge
          }}>
            {ad.title}
          </h3>

          {ad.image_url && (
            <div style={{
              marginBottom: '16px',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}>
              <img
                src={ad.image_url}
                alt={ad.title}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '400px',
                  objectFit: 'cover'
                }}
              />
            </div>
          )}

          {ad.content && (
            <div style={{
              color: '#e5e7eb',
              fontSize: '15px',
              lineHeight: '1.7',
              marginBottom: '16px'
            }}>
              <MarkdownRenderer content={ad.content} />
            </div>
          )}
        </div>
      )}

      {/* Content Type: Image + CTA */}
      {ad.content_type === 'image_cta' && (
        <div>
          <h3 style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#10b981',
            marginBottom: '16px',
            marginRight: '120px' // Space for badge
          }}>
            {ad.title}
          </h3>

          {ad.image_url && (
            <div style={{
              marginBottom: '16px',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}>
              <img
                src={ad.image_url}
                alt={ad.title}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '400px',
                  objectFit: 'cover'
                }}
              />
            </div>
          )}

          <div style={{
            color: '#e5e7eb',
            fontSize: '15px',
            lineHeight: '1.7',
            marginBottom: '16px'
          }}>
            <MarkdownRenderer content={ad.content} />
          </div>
        </div>
      )}

      {/* CTA Button */}
      {ad.cta_text && ad.cta_url && (
        <button
          onClick={handleClick}
          style={{
            marginTop: '20px',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: '12px',
            padding: '14px 28px',
            fontSize: '16px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'transform 0.2s, box-shadow 0.2s',
            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.3)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(16, 185, 129, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(16, 185, 129, 0.3)';
          }}
        >
          {ad.cta_text}
          <ExternalLink size={18} />
        </button>
      )}

      {/* Advertiser Attribution */}
      <div style={{
        marginTop: '20px',
        paddingTop: '16px',
        borderTop: '1px solid rgba(75, 85, 99, 0.3)',
        fontSize: '12px',
        color: '#9ca3af',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          Advertised by <span style={{ color: '#10b981', fontWeight: 600 }}>@{ad.advertiser}</span>
        </div>
        <div style={{ fontSize: '11px' }}>
          {new Date(ad.created_at).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}
