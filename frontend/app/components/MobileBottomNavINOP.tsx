'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, Gem, BookOpen, LayoutDashboard, User, FileText, Star, BookText, Brain } from 'lucide-react';

export default function MobileBottomNavINOP() {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
  }, [pathname]);

  const navItems = [
    {
      id: 'home',
      icon: Home,
      label: 'Home',
      path: '/inop',
      show: true,
    },
    {
      id: 'pricing-oracle',
      icon: isLoggedIn ? Brain : Gem,
      label: isLoggedIn ? 'Oracle' : 'Pricing',
      path: isLoggedIn ? '/inop/oracle' : '/inop/pricing',
      show: true,
    },
    {
      id: 'how-it-works',
      icon: Star,
      label: 'Start',
      path: '/inop/how-it-works',
      show: true,
    },
    {
      id: 'rules',
      icon: BookText,
      label: 'Guide',
      path: '/inop/rules',
      show: true,
    },
    {
      id: 'dashboard',
      icon: LayoutDashboard,
      label: 'Dashboard',
      path: '/inop/dashboard',
      show: isLoggedIn,
    },
    {
      id: 'auth',
      icon: User,
      label: isLoggedIn ? 'Account' : 'Login',
      path: isLoggedIn ? '/inop/dashboard' : '/auth/login',
      show: !isLoggedIn,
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

  return (
    <div 
      className="md:hidden"
      data-component="mobile-bottom-nav"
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
          backgroundColor: 'rgba(17, 24, 39, 0.7)',
          borderRadius: '28px',
          padding: isSmallScreen ? '10px 4px' : '12px 16px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          WebkitBackdropFilter: 'blur(40px)',
          backdropFilter: 'blur(40px)',
        }}
      >
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-evenly',
          gap: isSmallScreen ? '0px' : '8px',
          width: '100%',
        }}>
            {visibleItems.map((item) => {
              const isActive = pathname === item.path;
              const Icon = item.icon;
              
              return (
                <button
                  key={item.id}
                  onClick={() => router.push(item.path)}
                  className="mobile-nav-btn"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: isSmallScreen ? '6px 0px' : '8px 4px',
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
                    strokeWidth={isActive ? 2.5 : 2}
                    style={{
                      marginBottom: isSmallScreen ? '2px' : '4px',
                      transition: 'all 0.3s',
                      transform: isActive ? 'scale(1.1)' : 'scale(1)',
                      color: isActive ? '#facc15' : '#9ca3af',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{
                    fontSize: isSmallScreen ? '7px' : '9px',
                    fontWeight: 500,
                    color: isActive ? '#facc15' : '#9ca3af',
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
    </div>
  );
}
