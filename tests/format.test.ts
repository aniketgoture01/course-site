import { describe, expect, it } from 'vitest'
import { endOfDayIST, formatDate, formatDateTime } from '@/lib/format'

describe('dates are shown in India time on any server', () => {
  it('uses the Indian calendar day', () => {
    expect(formatDate('2026-12-31T20:00:00Z')).toBe('1 Jan 2027')
  })
  it('uses the Indian clock', () => {
    expect(formatDateTime('2026-12-31T20:00:00Z')).toMatch(/^1 Jan 2027, 1:30\sam$/i)
  })
})

describe('endOfDayIST', () => {
  it('keeps the chosen day valid until midnight in India', () => {
    expect(endOfDayIST('2027-06-01')).toBe('2027-06-01T18:29:59.000Z')
  })
  it('refuses text that is not a date', () => {
    expect(() => endOfDayIST('soon')).toThrow('date')
  })
})
