'use client';

import { useScreenSize } from '../hooks/useScreenSize';
import DesktopHub from '../components/DesktopHub';
import MobileHub from '../components/MobileHub';
import LoadingScreen from '../components/LoadingScreen';
import { useState } from 'react';

export default function HubPage() {
  const { isDesktop, mounted } = useScreenSize();
  const [loadingDismissed, setLoadingDismissed] = useState(false);

  // Show loading animation until mounted AND user dismisses it
  if (!mounted || !loadingDismissed) {
    return <LoadingScreen onDismiss={() => setLoadingDismissed(true)} />;
  }

  // Conditionally render Desktop or Mobile hub
  return isDesktop ? <DesktopHub /> : <MobileHub />;
}
