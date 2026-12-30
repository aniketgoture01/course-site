'use client'

import { useEffect, useState } from 'react'

/** Fills from empty to the real percent after the page is on screen. */
export default function ProgressBar({ percent }: { percent: number }) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setWidth(percent))
    return () => cancelAnimationFrame(id)
  }, [percent])
  return (
    <div className="mt-2 h-2 overflow-hidden rounded bg-slate-100">
      <div className="h-2 rounded bg-emerald-600 transition-[width] duration-700" style={{ width: `${width}%` }} />
    </div>
  )
}
