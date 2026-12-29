// Editable marketing copy for the sales page. Every value here is a placeholder:
// replace it with your own content before launch.

export const site = {
  name: 'Your Course Brand',
  headline: 'Learn [the skill] and [the result], at your own pace',
  subheadline: 'About 15 recorded video lessons with downloadable PDFs and lifetime access.',
  audienceFor: [
    'Describe the first kind of person who gets the most from this course',
    'Describe the second kind of person',
    'Describe the third kind of person',
  ],
  audienceNotFor: [
    'Describe who should not buy',
    'Describe a second kind of person who should not buy',
  ],
  instructor: {
    name: 'Instructor name',
    bio: 'Write two or three sentences about your experience and the clients you have worked with.',
    photo: '' as string, // e.g. '/instructor.jpg' placed in /public
  },
  included: ['About 15 video lessons', 'Course PDFs', 'Access period: set this to match your decision'],
  // Real testimonials only, with permission. The section stays hidden while this is empty.
  testimonials: [] as { quote: string; name: string }[],
  faq: [
    { q: 'Which devices can I use?', a: 'Phones, tablets and computers. Each account works on up to two devices.' },
    { q: 'How long do I have access?', a: 'State your access period here.' },
    { q: 'What is the refund policy?', a: 'State your refund rule here and link to the Refund page.' },
    { q: 'Do I get a GST invoice?', a: 'Yes. A tax invoice is available in your account right after payment.' },
    { q: 'Can I download the videos?', a: 'No. Videos are DRM-protected and stream only on this site.' },
  ],
}

export const siteUrl = () => process.env.SITE_URL || 'http://localhost:3000'
