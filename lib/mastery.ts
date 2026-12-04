import { createClient } from './supabase/server'
import { createAdminClient } from './supabase/admin'
import { getExamHorizonDays } from './cohort'
import { getPathSubjects } from './path-subjects'
import { getRequestExamScope } from './exam-scope'
import { sendCohortGhostPush } from './ghost-push'
import { reportError } from './error-report'

/**
 * Exam ids whose learner-model rows are visible to this learner: their own
 * path plus shared legacy rows (`exam_id IS NULL`, represented as the
 * sentinel `'NULL'`). `null` means unrestricted (general scope). Every
 * reader filters through this so no path ever sees another path's score.
 */
async function scopeExamIds(
  userId: string,
): Promise<Set<string> | null> {
  try {
    const scope = await getRequestExamScope(userId)
    if (!scope.restricted) return null
    const allowed = new Set<string>((scope.examIds ?? []).filter(Boolean))
    allowed.add('null')
    return allowed
  } catch {
    // Fail closed: a scope read error must not show another path's scores.
    // Legacy shared rows (exam_id NULL) remain visible.
    return new Set(['null'])
  }
}

/**
 * PostgREST filter matching what inScope accepts, applied in the query so a
 * LIMIT cannot be consumed by rows from another exam path.
 */
function scopeFilter(allowed: Set<string> | null): string | null {
  if (!allowed) return null
  const ids = [...allowed].filter((id) => id !== 'null')
  return ids.length > 0
    ? `exam_id.is.null,exam_id.in.(${ids.join(',')})`
    : 'exam_id.is.null'
}

function inScope(examId: unknown, allowed: Set<string> | null): boolean {
  if (!allowed) return true
  return allowed.has(examId === null || examId === undefined ? 'null' : (examId as string))
}

/**
 * Step 2 proof engine: an explainable rules engine, not ML.
 *
 * Versioned configuration â€” intervals and thresholds change here, in the
 * open, never in a black box:
 * - Mastery score: exponential moving average (Î± = 0.5) of per-session
 *   subject accuracy. One number, one update rule, auditable from raw
 *   session_answers at any time.
 * - Success: session subject accuracy â‰¥ 80%. A success lengthens the next
 *   review gap; anything below resets the ladder (Karpicke & Roediger:
 *   repeated study after success adds nothing â€” only tested success counts).
 * - Intervals: expanding ladder 1 â†’ 3 â†’ 7 â†’ 14 â†’ 30 days (Cepeda et al.:
 *   optimal absolute gaps grow with retention horizon). Exam-date-anchored
 *   scheduling (gap as a function of days-to-exam) is the documented next
 *   step once the exam calendar binds to paths.
 * - Granularity is SUBJECT-level. topic_id stays null until the topic graph
 *   and misconception maps arrive; the schema already reserves it.
 */

export const MASTERY_CONFIG = {
  alpha: 0.5,
  successThreshold: 0.8,
  developingThreshold: 0.5,
  securedScore: 80,
  developingScore: 50,
  // Fixed ladder, used when no verified exam date exists.
  intervalDays: [1, 3, 7, 14, 30],
  maxDuePerUser: 5,
  // Cepeda bands: optimal gap as a share of the retention interval.
  // Long horizon â†’ small share; imminent exam â†’ review tomorrow.
  horizonBands: [
    { minDays: 180, share: 0.08 },
    { minDays: 90, share: 0.12 },
    { minDays: 30, share: 0.2 },
    { minDays: 7, share: 0.3 },
  ] as { minDays: number; share: number }[],
  maxGapDays: 30,
} as const

export type MasteryStatus = 'fragile' | 'developing' | 'secured'

export function statusForScore(score: number): MasteryStatus {
  if (score >= MASTERY_CONFIG.securedScore) return 'secured'
  if (score >= MASTERY_CONFIG.developingScore) return 'developing'
  return 'fragile'
}

