import { describe, expect, it } from 'vitest'
import { deviceSlot, isWatching } from '@/lib/device-label'
import { MAX_DEVICES } from '@/lib/site'

const now = Date.parse('2026-12-31T11:00:00Z')
const lock = (secondsAgo: number) => ({ device_id: 'd1', last_seen: new Date(now - secondsAgo * 1000).toISOString() })

describe('isWatching', () => {
  it('is true for the device that reported playback recently', () => {
    expect(isWatching(lock(20), 'd1', now)).toBe(true)
  })
  it('is false for the other device', () => {
    expect(isWatching(lock(20), 'd2', now)).toBe(false)
  })
  it('is false once playback has gone quiet, matching the 90 seconds in claim_playback', () => {
    expect(isWatching(lock(89), 'd1', now)).toBe(true)
    expect(isWatching(lock(91), 'd1', now)).toBe(false)
  })
  it('is false when nothing has been played', () => {
    expect(isWatching(null, 'd1', now)).toBe(false)
  })
})

describe('deviceSlot', () => {
  it('is listed when this browser is registered, even with every slot used', () => {
    expect(deviceSlot(MAX_DEVICES, true)).toBe('listed')
  })
  it('is free, not full, when this browser is missing but slots remain', () => {
    expect(deviceSlot(2, false)).toBe('free')
    expect(deviceSlot(MAX_DEVICES - 1, false)).toBe('free')
  })
  it('is full when this browser is missing and every slot is used', () => {
    expect(deviceSlot(MAX_DEVICES, false)).toBe('full')
  })
})
