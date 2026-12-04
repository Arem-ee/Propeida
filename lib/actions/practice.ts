'use server'

import { revalidatePath } from 'next/cache'
import { createClient, getAuthUser } from '@/lib/supabase/server'
import { getLocalAuthUserId } from '@/lib/auth/local-verify'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  getMockDefaults,
  fetchQuestionsForSession,
  fetchFreePoolQuestions,
  fetchLockedPoolQuestions,
  fetchWarmupQuestions,
  isLockedPoolExam,
  createExamSession,
  getSessionById,
  getSessionQuestionsWithStatus,
  isSessionExpired,
  findPrerequisiteRepair,
  countCodeRepeats,
  FREE_PRACTICE_BANK_LIMIT,
} from '@/lib/practice'
import { hasExamAccess, getFreeMockAttempts, getProStatus } from '@/lib/entitlements'
import { getExamScope } from '@/lib/exam-scope'
import { getNotesBySubject, isValidSubject, getNoteById } from '@/lib/notes'
import { recordSessionEvidence, getNextReviews } from '@/lib/mastery'
import { fetchCurrentStreak } from '@/lib/streak'
import { parseExplanation } from '@/lib/lessons'

import { reportError } from '@/lib/error-report'
function practiceParseExplanation(explanation: string | null) {
  if (!explanation) return { explanationText: '', steps: undefined as ReturnType<typeof parseExplanation>['steps'] | undefined, walkthrough: undefined as ReturnType<typeof parseExplanation>['walkthrough'] | undefined }
  const parsed = parseExplanation(explanation)
  return { explanationText: parsed.explanationText, steps: parsed.steps, walkthrough: parsed.walkthrough }
}

interface CreateSessionParams {
  examId: string
  examSlug: string
  subjectIds: string[]
  questionCount: number
  difficulty: string | null
  mode: 'practice' | 'mock'
  /** Optional topic routing — when provided, route practice to those topics
   *  only. Mock mode ignores this; mock selection stays blueprint-weighted. */
  topicIds?: string[]
  /** Event identity for mock selection. When set, every participant in the
   *  event sees the same questions (seed = event id), and the session row
   *  links back to the event for leaderboard purposes. */
  mockEventId?: string
  /** Per-event paper length override. Null/undefined = exam default. */
  questionCountOverride?: number
}

interface SessionQuestion {
  id: string
  subjectId: string
  questionText: string
  options: { key: string; text: string }[]
}

/**
 * Shared struggle: what share of all recorded picks for this question chose
 * the same wrong option. Aggregate counts only (never who) via the
 * service-role client, since row RLS restricts learners to their own rows.
 * Returns null below the minimum sample — small cohorts show nothing
 * rather than noise.
 */
async function sharedStrugglePct(
  questionId: string,
  optionKey: string,
): Promise<number | null> {
  const MIN_SAMPLE = 20
  const admin = createAdminClient()
  const [{ count: total }, { count: same }] = await Promise.all([
    admin.from('session_answers').select('id', { count: 'exact', head: true }).eq('question_id', questionId),
    admin.from('session_answers').select('id', { count: 'exact', head: true }).eq('question_id', questionId).eq('selected_answer', optionKey),
  ])
  if (!total || total < MIN_SAMPLE || !same) return null
  return Math.round((same / total) * 100)
}

/**
 * Free mocks count only mocks that actually ran. A session row is written
 * before its question set, so a failed or abandoned start can leave one with
 * no session_answers, and that orphan must not consume the learner's free
 * attempt.
 */
async function countUsedFreeMocks(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  examId: string,
): Promise<number> {
  const { data } = await supabase
    .from('exam_sessions')
    .select('id, session_answers(id)')
    .eq('user_id', userId)
    .eq('exam_id', examId)
    .eq('mode', 'mock')
    .limit(100)

  return (data ?? []).filter((row) => {
    const answers = (row as { session_answers?: { id?: string }[] | null }).session_answers
    return Array.isArray(answers) && answers.length > 0
  }).length
}

