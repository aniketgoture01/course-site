import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`) } }))
vi.mock('@/lib/auth', () => ({ getUser: async () => ({ id: 'user-1' }), safeNext: () => '/my-courses' }))
vi.mock('@/lib/db', () => ({ db: { from: () => ({ upsert: async () => ({ error: null }) }) } }))

import { saveProfile } from '@/app/onboarding/actions'

const form = (change: Record<string, string> = {}) => {
  const f = new FormData()
  const all = { name: 'Asha Patil', phone: '9000000000', state: 'Maharashtra', village: 'Wai', pincode: '412803', gstin: '', marketing: 'on', ...change }
  for (const [k, v] of Object.entries(all)) f.set(k, v)
  return f
}

describe('saveProfile', () => {
  it('saves valid details', async () => {
    await expect(saveProfile({}, form())).rejects.toThrow('redirect /my-courses')
  })
  it('gives back what was typed when a field is wrong', async () => {
    const result = await saveProfile({}, form({ phone: '12' }))
    expect(result.error).toBeTruthy()
    expect(result.values).toMatchObject({ name: 'Asha Patil', phone: '12', state: 'Maharashtra', marketing: true })
  })
  it('asks for English letters, because the invoice font has no others', async () => {
    expect((await saveProfile({}, form({ name: 'आशा पाटील' }))).error).toMatch(/English letters/)
  })
})
