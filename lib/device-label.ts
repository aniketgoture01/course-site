import { MAX_DEVICES } from '@/lib/site'

/** A short name for a browser user-agent string, such as "Chrome on Mac". */
export function deviceLabel(ua: string | null): string {
  if (!ua) return 'Unknown device'
  const browser = /Edg\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
    : /Chrome\//.test(ua) ? 'Chrome'
    : /Firefox\//.test(ua) ? 'Firefox'
    : /Safari\//.test(ua) ? 'Safari'
    : 'Browser'
  const os = /iPhone|iPad/.test(ua) ? 'iOS'
    : /Android/.test(ua) ? 'Android'
    : /Mac OS X/.test(ua) ? 'Mac'
    : /Windows/.test(ua) ? 'Windows'
    : /Linux/.test(ua) ? 'Linux'
    : ''
  return os ? `${browser} on ${os}` : browser
}

export type PlaybackLock = { device_id: string; last_seen: string } | null

/** The player reports every 30 seconds while playing, and a pause clears the record. After 90 quiet seconds `claim_playback` treats it as stopped, so this does too. */
export function isWatching(lock: PlaybackLock, deviceId: string, now = Date.now()): boolean {
  return lock?.device_id === deviceId && now - Date.parse(lock.last_seen) <= 90_000
}

/** Whether this browser is registered, could be ('free'), or needs another device removed first ('full'). */
export function deviceSlot(count: number, registered: boolean): 'listed' | 'free' | 'full' {
  if (registered) return 'listed'
  return count < MAX_DEVICES ? 'free' : 'full'
}
