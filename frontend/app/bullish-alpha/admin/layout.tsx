'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    // Wait for auth to load
    if (loading) return;

    // Redirect if not logged in or not admin/super_admin
    if (!user) {
      router.replace('/news/login');
      return;
    }

    if (user.role !== 'admin' && user.role !== 'super_admin') {
      router.replace('/news/dashboard');
      return;
    }
  }, [user, loading, router]);

  // Show nothing while loading or redirecting
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          padding: '40px',
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          textAlign: 'center'
        }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid rgba(132, 204, 22, 0.2)',
            borderTop: '4px solid #FFD700',
            borderRadius: '50%',
            margin: '0 auto 20px',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p style={{ color: '#FFD700', fontWeight: '600' }}>Verifying admin access...</p>
        </div>
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Show nothing if not admin/super_admin (while redirecting)
  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return null;
  }

  // Only render children if user is authenticated AND admin
  return <>{children}</>;
}
