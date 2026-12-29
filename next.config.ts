import type { NextConfig } from 'next'

const isProd = process.env.APP_ENV === 'production'
const isDevServer = process.env.NODE_ENV !== 'production'

// Content security policy. The player and Razorpay checkout domains are required.
// Next.js inline bootstrap scripts need 'unsafe-inline' unless you add nonces.
// Sentry runs on the server only, so it needs no entry here.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://player.vdocipher.com https://checkout.razorpay.com https://www.googletagmanager.com https://connect.facebook.net" +
    (isDevServer ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://www.facebook.com https://*.vdocipher.com",
  "font-src 'self' data:",
  "connect-src 'self' https://player.vdocipher.com https://*.vdocipher.com https://lumberjack.razorpay.com https://api.razorpay.com https://www.google-analytics.com https://*.google-analytics.com https://www.facebook.com" +
    (isDevServer ? ' ws://localhost:* ws://127.0.0.1:*' : ''),
  "frame-src https://player.vdocipher.com https://api.razorpay.com https://checkout.razorpay.com",
  "media-src 'self' blob: https://*.vdocipher.com",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  ...(isDevServer ? [] : ['upgrade-insecure-requests']),
].join('; ')

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    const security = [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), encrypted-media=(self "https://player.vdocipher.com")' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    ]
    // Staging and local must never be indexed.
    if (!isProd) security.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' })
    return [{ source: '/:path*', headers: security }]
  },
}

export default config
