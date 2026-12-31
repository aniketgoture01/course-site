// Shared facts about Chirveda Tech. Course-specific title, price and lessons
// come from the database. Leave audience and instructor empty until the real
// words exist; the sales page hides those sections while they are empty.

/** Shown to students. The limit itself is enforced by register_device in the database. */
export const MAX_DEVICES = 5

export const site = {
  name: 'Chirveda Tech',
  headline: 'Recorded courses from Chirveda Tech',
  subheadline: 'Each course is sold and taught separately. Watch the lessons on this site.',
  audienceFor: [] as string[],
  audienceNotFor: [] as string[],
  instructor: {
    name: '',
    bio: '',
    photo: '' as string, // e.g. '/instructor.jpg' placed in /public
  },
  included: [
    'Lifetime access after you buy',
    'Watch on a phone, tablet, or computer',
    `An account works on up to ${MAX_DEVICES} devices`,
    'A GST invoice after payment',
  ],
  // Real testimonials only, with permission. The section stays hidden while this is empty.
  testimonials: [] as { quote: string; name: string }[],
  faq: [
    { q: 'Which devices can I use?', a: `Phones, tablets and computers. Each account works on up to ${MAX_DEVICES} devices.` },
    { q: 'Do I get a GST invoice?', a: 'Yes. A tax invoice is available in your account right after payment.' },
    { q: 'Can I download the videos?', a: 'No. Videos are protected and stream only on this site.' },
    { q: 'What is the refund policy?', a: 'Read the refund rules before you pay.', href: '/refund', hrefLabel: 'Refund policy' },
  ],
}

export const siteUrl = () => process.env.SITE_URL || 'http://localhost:3000'
