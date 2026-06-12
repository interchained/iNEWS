'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { apiUrl } from '../../lib/api';

interface MaintenanceCheckProps {
  children: React.ReactNode;
  userRole?: string;
}

export default function MaintenanceCheck({ children, userRole }: MaintenanceCheckProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  useEffect(() => {
    const checkMaintenance = async () => {
      try {
        const response = await fetch(apiUrl('/api/monitoring/public/maintenance'));
        const data = await response.json();
        
        if (data.enabled) {
          // Allow super_admin to bypass maintenance mode
          if (userRole !== 'super_admin') {
            setMaintenanceMode(true);
            // Redirect to maintenance page if not already there
            if (pathname !== '/maintenance') {
              router.push('/maintenance');
            }
          }
        } else {
          // If maintenance is disabled and we're on maintenance page, redirect home
          if (pathname === '/maintenance') {
            router.push('/');
          }
        }
      } catch (error) {
        console.error('Failed to check maintenance status:', error);
      } finally {
        setIsChecking(false);
      }
    };

    checkMaintenance();

    // Check every 30 seconds
    const interval = setInterval(checkMaintenance, 30000);

    return () => clearInterval(interval);
  }, [userRole, pathname, router]);

  // Don't show loading on maintenance page itself
  if (pathname === '/maintenance') {
    return <>{children}</>;
  }

  // Show loading while checking (prevents flash)
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-400"></div>
      </div>
    );
  }

  // If in maintenance mode and not super_admin, don't show children (will redirect)
  if (maintenanceMode && userRole !== 'super_admin') {
    return null;
  }

  return <>{children}</>;
}
