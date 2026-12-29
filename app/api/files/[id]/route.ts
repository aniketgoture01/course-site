import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { getEnrollment } from '@/lib/student'

// Streams a private PDF after checking login and enrollment. The storage path is never exposed.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getUser()
  if (!user) return new Response('login required', { status: 401 })
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('not found', { status: 404 })

  const { data: file } = await db.from('course_files')
    .select('title, storage_path, course_id').eq('id', id).maybeSingle()
  if (!file) return new Response('not found', { status: 404 })
  if (!(await getEnrollment(user.id, file.course_id))) return new Response('not enrolled', { status: 403 })

  const { data, error } = await db.storage.from('course-files').download(file.storage_path)
  if (error || !data) return new Response('unavailable', { status: 502 })

  const safeName = file.title.replace(/[^\w .-]/g, '_')
  return new Response(data.stream(), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${safeName}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
