import { beforeEach, describe, expect, it, vi } from 'vitest'

type Enrollment = { status: string; expires_at: string | null } | null
const state = vi.hoisted(() => ({ enrollment: null as unknown }))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/auth', () => ({
  getUser: async () => ({
    id: 'user-1', email: 'a@example.com', name: 'A', phone: '9000000000',
    state: 'Maharashtra', village: 'V', pincode: '411001', gstin: null, role: 'student',
  }),
}))
vi.mock('@/lib/rate-limit', () => ({ rateLimit: async () => true }))
vi.mock('razorpay', () => ({
  default: class { orders = { create: async () => ({ id: 'order_1' }) } },
}))
vi.mock('@/lib/db', () => ({
  db: {
    from(table: string) {
      const filters: Record<string, unknown> = {}
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => { filters[column] = value; return query },
        maybeSingle: async () => {
          if (table === 'courses') return { data: { id: 'course-1', title: 'T', price_paise: 99900, gst_percent: 18 } }
          const row = state.enrollment as Enrollment
          return { data: row && (!filters.status || filters.status === row.status) ? row : null }
        },
        insert: async () => ({ error: null }),
      }
      return query
    },
  },
}))

import { POST } from '@/app/api/checkout/route'

const checkout = () =>
  POST(new Request('http://localhost/api/checkout', { method: 'POST', body: JSON.stringify({ slug: 't' }) }))

describe('POST /api/checkout', () => {
  beforeEach(() => { state.enrollment = null })

  it('refuses a student who already has lifetime access', async () => {
    state.enrollment = { status: 'active', expires_at: null }
    expect((await checkout()).status).toBe(409)
  })
  it('lets a student buy after temporary access has expired', async () => {
    state.enrollment = { status: 'active', expires_at: '2020-01-01T00:00:00Z' }
    expect((await checkout()).status).toBe(200)
  })
  it('lets a student buy while temporary access is still active', async () => {
    state.enrollment = { status: 'active', expires_at: '2999-01-01T00:00:00Z' }
    expect((await checkout()).status).toBe(200)
  })
  it('lets a student buy after access was revoked', async () => {
    state.enrollment = { status: 'revoked', expires_at: null }
    expect((await checkout()).status).toBe(200)
  })
})
