'use client'

import { useEffect } from 'react'

export default function RegisterSW() {
  useEffect(() => {
    console.log('[PWA] Starting Interchained unified service worker registration...')
    console.log('[PWA] Path:', window.location.pathname)
    console.log('[PWA] HTTPS:', window.location.protocol === 'https:')
    console.log('[PWA] Service Worker supported:', 'serviceWorker' in navigator)
    
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      // Wait a bit for the page to fully load
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/' })
          .then((registration) => {
            console.log('✅ [PWA] Interchained Service Worker registered successfully!')
            console.log('[PWA] Scope:', registration.scope)
            console.log('[PWA] Active:', registration.active)
            
            // Check for updates periodically
            registration.update()
            
            // Handle service worker updates
            registration.addEventListener('updatefound', () => {
              console.log('[PWA] Update found!')
              const newWorker = registration.installing
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  console.log('[PWA] Service worker state:', newWorker.state)
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('[PWA] New content available, please refresh')
                  }
                })
              }
            })
          })
          .catch((error) => {
            console.error('❌ [PWA] Service Worker registration failed:', error)
          })
      })
    } else {
      console.warn('[PWA] Service workers not supported or not in browser')
    }
  }, [])

  return null
}
