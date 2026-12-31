'use client'

import { useEffect, useRef, useState } from 'react'
import LessonPlayer from '@/components/LessonPlayer'
import { formatDuration } from '@/lib/format'

type Lesson = { id: string; title: string; duration_seconds: number | null; is_preview: boolean }
type Module = { id: string; title: string; lessons: Lesson[] }

/** Curriculum list where free-preview lessons play inline. The player loads only on click. */
export default function Curriculum({ modules }: { modules: Module[] }) {
  const [playing, setPlaying] = useState<Lesson | null>(null)
  const [openIds, setOpenIds] = useState<string[]>(() => modules[0] ? [modules[0].id] : [])

  const playerBox = useRef<HTMLDivElement>(null)
  // The player opens above the list, which can be off the screen when the button is far down.
  useEffect(() => {
    if (playing) playerBox.current?.scrollIntoView({ block: 'nearest' })
  }, [playing])

  function toggle(id: string) {
    setOpenIds((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
  }

  return (
    <div className="space-y-3">
      {playing && (
        <div ref={playerBox} className="scroll-mt-20 scroll-mb-4">
          <LessonPlayer key={playing.id} lessonId={playing.id} title={playing.title} autoStart />
          <p className="mt-2 text-sm text-slate-600">Free preview: {playing.title}</p>
        </div>
      )}
      {modules.map((m) => {
        const open = openIds.includes(m.id)
        return (
          <div key={m.id} className="overflow-hidden rounded-lg border border-slate-200">
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-semibold"
              aria-expanded={open}
              onClick={() => toggle(m.id)}
            >
              <span>{m.title}</span>
              <span className={`text-sm text-slate-400 transition ${open ? 'rotate-180' : ''}`}>▾</span>
            </button>
            {open && (
              <ul className="divide-y divide-slate-100 border-t border-slate-200">
                {m.lessons.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="flex-1">{l.title}</span>
                    {l.is_preview ? (
                      <button className="rounded bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100" onClick={() => setPlaying(l)}>
                        Free preview
                      </button>
                    ) : (
                      <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">🔒 Paid</span>
                    )}
                    <span className="w-14 text-right text-xs text-slate-500">{formatDuration(l.duration_seconds)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}
