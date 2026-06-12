'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useRef, useEffect } from 'react';
import ProfileAvatar from '@/app/components/iNEWS/ProfileAvatar';



interface User {
  username: string;
  display_name: string;
  avatar_url: string;
  selected_avatar?: number;
}

interface MentionTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  minHeight?: string;
  disabled?: boolean;
  style?: React.CSSProperties;
}

export default function MentionTextarea({
  value,
  onChange,
  placeholder = 'Type @ to mention someone...',
  maxLength = 500,
  minHeight = '100px',
  disabled = false,
  style = {}
}: MentionTextareaProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionStartPos, setMentionStartPos] = useState<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Search for users when mention query changes
  useEffect(() => {
    const searchUsers = async () => {
      if (!mentionQuery) {
        setUsers([]);
        return;
      }

      try {
        const response = await fetch(
          `${getApiUrl()}/api/inews/profiles/search/users?q=${encodeURIComponent(mentionQuery)}&limit=10`,
          { credentials: 'include' }
        );
        
        if (response.ok) {
          const data = await response.json();
          setUsers(data.users || []);
          setSelectedIndex(0);
        }
      } catch (error) {
        console.error('Error searching users:', error);
        setUsers([]);
      }
    };

    const debounce = setTimeout(searchUsers, 150);
    return () => clearTimeout(debounce);
  }, [mentionQuery]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart;
    
    onChange(newValue);

    // Check if we just typed @ symbol
    const textBeforeCursor = newValue.slice(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      // Check if @ is at start or preceded by whitespace
      const charBeforeAt = lastAtIndex > 0 ? textBeforeCursor[lastAtIndex - 1] : ' ';
      
      if (charBeforeAt === ' ' || charBeforeAt === '\n' || lastAtIndex === 0) {
        const queryAfterAt = textBeforeCursor.slice(lastAtIndex + 1);
        
        // Check if there's no space after @ (still typing username)
        if (!queryAfterAt.includes(' ') && !queryAfterAt.includes('\n')) {
          setMentionStartPos(lastAtIndex);
          setMentionQuery(queryAfterAt);
          setShowDropdown(true);
          return;
        }
      }
    }
    
    // Close dropdown if @ mention was abandoned
    setShowDropdown(false);
    setMentionQuery('');
    setMentionStartPos(null);
  };

  const insertMention = (user: User) => {
    if (mentionStartPos === null || !textareaRef.current) return;

    // Replace @query with @{username} (special format for validated mentions)
    const beforeMention = value.slice(0, mentionStartPos);
    const afterCursor = value.slice(textareaRef.current.selectionStart);
    const newValue = `${beforeMention}@{${user.username}} ${afterCursor}`;
    
    onChange(newValue);
    
    // Set cursor position after the mention
    const newCursorPos = mentionStartPos + user.username.length + 4; // +4 for @{ } and space
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);

    // Close dropdown
    setShowDropdown(false);
    setMentionQuery('');
    setMentionStartPos(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showDropdown || users.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % users.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + users.length) % users.length);
        break;
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        insertMention(users[selectedIndex]);
        break;
      case 'Escape':
        setShowDropdown(false);
        setMentionQuery('');
        setMentionStartPos(null);
        break;
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        textareaRef.current &&
        !textareaRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleTextChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        style={{
          width: '100%',
          minHeight,
          padding: '12px',
          background: 'rgba(0, 0, 0, 0.4)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '8px',
          color: 'white',
          fontSize: '14px',
          resize: 'vertical',
          fontFamily: 'inherit',
          ...style
        }}
      />

      {/* Mention Dropdown */}
      {showDropdown && users.length > 0 && (
        <div
          ref={dropdownRef}
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 0,
            marginBottom: '8px',
            width: '100%',
            maxWidth: '400px',
            maxHeight: '300px',
            overflowY: 'auto',
            background: 'rgba(0, 0, 0, 0.95)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '12px',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
            zIndex: 1000
          }}
        >
          <div style={{
            padding: '8px 12px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '12px',
            color: '#71717a',
            fontWeight: 'bold'
          }}>
            Mention User
          </div>
          {users.map((user, index) => (
            <div
              key={user.username}
              onClick={() => insertMention(user)}
              onMouseEnter={() => setSelectedIndex(index)}
              style={{
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                background: index === selectedIndex
                  ? 'rgba(132, 204, 22, 0.2)'
                  : 'transparent',
                borderLeft: index === selectedIndex
                  ? '3px solid #84cc16'
                  : '3px solid transparent',
                transition: 'all 0.15s'
              }}
            >
              <ProfileAvatar
                username={user.username}
                displayName={user.display_name}
                avatarUrl={user.avatar_url}
                selectedAvatar={user.selected_avatar}
                size={36}
              />
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  color: 'white'
                }}>
                  {user.display_name || user.username}
                </div>
                <div style={{
                  fontSize: '12px',
                  color: '#71717a'
                }}>
                  @{user.username}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
