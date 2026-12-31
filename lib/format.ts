/** Safe to import from client components (no server-only code). */
export function formatDuration(seconds: number | null): string {
  if (!seconds) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s).padStart(2, '0')}`
}

// The live server runs in UTC, so every date names the zone it is shown in.
const IST = 'Asia/Kolkata'

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: IST })

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: IST })

/** Turns a date picked in a form (YYYY-MM-DD) into the last second of that day in India. */
export function endOfDayIST(day: string): string {
  const end = new Date(`${day}T23:59:59+05:30`)
  if (Number.isNaN(end.getTime())) throw new Error('Enter a valid date')
  return end.toISOString()
}
