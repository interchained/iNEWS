'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function UninstallSWPage() {
  const router = useRouter()
  const [status, setStatus] = useState<string[]>([])
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    const canvas = document.getElementById('matrix') as HTMLCanvasElement
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムネモヤユヨラリルレロワヲン'
    const fontSize = 14
    const columns = canvas.width / fontSize
    const drops: number[] = []

    for (let i = 0; i < columns; i++) {
      drops[i] = Math.random() * -100
    }

    function draw() {
      if (!ctx || !canvas) return
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.fillStyle = '#0f0'
      ctx.font = fontSize + 'px monospace'

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)]
        ctx.fillText(text, i * fontSize, drops[i] * fontSize)

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0
        }
        drops[i]++
      }
    }

    const interval = setInterval(draw, 33)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    async function clearServiceWorkers() {
      const logs: string[] = []

      try {
        logs.push('> INITIALIZING SYSTEM...')
        setStatus([...logs])
        await new Promise(r => setTimeout(r, 500))

        logs.push('> ACCESS GRANTED')
        logs.push('> SCANNING FOR SERVICE WORKERS...')
        setStatus([...logs])
        await new Promise(r => setTimeout(r, 500))

        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations()
          
          logs.push(`> SERVICE WORKER SCAN COMPLETE`)
          logs.push(`> DETECTED: ${registrations.length} WORKER(S)`)
          setStatus([...logs])
          await new Promise(r => setTimeout(r, 300))
          
          if (registrations.length === 0) {
            logs.push('> NO ACTIVE SERVICE WORKERS')
          } else {
            logs.push('> INITIATING UNINSTALL SEQUENCE...')
            setStatus([...logs])
            await new Promise(r => setTimeout(r, 300))
            
            for (let i = 0; i < registrations.length; i++) {
              const registration = registrations[i]
              const scriptURL = registration.active?.scriptURL || 'unknown'
              
              logs.push(`> WORKER ${i + 1}/${registrations.length}`)
              logs.push(`> SCOPE: ${registration.scope}`)
              logs.push(`> SCRIPT: ${scriptURL}`)
              setStatus([...logs])
              await new Promise(r => setTimeout(r, 300))
              
              const success = await registration.unregister()
              
              if (success) {
                logs.push(`> ✓ TERMINATED SUCCESSFULLY`)
              } else {
                logs.push(`> ⚠ TERMINATION FAILED`)
              }
              setStatus([...logs])
              await new Promise(r => setTimeout(r, 200))
            }
          }

          logs.push('')
          logs.push('> INITIATING CACHE PURGE...')
          setStatus([...logs])
          await new Promise(r => setTimeout(r, 400))

          if ('caches' in window) {
            const cacheNames = await caches.keys()
            
            logs.push(`> CACHE SCAN COMPLETE`)
            logs.push(`> DETECTED: ${cacheNames.length} CACHE(S)`)
            setStatus([...logs])
            await new Promise(r => setTimeout(r, 300))
            
            if (cacheNames.length === 0) {
              logs.push('> NO CACHES TO PURGE')
            } else {
              for (const cacheName of cacheNames) {
                logs.push(`> PURGING: ${cacheName}`)
                const deleted = await caches.delete(cacheName)
                if (deleted) {
                  logs.push(`> ✓ DELETED`)
                } else {
                  logs.push(`> ⚠ DELETION FAILED`)
                }
                setStatus([...logs])
                await new Promise(r => setTimeout(r, 150))
              }
              logs.push(`> PURGE COMPLETE: ${cacheNames.length} CACHE(S) REMOVED`)
            }
          } else {
            logs.push('> CACHE API NOT AVAILABLE')
          }

          await new Promise(r => setTimeout(r, 500))
          logs.push('')
          logs.push('> SYSTEM CLEAN')
          logs.push('> ALL TRACES REMOVED')
          logs.push('')
          setStatus([...logs])
          await new Promise(r => setTimeout(r, 800))
          
          logs.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
          logs.push('')
          logs.push('"Free your mind."')
          logs.push('        - Morpheus')
          logs.push('')
          logs.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
          logs.push('')
          logs.push('> READY FOR FRESH PWA INSTALLATION')
          logs.push('> CHOOSE YOUR PATH:')
          logs.push('')
          
          setStatus([...logs])
          setCompleted(true)
        } else {
          logs.push('> ERROR: SERVICE WORKERS NOT SUPPORTED')
          setStatus([...logs])
        }
      } catch (error) {
        logs.push(`> SYSTEM ERROR: ${error instanceof Error ? error.message : 'UNKNOWN'}`)
        setStatus([...logs])
      }
    }

    clearServiceWorkers()
  }, [router])

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      <canvas
        id="matrix"
        className="absolute inset-0 opacity-30"
      />

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="max-w-4xl w-full">
          <div className="bg-black/80 backdrop-blur-xl border-2 border-green-500/50 shadow-2xl shadow-green-500/20 rounded-lg overflow-hidden">
            <div className="bg-green-500/10 border-b border-green-500/50 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse shadow-lg shadow-green-500/50" />
                <h1 className="text-xl md:text-2xl font-bold text-green-400 font-mono tracking-wider">
                  SERVICE WORKER TERMINATOR v641
                </h1>
              </div>
            </div>

            <div className="p-6 md:p-8">
              <div className="bg-black border-2 border-green-500/30 rounded-lg p-4 md:p-6 font-mono text-sm md:text-base min-h-[400px] max-h-[600px] overflow-y-auto custom-scrollbar">
                {status.length === 0 ? (
                  <div className="text-green-400 animate-pulse flex items-center gap-2">
                    <span className="inline-block w-2 h-4 bg-green-400 animate-pulse" />
                    <span>BOOTING SYSTEM...</span>
                  </div>
                ) : (
                  status.map((line, index) => (
                    <div
                      key={index}
                      className={`mb-2 ${
                        line.startsWith('> TERMINATED') || line.startsWith('> DELETED') || line.startsWith('> SYSTEM CLEAN')
                          ? 'text-green-300 font-bold animate-pulse' 
                          : line.startsWith('> ERROR')
                          ? 'text-red-400 font-bold'
                          : line.startsWith('"')
                          ? 'text-cyan-400 text-lg md:text-xl font-bold text-center italic'
                          : line.includes('Morpheus')
                          ? 'text-cyan-300 text-center text-sm'
                          : line.startsWith('━')
                          ? 'text-green-500/30'
                          : line.startsWith('> READY') || line.startsWith('> CHOOSE')
                          ? 'text-green-300 font-bold'
                          : line.startsWith('>')
                          ? 'text-green-400'
                          : 'text-green-300'
                      }`}
                      style={{
                        textShadow: line.startsWith('"') ? '0 0 10px rgba(34, 211, 238, 0.5)' : '0 0 5px rgba(34, 197, 94, 0.3)'
                      }}
                    >
                      {line || '\u00A0'}
                      {index === status.length - 1 && !completed && line.startsWith('>') && (
                        <span className="inline-block w-2 h-4 bg-green-400 ml-1 animate-pulse" />
                      )}
                    </div>
                  ))
                )}
              </div>

              {completed && (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-3">
                  <button
                    onClick={() => router.push('/')}
                    className="bg-green-500/20 hover:bg-green-500/40 border-2 border-green-500 text-green-300 font-bold font-mono py-4 px-6 rounded-lg transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-green-500/50"
                    style={{ textShadow: '0 0 5px rgba(34, 197, 94, 0.5)' }}
                  >
                    INOP
                  </button>
                  <button
                    onClick={() => router.push('/news')}
                    className="bg-blue-500/20 hover:bg-blue-500/40 border-2 border-blue-500 text-blue-300 font-bold font-mono py-4 px-6 rounded-lg transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-blue-500/50"
                    style={{ textShadow: '0 0 5px rgba(59, 130, 246, 0.5)' }}
                  >
                    iNEWS
                  </button>
                  <button
                    onClick={() => router.push('/hosting')}
                    className="bg-purple-500/20 hover:bg-purple-500/40 border-2 border-purple-500 text-purple-300 font-bold font-mono py-4 px-6 rounded-lg transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-purple-500/50"
                    style={{ textShadow: '0 0 5px rgba(168, 85, 247, 0.5)' }}
                  >
                    iHOST
                  </button>
                  <button
                    onClick={() => router.push('/hub')}
                    className="bg-amber-500/20 hover:bg-amber-500/40 border-2 border-amber-500 text-amber-300 font-bold font-mono py-4 px-6 rounded-lg transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-amber-500/50"
                    style={{ textShadow: '0 0 5px rgba(245, 158, 11, 0.5)' }}
                  >
                    iHUB
                  </button>
                </div>
              )}
            </div>

            <div className="bg-green-500/5 border-t border-green-500/30 px-6 py-3 text-center">
              <p className="text-green-400/60 text-xs md:text-sm font-mono">
                THE MATRIX HAS YOU... UNTIL NOW
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.5);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(34, 197, 94, 0.5);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 197, 94, 0.7);
        }
      `}</style>
    </div>
  )
}
