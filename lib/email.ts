import 'server-only'
import { isLocal } from '@/lib/app-env'

type Mail = { to: string; subject: string; html: string; text?: string }

/**
 * Sends through Resend's HTTP API. To use Amazon SES instead, replace the body
 * of this one function. It never throws: a failed email must not fail a webhook.
 */
export async function sendEmail(mail: Mail): Promise<boolean> {
  try {
    const key = process.env.EMAIL_API_KEY
    const from = process.env.EMAIL_FROM
    // Local development without a Resend key: print the email instead of sending it.
    if (isLocal() && (!key || !from)) {
      console.log(`[email:local] to=${mail.to} subject="${mail.subject}"\n${mail.text ?? mail.html}`)
      return true
    }
    if (!key || !from) {
      console.error('[email] EMAIL_API_KEY or EMAIL_FROM missing; skipped:', mail.subject)
      return false
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text }),
    })
    if (!res.ok) {
      console.error('[email] send failed', res.status, await res.text())
      return false
    }
    return true
  } catch (err) {
    console.error('[email] send error', err)
    return false
  }
}

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
