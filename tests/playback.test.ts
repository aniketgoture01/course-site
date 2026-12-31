import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ device: 'laptop', holder: null as string | null }))

vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => ({ value: state.device }) }),
}))
vi.mock('@/lib/auth', () => ({ getUser: async () => ({ id: 'user-1', email: 'a@example.com', phone: '9000000000' }) }))
vi.mock('@/lib/rate-limit', () => ({ rateLimit: async () => true, clientIp: () => '127.0.0.1' }))
vi.mock('@/lib/log', () => ({ captureError: () => undefined }))
vi.mock('@/lib/vdocipher', () => ({ postVdoCipher: async () => ({ status: 200, json: { otp: 'o', playbackInfo: 'p' } }) }))
vi.mock('@/lib/db', () => ({
  db: {
    rpc: async (name: string, args: { p_device: string }) => {
      if (name !== 'claim_playback') return { data: true }
      if (state.holder && state.holder !== args.p_device) return { data: false }
      state.holder = args.p_device
      return { data: true }
    },
    from(table: string) {
      const filters: Record<string, unknown> = {}
      let deleting = false
      const query = {
        select: () => query,
        gte: async () => ({ count: 0 }),
        eq: (column: string, value: unknown) => { filters[column] = value; return query },
        maybeSingle: async () => ({
          data: table === 'lessons' ? { id: 'l', vdocipher_id: 'v', is_preview: false, duration_seconds: 100, modules: { course_id: 'c' } }
            : table === 'enrollments' ? { status: 'active', expires_at: null } : null,
        }),
        insert: async () => ({ error: null }),
        upsert: async (row: { device_id: string }) => {
          if (table === 'playback_locks') state.holder = row.device_id
          return { error: null }
        },
        delete: () => { deleting = true; return query },
        then: (resolve: (r: { error: null }) => void) => {
          if (deleting && table === 'playback_locks' && filters.device_id === state.holder) state.holder = null
          resolve({ error: null })
        },
      }
      return query
    },
  },
}))

import { POST as playRoute } from '@/app/api/lessons/[id]/play/route'
import { POST as progressRoute } from '@/app/api/lessons/[id]/progress/route'

const params = Promise.resolve({ id: '1b6eb2ac-8190-4166-acf8-b6770f1370f0' })
const send = (route: typeof playRoute, device: string, body?: object) => {
  state.device = device
  return route(new Request('http://localhost/api', { method: 'POST', body: body && JSON.stringify(body) }), { params })
}
const play = async (device: string, body?: object) => (await send(playRoute, device, body)).status
const report = async (device: string, playing?: boolean) => (await send(progressRoute, device, { position: 5, playing })).status

describe('one device at a time', () => {
  beforeEach(() => {
    state.holder = null
    vi.stubEnv('VDOCIPHER_API_SECRET', 'test')
  })

  it('refuses a second device while the first is playing', async () => {
    expect(await play('laptop')).toBe(200)
    expect(await report('laptop', true)).toBe(200)
    expect(await play('phone')).toBe(409)
  })
  it('frees the other device as soon as the lesson is paused', async () => {
    await play('laptop')
    expect(await report('laptop', false)).toBe(200)
    expect(await play('phone')).toBe(200)
  })
  it('lets the student move playback here, and stops the first device', async () => {
    await play('laptop')
    expect(await play('phone', { takeOver: true })).toBe(200)
    expect(await report('laptop', true)).toBe(409)
    expect(await report('phone', true)).toBe(200)
  })
  it('a late pause from the first device does not free the second one', async () => {
    await play('laptop')
    await play('phone', { takeOver: true })
    expect(await report('laptop', false)).toBe(409)
    expect(state.holder).toBe('phone')
  })
  it('takes over only when asked to exactly', async () => {
    await play('laptop')
    expect(await play('phone', { takeOver: 'yes' })).toBe(409)
  })
})
