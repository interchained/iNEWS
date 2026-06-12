'use client'

import { useEffect } from 'react'

export default function RegisterSWNews() {
  useEffect(() => {
    console.log('[iNEWS PWA] Starting service worker registration...')
    console.log('[iNEWS PWA] HTTPS:', window.location.protocol === 'https:')
    console.log('[iNEWS PWA] Service Worker supported:', 'serviceWorker' in navigator)
    
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw-news.js', { scope: '/news' })
          .then((registration) => {
            console.log('✅ [iNEWS PWA] Service Worker registered successfully!')
            console.log('[iNEWS PWA] Scope:', registration.scope)
            console.log('[iNEWS PWA] Active:', registration.active)
            
            registration.update()
            
            registration.addEventListener('updatefound', () => {
              console.log('[iNEWS PWA] Update found!')
              const newWorker = registration.installing
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  console.log('[iNEWS PWA] Service worker state:', newWorker.state)
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('[iNEWS PWA] New content available, please refresh')
                  }
                })
              }
            })
          })
          .catch((error) => {
            console.error('❌ [iNEWS PWA] Service Worker registration failed:', error)
          })
      })
    } else {
      console.warn('[iNEWS PWA] Service workers not supported or not in browser')
    }
  }, [])

  return null
}
