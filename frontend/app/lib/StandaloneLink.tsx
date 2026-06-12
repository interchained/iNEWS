'use client'

import Link from 'next/link'
import { useEffect, useState, ComponentProps } from 'react'

export function StandaloneLink({ href, ...props }: ComponentProps<typeof Link>) {
  const [isIOSStandalone, setIsIOSStandalone] = useState(false)

  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    const isStandalone = 'standalone' in navigator && (navigator as any).standalone === true
    setIsIOSStandalone(isIOS && isStandalone)
  }, [])

  if (isIOSStandalone) {
    return (
      <a
        href={typeof href === 'string' ? href : href.pathname || '/'}
        {...(props as any)}
        onClick={(e) => {
          e.preventDefault()
          const targetHref = typeof href === 'string' ? href : href.pathname || '/'
          if (targetHref.startsWith('#') || (props as any).target === '_blank') {
            return
          }
          window.location.href = targetHref
        }}
      />
    )
  }

  return <Link href={href} {...props} />
}
