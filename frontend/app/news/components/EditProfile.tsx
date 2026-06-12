'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  X, 
  Globe, 
  Github, 
  Twitter, 
  Send, 
  MapPin,
  User,
  Save,
  Loader
} from 'lucide-react';

interface EditProfileProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: {
    bio?: string;
    location?: string;
    website?: string;
    github?: string;
    twitter?: string;
    telegram?: string;
  };
  onUpdate: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export default function EditProfile({ isOpen, onClose, currentProfile, onUpdate }: EditProfileProps) {
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [website, setWebsite] = useState('');
  const [github, setGithub] = useState('');
  const [twitter, setTwitter] = useState('');
  const [telegram, setTelegram] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && currentProfile) {
      setBio(currentProfile.bio || '');
      setLocation(currentProfile.location || '');
      setWebsite(currentProfile.website || '');
      setGithub(currentProfile.github || '');
      setTwitter(currentProfile.twitter || '');
      setTelegram(currentProfile.telegram || '');
    }
  }, [isOpen, currentProfile]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');

      const response = await axios.put(
        `${API_URL}/api/inews/auth/profile`,
        {
          bio,
          location,
          website,
          github,
          twitter,
          telegram
        },
        { withCredentials: true }
      );

      if (response.data.success) {
        onUpdate();
        onClose();
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (!saving) {
      onClose();
    }
  };

  if (!isOpen) return null;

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
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(12px)',
      }}
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '600px',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
          background: 'linear-gradient(135deg, #0a0f0d 0%, #0d1410 50%, #0a0e0f 100%)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          borderRadius: '16px',
          boxShadow: `
            0 0 0 1px rgba(16, 185, 129, 0.1),
            0 20px 60px rgba(0, 0, 0, 0.8),
            inset 0 1px 0 rgba(16, 185, 129, 0.2)
          `,
        }}
      >
        {/* Terminal Grid Background */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `
              linear-gradient(rgba(16, 185, 129, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(16, 185, 129, 0.03) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px',
            pointerEvents: 'none',
            borderRadius: '16px',
          }}
        />

        {/* Terminal Dots */}
        <div style={{ position: 'relative', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
              </div>
              <h2 style={{ 
                fontSize: '20px', 
                fontWeight: '700', 
                color: '#10b981',
                letterSpacing: '-0.5px',
                fontFamily: 'monospace'
              }}>
                EDIT_PROFILE.SYS
              </h2>
            </div>
            <button
              onClick={handleClose}
              disabled={saving}
              style={{
                background: 'transparent',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '8px',
                color: '#10b981',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.5 : 1,
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (!saving) {
                  e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)';
                  e.currentTarget.style.borderColor = '#10b981';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
              }}
            >
              <X style={{ width: '18px', height: '18px' }} />
            </button>
          </div>

          {error && (
            <div style={{
              padding: '12px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              color: '#ef4444',
              fontSize: '14px',
              marginBottom: '20px',
            }}>
              {error}
            </div>
          )}

          {/* Bio Field */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#10b981',
              marginBottom: '8px',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <User style={{ width: '14px', height: '14px' }} />
              Bio
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Tell the community about yourself..."
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(10, 15, 13, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                fontFamily: 'inherit',
                resize: 'vertical',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
            <div style={{ 
              fontSize: '11px', 
              color: bio.length > 450 ? '#f59e0b' : '#666',
              marginTop: '4px',
              textAlign: 'right' 
            }}>
              {bio.length}/500
            </div>
          </div>

          {/* Location Field */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#10b981',
              marginBottom: '8px',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <MapPin style={{ width: '14px', height: '14px' }} />
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={100}
              placeholder="San Francisco, CA"
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(10, 15, 13, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Website Field */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#10b981',
              marginBottom: '8px',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <Globe style={{ width: '14px', height: '14px' }} />
              Website
            </label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              maxLength={200}
              placeholder="https://yourwebsite.com"
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(10, 15, 13, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* GitHub Field */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#10b981',
              marginBottom: '8px',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <Github style={{ width: '14px', height: '14px' }} />
              GitHub Username
            </label>
            <input
              type="text"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              maxLength={100}
              placeholder="yourusername"
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(10, 15, 13, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Twitter Field */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#10b981',
              marginBottom: '8px',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <Twitter style={{ width: '14px', height: '14px' }} />
              Twitter/X Username
            </label>
            <input
              type="text"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              maxLength={100}
              placeholder="yourusername"
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(10, 15, 13, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Telegram Field */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#10b981',
              marginBottom: '8px',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <Send style={{ width: '14px', height: '14px' }} />
              Telegram Username
            </label>
            <input
              type="text"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              maxLength={100}
              placeholder="yourusername"
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(10, 15, 13, 0.8)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: '100%',
              padding: '14px',
              background: saving ? 'rgba(16, 185, 129, 0.3)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: '1px solid #10b981',
              borderRadius: '10px',
              color: '#fff',
              fontSize: '15px',
              fontWeight: '600',
              cursor: saving ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              position: 'relative',
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              boxShadow: saving ? 'none' : '0 4px 20px rgba(16, 185, 129, 0.3)',
            }}
            onMouseEnter={(e) => {
              if (!saving) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 30px rgba(16, 185, 129, 0.4)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(16, 185, 129, 0.3)';
            }}
          >
            {saving ? (
              <>
                <Loader style={{ width: '18px', height: '18px', animation: 'spin 1s linear infinite' }} />
                SAVING PROFILE...
              </>
            ) : (
              <>
                <Save style={{ width: '18px', height: '18px' }} />
                SAVE CHANGES
              </>
            )}
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