async function fetchWeightedQuestions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  examId: string,
  examSlug: string,
  subjectIds: string[],
  totalCount: number,
  seed: string,
  topicIds: string[] = [],
): Promise<SessionQuestion[]> {
  const { data: weighting } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'subject_weighting')
    .single()

  // subject_weighting is keyed by exam slug, then subject slug.
  const rawWeighting = weighting?.value as
    | Record<string, Record<string, number>>
    | undefined
  const examWeighting = rawWeighting?.[examSlug] ?? null

  if (!examWeighting) {
    return fetchQuestionsForSession({ examId, subjectIds, questionCount: totalCount, difficulty: null, mode: 'mock' }, seed)
  }

  const { data: subjects } = await supabase
    .from('subjects')
    .select('id, slug')
    .in('id', subjectIds)

  const slugMap: Record<string, string> = {}
  for (const s of subjects ?? []) {
    slugMap[s.id] = s.slug
  }

  const allQuestions: SessionQuestion[] = []
  let remainingCount = totalCount

  for (let i = 0; i < subjectIds.length; i++) {
    const subjectId = subjectIds[i]!
    const slug = slugMap[subjectId]
    const weight = slug
      ? (examWeighting[slug] ?? Math.floor(totalCount / subjectIds.length))
      : Math.floor(totalCount / subjectIds.length)
    const count = i < subjectIds.length - 1 ? weight : remainingCount

    if (count <= 0) continue

    const { data: questions } = await supabase.rpc('get_session_questions', {
      p_exam_id: examId,
      p_subject_ids: [subjectId],
      p_difficulty: null,
      p_limit: count,
      p_seed: seed,
      p_topic_ids: topicIds.length ? topicIds : [],
    })

    if (questions) {
      allQuestions.push(...(questions as SessionQuestion[]))
      remainingCount -= questions.length
    }
  }

  if (allQuestions.length === 0) {
    throw new Error('No questions fit those choices yet.')
  }

  return allQuestions
}

