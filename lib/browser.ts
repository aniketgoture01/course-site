/**
 * Safari on a Mac cannot play the protected videos until FairPlay is active (see TODO.md).
 * An iPad also calls itself a Mac, but it has a touch screen and can play them.
 */
export function isMacSafari(userAgent: string, touchPoints: number): boolean {
  return /Macintosh/.test(userAgent)
    && /Version\/[\d.]+.*Safari\//.test(userAgent)
    && !/Chrome|Chromium|Edg|OPR|Firefox/.test(userAgent)
    && touchPoints <= 1
}
