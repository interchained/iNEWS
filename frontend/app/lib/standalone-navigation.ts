'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export function useStandaloneNavigation() {
  const router = useRouter()
  
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    const isStandaloneOld = 'standalone' in navigator && (navigator as any).standalone === true
    const isStandaloneNew = window.matchMedia('(display-mode: standalone)').matches
    const isStandalone = isStandaloneOld || isStandaloneNew
    
    // Only proceed with navigation fix if actually in standalone mode
    if (!isIOS || !isStandalone) {
      return
    }

    // Navigation interception for iOS PWA
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const anchor = target.closest('a')
      
      if (!anchor) return
      
      const href = anchor.getAttribute('href')
      
      // Skip hash links, blank targets, or external links
      if (!href || href.startsWith('#') || anchor.target === '_blank') {
        return
      }
      
      // Check if external link
      if (href.startsWith('http')) {
        try {
          const url = new URL(href)
          if (url.origin !== window.location.origin) {
            return // Allow external links
          }
        } catch {
          return
        }
      }
      
      // Prevent default Link behavior that triggers iOS sub-browser
      e.preventDefault()
      e.stopPropagation()
      e.stopImmediatePropagation()
      
      // Use Next.js router for navigation
      router.push(href)
    }

    // Use capture phase to intercept before Next.js Link
    document.addEventListener('click', handleClick, true)
    
    return () => {
      document.removeEventListener('click', handleClick, true)
    }
  }, [router])
}
