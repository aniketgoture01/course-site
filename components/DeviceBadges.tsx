/** Shows which device the student is on, and which one is playing a lesson. */
export default function DeviceBadges({ current, watching }: { current: boolean; watching: boolean }) {
  if (!current && !watching) return null
  return (
    <span className="flex shrink-0 flex-wrap justify-end gap-2 text-xs font-medium">
      {watching && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600 motion-safe:animate-pulse" aria-hidden />
          Watching now
        </span>
      )}
      {current && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-800">This device</span>}
    </span>
  )
}
