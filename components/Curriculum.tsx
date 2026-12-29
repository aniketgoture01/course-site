'use client'

import { useState } from 'react'
import LessonPlayer from '@/components/LessonPlayer'
import { formatDuration } from '@/lib/format'

type Lesson = { id: string; title: string; duration_seconds: number | null; is_preview: boolean }
type Module = { id: string; title: string; lessons: Lesson[] }

/** Curriculum list where free-preview lessons play inline. The player loads only on click. */
export default function Curriculum({ modules }: { modules: Module[] }) {
  const [open, setOpen] = useState<Lesson | null>(null)
  return (
    <div className="space-y-6">
      {open && (
        <div>
          <LessonPlayer key={open.id} lessonId={open.id} title={open.title} />
          <p className="mt-2 text-sm text-slate-600">Free preview: {open.title}</p>
        </div>
      )}
      {modules.map((m) => (
        <div key={m.id}>
          <h3 className="mb-2 font-semibold">{m.title}</h3>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {m.lessons.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="flex-1">{l.title}</span>
                {l.is_preview && (
                  <button className="rounded bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700" onClick={() => setOpen(l)}>
                    Free preview
                  </button>
                )}
                <span className="w-14 text-right text-xs text-slate-500">{formatDuration(l.duration_seconds)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
