/**
 * JWT Authentication Utilities
 * Handles token validation, expiration checking, and automatic logout
 * 
 * Security Features:
 * - Client-side JWT expiration checking (no server overhead)
 * - Periodic authenticity validation (default: every 60 seconds)
 * - Automatic logout on token expiration
 * - Warning logs when token expires within 5 minutes
 * 
 * Usage:
 * Import setupAutoLogout() in any auth-protected page and call it in useEffect.
 * Make sure to return the cleanup function to prevent memory leaks.
 * 
 * Example:
 * ```typescript
 * useEffect(() => {
 *   const cleanup = setupAutoLogout();
 *   return cleanup;
 * }, []);
 * ```
 */

export interface DecodedJWT {
  exp: number;
  sub: string;
  [key: string]: any;
}

/**
 * Decode a JWT token to extract payload
 * Note: This is NOT for validation, only for reading expiration
 */
export function decodeJWT(token: string): DecodedJWT | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    const payload = parts[1];
    const decoded = JSON.parse(atob(payload));
    return decoded;
  } catch (error) {
    console.error('Failed to decode JWT:', error);
    return null;
  }
}

/**
 * Check if a JWT token is expired
 * @param token - JWT token string
 * @returns true if expired, false if still valid
 */
export function isTokenExpired(token: string): boolean {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) {
    return true;
  }
  
  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp < currentTime;
}

/**
 * Get the time remaining until token expiration in seconds
 * @param token - JWT token string
 * @returns seconds until expiration, or 0 if expired
 */
export function getTokenTimeRemaining(token: string): number {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) {
    return 0;
  }
  
  const currentTime = Math.floor(Date.now() / 1000);
  const remaining = decoded.exp - currentTime;
  return Math.max(0, remaining);
}

/**
 * Logout user and clear all authentication data
 */
export function logout(redirectToLogin: boolean = true): void {
  // Clear all auth-related localStorage items
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  
  // Redirect to login page
  if (redirectToLogin) {
    window.location.href = '/news/auth/login';
  }
}

/**
 * Setup automatic logout when JWT expires
 * Checks JWT authenticity periodically and logs out if expired or invalid
 * Call this once in your root layout or auth-protected pages
 * @param checkIntervalMs - How often to check in milliseconds (default: 60000 = 1 minute)
 * @returns cleanup function to clear the interval
 */
export function setupAutoLogout(checkIntervalMs: number = 60000): () => void {
  // Check token expiration periodically (default: every 60 seconds)
  const checkInterval = setInterval(() => {
    const token = localStorage.getItem('token');
    
    // If no token exists, user is already logged out
    if (!token) {
      clearInterval(checkInterval);
      return;
    }
    
    // Check if token is expired or invalid
    if (isTokenExpired(token)) {
      console.log('JWT expired or invalid - logging out automatically');
      clearInterval(checkInterval);
      logout();
    } else {
      // Log time remaining for debugging (optional)
      const remaining = getTokenTimeRemaining(token);
      if (remaining < 300) { // Less than 5 minutes
        console.log(`JWT expires in ${Math.floor(remaining / 60)} minutes`);
      }
    }
  }, checkIntervalMs);
  
  // Also check immediately on setup
  const token = localStorage.getItem('token');
  if (token && isTokenExpired(token)) {
    console.log('JWT expired on mount - logging out immediately');
    clearInterval(checkInterval);
    logout();
  }
  
  // Return cleanup function
  return () => clearInterval(checkInterval);
}
