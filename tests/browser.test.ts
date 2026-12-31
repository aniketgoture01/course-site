import { describe, expect, it } from 'vitest'
import { isMacSafari } from '@/lib/browser'

const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FIREFOX = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'

describe('isMacSafari', () => {
  it('finds Safari on a Mac', () => expect(isMacSafari(SAFARI, 0)).toBe(true))
  it('ignores Chrome on a Mac', () => expect(isMacSafari(CHROME, 0)).toBe(false))
  it('ignores Firefox on a Mac', () => expect(isMacSafari(FIREFOX, 0)).toBe(false))
  it('ignores an iPhone', () => expect(isMacSafari(IPHONE, 5)).toBe(false))
  it('ignores an iPad, which calls itself a Mac but has a touch screen', () => expect(isMacSafari(SAFARI, 5)).toBe(false))
})