export async function createSession(params: CreateSessionParams) {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) throw new Error('Please sign in again.')

  // Path enforcement: a restricted learner (JAMB or Post-UTME) can only open
  // sessions in their own path. The pickers already filter, but the server is
  // the boundary — a stale deep-link must not be able to cross into the other
  // exam's bank.
  const scope = await getExamScope(supabase, user.id)
  if (scope.restricted && !scope.examIds?.includes(params.examId)) {
    throw new Error('This exam is not in your path')
  }

  // Canonical slug from the DB: the client-supplied slug must not decide mock
  // configuration or the JAMB branch — the exam row is the source of truth.
  const { data: examRow } = await supabase
    .from('exams')
    .select('slug')
    .eq('id', params.examId)
    .maybeSingle()
  const examSlug = examRow?.slug ?? params.examSlug

  // An exam with no published questions cannot be served. The pickers hide
  // these, but a stale deep-link or stored id must not create a broken session
  // that counts against the learner.
  const { count: availableQuestions } = await supabase
    .from('questions')
    .select('id', { count: 'exact', head: true })
    .eq('exam_id', params.examId)
    .eq('status', 'published')
  if (!availableQuestions || availableQuestions < 1) {
    throw new Error('This exam has no questions ready yet. Please choose another exam.')
  }

  // A mock event is server-authoritative: the id must name a real event, it
  // must belong to this exam, be inside its window, and the learner must hold
  // Pro for that exam. Never let the client attach an event paper or a
  // leaderboard entry by passing an id.
  let mockEventId: string | null = null
  if (params.mockEventId) {
    if (params.mode !== 'mock') throw new Error('Mock events are exam sessions')
    const { data: event } = await supabase
      .from('mock_events')
      .select('id, exam_id, starts_at, ends_at')
      .eq('id', params.mockEventId)
      .maybeSingle()
    const now = Date.now()
    if (
      !event ||
      event.exam_id !== params.examId ||
      now < new Date(event.starts_at).getTime() ||
      now >= new Date(event.ends_at).getTime()
    ) {
      throw new Error('This mock event is not open')
    }
    if (!(await hasExamAccess(user.id, event.exam_id))) {
      throw new Error('Pro is required to sit this mock event.')
    }
    mockEventId = event.id
  }

  const [examAccess, mockDefaults] = await Promise.all([
    hasExamAccess(user.id, params.examId),
    params.mode === 'mock' ? getMockDefaults(examSlug) : Promise.resolve(null),
  ])

  const hasAccess = examAccess
  const isFreeMock = !hasAccess && params.mode === 'mock'

  // Free mock attempts per exam (config: default 1; unilorin 2). The claim is
  // atomic: two simultaneous starts cannot both observe a free slot. The
  // source of truth stays the real session rows; the claim is a short-lived
  // reservation released once the session exists (or creation fails).
  let freeMockClaimId: string | null = null
  const releaseClaim = async () => {
    if (!freeMockClaimId) return
    const id = freeMockClaimId
    freeMockClaimId = null
    await supabase.rpc('release_free_mock_claim', { p_claim_id: id })
  }
  if (isFreeMock) {
    const attempts = await getFreeMockAttempts(examSlug)
    const { data: claimId, error: claimError } = await supabase.rpc('claim_free_mock', {
      p_user_id: user.id,
      p_exam_id: params.examId,
      p_limit: attempts,
    })
    if (claimError) throw new Error('Could not check your free mock allowance.')
    if (!claimId) {
      throw new Error('You have used your free mock. Pro unlocks unlimited mocks.')
    }
    freeMockClaimId = claimId as string
  }

  let timeLimitSeconds: number | null = null
  // Bound the client-supplied count: an unbounded or null p_limit would
  // return the whole bank and bulk-insert it as a session.
  const requestedCount = Number.isFinite(params.questionCount)
    ? Math.trunc(params.questionCount)
    : 10
  let effectiveCount = Math.min(Math.max(1, requestedCount), 400)

  if (mockDefaults) {
    if (mockDefaults.time_limit_seconds !== null) {
      timeLimitSeconds = mockDefaults.time_limit_seconds
    }
    if (mockDefaults.question_count !== null) {
      effectiveCount = Math.min(Math.max(1, mockDefaults.question_count), 400)
    }
  }
  if (params.questionCountOverride && Number.isFinite(params.questionCountOverride)) {
    effectiveCount = Math.min(Math.max(1, Math.trunc(params.questionCountOverride)), 400)
  }
  // Free JAMB mocks are capped at 300 questions; Pro sits the full paper.
  if (isFreeMock && examSlug === 'jamb') {
    effectiveCount = Math.min(effectiveCount, 300)
  }

  let subjectIds = params.subjectIds

  if (subjectIds.length === 0 && params.mode === 'mock') {
    const { data: examSubjects } = await supabase
      .from('exam_subjects')
      .select('subject_id')
      .eq('exam_id', params.examId)

    subjectIds = (examSubjects ?? []).map((es: { subject_id: string }) => es.subject_id)
  }

  const isFree = !hasAccess

  let session: { id: string; started_at: string }
  let lockedPool = false
  try {
    ;[session, lockedPool] = await Promise.all([
      createExamSession(user.id, params.examId, params.mode, timeLimitSeconds, mockEventId),
      isFree ? isLockedPoolExam(supabase, params.examId) : Promise.resolve(false),
    ] as const)
  } catch (err) {
    // A claim taken for a free mock must not survive a failed session start.
    await releaseClaim()
    throw err instanceof Error ? err : new Error('Could not start this session')
  }
  const questionSeed = mockEventId ? `mock-event:${mockEventId}` : session.id

  let questions: SessionQuestion[]
  // JAMB papers keep their real shape (English 60 and 3 electives at 40)
  // for everyone. The free attempt is counted separately, and the JAMB bank
  // is open to free national practice by design.
  const isJambMock = params.mode === 'mock' && examSlug === 'jamb'

  try {
    if (!isJambMock && (isFreeMock || (isFree && params.mode === 'practice'))) {
      questions = lockedPool
        ? await fetchLockedPoolQuestions(user.id, params.examId, subjectIds, effectiveCount, questionSeed, params.difficulty)
        : await fetchFreePoolQuestions(user.id, params.examId, subjectIds, effectiveCount, questionSeed, params.difficulty, FREE_PRACTICE_BANK_LIMIT)
    } else if (params.mode === 'mock' && examSlug === 'jamb') {
      const roles = mockDefaults?.subject_roles
      if (!roles) {
        questions = await fetchWeightedQuestions(supabase, params.examId, examSlug, subjectIds, effectiveCount, questionSeed)
      } else {
        const { data: englishSubject } = await supabase
          .from('subjects')
          .select('id')
          .eq('slug', 'english')
          .single()

        if (!englishSubject) throw new Error('English is not ready yet')

        const englishId = englishSubject.id
        const electiveIds = subjectIds.filter((id: string) => id !== englishId)
        // Free JAMB mocks are capped at 300 questions in total; Pro sits the
        // full 180-question paper. Split the cap across English and electives.
        const freeCap = isFreeMock ? 300 : null
        const englishCount = freeCap
          ? Math.min(roles.english ?? 60, freeCap)
          : (roles.english ?? 60)
        const remaining = freeCap ? freeCap - englishCount : null
        const electiveCount = remaining !== null
          ? Math.min(roles.elective ?? 40, Math.floor(remaining / Math.max(1, electiveIds.length)))
          : (roles.elective ?? 40)

        const allQuestions: SessionQuestion[] = []

        const { data: englishQs, error: englishError } = await supabase.rpc('get_session_questions', {
          p_exam_id: params.examId,
          p_subject_ids: [englishId],
          p_difficulty: null,
          p_limit: englishCount,
          p_seed: questionSeed,
          p_topic_ids: params.topicIds?.length ? params.topicIds : [],
        })

        if (englishError) throw new Error('Could not load the English questions')
        if (englishQs) allQuestions.push(...(englishQs as SessionQuestion[]))

        for (const electiveId of electiveIds) {
          const { data: electiveQs, error: electiveError } = await supabase.rpc('get_session_questions', {
            p_exam_id: params.examId,
            p_subject_ids: [electiveId],
            p_difficulty: null,
            p_limit: electiveCount,
            p_seed: questionSeed,
            p_topic_ids: params.topicIds?.length ? params.topicIds : [],
          })
          if (electiveError) throw new Error('Could not load one of your elective banks')
          if (electiveQs) allQuestions.push(...(electiveQs as SessionQuestion[]))
        }

        if (allQuestions.length === 0) throw new Error('No questions fit those choices yet')
        questions = allQuestions
      }
    } else {
      questions = subjectIds.length > 1 && params.mode === 'mock'
        ? await fetchWeightedQuestions(supabase, params.examId, examSlug, subjectIds, effectiveCount, questionSeed, params.topicIds ?? [])
        : await fetchQuestionsForSession(
            { ...params, subjectIds, questionCount: effectiveCount },
            questionSeed
          )
    }
  } catch (err) {
    // The session row is written before the question set. If selection fails,
    // remove it so the learner is never left with an empty session that counts
    // against their free mock allowance.
    await createAdminClient().from('exam_sessions').delete().eq('id', session.id)
    await releaseClaim()
    throw err instanceof Error ? err : new Error('Could not start this session')
  }

  // A mock is a full paper. A short bank must not produce a half mock that
  // looks like the real hall, so stop cleanly and say what is missing.
  if (params.mode === 'mock' && questions.length < effectiveCount) {
    // A free JAMB mock is capped at 300 by design; only enforce the full
    // paper length for Pro.
    const required = (isFreeMock && examSlug === 'jamb') ? 0 : effectiveCount
    if (questions.length < required) {
      await createAdminClient().from('exam_sessions').delete().eq('id', session.id)
      await releaseClaim()
      throw new Error(
        `This mock needs ${effectiveCount} questions, and the bank has ${questions.length} ready for those subjects, so pick subjects with more questions or practise them first`,
      )
    }
  }

  // Interleaving (practice mode, multi-subject): round-robin the main set
  // by subject so retrieval mixes topics instead of blocking them
  // (Rohrer & Taylor). Single-subject sets pass through untouched.
  if (params.mode === 'practice') {
    const bySubject = new Map<string, SessionQuestion[]>()
    for (const q of questions) {
      const group = bySubject.get(q.subjectId) ?? []
      group.push(q)
      bySubject.set(q.subjectId, group)
    }
    if (bySubject.size > 1) {
      const groups = [...bySubject.values()]
      const mixed: SessionQuestion[] = []
      for (let i = 0; ; i++) {
        let took = false
        for (const g of groups) {
          const item = g[i]
          if (item) {
            mixed.push(item)
            took = true
          }
        }
        if (!took) break
      }
      questions = mixed
    }
  }

  // Warm-up retrieval (practice mode only — mocks stay pure exam simulation):
  // re-attempt the user's most recent mistakes first. Silent when no history.
  // Warm-up ids travel in the session URL: session_answers rows carry random
  // UUIDs, so DB order cannot preserve warm-up-first positioning.
  let warmupIds: string[] = []
  let finalQuestions = questions
  if (params.mode === 'practice') {
    const warmup = await fetchWarmupQuestions(
      supabase,
      user.id,
      params.examId,
      subjectIds,
      questions.map((q) => q.id),
      3,
    )
    if (warmup.length > 0) {
      warmupIds = warmup.map((q) => q.id)
      finalQuestions = [...warmup, ...questions]
    }
  }

  // Micro-lesson binding (practice mode only): attach one authored note whose
  // subject matches the session's first note-covered subject. Silent when none.
  let lessonNoteId: string | null = null
  if (params.mode === 'practice' && subjectIds.length > 0) {
    const { data: sessionSubjects } = await supabase
      .from('subjects')
      .select('id, slug')
      .in('id', subjectIds)
    for (const s of sessionSubjects ?? []) {
      if (isValidSubject(s.slug)) {
        const firstNote = getNotesBySubject(s.slug)[0]
        if (firstNote) {
          lessonNoteId = firstNote.id
          break
        }
      }
    }
  }

  // Session rows are server-authored: the client role holds neither INSERT
  // nor UPDATE on exam_sessions/session_answers. The question set above was
  // selected here, so the service-role write is safe after the auth and
  // entitlement checks in this action. `position` preserves the served order
  // (warm-up first, then the interleaved set) for review and resume.
  const rows = finalQuestions.map((q, index) => ({
    session_id: session.id,
    question_id: q.id,
    position: index,
  }))
  const admin = createAdminClient()
  const { error: answersError } = await admin.from('session_answers').insert(rows)
  if (answersError) {
    await admin.from('exam_sessions').delete().eq('id', session.id)
    await releaseClaim()
    throw new Error('Could not start this session.')
  }

  // The session row is now the allowance record, so drop the reservation.
  await releaseClaim()

  revalidatePath('/practice')

  return {
    sessionId: session.id,
    questions: finalQuestions.map((q) => ({
      id: q.id,
      subjectId: q.subjectId,
      questionText: q.questionText,
      options: q.options,
    })),
    mode: params.mode,
    timeLimitSeconds,
    startedAt: session.started_at,
    warmupIds,
    lessonNoteId,
  }
}

