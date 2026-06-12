'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthProvider } from './context/AuthContext';
import MobileBottomNav from './components/MobileBottomNav';
import OracleAI from './components/OracleAI';
import MaintenancePage from './components/MaintenancePage';
import LuxuryGradientBackground from './components/LuxuryGradientBackground';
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
        gap: '32px',
      }}>
        <div style={{
          position: 'relative',
          width: '100px',
          height: '100px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            position: 'absolute',
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(212, 175, 100, 0.2) 0%, transparent 70%)',
            filter: 'blur(20px)',
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          
          <div style={{
            position: 'absolute',
            width: '80px',
            height: '80px',
            border: '2px solid rgba(212, 175, 100, 0.15)',
            borderTop: '2px solid #D4AF63',
            borderRadius: '50%',
            animation: 'spin 1.2s linear infinite',
          }} />
          
          <img
            src="/alpha-desk-logo.png"
            alt="Alpha Desk"
            style={{
              position: 'relative',
              width: '50px',
              height: '50px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 15px rgba(212, 175, 100, 0.4))',
              borderRadius: '10px',
              zIndex: 1,
            }}
          />
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontSize: '20px',
            fontWeight: '700',
            background: 'linear-gradient(90deg, #D4AF63, #E8D5B7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '4px',
            marginBottom: '12px',
          }}>
            ALPHA DESK
          </div>
          <div style={{
            fontSize: '10px',
            color: 'rgba(212, 175, 100, 0.5)',
            letterSpacing: '3px',
            textTransform: 'uppercase',
          }}>
            Loading...
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#D4AF63',
                opacity: 0.3,
                animation: `dotPulse 1.2s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.5; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.05); }
        }
        @keyframes dotPulse {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}

function ContentWrapper({ children }: { children: React.ReactNode }) {
  const [authChecked, setAuthChecked] = useState(false);
  const [backendHealthy, setBackendHealthy] = useState(true);
  const [healthChecked, setHealthChecked] = useState(false);
  
  const wrapperStyle: React.CSSProperties = {
    position: 'relative',
    zIndex: 1,
    minHeight: '100vh',
  };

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
        }
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [backendHealthy, healthChecked]);

  if (healthChecked && !backendHealthy) {
    return <div style={wrapperStyle}><MaintenancePage /></div>;
  }

  if (!authChecked || !healthChecked) {
    return <div style={wrapperStyle}><LoadingState /></div>;
  }

  return <div style={wrapperStyle}>{children}</div>;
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
      <LuxuryGradientBackground />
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
