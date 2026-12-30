import type { Metadata } from 'next'
import PolicyPage from '@/components/PolicyPage'

export const metadata: Metadata = { title: 'Privacy policy' }

export default function Privacy() {
  return (
    <PolicyPage title="Privacy policy">
      <p>We collect your email address, name, phone number, state, village, pincode and optional GSTIN to create your account, issue tax invoices and show a watermark on your videos.</p>
      <h2 className="text-xl font-semibold">Who processes your data</h2>
      <p>Supabase (database and login), Razorpay (payments), VdoCipher (video), and our email provider. We do not store card details.</p>
      <h2 className="text-xl font-semibold">Analytics and marketing</h2>
      <p>We use Google Analytics and Meta Pixel to measure advertising. We email you offers only if you agreed when you signed up.</p>
      <h2 className="text-xl font-semibold">Your rights</h2>
      <p>Write to us to see, correct or delete your data. State your contact and retention periods here.</p>
    </PolicyPage>
  )
}
