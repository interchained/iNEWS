/**
 * Get the correct API URL based on environment
 * - Development: Uses Next.js proxy to avoid CORS issues
 * - Production: Uses direct backend URL
 */
export function getApiUrl(endpoint: string): string {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (isDevelopment) {
    // Use Next.js API proxy in development
    return `/api/proxy${endpoint}`;
  } else {
    // Use direct backend URL in production
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'https://ix-api.interchained.org';
    return `${backendUrl}${endpoint}`;
  }
}

/**
 * Make an authenticated API request with credentials
 */
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const url = getApiUrl(endpoint);
  
  return fetch(url, {
    ...options,
    credentials: 'include', // Always include credentials for auth
  });
}
