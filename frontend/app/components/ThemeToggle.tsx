'use client';

import { useTheme } from '../contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  variant?: 'header' | 'footer';
}

export default function ThemeToggle({ variant = 'header' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();

  if (variant === 'footer') {
    return (
      <button
        onClick={toggleTheme}
        className="mining-btn-secondary px-6 py-2 flex items-center gap-2"
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? (
          <>
            <Sun size={16} />
            Light Mode
          </>
        ) : (
          <>
            <Moon size={16} />
            Dark Mode
          </>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg hover:bg-yellow-500/10 transition-all border border-yellow-500/30 hover:border-yellow-500/60"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Sun size={20} className="text-yellow-400" />
      ) : (
        <Moon size={20} className="text-yellow-600" />
      )}
    </button>
  );
}
