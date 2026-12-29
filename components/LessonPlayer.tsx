'use client'

import { useEffect, useRef, useState } from 'react'

const MESSAGES: Record<string, string> = {
  login_required: 'Please log in to watch this lesson.',
  not_enrolled: 'You are not enrolled in this course.',
  device_limit: 'Device limit reached. Remove a device in your account, then try again.',
  playing_elsewhere: 'This account is playing on another device.',
  too_many_requests: 'Too many requests. Please wait a few minutes.',
  video_unavailable: 'The video is unavailable right now. Please try again shortly.',
  not_found: 'Lesson not found.',
}

type VdoPlayerApi = {
  video: {
    currentTime: number
    duration: number
    addEventListener: (e: string, cb: () => void) => void
    pause: () => void
  }
}
declare global {
  interface Window { VdoPlayer?: new (iframe: HTMLIFrameElement) => VdoPlayerApi }
}

let apiLoading: Promise<void> | null = null
function loadPlayerApi(): Promise<void> {
  if (window.VdoPlayer) return Promise.resolve()
  apiLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://player.vdocipher.com/v2/api.js'
    s.onload = () => resolve()
    s.onerror = () => { apiLoading = null; reject(new Error('player api')) }
    document.head.appendChild(s)
  })
  return apiLoading
}

/**
 * The video ID never reaches the page. Pressing Play asks the server for a
 * short-lived code, then renders the iframe. When `track` is true (enrolled
 * students) the position is saved every 30 seconds and on pause.
 */
export default function LessonPlayer({
  lessonId, track = false, startAt = 0, title,
}: { lessonId: string; track?: boolean; startAt?: number; title: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const iframe = useRef<HTMLIFrameElement>(null)
  const player = useRef<VdoPlayerApi | null>(null)

  async function play() {
    setLoading(true); setError(null)
    try {
      const res = await fetch(`/api/lessons/${lessonId}/play`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(MESSAGES[data.error] ?? 'Something went wrong. Please try again.')
        return
      }
      setSrc(`https://player.vdocipher.com/v2/?otp=${encodeURIComponent(data.otp)}&playbackInfo=${encodeURIComponent(data.playbackInfo)}`)
    } catch {
      setError('Network problem. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!src || !track) return
    let timer: ReturnType<typeof setInterval> | undefined
    let stopped = false

    async function save() {
      const v = player.current?.video
      if (!v || stopped) return
      const res = await fetch(`/api/lessons/${lessonId}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ position: v.currentTime || 0, duration: v.duration || undefined }),
      }).catch(() => null)
      if (res && !res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data.error === 'playing_elsewhere') {
          v.pause()
          setError(MESSAGES.playing_elsewhere)
        }
      }
    }

    loadPlayerApi().then(() => {
      if (stopped || !iframe.current || !window.VdoPlayer) return
      const p = new window.VdoPlayer(iframe.current)
      player.current = p
      p.video.addEventListener('loadeddata', () => {
        if (startAt > 5) p.video.currentTime = startAt
      })
      p.video.addEventListener('pause', save)
      timer = setInterval(save, 30_000)
    }).catch(() => undefined)

    return () => { stopped = true; if (timer) clearInterval(timer) }
  }, [src, track, lessonId, startAt])

  return (
    <div>
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
        {src ? (
          <iframe
            ref={iframe}
            src={src}
            title={title}
            allow="encrypted-media; fullscreen"
            allowFullScreen
            className="aspect-video w-full border-0"
          />
        ) : (
          <button
            onClick={play}
            disabled={loading}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white"
            aria-label={`Play ${title}`}
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-3xl">▶</span>
            <span className="text-sm">{loading ? 'Loading…' : 'Play'}</span>
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  )
}
