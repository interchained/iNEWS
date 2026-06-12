'use client'

import { useState, useEffect } from 'react'
import { Download, X, Share, Plus } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function InstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSModal, setShowIOSModal] = useState(false)

  useEffect(() => {
    // AGGRESSIVE standalone mode detection - checks EVERY method
    const checkStandalone = () => {
      console.log('[InstallButton] Checking standalone mode...')
      
      // Method 1: Display mode (Chrome/Edge/Android)
      const displayMode = window.matchMedia('(display-mode: standalone)').matches
      console.log('[InstallButton] Display mode standalone:', displayMode)
      
      // Method 2: iOS Safari standalone (THE CRITICAL ONE FOR iOS!)
      const iosStandalone = (window.navigator as any).standalone === true
      console.log('[InstallButton] iOS standalone:', iosStandalone)
      
      // Method 3: Android referrer check
      const androidApp = document.referrer.includes('android-app://')
      console.log('[InstallButton] Android app referrer:', androidApp)
      
      // Method 4: Check if launched from home screen (iOS)
      const isHomeScreen = window.matchMedia('(display-mode: fullscreen)').matches
      console.log('[InstallButton] Fullscreen mode:', isHomeScreen)
      
      const result = displayMode || iosStandalone || androidApp || isHomeScreen
      console.log('[InstallButton] Final standalone result:', result)
      
      return result
    }

    // Detect iOS first
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(iOS)
    console.log('[InstallButton] Is iOS:', iOS)

    // IMMEDIATELY check and set installed state
    const isStandalone = checkStandalone()
    if (isStandalone) {
      console.log('[InstallButton] ✅ App is installed and running in standalone mode - hiding button')
      setIsInstalled(true)
      setIsInstallable(false)
      return // Don't set up event listeners if already installed
    } else {
      console.log('[InstallButton] ❌ App not in standalone mode - showing install button')
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setIsInstallable(true)
    }

    const installedHandler = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      console.log('PWA was installed successfully')
    }

    const visibilityHandler = () => {
      // Re-check standalone mode when app becomes visible
      if (document.visibilityState === 'visible' && checkStandalone()) {
        setIsInstalled(true)
        setIsInstallable(false)
      }
    }

    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', installedHandler)
    document.addEventListener('visibilitychange', visibilityHandler)

    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('appinstalled', installedHandler)
      document.removeEventListener('visibilitychange', visibilityHandler)
    }
  }, [])

  const handleInstall = async () => {
    // iOS Safari - show instructions
    if (isIOS) {
      setShowIOSModal(true)
      return
    }

    // Chrome/Edge - use native install prompt
    if (!deferredPrompt) return

    deferredPrompt.prompt()

    const { outcome } = await deferredPrompt.userChoice
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt')
      setIsInstallable(false)
    } else {
      console.log('User dismissed the install prompt')
    }

    setDeferredPrompt(null)
  }

  // Don't show button if already installed
  if (isInstalled) return null

  // Show button for iOS or if installable
  if (!isInstallable && !isIOS) return null

  return (
    <>
      <button
        onClick={handleInstall}
        className="mining-btn-secondary flex items-center gap-2 px-4 sm:px-6 py-2 text-sm sm:text-base w-full justify-center"
        aria-label="Install Interchained app"
      >
        <Download className="w-4 h-4" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>

      {/* iOS Install Instructions Modal */}
      {showIOSModal && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[10000] flex items-center justify-center p-4"
          onClick={() => setShowIOSModal(false)}
        >
          <div 
            className="bg-gradient-to-br from-gray-900 to-black border-2 border-yellow-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-yellow-400">Install Interchained</h3>
              <button
                onClick={() => setShowIOSModal(false)}
                className="p-2 hover:bg-yellow-500/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-4 text-gray-200">
              <p className="text-sm">
                To install this app on your iPhone or iPad:
              </p>
              
              <div className="space-y-3 bg-black/40 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-yellow-500/20 border border-yellow-500/50 rounded-full flex items-center justify-center text-yellow-400 text-xs font-bold">1</span>
                  <p className="text-sm">
                    Tap the <Share className="inline w-4 h-4 text-blue-400 mx-1" /> <strong>Share</strong> button at the bottom of Safari
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-yellow-500/20 border border-yellow-500/50 rounded-full flex items-center justify-center text-yellow-400 text-xs font-bold">2</span>
                  <p className="text-sm">
                    Scroll down and tap <Plus className="inline w-4 h-4 text-gray-400 mx-1" /> <strong>"Add to Home Screen"</strong>
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-yellow-500/20 border border-yellow-500/50 rounded-full flex items-center justify-center text-yellow-400 text-xs font-bold">3</span>
                  <p className="text-sm">
                    Tap <strong>"Add"</strong> in the top right corner
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-400 italic">
                The app icon will appear on your home screen like a native app!
              </p>
            </div>

            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full mt-6 bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-black font-semibold py-3 px-6 rounded-lg transition-all duration-200 shadow-lg shadow-yellow-500/20"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </>
  )
}