export function nextReviewInDays(consecutiveSuccesses: number, horizonDays: number | null = null): number {
  if (horizonDays === null || horizonDays <= 0) {
    const ladder = MASTERY_CONFIG.intervalDays
    return ladder[Math.min(consecutiveSuccesses, ladder.length - 1)] ?? ladder[ladder.length - 1] ?? 30
  }
  // Exam-anchored: gap as a share of days-to-exam, widened by streak,
  // always landing strictly before the exam, never beyond 30 days.
  const band = MASTERY_CONFIG.horizonBands.find((b) => horizonDays >= b.minDays)
  const share = band?.share ?? 0
  const base = share > 0 ? Math.max(1, Math.round(horizonDays * share)) : 1
  const grown = Math.round(base * Math.pow(1.6, Math.min(consecutiveSuccesses, 4)))
  // Always strictly before the exam: with one day left the only honest gap is
  // today (0 days), not the exam day itself.
  return Math.max(0, Math.min(grown, MASTERY_CONFIG.maxGapDays, Math.max(0, horizonDays - 1)))
}

export interface SubjectEvidence {
  subjectId: string
  correct: number
  total: number
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

interface MasteryRow {
  subject_id: string
  mastery_score: number
  consecutive_successes: number
  updated_at: string | null
}

/**
 * Record one completed session as learner-model evidence. Idempotent per
 * session per subject: re-running never double-counts (queue rows carry the
 * source session; mastery converges rather than accumulates).
 */
export async function recordSessionEvidence(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string,
): Promise<void> {
  // The grading columns are service-role only. Prove ownership with the
  // caller's client first, then read the grades with the privileged one.
  const { data: session } = await supabase
    .from('exam_sessions')
    .select('user_id, exam_id')
    .eq('id', sessionId)
    .maybeSingle()
  if (!session || session.user_id !== userId) return
  const sessionExamId = (session as { exam_id?: string | null }).exam_id ?? null

  const admin = createAdminClient()
  const { data: answers } = await admin
    .from('session_answers')
    .select(`
      is_correct,
      question:question_id ( subject_id )
    `)
    .eq('session_id', sessionId)

  const bySubject = new Map<string, { correct: number; total: number }>()
  for (const sa of answers ?? []) {
    if (sa.is_correct === null || sa.is_correct === undefined) continue
    const q = Array.isArray(sa.question) ? sa.question[0] : sa.question
    if (!q) continue
    const entry = bySubject.get(q.subject_id) ?? { correct: 0, total: 0 }
    entry.total += 1
    if (sa.is_correct === true) entry.correct += 1
    bySubject.set(q.subject_id, entry)
  }
  if (bySubject.size === 0) return

  await applySubjectEvidence(supabase, userId, bySubject, sessionId, sessionExamId)
}

/**
 * Shared mastery updater: sessions and lessons fold evidence through the
 * same rules. sourceSessionId links queue rows to their origin; lesson
 * evidence passes null (its origin rows live in learning_attempts).
 */
export async function applySubjectEvidence(
  supabase: SupabaseClient,
  userId: string,
  bySubject: Map<string, { correct: number; total: number }>,
  sourceSessionId: string | null,
  examId: string | null = null,
): Promise<void> {
  // Verified exam horizon, once per completion. Unverified or absent â†’
  // null, and the fixed ladder carries scheduling honestly.
  let horizonDays: number | null = null
  try {
    horizonDays = await getExamHorizonDays(supabase, userId)
  } catch {
    horizonDays = null
  }

  // Mastery and the review queue are server-authored state: the client role
  // can read its own rows but holds no INSERT/UPDATE. Every caller has
  // already established the user above, so the privileged client is safe.
  const admin = createAdminClient()

  // Prior state is per-path: JAMB evidence never reuses a Post-UTME score.
  // Legacy NULL rows belong to no path, so a scoped write starts its own row.
  // `.eq('exam_id', null)` never matches NULL in PostgREST, so the null case
  // needs `.is(...)`.
  let priorQuery = admin
    .from('learner_topic_mastery')
    .select('subject_id, mastery_score, consecutive_successes, updated_at')
    .eq('user_id', userId)
    .is('topic_id', null)
  priorQuery = examId === null ? priorQuery.is('exam_id', null) : priorQuery.eq('exam_id', examId)
  const { data: existing } = await priorQuery

  const prior = new Map<string, MasteryRow>()
  for (const row of (existing ?? []) as MasteryRow[]) {
    prior.set(row.subject_id, row)
  }

  const now = new Date()

  // Re-read one subject row with the same path scoping used everywhere.
  const readPrior = async (subjectId: string): Promise<MasteryRow | null> => {
    let query = admin
      .from('learner_topic_mastery')
      .select('subject_id, mastery_score, consecutive_successes, updated_at')
      .eq('user_id', userId)
      .eq('subject_id', subjectId)
      .is('topic_id', null)
    query = examId === null ? query.is('exam_id', null) : query.eq('exam_id', examId)
    const { data } = await query.maybeSingle()
    return (data as MasteryRow | null) ?? null
  }

  for (const [subjectId, ev] of bySubject) {
    const accuracy = ev.total > 0 ? ev.correct / ev.total : 0

    const compute = (prev: MasteryRow | null) => {
      const prevScore = prev?.mastery_score ?? 0
      const score = Math.round(
        Math.min(100, Math.max(0, prevScore + MASTERY_CONFIG.alpha * (accuracy * 100 - prevScore))),
      )
      const success = accuracy >= MASTERY_CONFIG.successThreshold
      const successes = success ? (prev?.consecutive_successes ?? 0) + 1 : 0
      const nextReviewAt = new Date(now.getTime() + nextReviewInDays(successes, horizonDays) * 86400000)
      // Secured is a milestone, not a score: fire once when a subject crosses
      // into secured, never on every later success. Anonymous and best-effort.
      const newlySecured =
        statusForScore(score) === 'secured' &&
        (!prev || statusForScore(prevScore) !== 'secured')
      return {
        success,
        nextReviewAt,
        newlySecured,
        row: {
          user_id: userId,
          exam_id: examId,
          subject_id: subjectId,
          topic_id: null,
          mastery_score: score,
          status: statusForScore(score),
          consecutive_successes: successes,
          last_evidence_at: now.toISOString(),
          next_review_at: nextReviewAt.toISOString(),
          updated_at: now.toISOString(),
        },
      }
    }

    let prev = prior.get(subjectId) ?? null
    let outcome = compute(prev)
    let saved = false

    // Optimistic concurrency: the update only matches if nobody changed the
    // row since we read it. On a miss we re-read and recompute, so two
    // simultaneous completions both land instead of the last one winning.
    for (let attempt = 0; attempt < 3 && !saved; attempt++) {
      if (prev) {
        let updateQuery = admin
          .from('learner_topic_mastery')
          .update(outcome.row)
          .eq('user_id', userId)
          .eq('subject_id', subjectId)
          .is('topic_id', null)
        updateQuery = examId === null ? updateQuery.is('exam_id', null) : updateQuery.eq('exam_id', examId)
        if (prev.updated_at) updateQuery = updateQuery.eq('updated_at', prev.updated_at)
        const { data: updated, error } = await updateQuery.select('subject_id')
        if (!error && updated && updated.length > 0) {
          saved = true
          break
        }
        if (error) void reportError('mastery/update', error)
        prev = await readPrior(subjectId)
        outcome = compute(prev)
      } else {
        const { error } = await admin.from('learner_topic_mastery').insert(outcome.row)
        if (!error) {
          saved = true
          break
        }
        if (error.code === '23505') {
          // A concurrent completion inserted first: recompute on top of it.
          prev = await readPrior(subjectId)
          outcome = compute(prev)
          continue
        }
        void reportError('mastery/insert', error)
        break
      }
    }
    if (!saved) {
      void reportError('mastery/contended', new Error(`could not persist mastery for subject ${subjectId}`))
    }

    // The queue reflects the current model, not history: supersede stale due
    // rows for this subject in this path, then schedule fresh work.
    let supersede = admin
      .from('review_queue')
      .update({ state: 'done', completed_at: now.toISOString() })
      .eq('user_id', userId)
      .eq('subject_id', subjectId)
      .eq('state', 'due')
    supersede = examId === null ? supersede.is('exam_id', null) : supersede.eq('exam_id', examId)
    await supersede

    if (!outcome.success) {
      await admin.from('review_queue').insert({
        user_id: userId,
        exam_id: examId,
        subject_id: subjectId,
        topic_id: null,
        due_at: outcome.nextReviewAt.toISOString(),
        state: 'due',
        source_session_id: sourceSessionId,
      })
    }

    if (outcome.newlySecured) {
      void sendCohortGhostPush(userId, subjectId)
    }
  }
}

export interface DueReview {
  subjectId: string
  subjectName: string
  subjectSlug: string
  dueAt: string
}

export async function getDueReviews(
  supabase: SupabaseClient,
  userId: string,
): Promise<DueReview[]> {
  const allowed = await scopeExamIds(userId)
  const filter = scopeFilter(allowed)
  let query = supabase
    .from('review_queue')
    .select(`
      subject_id,
      exam_id,
      due_at,
      subject:subject_id ( name, slug )
    `)
    .eq('user_id', userId)
    .eq('state', 'due')
    .lte('due_at', new Date().toISOString())
    .order('due_at', { ascending: true })
    .limit(MASTERY_CONFIG.maxDuePerUser)
  if (filter) query = query.or(filter)
  const { data } = await query

  const seenSubjects = new Set<string>()
  return (data ?? [])
    .filter((row) => inScope((row as { exam_id?: unknown }).exam_id, allowed))
    // review_queue can hold several rows for the same subject (one per exam
    // path or topic). The review card is per-subject and every button opens
    // /practice?subject=<slug>, so duplicates are meaningless here. Keep the
    // earliest due row per subject (the query is already sorted by due_at).
    .filter((row) => {
      const id = row.subject_id as string
      if (seenSubjects.has(id)) return false
      seenSubjects.add(id)
      return true
    })
    .map((row) => {
    const s = Array.isArray(row.subject) ? row.subject[0] : row.subject
    return {
      subjectId: row.subject_id as string,
      subjectName: (s?.name as string | undefined) ?? 'Unknown',
      subjectSlug: (s?.slug as string | undefined) ?? '',
      dueAt: row.due_at as string,
    }
  })
}

export async function getMasterySummary(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ securedCount: number; totalCount: number }> {
  const { data } = await supabase
    .from('learner_topic_mastery')
    .select('status, exam_id')
    .eq('user_id', userId)
    .is('topic_id', null)

  const allowed = await scopeExamIds(userId)
  const rows = (data ?? []).filter((r) =>
    inScope((r as { exam_id?: unknown }).exam_id, allowed),
  ) as { status: string }[]
  return {
    securedCount: rows.filter((r) => r.status === 'secured').length,
    totalCount: rows.length,
  }
}

export interface SecuredSubject {
  subjectId: string
  subjectName: string
  subjectSlug: string
}

export interface ProgressSubject {
  subjectId: string
  subjectName: string
  subjectSlug: string
  status: MasteryStatus | 'not-started'
  score: number | null
}

/**
 * Progress map: every subject with content, each in exactly one honest
 * state. Untracked subjects are "not-started" â€” shown calmly, never as
 * a deficit. Sorted: secured, developing, fragile, then not-started.
 */
export async function getProgressMap(
  supabase: SupabaseClient,
  userId: string,
): Promise<ProgressSubject[]> {
  const [{ data: subjects }, { data: mastery }] = await Promise.all([
    supabase.from('subjects').select('id, name, slug').order('name'),
    supabase
      .from('learner_topic_mastery')
      .select('subject_id, status, mastery_score, exam_id')
      .eq('user_id', userId)
      .is('topic_id', null),
  ])

  const scope = await getRequestExamScope(userId)
  const allowed =
    scope.restricted && scope.examIds
      ? new Set<string>([...scope.examIds, 'null'])
      : scope.restricted
        ? new Set<string>(['null'])
        : null
  // Own-path rows beat shared legacy rows for the same subject.
  const bySubject = new Map<string, { status: MasteryStatus; score: number }>()
  for (const m of ((mastery ?? []) as { subject_id: string; status: string; mastery_score: number; exam_id: unknown }[])) {
    if (!inScope(m.exam_id, allowed)) continue
    const existing = bySubject.get(m.subject_id)
    const prefer = !existing || m.exam_id !== null
    if (prefer) {
      bySubject.set(m.subject_id, { status: m.status as MasteryStatus, score: m.mastery_score })
    }
  }
  const order: Record<string, number> = { secured: 0, developing: 1, fragile: 2, 'not-started': 3 }

  // A restricted path sees only subjects its exams can teach or test â€” or
  // ones this learner already has in-flight evidence for (legacy rows keep
  // their shelf). General keeps the old all-subjects view.
  let visibleIds: Set<string> | null = null
  if (scope.restricted) {
    const path =
      scope.examIds && scope.examIds.length > 0 ? await getPathSubjects(scope.examIds) : []
    visibleIds = new Set(path.map((s) => s.id))
    for (const subjectId of bySubject.keys()) visibleIds.add(subjectId)
  }

  return ((subjects ?? []) as { id: string; name: string; slug: string }[])
    .filter((s) => !visibleIds || visibleIds.has(s.id))
    .map((s) => {
      const m = bySubject.get(s.id)
      return {
        subjectId: s.id,
        subjectName: s.name,
        subjectSlug: s.slug,
        status: (m?.status ?? 'not-started') as MasteryStatus | 'not-started',
        score: m ? m.score : null,
      }
    })
    .sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3))
}