export async function submitAnswer(
  sessionId: string,
  questionId: string,
  selectedAnswer: string
) {
  const supabase = await createClient()
  // Taps: identify the caller locally (ES256 vs the project JWKS) instead of
  // round-tripping the auth server on every answered question. Ownership is
  // re-enforced inside plpgsql, so this is a fast path, not an authorization
  // boundary. Any failure falls back to the networked verification.
  let userId = await getLocalAuthUserId()
  if (!userId) {
    const user = await getAuthUser(supabase)
    if (!user) throw new Error('Please sign in again.')
    userId = user.id
  }

  const session = await getSessionById(sessionId)
  if (session.user_id !== userId) throw new Error('This session could not be opened.')
  if (session.status !== 'in_progress') throw new Error('This session is already finished.')


  if (session.mode === 'mock' && isSessionExpired(session.started_at, session.time_limit_seconds)) {
    throw new Error('Time has expired for this session')
  }

  if (session.mode === 'practice') {
    // record_session_answer is a pure write: it never returns the grade, so a
    // mock cannot be interrogated option by option. The practice grade comes
    // from the reveal RPC, which is gated to practice mode or a completed
    // session. Await the write first so selected_answer is set when the
    // reveal checks it.
    const recordRes = await supabase.rpc('record_session_answer', {
      p_session_id: sessionId,
      p_question_id: questionId,
      p_selected_answer: selectedAnswer,
    })

    if (recordRes.error) throw new Error('Could not save your answer.')

    const revealRes = await supabase.rpc('get_session_answer_reveal', {
      p_session_id: sessionId,
      p_question_id: questionId,
    })

    const revealRow = Array.isArray(revealRes.data) ? revealRes.data[0] : null
    if (revealRes.error || !revealRow) throw new Error('Could not load the explanation.')

    const isCorrect = revealRow.correct_answer === selectedAnswer

    // No streak update here by design (docs §3): streaks count completed
    // planned actions, and those are recorded at session completion below —
    // never per answer, never per login.

    // Misconception repair: when the picked wrong option is mapped, append
    // its named repair to the feedback. Silent when unmapped — the generic
    // explanation always stands alone.
    let misconception: {
      code: string
      name: string
      explanation: string
      sharedPct: number | null
      repairHref: string | null
      repeatCount: number
      prerequisite: { name: string; href: string } | null
    } | null = null
    if (!isCorrect) {
      // Misconception rows name the wrong options, so they are service-role
      // only. The server has just verified the answer above and returns only
      // the repair for the option this learner picked.
      const admin = createAdminClient()
      const { data: mc } = await admin
        .from('question_misconceptions')
        .select('misconception_code, misconception_name, explanation, repair_note_id')
        .eq('question_id', questionId)
        .eq('option_key', selectedAnswer)
        .maybeSingle()
      if (mc) {
        const repairNote = mc.repair_note_id ? getNoteById(mc.repair_note_id) : null
        // Repeat detection: the code was just recorded on this answer by
        // record_session_answer, so a repeat means it appeared before.
        const repeatCount = await countCodeRepeats(userId, mc.misconception_code)
        misconception = {
          code: mc.misconception_code,
          name: mc.misconception_name,
          explanation: mc.explanation,
          sharedPct: await sharedStrugglePct(questionId, selectedAnswer),
          repairHref: repairNote ? `/learn/${repairNote.subject}/${repairNote.slug}` : null,
          repeatCount,
          prerequisite: repeatCount > 0 ? await findPrerequisiteRepair(supabase, questionId) : null,
        }
      }
    }

    const { explanationText, steps, walkthrough } = practiceParseExplanation(revealRow.explanation)
    return {
      isCorrect,
      correctAnswer: revealRow.correct_answer,
      explanation: explanationText,
      steps,
      walkthrough,
      misconception,
    }
  }

  const record = await supabase.rpc('record_session_answer', {
    p_session_id: sessionId,
    p_question_id: questionId,
    p_selected_answer: selectedAnswer,
  })
  if (record.error) throw new Error('Could not save your answer.')

  // Mock feedback is deliberately withheld: isCorrect stays null until the
  // session is submitted and get_session_review can reveal the paper.
  return { isCorrect: null }
}

