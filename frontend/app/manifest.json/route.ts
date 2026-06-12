import { NextResponse } from 'next/server'

export async function GET() {
  const manifest = {
    name: 'Interchained Node Operators Protocol',
    short_name: 'Interchained',
    description: 'Monitor and manage your Interchained blockchain nodes with real-time P2P monitoring, performance tracking, and automated reward distribution',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'fullscreen'],
    background_color: '#0a0a0a',
    theme_color: '#F0B90B',
    orientation: 'any',
    categories: ['business', 'finance', 'productivity'],
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable'
      }
    ]
  }

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  })
}
