'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import BrowserNotice from '@/components/BrowserNotice'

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
 * students) the position is saved every 30 seconds while playing, on pause, at the end,
 * and when the student leaves the lesson. Only one device plays at a time: those reports
 * hold the place while playing and free it otherwise, and "Play here instead" takes it.
 * `autoStart` asks for the code without a second click.
 */
export default function LessonPlayer({
  lessonId, track = false, startAt = 0, title, completed = false, autoStart = false,
}: { lessonId: string; track?: boolean; startAt?: number; title: string; completed?: boolean; autoStart?: boolean }) {
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [elsewhere, setElsewhere] = useState(false)
  const iframe = useRef<HTMLIFrameElement>(null)
  const player = useRef<VdoPlayerApi | null>(null)
  const router = useRouter()
  // Read once per lesson. Refreshing the page data must not move a video that is playing.
  const resumeAt = useRef(startAt)
  const done = useRef(completed)
  const started = useRef(false)

  async function play(takeOver = false) {
    setLoading(true); setError(null); setElsewhere(false)
    try {
      const res = await fetch(`/api/lessons/${lessonId}/play`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ takeOver }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setElsewhere(data.error === 'playing_elsewhere')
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
    if (!autoStart || started.current) return
    started.current = true
    void play()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the player appears
  }, [autoStart])

  useEffect(() => {
    if (!src || !track) return
    let timer: ReturnType<typeof setInterval> | undefined
    let stopped = false
    let lastPosition = 0
    let playing = false
    let blocked = false // another device took over, so this one must not report until it plays again

    // One report at a time, so a quick pause and play reach the server in that order.
    let queue: Promise<void> = Promise.resolve()
    function save() {
      queue = queue.then(async () => {
        const v = player.current?.video
        if (!v || stopped) return
        await send(v.currentTime || lastPosition || resumeAt.current, v.duration || undefined, playing)
      })
    }

    async function send(position: number, duration: number | undefined, isPlaying: boolean) {
      const res = await fetch(`/api/lessons/${lessonId}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ position, duration, playing: isPlaying }),
        keepalive: true, // lets the last save finish while the page is closing
      }).catch(() => null)
      if (!res) return
      const data = await res.json().catch(() => ({}))
      if (data.error === 'playing_elsewhere' && !stopped) {
        blocked = true
        playing = false
        player.current?.video.pause()
        setError(MESSAGES.playing_elsewhere)
        setElsewhere(true)
      } else if (res.ok && blocked && !stopped) {
        blocked = false
        setError(null)
        setElsewhere(false)
      }
      if (data.completed && !done.current) {
        done.current = true
        router.refresh() // ticks the lesson in the list
      }
    }

    // The position is remembered as it plays, because the player is gone by the time we leave.
    let duration: number | undefined
    function saveOnLeave() {
      if (!stopped && !blocked) void send(lastPosition || resumeAt.current, duration, false)
    }

    loadPlayerApi().then(() => {
      if (stopped || !iframe.current || !window.VdoPlayer) return
      const p = new window.VdoPlayer(iframe.current)
      player.current = p
      p.video.addEventListener('loadeddata', () => {
        if (resumeAt.current > 5) p.video.currentTime = resumeAt.current
      })
      p.video.addEventListener('timeupdate', () => {
        lastPosition = p.video.currentTime || lastPosition
        duration = p.video.duration || duration
      })
      p.video.addEventListener('play', () => { playing = true; save() })
      const onStop = () => { playing = false; if (!blocked) save() }
      p.video.addEventListener('pause', onStop)
      p.video.addEventListener('ended', onStop)
      timer = setInterval(() => { if (playing) save() }, 30_000)
    }).catch(() => undefined)

    window.addEventListener('pagehide', saveOnLeave)
    return () => {
      saveOnLeave()
      if (lastPosition > 0) resumeAt.current = lastPosition // "Play here instead" reloads the player
      stopped = true
      window.removeEventListener('pagehide', saveOnLeave)
      if (timer) clearInterval(timer)
    }
  }, [src, track, lessonId, router])

  return (
    <div>
      <BrowserNotice className="mb-2" />
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
        {src ? (
          <iframe
            key={src}
            ref={iframe}
            src={src}
            title={title}
            allow="encrypted-media; fullscreen"
            allowFullScreen
            className="aspect-video w-full border-0"
          />
        ) : (
          <button
            onClick={() => play()}
            disabled={loading}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white"
            aria-label={`Play ${title}`}
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-3xl">▶</span>
            <span className="text-sm">{loading ? 'Loading…' : 'Play'}</span>
          </button>
        )}
      </div>
      {error && (
        <div role="alert" className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          {elsewhere && (
            <button type="button" className="btn-ghost text-sm" disabled={loading} onClick={() => play(true)}>
              Play here instead
            </button>
          )}
        </div>
      )}
    </div>
  )
}