/**
 * Close-out for practice sessions. Practice previously ended client-side only
 * (no completion row, no results page); finishing now records the session and
 * routes to the results close-out. RLS grants users no INSERT on `results`,
 * so the privileged write goes through the service-role client after the
 * same ownership checks used everywhere else.
 */
export async function completePracticeSession(sessionId: string) {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) throw new Error('Please sign in again.')

  const session = await getSessionById(sessionId)
  if (session.user_id !== user.id) throw new Error('This session could not be opened.')
  if (session.status !== 'in_progress') throw new Error('This session is already finished.')
  if (session.mode !== 'practice') throw new Error('This is not a practice session.')


  // The RPC locks the session row and writes the result in one transaction.
  // A concurrent second call now fails cleanly instead of marking the session
  // complete and then throwing on a duplicate result row.
  const { data: completed, error: completeError } = await supabase.rpc(
    'complete_practice_session',
    { p_session_id: sessionId }
  )
  if (completeError) {
    throw new Error(
      /Active practice session not found/i.test(completeError.message)
        ? 'This session is already finished.'
        : 'Could not finish this session.'
    )
  }
  void completed

  // Proof engine: fold this session into the learner model. Best-effort —
  // completion already succeeded, so a mastery write failure must not
  // unravel it.
  try {
    await recordSessionEvidence(supabase, user.id, sessionId)
  } catch (err) {
    void reportError('mastery/evidence', err)
  }

  // Streak counts the completed session (a planned action done), never
  // the answers inside it. Best-effort like everything post-completion.
  try {
    await supabase.rpc('update_streak', { p_user_id: user.id })
  } catch (err) {
    void reportError('streak/update', err)
  }
  const streak = await fetchCurrentStreak(supabase, user.id)

  revalidatePath('/practice')
  revalidatePath(`/practice/session/${sessionId}`)
  // (no '/history' route exists; nothing to revalidate there)

  return { sessionId, streak }
}

