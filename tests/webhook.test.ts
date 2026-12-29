import { describe, it, expect } from 'vitest'
import { createHmac } from 'node:crypto'
import { isValidSignature } from '@/lib/webhook'

const secret = 'whsec_test'
const body = JSON.stringify({ event: 'order.paid', payload: {} })
const sign = (raw: string, s = secret) => createHmac('sha256', s).update(raw).digest('hex')

describe('isValidSignature', () => {
  it('accepts a correct signature', () => expect(isValidSignature(body, sign(body), secret)).toBe(true))
  it('rejects a wrong signature', () => expect(isValidSignature(body, 'deadbeef', secret)).toBe(false))
  it('rejects a signature made with another secret', () => {
    expect(isValidSignature(body, sign(body, 'other'), secret)).toBe(false)
  })
  it('rejects a body that was changed after signing', () => {
    expect(isValidSignature(body + ' ', sign(body), secret)).toBe(false)
  })
  it('rejects an empty signature', () => expect(isValidSignature(body, '', secret)).toBe(false))
})
