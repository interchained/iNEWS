'use client'

import { useState, useEffect } from 'react'
import { Download, X, Share, Plus } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function InstallButtonHosting() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSModal, setShowIOSModal] = useState(false)

  useEffect(() => {
    const checkStandalone = () => {
      console.log('[iHOST InstallButton] Checking standalone mode...')
      
      const displayMode = window.matchMedia('(display-mode: standalone)').matches
      const iosStandalone = (window.navigator as any).standalone === true
      const androidApp = document.referrer.includes('android-app://')
      const isHomeScreen = window.matchMedia('(display-mode: fullscreen)').matches
      
      const result = displayMode || iosStandalone || androidApp || isHomeScreen
      console.log('[iHOST InstallButton] Final standalone result:', result)
      
      return result
    }

    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    setIsIOS(iOS)
    console.log('[iHOST InstallButton] Is iOS:', iOS)

    const isStandalone = checkStandalone()
    if (isStandalone) {
      console.log('[iHOST InstallButton] ✅ App is installed and running in standalone mode')
      setIsInstalled(true)
      setIsInstallable(false)
      return
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setIsInstallable(true)
    }

    const installedHandler = () => {
      setIsInstalled(true)
      setIsInstallable(false)
      console.log('iHOST PWA was installed successfully')
    }

    const visibilityHandler = () => {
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
    if (isIOS) {
      setShowIOSModal(true)
      return
    }

    if (!deferredPrompt) return

    deferredPrompt.prompt()

    const { outcome } = await deferredPrompt.userChoice
    
    if (outcome === 'accepted') {
      console.log('User accepted iHOST install prompt')
      setIsInstallable(false)
    }

    setDeferredPrompt(null)
  }

  if (isInstalled) return null
  if (!isInstallable && !isIOS) return null

  return (
    <>
      <button
        onClick={handleInstall}
        className="flex items-center gap-2 px-4 sm:px-6 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg shadow-emerald-500/20 text-sm sm:text-base"
        aria-label="Install iHOST app"
      >
        <Download className="w-4 h-4" />
        <span className="hidden sm:inline">Install iHOST</span>
        <span className="sm:hidden">Install</span>
      </button>

      {showIOSModal && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[10000] flex items-center justify-center p-4"
          onClick={() => setShowIOSModal(false)}
        >
          <div 
            className="bg-gradient-to-br from-gray-900 to-black border-2 border-emerald-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-emerald-400">Install iHOST</h3>
              <button
                onClick={() => setShowIOSModal(false)}
                className="p-2 hover:bg-emerald-500/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-4 text-gray-200">
              <p className="text-sm">
                To install iHOST on your iPhone or iPad:
              </p>
              
              <div className="space-y-3 bg-black/40 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-emerald-500/20 border border-emerald-500/50 rounded-full flex items-center justify-center text-emerald-400 text-xs font-bold">1</span>
                  <p className="text-sm">
                    Tap the <Share className="inline w-4 h-4 text-blue-400 mx-1" /> <strong>Share</strong> button at the bottom of Safari
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-emerald-500/20 border border-emerald-500/50 rounded-full flex items-center justify-center text-emerald-400 text-xs font-bold">2</span>
                  <p className="text-sm">
                    Scroll down and tap <Plus className="inline w-4 h-4 text-gray-400 mx-1" /> <strong>"Add to Home Screen"</strong>
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-emerald-500/20 border border-emerald-500/50 rounded-full flex items-center justify-center text-emerald-400 text-xs font-bold">3</span>
                  <p className="text-sm">
                    Tap <strong>"Add"</strong> in the top right corner
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-400 italic">
                The iHOST app icon will appear on your home screen!
              </p>
            </div>

            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full mt-6 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-500 hover:to-emerald-600 text-black font-semibold py-3 px-6 rounded-lg transition-all duration-200 shadow-lg shadow-emerald-500/20"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </>
  )
}