export async function completeMockSession(sessionId: string) {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) throw new Error('Please sign in again.')

  const session = await getSessionById(sessionId)
  if (session.user_id !== user.id) throw new Error('This session could not be opened.')
  if (session.status !== 'in_progress') throw new Error('This session is already finished.')
  if (session.mode !== 'mock') throw new Error('This is not a mock exam.')
  const expired = isSessionExpired(session.started_at, session.time_limit_seconds)


  const { data: completion, error: completionError } = await supabase.rpc('complete_mock_session', {
    p_session_id: sessionId,
  })
  const completionRow = Array.isArray(completion) ? completion[0] : null
  if (completionError || !completionRow) throw new Error('Could not finish this session.')

  await supabase.rpc('update_streak', { p_user_id: user.id })
  const streak = await fetchCurrentStreak(supabase, user.id)

  try {
    await recordSessionEvidence(supabase, user.id, sessionId)
  } catch (err) {
    void reportError('mastery/evidence', err)
  }

  revalidatePath('/practice')
  revalidatePath(`/practice/session/${sessionId}`)

  const totalQuestions = Object.values(completionRow.performance_by_subject as Record<string, { total: number }>)
    .reduce((total, subject) => total + subject.total, 0)
  return { score: completionRow.score, accuracy: completionRow.accuracy, totalQuestions, timedOut: expired, streak }
}

export async function loadSessionData(sessionId: string) {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) throw new Error('Please sign in again.')

  const session = await getSessionById(sessionId)
  if (session.user_id !== user.id) throw new Error('This session could not be opened.')
  if (session.status !== 'in_progress') throw new Error('This session is already finished.')


  const questions = await getSessionQuestionsWithStatus(sessionId, session.mode === 'practice')
  const mapped = questions.map((q) => ({
    id: q.questionId,
    subjectId: q.subjectId,
    questionText: q.questionText,
    options: q.options,
    questionTable: q.questionTable ?? null,
    questionPassage: q.questionPassage ?? null,
    questionFigure: q.questionFigure ?? null,
    selectedAnswer: q.selectedAnswer,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    steps: q.steps,
    walkthrough: q.walkthrough,
  }))

  return {
    id: session.id,
    mode: session.mode,
    status: session.status,
    startedAt: session.started_at,
    timeLimitSeconds: session.time_limit_seconds,
    questions: mapped,
  }
}

