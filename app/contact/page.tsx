import type { Metadata } from 'next'
import PolicyPage from '@/components/PolicyPage'

export const metadata: Metadata = { title: 'Contact' }

export default function Contact() {
  const email = process.env.SUPPORT_EMAIL
  const wa = process.env.WHATSAPP_NUMBER
  return (
    <PolicyPage title="Contact us">
      {email && <p>Email: <a className="underline" href={`mailto:${email}`}>{email}</a></p>}
      {wa && <p>WhatsApp: <a className="underline" href={`https://wa.me/${wa.replace(/\D/g, '')}`}>+{wa.replace(/\D/g, '')}</a></p>}
      <p>Add your registered business name and address here. Razorpay checks for them.</p>
    </PolicyPage>
  )
}
