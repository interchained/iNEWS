import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  
  // Image optimization for mobile
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  
  // Allow all hosts for Replit iframe/proxy + security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]
  },
  
  // Proxy WebSocket and API requests to backend
  async rewrites() {
    return [
      {
        source: '/api/trading-arena/ws/:path*',
        destination: 'http://127.0.0.1:8000/api/trading-arena/ws/:path*',
      },
    ]
  },
  
  // Allow custom dev origins for Replit environment (Next.js 15)
  allowedDevOrigins: ['*'],
  // Allow Server Actions from any origin (Replit proxy environment)
  experimental: {
    serverActions: {
      allowedOrigins: ['*'],
    },
  },
}

export default nextConfig
