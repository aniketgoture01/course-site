import type { Metadata } from 'next'
import PolicyPage from '@/components/PolicyPage'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'About' }

export default function About() {
  return (
    <PolicyPage title={`About ${site.name}`}>
      <p>{site.instructor.bio}</p>
    </PolicyPage>
  )
}
