import type { Metadata } from 'next'
import PolicyPage from '@/components/PolicyPage'
import { MAX_DEVICES } from '@/lib/site'

export const metadata: Metadata = { title: 'Terms of use' }

export default function Terms() {
  return (
    <PolicyPage title="Terms of use">
      <p>By buying this course you get a personal, non-transferable licence to watch it on up to {MAX_DEVICES} devices.</p>
      <h2 className="text-xl font-semibold">Sharing and recording</h2>
      <p>You may not share your login, record the screen, copy, download or redistribute any video or file. Every video carries a watermark with your email address and phone number.</p>
      <h2 className="text-xl font-semibold">What happens if you break these terms</h2>
      <p>We may suspend or close the account without a refund. State your exact process here.</p>
      <h2 className="text-xl font-semibold">Access period</h2>
      <p>When you buy a course, you get lifetime access to it. There is no expiry date and nothing to renew. Access ends if your order is fully refunded or your account is closed for breaking these terms.</p>
      <p>If we give you temporary access without a purchase, it ends on the date we set. You can buy the course after that to get lifetime access.</p>
      <h2 className="text-xl font-semibold">Governing law</h2>
      <p>These terms are governed by the laws of India. State the courts that have jurisdiction.</p>
    </PolicyPage>
  )
}
