import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Order = { id: string; razorpay_order_id: string; user_id: string; course_id: string; created_at: string; reminder_sent_at: string | null }
const state = vi.hoisted(() => ({ orders: [] as unknown[], reminded: [] as string[] }))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/student', () => ({ ownsForLife: async () => false }))
vi.mock('@/lib/notify', () => ({
  sendAbandonedReminder: async (id: string) => { state.reminded.push(id); return true },
}))
vi.mock('@/lib/db', () => ({
  db: {
    from() {
      let rows = state.orders as Order[]
      let change: Partial<Order> | null = null
      const query = {
        select: () => query,
        is: () => { rows = rows.filter((o) => !o.reminder_sent_at); return query },
        lt: (_: string, at: string) => { rows = rows.filter((o) => o.created_at < at); return query },
        gt: (_: string, at: string) => { rows = rows.filter((o) => o.created_at > at); return query },
        update: (row: Partial<Order>) => { change = row; return query },
        eq: (column: string, value: unknown) => {
          if (change && column === 'id') Object.assign(rows.find((o) => o.id === value)!, change)
          return query
        },
        limit: async () => ({ data: rows }),
      }
      return query
    },
  },
}))

import { GET } from '@/app/api/cron/abandoned/route'

const HOUR = 3_600_000
const firstRun = Date.parse('2027-01-01T04:30:00Z')
const order = (id: string, createdAt: number): Order => ({
  id, razorpay_order_id: id, user_id: 'u', course_id: 'c', created_at: new Date(createdAt).toISOString(), reminder_sent_at: null,
})
async function runAt(time: number) {
  vi.setSystemTime(time)
  await GET(new Request('http://localhost/api/cron/abandoned', { headers: { authorization: 'Bearer test' } }))
}

describe('abandoned checkout reminders, run once a day', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('CRON_SECRET', 'test')
    state.orders = []
    state.reminded = []
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs() })

  it('reminds every buyer exactly once, whatever time they left', async () => {
    // One order every half hour for a day, including the hour just before a run.
    const orders = Array.from({ length: 48 }, (_, i) => order(`o${i}`, firstRun - 23.75 * HOUR + i * HOUR / 2))
    state.orders = orders
    await runAt(firstRun)
    await runAt(firstRun + 24 * HOUR + 59 * 60_000) // Vercel may start a daily job up to an hour late
    await runAt(firstRun + 48 * HOUR)
    expect([...state.reminded].sort()).toEqual(orders.map((o) => o.id).sort())
  })
  it('leaves a checkout from the last hour alone', async () => {
    state.orders = [order('new', firstRun - HOUR / 2)]
    await runAt(firstRun)
    expect(state.reminded).toEqual([])
  })
  it('does not email about old orders', async () => {
    state.orders = [order('old', firstRun - 72 * HOUR)]
    await runAt(firstRun)
    expect(state.reminded).toEqual([])
  })
})
