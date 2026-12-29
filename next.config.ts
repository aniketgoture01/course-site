import type { NextConfig } from 'next'

// Content security policy. The player and Razorpay checkout domains are required.
// Next.js inline bootstrap scripts need 'unsafe-inline' unless you add nonces.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://player.vdocipher.com https://checkout.razorpay.com https://www.googletagmanager.com https://connect.facebook.net" +
    (process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://www.facebook.com https://*.vdocipher.com",
  "font-src 'self' data:",
  "connect-src 'self' https://player.vdocipher.com https://*.vdocipher.com https://lumberjack.razorpay.com https://api.razorpay.com https://www.google-analytics.com https://*.google-analytics.com https://www.facebook.com",
  "frame-src https://player.vdocipher.com https://api.razorpay.com https://checkout.razorpay.com",
  "media-src 'self' blob: https://*.vdocipher.com",
  "form-action 'self'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join('; ')

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), encrypted-media=(self "https://player.vdocipher.com")' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ]
  },
}

export default config
