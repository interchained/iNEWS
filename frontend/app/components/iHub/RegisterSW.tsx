'use client'

import { useEffect } from 'react'

export default function RegisterSWHub() {
  useEffect(() => {
    console.log('[iHub PWA] Starting service worker registration...')
    console.log('[iHub PWA] HTTPS:', window.location.protocol === 'https:')
    console.log('[iHub PWA] Service Worker supported:', 'serviceWorker' in navigator)
    
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw-hub.js', { scope: '/hub' })
          .then((registration) => {
            console.log('✅ [iHub PWA] Service Worker registered successfully!')
            console.log('[iHub PWA] Scope:', registration.scope)
            console.log('[iHub PWA] Active:', registration.active)
            
            registration.update()
            
            registration.addEventListener('updatefound', () => {
              console.log('[iHub PWA] Update found!')
              const newWorker = registration.installing
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  console.log('[iHub PWA] Service worker state:', newWorker.state)
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('[iHub PWA] New content available, please refresh')
                  }
                })
              }
            })
          })
          .catch((error) => {
            console.error('❌ [iHub PWA] Service Worker registration failed:', error)
          })
      })
    } else {
      console.warn('[iHub PWA] Service workers not supported or not in browser')
    }
  }, [])

  return null
}
