import type { Metadata } from 'next'
import { seller } from '@/lib/seller'

export const metadata: Metadata = { title: 'Contact' }

export default function Contact() {
  const email = process.env.SUPPORT_EMAIL
  const wa = process.env.WHATSAPP_NUMBER
  const business = seller()
  const place = [business.address, business.state].filter(Boolean).join(', ')
  return (
    <article className="mx-auto max-w-2xl space-y-4 px-4 py-12 leading-relaxed">
      <h1 className="page-title">Contact us</h1>
      <p className="font-semibold text-slate-900">{business.name}</p>
      {place && <p>{place}</p>}
      {business.gstin && <p>GSTIN {business.gstin}</p>}
      {email && <p>Email: <a className="underline" href={`mailto:${email}`}>{email}</a></p>}
      {wa && <p>WhatsApp: <a className="underline" href={`https://wa.me/${wa.replace(/\D/g, '')}`}>+{wa.replace(/\D/g, '')}</a></p>}
    </article>
  )
}
