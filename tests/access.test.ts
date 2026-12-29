import { describe, it, expect } from 'vitest'
import { decideAccess, isComplete } from '@/lib/access'

const now = new Date('2027-01-01T00:00:00Z')
const active = { status: 'active', expires_at: null }

describe('decideAccess', () => {
  it('lets anyone watch a preview', () => {
    expect(decideAccess({ isPreview: true, loggedIn: false, enrollment: null }).ok).toBe(true)
  })
  it('logged out -> 401', () => {
    expect(decideAccess({ isPreview: false, loggedIn: false, enrollment: null }))
      .toEqual({ ok: false, error: 'login_required', status: 401 })
  })
  it('not enrolled -> 403', () => {
    expect(decideAccess({ isPreview: false, loggedIn: true, enrollment: null }))
      .toEqual({ ok: false, error: 'not_enrolled', status: 403 })
  })
  it('revoked -> 403', () => {
    expect(decideAccess({ isPreview: false, loggedIn: true, enrollment: { status: 'revoked' } }).ok).toBe(false)
  })
  it('expired -> 403', () => {
    const e = { status: 'active', expires_at: '2026-12-31T00:00:00Z' }
    expect(decideAccess({ isPreview: false, loggedIn: true, enrollment: e, now }).ok).toBe(false)
  })
  it('active and not expired -> ok', () => {
    expect(decideAccess({ isPreview: false, loggedIn: true, enrollment: active, now }).ok).toBe(true)
    const future = { status: 'active', expires_at: '2027-06-01T00:00:00Z' }
    expect(decideAccess({ isPreview: false, loggedIn: true, enrollment: future, now }).ok).toBe(true)
  })
})

describe('isComplete', () => {
  it('completes at 90% and never unmarks', () => {
    expect(isComplete(false, 89, 100)).toBe(false)
    expect(isComplete(false, 90, 100)).toBe(true)
    expect(isComplete(true, 5, 100)).toBe(true)
  })
  it('does not complete with an unknown duration', () => {
    expect(isComplete(false, 50, 0)).toBe(false)
  })
})
