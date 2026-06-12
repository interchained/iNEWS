'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, Newspaper, Bell, Sparkles, LayoutDashboard, User, Shield, Compass, Droplets, Gamepad2, MessageSquare, HelpCircle, BookOpen, Crown, TrendingUp } from 'lucide-react';
import { startProductTour } from '../../components/iNEWS/ProductTour';

interface MobileBottomNavProps {
  onOracleClick?: () => void;
}

export default function iNEWSMobileBottomNav({ onOracleClick }: MobileBottomNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [authToken, setAuthToken] = useState<string | undefined>(undefined);
  const [username, setUsername] = useState<string | undefined>(undefined);
  const [userRole, setUserRole] = useState<string | undefined>(undefined);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    // Check auth status via /me endpoint with cookie
    const checkAuthStatus = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/auth/me`, {
          credentials: 'include'
        });
        if (response.ok) {
          const data = await response.json();
          // Extract user from response (API returns { success: true, user: {...} })
          const user = data.user || data;
          console.log('🔐 MobileBottomNav Auth Check:', { 
            username: user.username, 
            role: user.role,
            isAdmin: user.role === 'admin' || user.role === 'super_admin' || user.role === 'moderator'
          });
          setIsLoggedIn(true);
          setUsername(user.username);
          setUserRole(user.role);
        } else {
          console.log('⚠️ MobileBottomNav: Auth check failed, status:', response.status);
          setIsLoggedIn(false);
          setUsername(undefined);
          setUserRole(undefined);
        }
      } catch (error) {
        console.error('❌ MobileBottomNav: Auth error:', error);
        setIsLoggedIn(false);
        setUsername(undefined);
        setUserRole(undefined);
      } finally {
        setAuthChecked(true);
      }
    };

    checkAuthStatus();
  }, [pathname]);

  // Poll for unread notifications count
  useEffect(() => {
    if (!authChecked || !isLoggedIn) return;
    
    const fetchUnreadCount = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/notifications/unread-count`, {
          credentials: 'include'
        });
        if (response.ok) {
          const data = await response.json();
          setUnreadCount(data.count || 0);
        }
      } catch (error) {
        // Silently fail - this is expected during page transitions
      }
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 15000); // Poll every 15s
    return () => clearInterval(interval);
  }, [authChecked, isLoggedIn]);

  // Fetch subscription status
  useEffect(() => {
    if (!authChecked || !isLoggedIn) return;
    
    const fetchSubscription = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/subscription/status`, {
          credentials: 'include'
        });
        if (response.ok) {
          const data = await response.json();
          setIsPremium(data.status?.is_premium || false);
        }
      } catch (error) {
        // Silently fail - this is expected during page transitions
      }
    };

    fetchSubscription();
    // Check subscription status every 30 seconds
    const interval = setInterval(fetchSubscription, 30000);
    return () => clearInterval(interval);
  }, [authChecked, isLoggedIn]);

  const navItems = [
    {
      id: 'home',
      icon: Home,
      label: 'Home',
      path: '/news',
      show: true,
    },
    {
      id: 'feed',
      icon: isLoggedIn ? Newspaper : Droplets,
      label: isLoggedIn ? 'Feed' : 'Drops',
      path: isLoggedIn ? '/news/dashboard' : '/news/drops',
      show: true,
    },
    {
      id: 'tour',
      icon: HelpCircle,
      label: 'Tour',
      path: null,
      show: authChecked && !isLoggedIn,
      isTour: true,
    },
    {
      id: 'oracle',
      icon: Sparkles,
      label: 'Ask AI',
      path: null,
      show: true,
      isOracle: true,
    },
    {
      id: 'admin',
      icon: Shield,
      label: 'Admin',
      path: '/news/admin',
      show: userRole === 'admin' || userRole === 'super_admin' || userRole === 'moderator',
      isAdmin: true,
    },
    {
      id: 'threads',
      icon: MessageSquare,
      label: 'Threads',
      path: '/news/threads',
      show: true,
    },
    {
      id: 'help',
      icon: BookOpen,
      label: 'Help',
      path: '/news/help',
      show: authChecked && !isLoggedIn,
      isHelp: true,
    },
    {
      id: 'premium',
      icon: Crown,
      label: 'Premium',
      path: '/news/subscribe',
      show: isLoggedIn && !isPremium,
      isPremiumUpsell: true,
    },
    {
      id: 'discover',
      icon: Compass,
      label: 'Discover',
      path: '/news/discover',
      show: isLoggedIn && userRole !== 'admin' && userRole !== 'super_admin',
      isDiscover: true,
    },
    {
      id: 'crash',
      icon: Gamepad2,
      label: 'Crash',
      path: '/news/crash',
      show: userRole === 'admin' || userRole === 'super_admin',
      isCrash: true,
    },
    {
      id: 'itrade',
      icon: TrendingUp,
      label: 'iTRADE',
      path: '/itrade',
      show: isLoggedIn,
      isITrade: true,
    },
    {
      id: 'notifications',
      icon: Bell,
      label: 'Alerts',
      path: '/news/notifications',
      show: isLoggedIn,
      badge: unreadCount,
    },
    {
      id: 'profile',
      icon: User,
      label: 'Profile',
      path: username ? `/news/profile/${username}` : null,
      show: isLoggedIn && username,
      isPremiumProfile: true,
    },
    {
      id: 'auth',
      icon: User,
      label: 'Login',
      path: '/news/auth/login',
      show: authChecked && !isLoggedIn,
    },
  ];

  const visibleItems = navItems.filter(item => item.show);

  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 400);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isSmallScreen = windowWidth < 380;

  // Show loading skeleton while auth is being checked
  if (!authChecked) {
    return (
      <div 
        className="md:hidden"
        data-component="inews-mobile-bottom-nav"
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          width: isSmallScreen ? '98%' : '90%',
          maxWidth: isSmallScreen ? 'none' : '28rem',
          paddingLeft: isSmallScreen ? '8px' : '0',
          paddingRight: isSmallScreen ? '8px' : '0',
        }}
      >
        <div 
          style={{
            backgroundColor: 'rgba(10, 10, 10, 0.85)',
            borderRadius: '20px',
            padding: isSmallScreen ? '8px 4px' : '10px 12px',
            boxShadow: '0 10px 40px rgba(132, 204, 22, 0.2)',
            border: '1px solid rgba(132, 204, 22, 0.2)',
            WebkitBackdropFilter: 'blur(40px)',
            backdropFilter: 'blur(40px)',
          }}
        >
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-around',
            gap: isSmallScreen ? '2px' : '6px',
            height: '48px',
          }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flex: '1 1 0',
                gap: '4px',
              }}>
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  background: 'linear-gradient(90deg, rgba(132, 204, 22, 0.1) 0%, rgba(132, 204, 22, 0.2) 50%, rgba(132, 204, 22, 0.1) 100%)',
                  animation: 'shimmer 1.5s infinite',
                  backgroundSize: '200% 100%',
                }} />
                <div style={{
                  width: '32px',
                  height: '8px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg, rgba(132, 204, 22, 0.1) 0%, rgba(132, 204, 22, 0.2) 50%, rgba(132, 204, 22, 0.1) 100%)',
                  animation: 'shimmer 1.5s infinite',
                  backgroundSize: '200% 100%',
                }} />
              </div>
            ))}
          </div>
        </div>
        <style jsx>{`
          @keyframes shimmer {
            0% {
              background-position: -200% 0;
            }
            100% {
              background-position: 200% 0;
            }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div 
      className="md:hidden"
      data-component="inews-mobile-bottom-nav"
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        width: isSmallScreen ? '98%' : '90%',
        maxWidth: isSmallScreen ? 'none' : '28rem',
        paddingLeft: isSmallScreen ? '8px' : '0',
        paddingRight: isSmallScreen ? '8px' : '0',
      }}
    >
      <div 
        style={{
          backgroundColor: 'rgba(10, 10, 10, 0.85)',
          borderRadius: '20px',
          padding: isSmallScreen ? '8px 4px' : '10px 12px',
          boxShadow: '0 10px 40px rgba(132, 204, 22, 0.2)',
          border: '1px solid rgba(132, 204, 22, 0.2)',
          WebkitBackdropFilter: 'blur(40px)',
          backdropFilter: 'blur(40px)',
        }}
      >
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-evenly',
          gap: isSmallScreen ? '0px' : '4px',
          width: '100%',
        }}>
            {visibleItems.map((item) => {
              const isActive = pathname === item.path || 
                (item.path !== '/news' && item.path && pathname.startsWith(item.path));
              const Icon = item.icon;
              
              // Special Tour button with EPIC blue/cyan glow (for non-logged-in users)
              if (item.isTour) {
                return (
                  <button
                    key={item.id}
                    onClick={() => startProductTour()}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: 'scale(1.1)',
                        color: '#3b82f6',
                        flexShrink: 0,
                        filter: 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.8))',
                        animation: 'tourPulse 2s infinite',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 600,
                      color: '#3b82f6',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special Oracle AI button with EPIC design
              if (item.isOracle) {
                return (
                  <button
                    key={item.id}
                    onClick={onOracleClick}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: 'scale(1.1)',
                        color: '#84cc16',
                        flexShrink: 0,
                        filter: 'drop-shadow(0 0 8px rgba(132, 204, 22, 0.8))',
                        animation: 'pulse 2s infinite',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 600,
                      color: '#84cc16',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special Admin button with EPIC purple glow
              if (item.isAdmin) {
                return (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.path) {
                        router.push(item.path);
                      }
                    }}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={isActive ? 2.5 : 2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: isActive ? 'scale(1.1)' : 'scale(1.05)',
                        color: isActive ? '#a855f7' : '#a855f7',
                        flexShrink: 0,
                        filter: isActive 
                          ? 'drop-shadow(0 0 10px rgba(168, 85, 247, 0.9))'
                          : 'drop-shadow(0 0 6px rgba(168, 85, 247, 0.6))',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 600,
                      color: '#a855f7',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special Help button with EPIC purple/indigo glow (for non-logged-in users)
              if (item.isHelp) {
                return (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.path) {
                        router.push(item.path);
                      }
                    }}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={isActive ? 2.5 : 2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: isActive ? 'scale(1.1)' : 'scale(1.05)',
                        color: isActive ? '#8b5cf6' : '#8b5cf6',
                        flexShrink: 0,
                        filter: isActive 
                          ? 'drop-shadow(0 0 10px rgba(139, 92, 246, 0.9))'
                          : 'drop-shadow(0 0 6px rgba(139, 92, 246, 0.6))',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 600,
                      color: '#8b5cf6',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special Discover button with EPIC cyan/blue glow
              if (item.isDiscover) {
                return (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.path) {
                        router.push(item.path);
                      }
                    }}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={isActive ? 2.5 : 2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: isActive ? 'scale(1.1)' : 'scale(1.05)',
                        color: isActive ? '#06b6d4' : '#06b6d4',
                        flexShrink: 0,
                        filter: isActive 
                          ? 'drop-shadow(0 0 10px rgba(6, 182, 212, 0.9))'
                          : 'drop-shadow(0 0 6px rgba(6, 182, 212, 0.6))',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 600,
                      color: '#06b6d4',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special Premium Upsell button with EPIC gold/amber glow
              if (item.isPremiumUpsell) {
                return (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.path) {
                        router.push(item.path);
                      }
                    }}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: 'scale(1.1)',
                        color: '#fbbf24',
                        flexShrink: 0,
                        filter: 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.9))',
                        animation: 'premiumPulse 2s infinite',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 700,
                      color: '#fbbf24',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special Crash Game button with EPIC orange/red glow
              if (item.isCrash) {
                return (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.path) {
                        router.push(item.path);
                      }
                    }}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={isActive ? 2.5 : 2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: isActive ? 'scale(1.1)' : 'scale(1.05)',
                        color: isActive ? '#f97316' : '#f97316',
                        flexShrink: 0,
                        filter: isActive 
                          ? 'drop-shadow(0 0 10px rgba(249, 115, 22, 0.9))'
                          : 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.6))',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 600,
                      color: '#f97316',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              // Special iTRADE button with EPIC purple/violet glow
              if (item.isITrade) {
                return (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.path) {
                        router.push(item.path);
                      }
                    }}
                    className="mobile-nav-btn"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: isSmallScreen ? '5px 0px' : '6px 3px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'transform 0.2s',
                      flex: '1 1 0',
                      maxWidth: isSmallScreen ? '60px' : 'none',
                      minWidth: '0',
                      WebkitTapHighlightColor: 'transparent',
                      touchAction: 'manipulation',
                    }}
                    onTouchStart={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                    onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <Icon 
                      size={isSmallScreen ? 17 : 24}
                      strokeWidth={2.5}
                      style={{
                        marginBottom: isSmallScreen ? '2px' : '4px',
                        transition: 'all 0.3s',
                        transform: 'scale(1.1)',
                        color: '#a855f7',
                        flexShrink: 0,
                        filter: 'drop-shadow(0 0 10px rgba(168, 85, 247, 0.9))',
                        animation: 'itradePulse 2s infinite',
                      }}
                    />
                    <span style={{
                      fontSize: isSmallScreen ? '7px' : '9px',
                      fontWeight: 700,
                      color: '#a855f7',
                      transition: 'color 0.3s',
                      whiteSpace: 'nowrap',
                      letterSpacing: isSmallScreen ? '-0.03em' : '0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}>
                      {item.label}
                    </span>
                  </button>
                );
              }
              
              return (
                <button
                  key={item.id}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (item.path) {
                      console.log('🔍 Navigating to:', item.path);
                      router.push(item.path);
                    } else {
                      console.warn('⚠️ No path defined for:', item.id);
                    }
                  }}
                  className="mobile-nav-btn"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: isSmallScreen ? '5px 0px' : '6px 3px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'transform 0.2s',
                    flex: '1 1 0',
                    maxWidth: isSmallScreen ? '60px' : 'none',
                    minWidth: '0',
                    position: 'relative',
                    WebkitTapHighlightColor: 'transparent',
                    touchAction: 'manipulation',
                  }}
                  onTouchStart={(e) => {
                    e.currentTarget.style.transform = 'scale(0.9)';
                  }}
                  onTouchEnd={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  <Icon 
                    size={isSmallScreen ? 17 : 24}
                    strokeWidth={isActive ? 2.5 : 2}
                    style={{
                      marginBottom: isSmallScreen ? '2px' : '4px',
                      transition: 'all 0.3s',
                      transform: isActive ? 'scale(1.1)' : 'scale(1)',
                      color: item.badge && item.badge > 0 
                        ? '#ef4444' 
                        : (item.isPremiumProfile && isPremium)
                          ? '#fbbf24'
                          : isActive ? '#84cc16' : '#9ca3af',
                      flexShrink: 0,
                      filter: item.badge && item.badge > 0 
                        ? 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.9))'
                        : (item.isPremiumProfile && isPremium)
                          ? 'drop-shadow(0 0 8px rgba(251, 191, 36, 0.8))'
                          : 'none',
                      animation: item.badge && item.badge > 0 ? 'redPulse 2s infinite' : (item.isPremiumProfile && isPremium) ? 'goldPulse 3s infinite' : 'none',
                    }}
                  />
                  <span style={{
                    fontSize: isSmallScreen ? '7px' : '9px',
                    fontWeight: 500,
                    color: (item.isPremiumProfile && isPremium) ? '#fbbf24' : isActive ? '#84cc16' : '#9ca3af',
                    transition: 'color 0.3s',
                    whiteSpace: 'nowrap',
                    letterSpacing: isSmallScreen ? '-0.03em' : '0',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                  }}>
                    {item.label}
                  </span>
                </button>
              );
            })}
        </div>
      </div>

      <style jsx>{`
        @keyframes redPulse {
          0%, 100% {
            filter: drop-shadow(0 0 8px rgba(239, 68, 68, 0.9));
          }
          50% {
            filter: drop-shadow(0 0 16px rgba(239, 68, 68, 1));
          }
        }
        @keyframes goldPulse {
          0%, 100% {
            filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.8));
          }
          50% {
            filter: drop-shadow(0 0 14px rgba(251, 191, 36, 1));
          }
        }
        @keyframes premiumPulse {
          0%, 100% {
            filter: drop-shadow(0 0 10px rgba(251, 191, 36, 0.9));
            transform: scale(1.1);
          }
          50% {
            filter: drop-shadow(0 0 20px rgba(251, 191, 36, 1));
            transform: scale(1.15);
          }
        }
        @keyframes tourPulse {
          0%, 100% {
            filter: drop-shadow(0 0 8px rgba(59, 130, 246, 0.8));
          }
          50% {
            filter: drop-shadow(0 0 12px rgba(59, 130, 246, 1));
          }
        }
        @keyframes itradePulse {
          0%, 100% {
            filter: drop-shadow(0 0 10px rgba(168, 85, 247, 0.9));
            transform: scale(1.1);
          }
          50% {
            filter: drop-shadow(0 0 18px rgba(168, 85, 247, 1));
            transform: scale(1.15);
          }
        }
      `}</style>
    </div>
  );
}
