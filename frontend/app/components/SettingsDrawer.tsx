'use client';

import { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Clock, Key, X } from 'lucide-react';
import gsap from 'gsap';
import { apiUrl } from '../../lib/api';

export default function SettingsDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [serverTime, setServerTime] = useState(new Date());
  const [sessionId, setSessionId] = useState('loading...');
  const [hasOpenedBefore, setHasOpenedBefore] = useState(false);
  const [dragStartY, setDragStartY] = useState(0);
  const [dragY, setDragY] = useState(0);

  const drawerRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const drawstringRef = useRef<HTMLDivElement>(null);

  // Initialize session ID and check theme on mount
  useEffect(() => {
    // Generate or retrieve session ID
    let id = localStorage.getItem('session_id');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('session_id', id);
    }
    setSessionId(id);

    // Check theme
    const htmlElement = document.documentElement;
    const theme = htmlElement.getAttribute('data-theme') || 'dark';
    setIsDarkTheme(theme === 'dark');

    const observer = new MutationObserver(() => {
      const currentTheme = htmlElement.getAttribute('data-theme') || 'dark';
      setIsDarkTheme(currentTheme === 'dark');
    });

    observer.observe(htmlElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const hasOpened = localStorage.getItem('settings_drawer_opened') === 'true';
    setHasOpenedBefore(hasOpened);

    return () => observer.disconnect();
  }, []);

  // Fetch and sync server time
  useEffect(() => {
    const fetchServerTime = async () => {
      try {
        const response = await fetch(apiUrl('/api/monitoring/public/server-time'));
        const data = await response.json();
        const serverDate = new Date(data.server_time);
        const localDate = new Date();
        const offset = serverDate.getTime() - localDate.getTime();
        
        // Update time every second with offset applied
        const updateTime = () => {
          setServerTime(new Date(Date.now() + offset));
        };
        
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
      } catch (error) {
        console.error('Failed to fetch server time:', error);
        // Fallback to local time if server time unavailable
        const interval = setInterval(() => setServerTime(new Date()), 1000);
        return () => clearInterval(interval);
      }
    };
    
    fetchServerTime();
  }, []);

  // Initial bounce animation and periodic glow - only runs after hasOpenedBefore is loaded
  useEffect(() => {
    // Wait for hasOpenedBefore to be initialized from localStorage
    if (hasOpenedBefore === false && handleRef.current) {
      // Initial bounce after 1 second
      const bounceTimeout = setTimeout(() => {
        if (handleRef.current && !hasOpenedBefore) {
          gsap.to(handleRef.current, {
            y: 15,
            duration: 0.5,
            ease: 'power2.out',
            yoyo: true,
            repeat: 1,
          });
          // Animate drawstring with handle
          if (drawstringRef.current) {
            gsap.to(drawstringRef.current, {
              y: 15,
              rotation: 3,
              duration: 0.5,
              ease: 'power2.out',
              yoyo: true,
              repeat: 1,
            });
          }
        }
      }, 1000);

      // Periodic glow pulse every 4 seconds
      const glowInterval = setInterval(() => {
        if (!hasOpenedBefore && handleRef.current) {
          gsap.to(handleRef.current, {
            boxShadow: '0 0 30px rgba(250, 204, 21, 0.6), 0 0 60px rgba(250, 204, 21, 0.3)',
            duration: 0.8,
            yoyo: true,
            repeat: 1,
          });
        }
      }, 4000);

      return () => {
        clearTimeout(bounceTimeout);
        clearInterval(glowInterval);
      };
    }
  }, [hasOpenedBefore]);

  // Gentle drawstring sway animation
  useEffect(() => {
    if (drawstringRef.current && !isOpen) {
      gsap.to(drawstringRef.current, {
        rotation: 2,
        duration: 2.5,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
    }
    return () => {
      if (drawstringRef.current) {
        gsap.killTweensOf(drawstringRef.current);
      }
    };
  }, [isOpen]);

  // Continuous handle glow pulse when closed
  useEffect(() => {
    if (!isOpen && handleRef.current) {
      const glowAnimation = gsap.to(handleRef.current, {
        boxShadow: '0 0 30px rgba(250, 204, 21, 0.8), 0 0 60px rgba(250, 204, 21, 0.4)',
        duration: 1.5,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });

      return () => {
        glowAnimation.kill();
      };
    }
  }, [isOpen]);

  // Toggle theme
  const toggleTheme = () => {
    const htmlElement = document.documentElement;
    const currentTheme = htmlElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  };

  // Open drawer
  const openDrawer = () => {
    if (!drawerRef.current || !backdropRef.current) return;
    
    setIsOpen(true);
    
    if (!hasOpenedBefore) {
      localStorage.setItem('settings_drawer_opened', 'true');
      setHasOpenedBefore(true);
    }

    gsap.to(drawerRef.current, {
      y: 0,
      duration: 0.4,
      ease: 'power3.out',
    });

    gsap.to(backdropRef.current, {
      opacity: 1,
      duration: 0.3,
      pointerEvents: 'auto',
    });
  };

  // Close drawer
  const closeDrawer = () => {
    if (!drawerRef.current || !backdropRef.current) return;

    gsap.to(drawerRef.current, {
      y: -325,
      duration: 0.4,
      ease: 'power3.in',
      onComplete: () => setIsOpen(false),
    });

    gsap.to(backdropRef.current, {
      opacity: 0,
      duration: 0.3,
      pointerEvents: 'none',
    });
  };

  // Touch handlers for drag
  const handleTouchStart = (e: React.TouchEvent) => {
    setDragStartY(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - dragStartY;
    
    if (isOpen) {
      // Only allow dragging up when open
      if (deltaY < 0) {
        setDragY(deltaY);
        if (drawerRef.current) {
          gsap.set(drawerRef.current, { y: deltaY });
        }
      }
    } else {
      // Only allow dragging down when closed
      if (deltaY > 0) {
        setDragY(deltaY);
        if (drawerRef.current) {
          gsap.set(drawerRef.current, { y: -325 + deltaY });
        }
      }
    }
  };

  const handleTouchEnd = () => {
    if (isOpen && dragY < -50) {
      closeDrawer();
    } else if (!isOpen && dragY > 50) {
      openDrawer();
    } else {
      // Snap back
      if (drawerRef.current) {
        gsap.to(drawerRef.current, {
          y: isOpen ? 0 : -325,
          duration: 0.3,
          ease: 'power2.out',
        });
      }
    }
    setDragY(0);
  };

  // Copy session ID
  const copySessionId = () => {
    navigator.clipboard.writeText(sessionId);
    // Could add a toast notification here
  };

  return (
    <>
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={closeDrawer}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 9998,
          opacity: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '350px',
          background: isDarkTheme
            ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 252, 0.95) 100%)'
            : 'linear-gradient(180deg, rgba(30, 41, 59, 0.98) 0%, rgba(15, 23, 42, 0.95) 100%)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottomLeftRadius: '24px',
          borderBottomRightRadius: '24px',
          boxShadow: isDarkTheme
            ? '0 10px 40px rgba(0, 0, 0, 0.3), 0 0 20px rgba(250, 204, 21, 0.15)'
            : '0 10px 40px rgba(0, 0, 0, 0.8), 0 0 20px rgba(250, 204, 21, 0.1)',
          zIndex: 9999,
          transform: 'translateY(-325px)',
          touchAction: 'none',
          overflow: 'hidden',
          willChange: 'transform',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag Handle */}
        <div
          ref={handleRef}
          onClick={() => (isOpen ? closeDrawer() : openDrawer())}
          style={{
            width: '40px',
            height: '5px',
            background: 'linear-gradient(90deg, rgba(250, 204, 21, 0.6) 0%, rgba(202, 138, 4, 0.6) 100%)',
            borderRadius: '10px',
            margin: '12px auto 20px',
            boxShadow: '0 0 20px rgba(250, 204, 21, 0.4)',
            cursor: 'pointer',
            willChange: 'transform, box-shadow',
            transform: 'translateZ(0)',
          }}
        />

        {/* Drawstring hanging from handle */}
        {!isOpen && (
          <div
            ref={drawstringRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              position: 'absolute',
              top: '17px',
              left: '50%',
              transform: 'translateX(-50%)',
              transformOrigin: 'top center',
              cursor: 'pointer',
              zIndex: 1000,
              willChange: 'transform',
            }}
          >
            {/* String cord */}
            <div style={{
              width: '2px',
              height: '30px',
              background: 'linear-gradient(180deg, rgba(250, 204, 21, 0.5) 0%, rgba(202, 138, 4, 0.3) 100%)',
              margin: '0 auto',
              borderRadius: '1px',
              boxShadow: '0 0 4px rgba(250, 204, 21, 0.3)',
            }} />
            
            {/* Decorative knot/bead at the end */}
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(250, 204, 21, 0.8) 0%, rgba(202, 138, 4, 0.6) 100%)',
              margin: '0 auto',
              boxShadow: '0 2px 8px rgba(250, 204, 21, 0.4), 0 0 12px rgba(250, 204, 21, 0.2)',
            }} />
          </div>
        )}

        {/* Content */}
        <div style={{ padding: '0 20px 20px' }}>
          {/* Header */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '20px',
          }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '700',
              background: 'linear-gradient(135deg, rgb(250, 204, 21) 0%, rgb(202, 138, 4) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              Settings & Info
            </h3>
            <X 
              onClick={closeDrawer}
              className="w-5 h-5" 
              style={{ 
                color: isDarkTheme ? '#6B7280' : '#9CA3AF',
                cursor: 'pointer',
              }} 
            />
          </div>

          {/* Theme Toggle */}
          <div
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px',
              background: isDarkTheme
                ? 'linear-gradient(135deg, rgba(241, 245, 249, 0.6) 0%, rgba(226, 232, 240, 0.6) 100%)'
                : 'linear-gradient(135deg, rgba(51, 65, 85, 0.4) 0%, rgba(30, 41, 59, 0.4) 100%)',
              borderRadius: '12px',
              border: `1px solid ${isDarkTheme ? 'rgba(203, 213, 225, 0.3)' : 'rgba(250, 204, 21, 0.2)'}`,
              marginBottom: '12px',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {isDarkTheme ? (
                <Sun className="w-5 h-5" style={{ color: '#FACC15' }} />
              ) : (
                <Moon className="w-5 h-5" style={{ color: '#6366F1' }} />
              )}
              <span style={{
                fontSize: '14px',
                fontWeight: '600',
                color: isDarkTheme ? 'black' : 'white',
              }}>
                Light/Dark Switch
              </span>
            </div>
            <div style={{
              width: '48px',
              height: '26px',
              borderRadius: '13px',
              background: isDarkTheme ? '#FACC15' : '#6366F1',
              position: 'relative',
              transition: 'all 0.3s ease',
            }}>
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                background: 'white',
                position: 'absolute',
                top: '2px',
                left: isDarkTheme ? '24px' : '2px',
                transition: 'all 0.3s ease',
              }} />
            </div>
          </div>

          {/* Server Time */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 16px',
            background: isDarkTheme
              ? 'rgba(241, 245, 249, 0.5)'
              : 'rgba(51, 65, 85, 0.3)',
            borderRadius: '12px',
            marginBottom: '12px',
          }}>
            <Clock className="w-5 h-5" style={{ color: '#10B981' }} />
            <div>
              <div style={{
                fontSize: '12px',
                color: isDarkTheme ? '#6B7280' : '#9CA3AF',
                marginBottom: '2px',
              }}>
                Server Time
              </div>
              <div style={{
                fontSize: '14px',
                fontWeight: '600',
                color: isDarkTheme ? 'black' : 'white',
              }}>
                {serverTime.toLocaleTimeString('en-US')}
              </div>
            </div>
          </div>

          {/* Session ID */}
          <div 
            onClick={copySessionId}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '14px 16px',
              background: isDarkTheme
                ? 'rgba(241, 245, 249, 0.5)'
                : 'rgba(51, 65, 85, 0.3)',
              borderRadius: '12px',
              marginBottom: '12px',
              cursor: 'pointer',
            }}
          >
            <Key className="w-5 h-5" style={{ color: '#8B5CF6' }} />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{
                fontSize: '12px',
                color: isDarkTheme ? '#6B7280' : '#9CA3AF',
                marginBottom: '2px',
              }}>
                Session ID (tap to copy)
              </div>
              <div style={{
                fontSize: '11px',
                fontFamily: 'monospace',
                fontWeight: '600',
                color: isDarkTheme ? 'black' : 'white',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {sessionId}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