export async function getSessionResults(sessionId: string) {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) throw new Error('Please sign in again.')

  const session = await getSessionById(sessionId)
  if (session.user_id !== user.id) throw new Error('This session could not be opened.')
  if (session.status !== 'completed') throw new Error('This session is not finished yet.')


  const [{ data: result }, { data: exam }, reviewRes] = await Promise.all([
    supabase
      .from('results')
      .select('*')
      .eq('session_id', sessionId)
      .single(),
    supabase
      .from('exams')
      .select('name, slug')
      .eq('id', session.exam_id)
      .single(),
    supabase.rpc('get_session_review', {
      p_session_id: sessionId,
    }),
  ])

  if (!result) throw new Error('Your results could not be found.')

  const startedAt = new Date(session.started_at).getTime()
  const completedAt = session.completed_at ? new Date(session.completed_at).getTime() : Date.now()

  const reviewError = reviewRes.error
  const review = reviewRes.data
  if (reviewError) throw new Error('Could not load your review.')
  const reviewRows = (review ?? []) as {
    question_id: string
    subject_id: string
    question_text: string
    options: unknown
    selected_answer: string | null
    is_correct: boolean | null
    correct_answer: string
    explanation: string
    time_taken_seconds: number | null
  }[]

  const subjectIds = new Set<string>()
  const questionIds: string[] = []
  for (const row of reviewRows) {
    subjectIds.add(row.subject_id)
    questionIds.push(row.question_id)
  }

  const { data: subjects } = await supabase
    .from('subjects')
    .select('id, name')
    .in('id', Array.from(subjectIds))

  const subjectNames = new Map((subjects ?? []).map((s) => [s.id, s.name]))

  // Misconception repairs for review: keyed by question, matched to the
  // picked wrong option per item below. Empty when nothing is mapped.
  const repairs = new Map<string, { name: string; explanation: string; repairHref: string | null }>()
  if (questionIds.length > 0) {
    const admin = createAdminClient()
    const { data: mcRows } = await admin
      .from('question_misconceptions')
      .select('question_id, option_key, misconception_name, explanation, repair_note_id')
      .in('question_id', questionIds)
    for (const m of (mcRows ?? []) as { question_id: string; option_key: string; misconception_name: string; explanation: string; repair_note_id: string | null }[]) {
      const repairNote = m.repair_note_id ? getNoteById(m.repair_note_id) : null
      repairs.set(`${m.question_id}:${m.option_key}`, {
        name: m.misconception_name,
        explanation: m.explanation,
        repairHref: repairNote ? `/learn/${repairNote.subject}/${repairNote.slug}` : null,
      })
    }
  }

  // Mock boundary: after a mock session the bank is closed. Subject- and
  // topic-level telemetry travels back, never the questions themselves:
  // the learner mirrors a real exam, and the bank must not bleed.
  // Practice keeps full feedback; it is the deliberate teacher.
  const isMock = session.mode === 'mock'

  const questions = isMock
    ? []
    : reviewRows.map((row) => {
        const repair = row.selected_answer
          ? repairs.get(`${row.question_id}:${row.selected_answer}`) ?? null
          : null
        const { explanationText, steps, walkthrough } = practiceParseExplanation(row.explanation)
        return [{
          questionId: row.question_id,
          questionText: row.question_text,
          options: row.options as { key: string; text: string }[],
          subjectId: row.subject_id,
          selectedAnswer: row.selected_answer,
          correctAnswer: row.correct_answer,
          isCorrect: row.is_correct,
          explanation: explanationText,
          steps,
          walkthrough,
          timeTakenSeconds: row.time_taken_seconds,
          misconception: repair,
        }]
      }).flat()

  // Topic-level weak-spot telemetry for mocks, served by a definer function
  // that aggregates inside the database. No question ids, stems, options,
  // answers or explanations cross the wire for a mock session.
  const topicBreakdown: {
    slug: string
    name: string
    subjectSlug: string
    subjectName: string
    missCount: number
    total: number
    accuracyPct: number
  }[] = []
  if (isMock) {
    const { data: topicRows, error: topicError } = await supabase.rpc('get_session_topic_breakdown', {
      p_session_id: sessionId,
    })
    if (topicError) throw new Error('Could not load your weak spots.')
    for (const row of (topicRows ?? []) as {
      slug: string
      name: string
      subject_slug: string
      subject_name: string
      miss_count: number
      total: number
      accuracy_pct: number
    }[]) {
      topicBreakdown.push({
        slug: row.slug,
        name: row.name,
        subjectSlug: row.subject_slug,
        subjectName: row.subject_name,
        missCount: row.miss_count,
        total: row.total,
        accuracyPct: row.accuracy_pct,
      })
    }
  }

  const perfBySubject = result.performance_by_subject as Record<string, { correct: number; total: number }> | undefined
  let weakestSubject: { subjectId: string; name: string; correct: number; total: number; accuracy: number } | null = null
  if (perfBySubject) {
    for (const [subjectId, data] of Object.entries(perfBySubject)) {
      if (data.total === 0) continue
      const acc = data.correct / data.total
      if (!weakestSubject || acc < weakestSubject.accuracy) {
        weakestSubject = {
          subjectId,
          name: subjectNames.get(subjectId) ?? 'Unknown',
          correct: data.correct,
          total: data.total,
          accuracy: acc,
        }
      }
    }
  }

  const subjectBreakdown = Object.entries(perfBySubject ?? {}).map(([id, data]) => ({
    subjectId: id,
    name: subjectNames.get(id) ?? 'Unknown',
    correct: data.correct,
    total: data.total,
    accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 10000) / 100 : 0,
  }))

  const nextReview = await getNextReviews(
    supabase,
    user.id,
    subjectBreakdown.map((sb) => sb.subjectId),
  )

  return {
    session: {
      id: session.id,
      mode: session.mode,
      completedAt: session.completed_at,
      timeLimitSeconds: session.time_limit_seconds,
    },
    exam: exam ? { name: exam.name, slug: exam.slug } : { name: 'Unknown', slug: '' },
    result: {
      score: result.score as number,
      accuracy: result.accuracy as number,
      createdAt: result.created_at as string,
    },
    timeTakenMs: completedAt - startedAt,
    questions,
    subjectBreakdown,
    weakestSubject,
    nextReview,
    topicBreakdown,
  }
}

