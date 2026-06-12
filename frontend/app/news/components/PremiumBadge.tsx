'use client';

import { Crown } from 'lucide-react';

interface PremiumBadgeProps {
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  className?: string;
}

export default function PremiumBadge({ 
  size = 'medium', 
  showLabel = true,
  className = ''
}: PremiumBadgeProps) {
  const sizeStyles = {
    small: {
      container: 'px-2 py-0.5 text-xs gap-1',
      icon: 'w-3 h-3'
    },
    medium: {
      container: 'px-2.5 py-1 text-sm gap-1.5',
      icon: 'w-3.5 h-3.5'
    },
    large: {
      container: 'px-3 py-1.5 text-base gap-2',
      icon: 'w-4 h-4'
    }
  };

  const styles = sizeStyles[size];

  return (
    <div 
      className={`
        inline-flex items-center
        ${styles.container}
        bg-gradient-to-r from-amber-500/20 to-orange-500/20
        border border-amber-500/30
        rounded-full
        font-semibold
        ${className}
      `}
      style={{
        background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(245, 158, 11, 0.15) 100%)',
        boxShadow: '0 0 10px rgba(251, 191, 36, 0.2)'
      }}
    >
      <Crown className={`${styles.icon} text-amber-400`} />
      {showLabel && (
        <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">
          Premium
        </span>
      )}
    </div>
  );
}
