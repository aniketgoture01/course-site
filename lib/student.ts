import 'server-only'
import { db } from '@/lib/db'
import { decideAccess } from '@/lib/access'

/** Active, unexpired enrollment for this user and course, or null. */
export async function getEnrollment(userId: string, courseId: string) {
  const { data } = await db.from('enrollments').select('status, expires_at')
    .eq('user_id', userId).eq('course_id', courseId).maybeSingle()
  return decideAccess({ isPreview: false, loggedIn: true, enrollment: data }).ok ? data : null
}

/** True when the course is theirs for good. Temporary access, even while it is active, can still be upgraded. */
export async function ownsForLife(userId: string, courseId: string): Promise<boolean> {
  const enrollment = await getEnrollment(userId, courseId)
  return !!enrollment && !enrollment.expires_at
}

/** lesson_id -> progress row, for one user. Always filtered by user_id. */
export async function getProgress(userId: string, lessonIds: string[]) {
  if (lessonIds.length === 0) return new Map<string, { position_seconds: number; completed: boolean; updated_at: string }>()
  const { data } = await db.from('progress')
    .select('lesson_id, position_seconds, completed, updated_at')
    .eq('user_id', userId).in('lesson_id', lessonIds)
  return new Map<string, any>((data ?? []).map((p: any) => [p.lesson_id, p]))
}
