'use client';

import { useState } from 'react';
import { X, Check } from 'lucide-react';
import axios from 'axios';
import { getApiUrl } from '@/lib/api';

interface AvatarPickerProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatarId?: number;
  onAvatarSelected: (avatarId: number) => void;
}

export default function AvatarPicker({ 
  isOpen, 
  onClose, 
  currentAvatarId,
  onAvatarSelected 
}: AvatarPickerProps) {
  const [selectedId, setSelectedId] = useState<number | null>(currentAvatarId || null);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleAvatarClick = async (avatarId: number) => {
    setSelectedId(avatarId);
    setIsSaving(true);

    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/profiles/avatar`,
        { avatar_id: avatarId },
        { withCredentials: true }
      );

      if (response.data.success) {
        onAvatarSelected(avatarId);
        setTimeout(() => {
          onClose();
        }, 300);
      }
    } catch (error) {
      console.error('Failed to update avatar:', error);
      setIsSaving(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(8px)',
        animation: 'fadeIn 0.3s ease-out'
      }}
      onClick={onClose}
    >
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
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
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
          borderRadius: '24px',
          maxWidth: '700px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          animation: 'slideUp 0.3s ease-out'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '24px',
                fontWeight: '700',
                background: 'linear-gradient(135deg, #84cc16, #65a30d)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                margin: 0
              }}
            >
              Choose Your Avatar
            </h2>
            <p
              style={{
                fontSize: '14px',
                color: 'rgba(255, 255, 255, 0.6)',
                margin: '4px 0 0 0'
              }}
            >
              Select from 24 premium crypto-themed designs
            </p>
          </div>

          <button
            onClick={onClose}
            disabled={isSaving}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isSaving ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              opacity: isSaving ? 0.5 : 1
            }}
            onMouseEnter={(e) => {
              if (!isSaving) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
            }}
          >
            <X size={20} style={{ color: '#fff' }} />
          </button>
        </div>

        {/* Avatar Grid */}
        <div
          style={{
            padding: '24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
            gap: '16px'
          }}
        >
          {Array.from({ length: 24 }, (_, i) => i + 1).map((avatarId) => (
            <button
              key={avatarId}
              onClick={() => handleAvatarClick(avatarId)}
              disabled={isSaving}
              style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '1',
                background: 'transparent',
                border: selectedId === avatarId 
                  ? '3px solid #84cc16' 
                  : '2px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '16px',
                padding: '8px',
                cursor: isSaving ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: isSaving && selectedId !== avatarId ? 0.3 : 1,
                transform: selectedId === avatarId ? 'scale(1.05)' : 'scale(1)',
                boxShadow: selectedId === avatarId 
                  ? '0 8px 20px rgba(132, 204, 22, 0.3)' 
                  : 'none'
              }}
              onMouseEnter={(e) => {
                if (!isSaving) {
                  e.currentTarget.style.transform = 'scale(1.08)';
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(132, 204, 22, 0.2)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSaving) {
                  e.currentTarget.style.transform = selectedId === avatarId ? 'scale(1.05)' : 'scale(1)';
                  e.currentTarget.style.boxShadow = selectedId === avatarId 
                    ? '0 8px 20px rgba(132, 204, 22, 0.3)' 
                    : 'none';
                }
              }}
            >
              <img
                src={`/avatars/avatar-${avatarId}.png`}
                alt={`Avatar ${avatarId}`}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: '12px'
                }}
              />

              {/* Selected Checkmark */}
              {selectedId === avatarId && (
                <div
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    background: '#84cc16',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)'
                  }}
                >
                  <Check size={16} style={{ color: '#fff' }} />
                </div>
              )}

              {/* Saving Indicator */}
              {isSaving && selectedId === avatarId && (
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(132, 204, 22, 0.2)',
                    borderRadius: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    animation: 'pulse 1.5s ease-in-out infinite'
                  }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Footer Info */}
        <div
          style={{
            padding: '20px 24px',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(0, 0, 0, 0.2)'
          }}
        >
          <p
            style={{
              fontSize: '13px',
              color: 'rgba(255, 255, 255, 0.5)',
              margin: 0,
              textAlign: 'center'
            }}
          >
            Your avatar will be visible across all your posts, comments, and profile
          </p>
        </div>
      </div>
    </div>
  );
}
