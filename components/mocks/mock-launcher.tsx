'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Timer, FileText, Play, ChevronDown, Check } from 'lucide-react'
import { createSession, getFreeMockStatus } from '@/lib/actions/practice'
import UpgradeCard from '@/components/paywall/upgrade-card'

interface Exam {
  id: string
  name: string
  slug: string
  questionCount: number
  timeLimitSeconds: number
  subjectCounts: Record<string, number>
  subjectRoles: Record<string, number> | null
  subjectWeights: Record<string, number> | null
}

interface Subject {
  id: string
  name: string
  slug: string
}

function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  return h > 0 ? `${h} hr${m > 0 ? ` ${m} min` : ''}` : `${m} min`
}

export default function MockLauncher({
  exams,
  allSubjects,
  examSubjectMap,
  defaultSubjectSlugs = [],
}: {
  exams: Exam[]
  allSubjects: Subject[]
  examSubjectMap: Record<string, string[]>
  defaultSubjectSlugs?: string[]
}) {
  const router = useRouter()
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id ?? '')
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(() =>
    defaultSubjectSlugs
      .map((slug) => allSubjects.find((s) => s.slug === slug)?.id)
      .filter((id): id is string => Boolean(id)),
  )
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mockFree, setMockFree] = useState(true)

  const exam = exams.find((e) => e.id === selectedExamId) ?? null
  const isJamb = exam?.slug === 'jamb'
  const englishId = useMemo(
    () => allSubjects.find((s) => s.slug === 'english')?.id ?? null,
    [allSubjects],
  )
  const examSubjects = useMemo(() => {
    const ids = examSubjectMap[selectedExamId] ?? []
    return allSubjects.filter((s) => ids.includes(s.id))
  }, [allSubjects, examSubjectMap, selectedExamId])

  const englishRequirement = exam?.subjectRoles?.english ?? null
  const electiveRequirement = exam?.subjectRoles?.elective ?? null
  const countFor = (subjectId: string) => exam?.subjectCounts[subjectId] ?? 0

  // JAMB always carries English, so the paper includes it even though the
  // picker shows it as locked rather than as a separate choice.
  const selectedForMock = useMemo(() => {
    if (selectedSubjectIds.length > 0) {
      if (isJamb && englishId && !selectedSubjectIds.includes(englishId)) {
        return [englishId, ...selectedSubjectIds]
      }
      return selectedSubjectIds
    }
    return examSubjects.map((s) => s.id)
  }, [selectedSubjectIds, examSubjects, isJamb, englishId])

  const electives = selectedSubjectIds.filter((id) => id !== englishId)

  // Every slot gets an honest target. JAMB names its slots (English 60,
  // each elective 40); a fixed or weighted paper splits its question count
  // the same way the fetch path does. A JAMB paper only counts once it
  // holds English plus exactly 3 electives, so the readiness hint shows
  // before the learner picks them, not a shortfall for subjects nobody
  // chose.
  const slotRequirements = new Map<string, number>()
  if (exam) {
    if (isJamb) {
      if (englishId && englishRequirement) slotRequirements.set(englishId, englishRequirement)
      if (electives.length === 3 && electiveRequirement) {
        for (const id of electives) slotRequirements.set(id, electiveRequirement)
      }
    } else {
      let remaining = exam.questionCount
      selectedForMock.forEach((id, index) => {
        const isLast = index === selectedForMock.length - 1
        const slug = allSubjects.find((s) => s.id === id)?.slug
        const weighted = slug && exam.subjectWeights ? exam.subjectWeights[slug] : undefined
        const even = Math.floor(exam.questionCount / selectedForMock.length)
        const share = isLast
          ? remaining
          : Math.min(remaining, Math.max(0, weighted ?? even))
        slotRequirements.set(id, Math.max(0, share))
        remaining -= share
      })
    }
  }

  const electivesReady = electives.every(
    (id) => !electiveRequirement || countFor(id) >= electiveRequirement,
  )
  const englishReady = !englishRequirement
    || (englishId !== null && countFor(englishId) >= englishRequirement)
  const jambStructureReady = !isJamb || (englishId !== null && electives.length === 3)
  const jambReady = jambStructureReady && englishReady && electivesReady

  const shortfall = [...slotRequirements].reduce(
    (total, [id, needed]) => total + Math.max(0, needed - countFor(id)),
    0,
  )
  const bankReady = shortfall === 0 && jambReady

  // Free mock allowance: past it the start button becomes the paywall.
  useEffect(() => {
    if (!selectedExamId) return
    let live = true
    getFreeMockStatus(selectedExamId)
      .then((status) => { if (live) setMockFree(status.isPro || status.used < status.allowed) })
      .catch(() => { if (live) setMockFree(true) })
    return () => { live = false }
  }, [selectedExamId])

  const toggleSubject = (id: string) => {
    if (isJamb && id === englishId) return
    setSelectedSubjectIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id)
      // JAMB papers carry exactly 3 electives, so the picker stops there.
      if (isJamb && prev.filter((s) => s !== englishId).length >= 3) return prev
      return [...prev, id]
    })
  }

  const start = async () => {
    if (!exam || !bankReady) return
    setStarting(true)
    setError(null)
    try {
      const subjectIds = selectedForMock.length > 0
        ? selectedForMock
        : (examSubjectMap[exam.id] ?? [])
      const result = await createSession({
        examId: exam.id,
        examSlug: exam.slug,
        subjectIds,
        questionCount: exam.questionCount,
        difficulty: null,
        mode: 'mock',
      })
      router.push(`/mocks/session/${result.sessionId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the mock')
      setStarting(false)
    }
  }

  const requirementFor = (subjectId: string): number | null => {
    if (!exam) return null
    if (isJamb) return subjectId === englishId ? englishRequirement : electiveRequirement
    return slotRequirements.get(subjectId) ?? null
  }

  // Most subjects cannot fill a JAMB paper yet. Keep the pickable ones in
  // front and tuck the rest behind one line instead of a wall of grey pills.
  const isShortSubject = (subject: Subject): boolean => {
    const requirement = requirementFor(subject.id)
    return isJamb && subject.id !== englishId && requirement !== null && countFor(subject.id) < requirement
  }
  const pickableSubjects = examSubjects.filter((subject) => !isShortSubject(subject))
  const shortSubjects = examSubjects.filter(isShortSubject)

  const startArea = !mockFree ? (
    <UpgradeCard
      title="Your free mock is used"
      body="Pro opens unlimited mocks under the same time and conditions"
      bullets={['You can take as many timed mocks as you want', 'You get every subject every time']}
    />
  ) : (
    <button
      onClick={start}
      disabled={starting || !exam || !bankReady}
      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-4 text-[16px] font-extrabold text-lime hover:bg-black min-h-[56px] cursor-pointer transition-all disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink/40"
    >
      <Play className="h-5 w-5" />
      {starting ? 'Setting up your mock' : 'Enter mock exam'}
    </button>
  )

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="rounded-[28px] bg-white p-5 sm:p-6 shadow-card space-y-5">
        <div>
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Exam</p>
          <div className="flex flex-wrap gap-2">
            {exams.map((e) => (
              <button
                key={e.id}
                onClick={() => { setSelectedExamId(e.id); setSelectedSubjectIds([]); setMockFree(true) }}
                className={`rounded-full px-4 py-2.5 text-sm font-extrabold min-h-[48px] cursor-pointer transition-all ${
                  selectedExamId === e.id
                    ? 'bg-ink text-lime shadow-card'
                    : 'bg-cream text-ink-soft hover:text-ink'
                }`}
              >
                {e.name}
              </button>
            ))}
          </div>
        </div>

        {exam && (
          <div className="flex flex-wrap gap-3 rounded-2xl bg-cream px-4 py-3">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-ink">
              <FileText className="h-4 w-4 text-ink-soft" />
              {exam.questionCount} questions
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-ink">
              <Timer className="h-4 w-4 text-ink-soft" />
              {formatDuration(exam.timeLimitSeconds)}
            </span>
          </div>
        )}

        <div>
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
            Subjects {isJamb ? '(English plus any 3 others)' : '(optional, and all are picked by default)'}
          </p>
          <div className="grid gap-0.5 sm:grid-cols-2">
            {pickableSubjects.map((subject) => {
              const active = selectedSubjectIds.includes(subject.id)
              const locked = isJamb && subject.id === englishId
              return (
                <button
                  key={subject.id}
                  type="button"
                  role="checkbox"
                  aria-checked={active || locked}
                  onClick={() => { if (!locked) toggleSubject(subject.id) }}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                    locked ? 'cursor-default bg-cream' : 'cursor-pointer hover:bg-cream'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      active || locked ? 'border-ink bg-ink text-lime' : 'border-ink/25 bg-white'
                    }`}
                  >
                    {(active || locked) && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-ink">{subject.name}</span>
                  {locked && (
                    <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wide text-ink-soft">Always</span>
                  )}
                </button>
              )
            })}
          </div>
          {shortSubjects.length > 0 && (
            <details className="group mt-1">
              <summary className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-xs font-bold text-ink-soft hover:text-ink">
                {shortSubjects.length} subject{shortSubjects.length === 1 ? '' : 's'} not available yet
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-1 grid gap-0.5 sm:grid-cols-2">
                {shortSubjects.map((subject) => (
                  <span key={subject.id} className="flex min-h-[40px] items-center gap-3 rounded-xl px-3 py-2 opacity-45">
                    <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-md border border-ink/25 bg-white" />
                    <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-ink">{subject.name}</span>
                    <span className="shrink-0 text-[10px] font-bold text-ink-soft">Not available yet</span>
                  </span>
                ))}
              </div>
            </details>
          )}
          {isJamb && (
            <p className="mt-2 text-xs font-bold text-ink-soft">
              {electives.length < 3
                ? `JAMB needs English plus 3 more subjects, and you have picked ${electives.length} of 3`
                : 'Your paper has English and 3 electives'}
            </p>
          )}
          {!englishReady && englishRequirement !== null && (
            <p className="mt-2 text-xs font-bold text-red-600">
              English is still being topped up for this paper, so check back soon
            </p>
          )}
        </div>

        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
        )}

        {exam && shortfall > 0 && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
            This paper needs subjects that are ready, so swap a greyed-out subject for one that is available, or check back soon
          </p>
        )}

        <div className="xl:hidden">{startArea}</div>
        <p className="text-center text-xs font-semibold text-ink-soft">
          It is timed with no pauses, and your answers save as you go
        </p>
      </div>

      {/* The rail composes the wide screen: what this paper is, then the
          one action, instead of a lone card in a field of paper. */}
      <aside className="hidden xl:block">
        <div className="sticky top-24 rounded-2xl bg-white p-5 shadow-card">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">This paper</p>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Exam</dt>
              <dd className="text-right font-extrabold text-ink">{exam?.name ?? 'Pick one'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Questions</dt>
              <dd className="font-extrabold text-ink">{exam?.questionCount ?? 'None'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Time</dt>
              <dd className="font-extrabold text-ink">{exam ? formatDuration(exam.timeLimitSeconds) : 'None'}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-ink-soft">Subjects</dt>
              {/* JAMB is English plus electives, never the whole catalogue. */}
              <dd className="font-extrabold text-ink">{isJamb ? 1 + electives.length : selectedForMock.length}</dd>
            </div>
          </dl>
          <p className={`mt-3 text-[11px] font-bold ${bankReady ? 'text-emerald-700' : 'text-ink-soft'}`}>
            {bankReady
              ? 'This paper is ready to start'
              : 'Pick subjects that are ready to fill the paper'}
          </p>
          <div className="mt-4">{startArea}</div>
        </div>
      </aside>
    </div>
  )
}