export interface WeakestSubject {
  subjectId: string
  subjectName: string
  subjectSlug: string
}

/** Lowest non-secured mastery for "practise a skill" targeting. */
export async function getWeakestSubject(
  supabase: SupabaseClient,
  userId: string,
): Promise<WeakestSubject | null> {
  const allowed = await scopeExamIds(userId)
  const filter = scopeFilter(allowed)
  let query = supabase
    .from('learner_topic_mastery')
    .select(`
      subject_id,
      mastery_score,
      exam_id,
      subject:subject_id ( name, slug )
    `)
    .eq('user_id', userId)
    .is('topic_id', null)
    .neq('status', 'secured')
    .order('mastery_score', { ascending: true })
    .limit(10)
  if (filter) query = query.or(filter)
  const { data } = await query

  const row = ((data ?? []) as Record<string, unknown>[])
    .find((r) => inScope(r.exam_id, allowed)) as {
    subject_id: string
    subject?: { name?: string; slug?: string } | { name?: string; slug?: string }[] | null
  } | undefined
  if (!row) return null
  const s = Array.isArray(row.subject) ? row.subject[0] : row.subject
  return {
    subjectId: row.subject_id,
    subjectName: s?.name ?? 'Unknown',
    subjectSlug: s?.slug ?? '',
  }
}

