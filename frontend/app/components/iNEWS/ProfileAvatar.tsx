'use client';

import { useState, useEffect } from 'react';
import AvatarPicker from './AvatarPicker';

interface ProfileAvatarProps {
  username: string;
  displayName?: string;
  avatarUrl?: string;
  selectedAvatar?: number;
  size?: number;
  isClickable?: boolean;
  currentUsername?: string; // The logged-in user's username
  onAvatarChange?: (avatarId: number) => void;
}

export default function ProfileAvatar({
  username,
  displayName,
  avatarUrl,
  selectedAvatar,
  size = 40,
  isClickable = false,
  currentUsername,
  onAvatarChange
}: ProfileAvatarProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [currentAvatar, setCurrentAvatar] = useState(selectedAvatar);

  useEffect(() => {
    setCurrentAvatar(selectedAvatar);
  }, [selectedAvatar]);

  const isOwnProfile = currentUsername === username;
  const canOpenPicker = isClickable && isOwnProfile;

  const handleClick = () => {
    if (canOpenPicker) {
      setShowPicker(true);
    }
  };

  const handleAvatarSelected = (avatarId: number) => {
    setCurrentAvatar(avatarId);
    onAvatarChange?.(avatarId);
  };

  const getInitials = () => {
    const name = displayName || username;
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Priority: selected avatar > custom avatar URL > default avatar (avatar-23.png - ITC branded)
  const avatarSrc = currentAvatar 
    ? `/avatars/avatar-${currentAvatar}.png`
    : (avatarUrl && avatarUrl.trim()) || '/avatars/avatar-23.png';

  return (
    <>
      <div
        onClick={handleClick}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          background: avatarSrc
            ? `url(${avatarSrc})`
            : 'linear-gradient(135deg, #84cc16, #65a30d)',
          backgroundSize: 'contain',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontWeight: '600',
          fontSize: `${size / 2.5}px`,
          color: '#fff',
          cursor: canOpenPicker ? 'pointer' : 'default',
          transition: 'all 0.2s ease',
          border: canOpenPicker ? '2px solid rgba(132, 204, 22, 0.3)' : 'none',
          boxShadow: canOpenPicker 
            ? '0 0 0 0 rgba(132, 204, 22, 0.4)' 
            : 'none',
          position: 'relative'
        }}
        onMouseEnter={(e) => {
          if (canOpenPicker) {
            e.currentTarget.style.transform = 'scale(1.05)';
            e.currentTarget.style.boxShadow = '0 0 0 4px rgba(132, 204, 22, 0.2)';
          }
        }}
        onMouseLeave={(e) => {
          if (canOpenPicker) {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 0 0 0 rgba(132, 204, 22, 0.4)';
          }
        }}
        title={canOpenPicker ? 'Click to change avatar' : undefined}
      >
        {!avatarSrc && getInitials()}
        
        {/* Edit Indicator for Own Profile */}
        {canOpenPicker && (
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              width: `${size / 3}px`,
              height: `${size / 3}px`,
              background: '#84cc16',
              borderRadius: '50%',
              border: '2px solid #1a1a2e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: `${size / 5}px`,
              fontWeight: '700'
            }}
          >
            ✏️
          </div>
        )}
      </div>

      {canOpenPicker && (
        <AvatarPicker
          isOpen={showPicker}
          onClose={() => setShowPicker(false)}
          currentAvatarId={currentAvatar}
          onAvatarSelected={handleAvatarSelected}
        />
      )}
    </>
  );
}
