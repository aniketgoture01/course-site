'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { formatDuration } from '@/lib/format'

type Lesson = { id: string; title: string; duration_seconds: number | null; completed: boolean }
type Module = { id: string; title: string; lessons: Lesson[] }

/** Lesson list for the watch page. The module being watched starts open. */
export default function LessonNav({ slug, currentId, modules }: { slug: string; currentId: string; modules: Module[] }) {
  const currentModuleId = modules.find((m) => m.lessons.some((l) => l.id === currentId))?.id ?? null
  const [openIds, setOpenIds] = useState<string[]>(currentModuleId ? [currentModuleId] : [])

  useEffect(() => {
    setOpenIds(currentModuleId ? [currentModuleId] : [])
  }, [currentModuleId])

  function toggle(id: string) {
    setOpenIds((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
  }

  return (
    <aside className="space-y-2">
      {modules.map((m) => {
        const open = openIds.includes(m.id)
        return (
          <div key={m.id} className="rounded-lg border border-slate-200">
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-semibold"
              aria-expanded={open}
              onClick={() => toggle(m.id)}
            >
              <span>{m.title}</span>
              <span className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`}>▾</span>
            </button>
            {open && (
              <ul className="space-y-1 border-t border-slate-100 p-1">
                {m.lessons.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/learn/${slug}/${l.id}`}
                      aria-current={l.id === currentId ? 'page' : undefined}
                      className={`flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-slate-50 ${l.id === currentId ? 'bg-emerald-50 font-medium' : ''}`}
                    >
                      <span className="w-4 text-green-600">{l.completed ? '✓' : ''}</span>
                      <span className="flex-1">{l.title}</span>
                      <span className="text-xs text-slate-500">{formatDuration(l.duration_seconds)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </aside>
  )
}
