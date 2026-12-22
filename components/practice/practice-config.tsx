'use client'

import { useState, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Check, Play, Search, X } from 'lucide-react'
import { createSession } from '@/lib/actions/practice'

interface Exam {
  id: string
  name: string
  slug: string
}

interface Subject {
  id: string
  name: string
  slug: string
}

interface Topic {
  id: string
  name: string
  slug: string
}

const COUNTS = [5, 10, 15, 20]
const DIFFICULTIES = [
  { value: '', label: 'Mixed' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
]

export default function PracticeConfig({
  exams,
  allSubjects,
  examSubjectMap,
  activeSession,
  subjectsPending = false,
  defaultSubjectSlugs = [],
  topicsBySubject,
}: {
  exams: Exam[]
  allSubjects: Subject[]
  examSubjectMap: Record<string, string[]>
  activeSession: { id: string; examName: string } | null
  subjectsPending?: boolean
  defaultSubjectSlugs?: string[]
  topicsBySubject: Record<string, Topic[]>
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const presetSlug = searchParams.get('subject')

  // Multi-preselect for mixed review (?subjects=a,b). Singular stays
  // backward-compatible with existing deep links.
  const presetSlugs = useMemo(() => {
    const multi = searchParams.get('subjects')
    if (multi) return multi.split(',').map((s) => s.trim()).filter(Boolean)
    return presetSlug ? [presetSlug] : []
  }, [searchParams, presetSlug])

  const presetSubjects = useMemo(
    () =>
      presetSlugs
        .map((slug) => allSubjects.find((s) => s.slug === slug))
        .filter((s): s is { id: string; name: string; slug: string } => Boolean(s)),
    [allSubjects, presetSlugs],
  )
  const presetSubject = presetSubjects[0] ?? null
  // Default to the learner's path when the server says one is restricted. The
  // list itself is already path-filtered, so the first exam is the right one;
  // a deep "review this subject" link still picks the exam that owns the subject.
  const presetExamId = useMemo(() => {
    if (!presetSubject) return null
    return exams.find((e) => (examSubjectMap[e.id] ?? []).includes(presetSubject.id))?.id ?? null
  }, [exams, examSubjectMap, presetSubject])

  const [selectedExamId, setSelectedExamId] = useState<string>(
    presetExamId ?? exams[0]?.id ?? '',
  )
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(
    () =>
      presetSubjects.map((s) => s.id).length > 0
        ? presetSubjects.map((s) => s.id)
        : defaultSubjectSlugs
            .map((slug) => allSubjects.find((s) => s.slug === slug)?.id)
            .filter((id): id is string => Boolean(id)),
  )
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([])
  const [questionCount, setQuestionCount] = useState(10)
  const [difficulty, setDifficulty] = useState('')
  const [subjectQuery, setSubjectQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const examSubjects = useMemo(() => {
    const ids = examSubjectMap[selectedExamId] ?? []
    return allSubjects.filter((s) => ids.includes(s.id))
  }, [allSubjects, examSubjectMap, selectedExamId])

  const selectedExam = exams.find((e) => e.id === selectedExamId)

  const filteredSubjects = useMemo(() => {
    const needle = subjectQuery.trim().toLowerCase()
    return examSubjects.filter((s) => s.name.toLowerCase().includes(needle))
  }, [examSubjects, subjectQuery])

  const selectedSubjects = useMemo(
    () => allSubjects.filter((s) => selectedSubjectIds.includes(s.id)),
    [allSubjects, selectedSubjectIds],
  )

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    )
  }

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    )
  }

  const selectedTopicNames = useMemo(() => {
    const names: string[] = []
    for (const t of Object.values(topicsBySubject).flat()) {
      if (selectedTopicIds.includes(t.id)) names.push(t.name)
    }
    return names
  }, [selectedTopicIds, topicsBySubject])

  // Drop any topic IDs that no longer belong because a subject was untoggled.
  const effectiveTopicIds = useMemo(
    () =>
      selectedTopicIds.filter((id) =>
        Object.entries(topicsBySubject)
          .filter(([subjectId]) => selectedSubjectIds.includes(subjectId))
          .some(([, topics]) => topics.some((t) => t.id === id)),
      ),
    [selectedTopicIds, selectedSubjectIds, topicsBySubject],
  )

  const handleStart = async () => {
    if (!selectedExamId || selectedSubjectIds.length === 0) {
      setError('Choose an exam and at least one subject')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const result = await createSession({
        examId: selectedExamId,
        examSlug: selectedExam?.slug ?? '',
        subjectIds: selectedSubjectIds,
        questionCount,
        difficulty: difficulty || null,
        mode: 'practice',
        topicIds: effectiveTopicIds.length > 0 ? effectiveTopicIds : undefined,
      })
      const params = new URLSearchParams()
      if (result.warmupIds.length > 0) params.set('warmup', result.warmupIds.join(','))
      if (result.lessonNoteId) params.set('lesson', result.lessonNoteId)
      const qs = params.toString()
      router.push(`/practice/session/${result.sessionId}${qs ? `?${qs}` : ''}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start practice')
      setLoading(false)
    }
  }

  const startButton = (
    <div>
      {/* A disabled button with no reason is a dead end: say what is missing,
          right above the action it blocks. */}
      {!loading && (!selectedExamId || selectedSubjectIds.length === 0) && (
        <p className="mb-2 text-center text-xs font-semibold text-ink-soft">
          {!selectedExamId ? 'Choose an exam first' : 'Select at least 1 subject to start'}
        </p>
      )}
      <button
        onClick={handleStart}
        disabled={loading || !selectedExamId || selectedSubjectIds.length === 0}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-4 text-[16px] font-extrabold text-lime hover:bg-black min-h-[56px] cursor-pointer transition-all disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink/40"
      >
        <Play className="h-5 w-5" />
        {loading ? 'Setting up your session' : activeSession ? 'Start a new practice' : 'Start practising'}
      </button>
    </div>
  )

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-5">
      {presetSubjects.length > 0 && (
        <div className="rounded-2xl border-l-4 border-lime bg-cream px-4 py-3 text-[13px] font-bold text-ink-soft">
          {presetSubjects.length > 1
            ? `You are reviewing ${presetSubjects.map((s) => s.name).join(', ')} and they are already selected below`
            : `This round comes from your review of ${presetSubjects[0]!.name} and that subject is already selected below`}
        </div>
      )}

      {subjectsPending && (
        <div className="rounded-2xl border-l-4 border-sun bg-cream px-4 py-3 text-[13px] font-bold text-ink-soft">
          English is always included in your free questions, so save your other subjects on your <a href="/account" className="underline">Profile</a> first and your free questions will cover them
        </div>
      )}

      {activeSession && (
        <button
          onClick={() => router.push(`/practice/session/${activeSession.id}`)}
          className="group w-full rounded-[28px] bg-coral p-5 text-left text-ink shadow-card cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/60">Active session</p>
              <p className="mt-1 truncate font-display text-xl font-medium">{activeSession.examName}</p>
              <p className="text-sm font-semibold text-ink/70">You have practice in progress</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold text-lime">
              Resume <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] font-bold text-ink/60">Or start a fresh practice below</p>
        </button>
      )}

      <div className="rounded-[28px] bg-white p-5 sm:p-6 shadow-card space-y-5">
        <div>
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-gray-500">Exam</p>
          <div className="flex flex-wrap gap-2">
            {exams.map((exam) => (
              <button
                key={exam.id}
                onClick={() => { setSelectedExamId(exam.id); setSelectedSubjectIds([]); setSelectedTopicIds([]) }}
                className={`rounded-full px-4 py-2.5 text-sm font-extrabold min-h-[48px] cursor-pointer transition-all ${
                  selectedExamId === exam.id
                    ? 'bg-ink text-lime shadow-card'
                    : 'bg-cream text-ink-soft hover:text-ink'
                }`}
              >
                {exam.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-gray-500">
              Subjects <span className="normal-case text-gray-400">(1 or more)</span>
            </p>
            {selectedSubjectIds.length > 0 && (
              <button
                type="button"
                onClick={() => { setSelectedSubjectIds([]); setSelectedTopicIds([]) }}
                className="text-[11px] font-extrabold text-ink-soft underline underline-offset-2 hover:text-ink cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          {examSubjects.length === 0 ? (
            <p className="text-sm font-semibold text-gray-500">No subjects are linked to this exam yet</p>
          ) : (
            <>
              <label className="relative mb-2 block">
                <span className="sr-only">Search subjects</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
                <input
                  type="search"
                  value={subjectQuery}
                  onChange={(event) => setSubjectQuery(event.target.value)}
                  placeholder={`Search ${examSubjects.length} subjects`}
                  className="w-full rounded-full bg-cream py-2.5 pl-10 pr-4 text-sm font-semibold text-ink placeholder:text-ink-soft/70 focus:outline-none focus:ring-4 focus:ring-ink/5"
                />
              </label>
              {filteredSubjects.length === 0 && (
                <p className="px-3 py-2 text-sm font-semibold text-gray-500">No subject matches “{subjectQuery.trim()}”</p>
              )}
              <div className="grid gap-0.5 sm:grid-cols-2">
              {filteredSubjects.map((subject) => {
                const active = selectedSubjectIds.includes(subject.id)
                return (
                  <button
                    key={subject.id}
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    onClick={() => toggleSubject(subject.id)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-cream"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        active ? 'border-ink bg-ink text-lime' : 'border-ink/25 bg-white'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-ink">{subject.name}</span>
                  </button>
                )
              })}
              </div>
            </>
          )}
        </div>

        <div>
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-gray-500">Topics <span className="normal-case text-gray-500">(optional)</span></p>
          <p className="mb-2 text-[12px] font-semibold text-gray-500">Pick specific syllabus points, or leave it blank for the whole subject</p>
          {examSubjects.filter((s) => topicsBySubject?.[s.id]?.length).length === 0 ? (
            <p className="text-sm font-semibold text-gray-500">Topic mapping coming soon for these subjects</p>
          ) : (
            <div className="space-y-4">
              {examSubjects
            .filter((s) => selectedSubjectIds.includes(s.id) && topicsBySubject?.[s.id]?.length)
                .map((subject) => (
                  <div key={subject.id}>
                    <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-ink-soft">{subject.name}</p>
                    <div className="grid gap-0.5 sm:grid-cols-2">
                      {topicsBySubject[subject.id]!.map((topic) => {
                        const active = selectedTopicIds.includes(topic.id)
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            role="checkbox"
                            aria-checked={active}
                            onClick={() => toggleTopic(topic.id)}
                            className="flex min-h-[40px] w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 text-left transition-colors hover:bg-cream"
                          >
                            <span
                              aria-hidden="true"
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                active ? 'border-ink bg-ink text-lime' : 'border-ink/25 bg-white'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[12px] font-extrabold text-ink-soft">{topic.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              {selectedTopicNames.length > 0 && (
                <p className="text-[12px] font-bold text-ink">
                  Routing to {selectedTopicNames.length} topic{selectedTopicNames.length === 1 ? '' : 's'}: {selectedTopicNames.slice(0, 3).join(', ')}{selectedTopicNames.length > 3 ? ` and ${selectedTopicNames.length - 3} more` : ''}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-gray-500">Questions</p>
            <div className="flex gap-2">
              {COUNTS.map((n) => (
                <button
                  key={n}
                  onClick={() => setQuestionCount(n)}
                  className={`flex-1 rounded-full py-2.5 text-sm font-extrabold min-h-[48px] cursor-pointer transition-all ${
                    questionCount === n ? 'bg-ink text-lime' : 'bg-cream text-ink-soft'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-gray-500">Difficulty</p>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-full border border-ink/10 bg-cream px-4 py-2.5 text-sm font-extrabold text-ink min-h-[48px] focus:border-ink focus:outline-none"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
        )}

        <div className="xl:hidden">{startButton}</div>
        <p className="text-center text-[11px] font-semibold text-ink-soft">
          Question source: JAMB past papers · Propeida is not affiliated with JAMB
        </p>
      </div>
      </div>

      {/* The rail exists so the wide screen is composition, not a card
          floating in empty space: the choices you made, then the action. */}
      <aside className="hidden xl:block">
        <div className="sticky top-24 rounded-2xl bg-white p-5 shadow-card">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Your session</p>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Exam</dt>
              <dd className="text-right font-extrabold text-ink">{selectedExam?.name ?? 'Pick one'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink-soft">Subjects</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedSubjects.length === 0 ? (
                  <span className="text-xs font-semibold text-ink-soft/70">None selected yet</span>
                ) : (
                  selectedSubjects.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSubject(s.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[11px] font-extrabold text-ink transition-colors hover:bg-ink hover:text-lime cursor-pointer"
                    >
                      {s.name}
                      <X className="h-3 w-3" aria-hidden="true" />
                      <span className="sr-only">Remove</span>
                    </button>
                  ))
                )}
              </dd>
            </div>
            {effectiveTopicIds.length > 0 && (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-semibold text-ink-soft">Topics</dt>
                <dd className="font-extrabold text-ink">{effectiveTopicIds.length}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Questions</dt>
              <dd className="font-extrabold text-ink">{questionCount}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Difficulty</dt>
              <dd className="font-extrabold text-ink">{DIFFICULTIES.find((d) => d.value === difficulty)?.label ?? 'Mixed'}</dd>
            </div>
          </dl>
          <div className="mt-4">{startButton}</div>
          <p className="mt-3 text-[11px] font-semibold leading-relaxed text-ink-soft">
            One question at a time, and every answer comes with an explanation
          </p>
        </div>
      </aside>

    </div>
  )
}
