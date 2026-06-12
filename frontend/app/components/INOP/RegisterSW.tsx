'use client'

import { useEffect } from 'react'

export default function RegisterSWINOP() {
  useEffect(() => {
    console.log('[INOP PWA] Starting service worker registration...')
    console.log('[INOP PWA] HTTPS:', window.location.protocol === 'https:')
    console.log('[INOP PWA] Service Worker supported:', 'serviceWorker' in navigator)
    
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/inop-sw.js', { scope: '/inop' })
          .then((registration) => {
            console.log('✅ [INOP PWA] Service Worker registered successfully!')
            console.log('[INOP PWA] Scope:', registration.scope)
            console.log('[INOP PWA] Active:', registration.active)
            
            registration.update()
            
            registration.addEventListener('updatefound', () => {
              console.log('[INOP PWA] Update found!')
              const newWorker = registration.installing
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  console.log('[INOP PWA] Service worker state:', newWorker.state)
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('[INOP PWA] New content available, please refresh')
                  }
                })
              }
            })
          })
          .catch((error) => {
            console.error('❌ [INOP PWA] Service Worker registration failed:', error)
          })
      })
    } else {
      console.warn('[INOP PWA] Service workers not supported or not in browser')
    }
  }, [])

  return null
}