export async function getSessionHistory() {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) throw new Error('Please sign in again.')

  const { data, error } = await supabase
    .from('exam_sessions')
    .select(`
      id,
      exam_id,
      mode,
      status,
      started_at,
      completed_at,
      exams!inner(name, slug),
      results!inner(score, accuracy)
    `)
    .eq('user_id', user.id)
    .eq('status', 'completed')
    .order('started_at', { ascending: false })
    .limit(100)

  if (error) throw new Error('Could not load your history.')

  const history = (data ?? []).map((row: Record<string, unknown>) => {
    const exams = Array.isArray(row.exams) ? row.exams[0] : row.exams
    const res = Array.isArray(row.results) ? row.results[0] : row.results
    return {
      id: row.id as string,
      examName: (exams as { name?: string })?.name ?? 'Unknown',
      examSlug: (exams as { slug?: string })?.slug ?? '',
      mode: row.mode as string,
      score: (res as { score?: number })?.score ?? 0,
      accuracy: (res as { accuracy?: number })?.accuracy ?? 0,
      completedAt: row.completed_at as string,
    }
  })

  return history
}

/** Plan status for client surfaces (results breakdown, mock launcher). */
export async function getMyPlan(): Promise<{ isPro: boolean; labels: string[] }> {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) return { isPro: false, labels: [] }
  const pro = await getProStatus(user.id)
  return { isPro: pro.isPro, labels: pro.labels }
}

/** Free mock usage for the launcher's upgrade state. */
export async function getFreeMockStatus(
  examId: string,
): Promise<{ used: number; allowed: number; isPro: boolean }> {
  const supabase = await createClient()
  const user = await getAuthUser(supabase)
  if (!user) return { used: 0, allowed: 1, isPro: false }

  // JAMB and PUTME are separate plans, so the honest check is exam access
  // rather than "any Pro product".
  const hasAccess = await hasExamAccess(user.id, examId)
  if (hasAccess) return { used: 0, allowed: Number.MAX_SAFE_INTEGER, isPro: true }

  const { data: examRow } = await supabase
    .from('exams')
    .select('slug')
    .eq('id', examId)
    .maybeSingle()
  const allowed = await getFreeMockAttempts(examRow?.slug ?? '')
  const used = await countUsedFreeMocks(supabase, user.id, examId)

  return { used, allowed, isPro: false }
}

