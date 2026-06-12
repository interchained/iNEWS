import { getApiUrl } from "@/lib/api";
/**
 * usePageViewTracking - Automatic Analytics Tracking Hook
 * Tracks page views on mount for iNEWS analytics system
 */
import { useEffect } from 'react';
import axios from 'axios';



export function usePageViewTracking(pagePath?: string) {
  useEffect(() => {
    // Get current path if not provided
    const path = pagePath || (typeof window !== 'undefined' ? window.location.pathname : '/');
    
    // Track page view
    const trackView = async () => {
      try {
        await axios.post(
          `${getApiUrl()}/api/inews/analytics/track`,
          {
            page_path: path,
            user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined
          },
          {
            // No withCredentials needed - tracking works for anonymous users
            timeout: 5000
          }
        );
      } catch (error) {
        // Silently fail - don't break UX if analytics fail
        console.debug('Analytics tracking failed:', error);
      }
    };

    trackView();
  }, [pagePath]);
}
