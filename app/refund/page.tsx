import type { Metadata } from 'next'
import PolicyPage from '@/components/PolicyPage'

export const metadata: Metadata = { title: 'Refund policy' }

export default function Refund() {
  return (
    <PolicyPage title="Refund policy">
      <p>State your refund rule here, for example: a full refund within 7 days of purchase if you have watched less than 20% of the course.</p>
      <h2 className="text-xl font-semibold">How to ask</h2>
      <p>Write to our support email with the email address you used to buy.</p>
      <h2 className="text-xl font-semibold">What happens next</h2>
      <p>Refunds go back to the original payment method. When a refund is processed your access to the course is removed.</p>
    </PolicyPage>
  )
}