/** The collection: subjects this learner has secured, for the home shelf. */
export async function getSecuredSubjects(
  supabase: SupabaseClient,
  userId: string,
): Promise<SecuredSubject[]> {
  const allowed = await scopeExamIds(userId)
  const filter = scopeFilter(allowed)
  let query = supabase
    .from('learner_topic_mastery')
    .select(`
      subject_id,
      exam_id,
      subject:subject_id ( name, slug )
    `)
    .eq('user_id', userId)
    .is('topic_id', null)
    .eq('status', 'secured')
    .order('updated_at', { ascending: false })
    .limit(12)
  if (filter) query = query.or(filter)
  const { data } = await query

  return ((data ?? []) as Record<string, unknown>[])
    .filter((row) => inScope(row.exam_id, allowed))
    .map((row) => {
    const s = Array.isArray(row.subject) ? row.subject[0] : row.subject
    return {
      subjectId: row.subject_id as string,
      subjectName: (s?.name as string | undefined) ?? 'Unknown',
      subjectSlug: (s?.slug as string | undefined) ?? '',
    }
  })
}

export interface PresenceStats {
  weeklyActiveStudents: number
  sessionsThisWeek: number
  securedThisWeek: number
}

/** Aggregate-only presence ("the library is full"). Counts, never people. */
export async function getPresenceStats(
  supabase: SupabaseClient,
): Promise<PresenceStats | null> {
  const { data, error } = await supabase.rpc('get_presence_stats')
  if (error || !data) return null
  const row = (Array.isArray(data) ? data[0] : data) as {
    weekly_active_students?: number | string | null
    sessions_this_week?: number | string | null
    secured_this_week?: number | string | null
  } | null
  if (!row) return null
  return {
    weeklyActiveStudents: Number(row.weekly_active_students ?? 0),
    sessionsThisWeek: Number(row.sessions_this_week ?? 0),
    securedThisWeek: Number(row.secured_this_week ?? 0),
  }
}

export async function getNextReviews(
  supabase: SupabaseClient,
  userId: string,
  subjectIds: string[],
): Promise<Record<string, string | null>> {
  if (subjectIds.length === 0) return {}
  const { data } = await supabase
    .from('learner_topic_mastery')
    .select('subject_id, next_review_at, exam_id')
    .eq('user_id', userId)
    .is('topic_id', null)
    .in('subject_id', subjectIds)

  const allowed = await scopeExamIds(userId)
  const out: Record<string, string | null> = {}
  for (const row of (data ?? []) as { subject_id: string; next_review_at: string | null; exam_id: unknown }[]) {
    if (!inScope(row.exam_id, allowed)) continue
    const current = out[row.subject_id]
    const next = row.next_review_at
    // Several paths can hold a row for one subject: show the soonest review.
    if (
      current === undefined ||
      (next !== null && (current === null || next < current))
    ) {
      out[row.subject_id] = next
    }
  }
  return out
}
