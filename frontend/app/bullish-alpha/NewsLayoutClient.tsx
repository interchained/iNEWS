'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthProvider } from './context/AuthContext';
import MobileBottomNav from './components/MobileBottomNav';
import OracleAI from './components/OracleAI';
import MaintenancePage from './components/MaintenancePage';
import HoneycombBackground from './components/HoneycombBackground';
import { getApiUrl } from '@/lib/api';
import RegisterSWNews from '../components/iNEWS/RegisterSW';

const API_URL = getApiUrl();

function LoadingState() {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'transparent',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      zIndex: 1,
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '24px',
      }}>
        <div style={{
          position: 'relative',
          width: '140px',
          height: '140px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            position: 'absolute',
            width: '140px',
            height: '140px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(212, 160, 23, 0.4) 0%, rgba(139, 92, 246, 0.2) 50%, transparent 70%)',
            filter: 'blur(25px)',
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          
          <div style={{
            position: 'absolute',
            width: '120px',
            height: '120px',
            border: '4px solid rgba(212, 160, 23, 0.2)',
            borderTop: '4px solid #FFD700',
            borderRight: '4px solid #8B5CF6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }} />
          
          <img
            src="/bullish-alpha-logo.png"
            alt="BullishAlpha"
            style={{
              position: 'relative',
              width: '80px',
              height: '80px',
              objectFit: 'contain',
              borderRadius: '50%',
              filter: 'drop-shadow(0 0 25px rgba(212, 160, 23, 0.8)) drop-shadow(0 0 50px rgba(139, 92, 246, 0.5))',
              animation: 'breathe 2s ease-in-out infinite',
              zIndex: 1,
            }}
          />
        </div>
        
        <div style={{
          fontSize: '14px',
          fontWeight: '800',
          background: 'linear-gradient(90deg, #FFD700, #D4A017)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '3px',
          marginTop: '10px'
        }}>
          BULLISH ALPHA
        </div>
        
        <div style={{
          fontSize: '11px',
          color: '#8B5CF6',
          fontWeight: '600',
          letterSpacing: '2px'
        }}>
          LOADING...
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 0.6;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.15);
          }
        }
        @keyframes breathe {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.08);
          }
        }
      `}</style>
    </div>
  );
}

function ContentWrapper({ children }: { children: React.ReactNode }) {
  const [authChecked, setAuthChecked] = useState(false);
  const [backendHealthy, setBackendHealthy] = useState(true);
  const [healthChecked, setHealthChecked] = useState(false);

  useEffect(() => {
    const checkBackendAndAuth = async () => {
      try {
        const healthResponse = await axios.get(`${API_URL}/api/inews/auth/health`, {
          timeout: 5000,
        });
        
        if (healthResponse.data.status !== "healthy") {
          setBackendHealthy(false);
          setHealthChecked(true);
          setAuthChecked(true);
          return;
        }

        setBackendHealthy(true);
        
        try {
          await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/inews/auth/me`, {
            credentials: 'include'
          });
        } catch (error) {
          // Auth check complete, regardless of result
        }
      } catch (error) {
        setBackendHealthy(false);
      } finally {
        setHealthChecked(true);
        setAuthChecked(true);
      }
    };

    checkBackendAndAuth();

    const pollInterval = setInterval(async () => {
      if (!backendHealthy && healthChecked) {
        try {
          const healthResponse = await axios.get(`${API_URL}/api/inews/auth/health`, {
            timeout: 5000,
          });
          
          if (healthResponse.data.status === "healthy") {
            window.location.reload();
          }
        } catch (error) {
          // Still down, keep polling
        }
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [backendHealthy, healthChecked]);

  if (healthChecked && !backendHealthy) {
    return <MaintenancePage />;
  }

  if (!authChecked || !healthChecked) {
    return <LoadingState />;
  }

  return <>{children}</>;
}

export default function NewsLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const [oracleOpen, setOracleOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);


  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <AuthProvider>
      <HoneycombBackground />
      <RegisterSWNews />
      <ContentWrapper>
        {children}
      </ContentWrapper>
      <MobileBottomNav onOracleClick={() => setOracleOpen(true)} />
      
      {oracleOpen && (
        <div 
          style={{
            position: 'fixed',
            zIndex: 10000,
            ...(isMobileView ? {
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100vw',
              height: '85vh',
              background: '#000'
            } : {
              bottom: '20px',
              right: '20px',
              width: '400px',
              maxWidth: 'calc(100vw - 40px)',
              height: '600px',
              maxHeight: 'calc(100vh - 40px)',
              borderRadius: '16px',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
              overflow: 'hidden'
            })
          }}
        >
          <OracleAI onClose={() => setOracleOpen(false)} />
        </div>
      )}
    </AuthProvider>
  );
}
