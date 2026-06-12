'use client'

import { useEffect } from 'react'

export default function RegisterSWHosting() {
  useEffect(() => {
    console.log('[iHOST PWA] Starting service worker registration...')
    console.log('[iHOST PWA] HTTPS:', window.location.protocol === 'https:')
    console.log('[iHOST PWA] Service Worker supported:', 'serviceWorker' in navigator)
    
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw-hosting.js', { scope: '/hosting' })
          .then((registration) => {
            console.log('✅ [iHOST PWA] Service Worker registered successfully!')
            console.log('[iHOST PWA] Scope:', registration.scope)
            console.log('[iHOST PWA] Active:', registration.active)
            
            registration.update()
            
            registration.addEventListener('updatefound', () => {
              console.log('[iHOST PWA] Update found!')
              const newWorker = registration.installing
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  console.log('[iHOST PWA] Service worker state:', newWorker.state)
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('[iHOST PWA] New content available, please refresh')
                  }
                })
              }
            })
          })
          .catch((error) => {
            console.error('❌ [iHOST PWA] Service Worker registration failed:', error)
          })
      })
    } else {
      console.warn('[iHOST PWA] Service workers not supported or not in browser')
    }
  }, [])

  return null
}
