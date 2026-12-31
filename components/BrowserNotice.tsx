'use client'

import { useEffect, useState } from 'react'
import { isMacSafari } from '@/lib/browser'

/** Tells Safari users on a Mac, before they pay or press Play, that the videos need another browser. */
export default function BrowserNotice({ className = '' }: { className?: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => { setShow(isMacSafari(navigator.userAgent, navigator.maxTouchPoints)) }, [])
  if (!show) return null
  return (
    <p role="status" className={`rounded bg-amber-50 p-3 text-sm text-amber-900 ${className}`}>
      Videos do not play in Safari on a Mac yet. Please use Chrome or Firefox on this computer, or watch on your phone or tablet.
    </p>
  )
}
