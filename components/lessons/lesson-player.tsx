'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, CheckCircle, ChevronDown, Clock, HelpCircle, Lightbulb, Rows3, Target } from 'lucide-react'
import { celebrate } from '@/lib/celebrate'
import { MascotExplains, MascotMisconception } from '@/components/celebrations/speech-bubble'
import { WorkedSteps } from '@/components/celebrations/worked-steps'
import { useWins } from '@/components/celebrations/use-wins'
import { celebrateStreakIfNew } from '@/components/celebrations/streak-celebration'
import { MathText, isMathOnly } from '@/components/lessons/math-text'
import {
  recordLessonAttempt,
  completeLesson,
  getTwinQuestion,
  saveLessonReflection,
  type LessonQuestion,
} from '@/lib/actions/lessons'
import type { RevisionNote, SubjectSlug } from '@/lib/notes'
import { getSubjectLabel } from '@/lib/notes'
import type { LessonEnhancement, WorkedStep } from '@/lib/lessons'
import type { LessonEnglish } from '@/lib/actions/lessons'
import PassageReader, { PairComparator, RebuildCard, ReflectionCard } from './english-blocks'
import TeachSections from './teach-sections'
import { WorkedExample } from './worked-example'
import LessonVisualBlock from './visuals'
import { GlossText } from './gloss-text'
import ReaderSettings from './reader-settings'
import { getSubjectLook } from '@/lib/subject-look'

/** One primary action style across the lesson flow. */
const PRIMARY = 'inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-extrabold transition-all'
const PRIMARY_ON = 'bg-forest text-lime hover:bg-forest-deep'
const PRIMARY_OFF = 'cursor-not-allowed bg-forest/10 text-forest/40'

/** Count words so "N min read" is honest rather than decorative. */
function readingMinutes(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

const PHASE_LABEL: Record<Phase, string> = {
  diagnostic: 'Before we start',
  teach: 'Learn',
  supported: 'Guided try',
  independent: 'On your own',
  done: 'Finished',
}

type Phase = 'diagnostic' | 'teach' | 'supported' | 'independent' | 'done'
type Confidence = 'sure' | 'unsure' | null
type NoteSection = RevisionNote['sections'][number]

/**
 * Depth sections carry the heading prefix `Go deeper:`. They are optional
 * extra reading: kept out of the 30-second summary and the core disclosure,
 * and rendered collapsed so the core lesson remains the main path.
 */
const DEPTH_PREFIX = /^go deeper\s*:\s*/i

function isDepthSection(section: NoteSection): boolean {
  return DEPTH_PREFIX.test(section.heading.trim())
}

function depthTitle(heading: string): string {
  return heading.trim().replace(DEPTH_PREFIX, '') || 'Go deeper'
}

function SectionText({ section }: { section: NoteSection }) {
  return (
    <section>
      {section.heading && (
        <h3 className="font-display text-xl font-semibold text-ink">{section.heading}</h3>
      )}
      {(section.paragraphs ?? []).map((paragraph, i) => (
        isMathOnly(paragraph) ? (
          <MathText key={i} text={paragraph} display />
        ) : (
          <p key={i} className="mt-4 text-[1.0625rem] font-semibold leading-[1.8] text-ink">
            <GlossText text={paragraph} />
          </p>
        )
      ))}
      {section.bullets.length > 0 && (
        <ul className="mt-3 space-y-2">
          {section.bullets.map((b, i) => (
            <li key={i} className="flex gap-2.5 text-base font-semibold leading-relaxed text-ink-soft">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-deep" />
              <GlossText text={b} />
            </li>
          ))}
        </ul>
      )}
      {section.visual && <LessonVisualBlock visual={section.visual} />}
    </section>
  )
}

interface AttemptFeedback {
  isCorrect: boolean
  /** False when the item is free-response: correctness was not determined. */
  graded: boolean
  correctAnswer: string
  explanation: string
  steps?: WorkedStep[] | null
  misconception: { name: string; explanation: string; repeatCount: number; repairHref: string | null } | null
  prerequisite: { name: string; href: string } | null
}

function PhaseDots({ phases, current }: { phases: string[]; current: number }) {
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {phases.map((_, i) => (
        <span
          key={i}
          className={`h-1.5 rounded-full transition-all ${
            i < current ? 'w-4 bg-ink/50' : i === current ? 'w-6 bg-ink' : 'w-1.5 bg-ink/15'
          }`}
        />
      ))}
    </div>
  )
}

function ConfidencePicker({ value, onChange }: { value: Confidence; onChange: (c: Confidence) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold text-ink-soft">How sure are you?</span>
      <div className="flex gap-1.5">
        {(['sure', 'unsure'] as const).map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            aria-pressed={value === c}
            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold min-h-[36px] cursor-pointer transition-all pressable ${
              value === c
                ? 'bg-forest text-lime'
                : 'bg-sage text-moss hover:text-forest'
            }`}
          >
            {c === 'sure' ? 'Sure' : 'Unsure'}
          </button>
        ))}
      </div>
    </div>
  )
}

function BankQuestion({
  question,
  attemptType,
  subjectId,
  lessonId,
  onAnswered,
  onWrong,
  ctaLabel,
}: {
  question: LessonQuestion
  attemptType: 'diagnostic' | 'independent' | 'supported'
  subjectId: string
  lessonId: string
  onAnswered: (correct: boolean, graded: boolean) => void
  onWrong?: (questionId: string) => void
  ctaLabel: string
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const [textInput, setTextInput] = useState<string | null>(null)
  const [confidence, setConfidence] = useState<Confidence>(null)
  const [feedback, setFeedback] = useState<AttemptFeedback | null>(null)
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState<string | null>(null)
  // The confidence bet only means something once the learner has read the
  // options, so it appears only after an answer is chosen.
  const hasAnswer = question.responseType === 'mcq' ? !!selected : !!textInput

  const check = async () => {
    const isMcq = question.responseType === 'mcq'
    const answer = isMcq ? selected : textInput
    if ((isMcq && !selected) || (!isMcq && !textInput) || !confidence || checking || feedback) return
    setChecking(true)
    setCheckError(null)
    try {
      const result = await recordLessonAttempt({
        subjectId,
        lessonId,
        questionId: question.id,
        selectedAnswer: answer,
        confidence,
        attemptType,
      })
      setFeedback(result)
      onAnswered(result.isCorrect, result.graded)
      // An ungraded item is not a wrong answer — it earns no twin, and it
      // must not trigger the wrong-answer repair path.
      if (!result.isCorrect && result.graded) onWrong?.(question.id)
    } catch {
      setChecking(false)
      setCheckError('We could not check that answer, so check your connection and try again')
    }
  }

  return (
    <div>
      <p className="font-display text-xl sm:text-2xl font-medium leading-snug text-forest">{question.questionText}</p>
      {checkError && (
        <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {checkError}
        </p>
      )}
      <div className="mt-4 space-y-2.5">
        {question.responseType === 'mcq' && question.options ? (
          question.options.map((opt) => {
            const isSel = selected === opt.key
            const revealed = feedback !== null
            const isCorrectOpt = feedback !== null && opt.key === feedback.correctAnswer
            return (
              <button
                key={opt.key}
                disabled={revealed}
                onClick={() => setSelected(opt.key)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left min-h-[56px] transition-all pressable ${
                  revealed
                    ? isCorrectOpt
                      ? 'border-emerald-500 bg-emerald-50 animate-pop-in'
                      : isSel
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-ink/5 bg-white opacity-60'
                      : isSel
                        ? 'border-forest bg-forest text-white'
                        : 'border-rule bg-white hover:border-forest/30'
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold transition-all ${
                  revealed && isCorrectOpt
                    ? 'bg-emerald-500 text-white'
                    : revealed && isSel
                      ? 'bg-amber-500 text-white'
                      : isSel
                        ? 'bg-white text-forest'
                        : 'bg-sage text-forest'
                }`}>
                  {opt.key}
                </span>
                <span className={`text-[15px] font-bold ${isSel && !revealed ? 'text-white' : 'text-forest'}`}>
                  <MathText text={opt.text} />
                </span>
              </button>
            )
          })
        ) : (
          <textarea
            value={textInput ?? ''}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Type your answer"
            className="w-full rounded-xl border border-rule bg-white px-4 py-3 text-sm min-h-[56px] focus:border-forest focus:outline-none focus:ring-4 focus:ring-forest/5"
          />
        )}
      </div>

      {!feedback && (
        <div className="mt-4 space-y-3">
          {hasAnswer && <ConfidencePicker value={confidence} onChange={setConfidence} />}
          <button
            onClick={check}
            disabled={
              !hasAnswer ||
              !confidence ||
              checking
            }
            className={`${PRIMARY} ${hasAnswer && confidence && !checking ? PRIMARY_ON : PRIMARY_OFF}`}
          >
            {checking ? 'Checking your answer' : ctaLabel}
          </button>
        </div>
      )}

      {feedback && (
        <div className="mt-4 space-y-3 animate-fade-up">
          {feedback.graded ? (
            <div className={`rounded-2xl px-4 py-3.5 font-display text-lg font-medium animate-pop-in ${
              feedback.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
            }`}>
              {feedback.isCorrect ? 'You got it right' : `Not quite, the answer is ${feedback.correctAnswer}`}
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-blue-50 px-4 py-3.5 font-display text-lg font-medium text-blue-800">
                You submitted your answer, so here is the model answer
              </div>
              {feedback.correctAnswer && (
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">Model answer</p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-soft">{feedback.correctAnswer}</p>
                </div>
              )}
            </>
          )}
          <MascotExplains correct={feedback.graded && feedback.isCorrect} explanation={feedback.explanation} steps={feedback.steps ? <WorkedSteps steps={feedback.steps} /> : undefined} />
          {feedback.misconception && (
            <>
              <MascotMisconception
                name={feedback.misconception.name}
                explanation={feedback.misconception.explanation}
                sharedPct={null}
                repeatCount={feedback.misconception.repeatCount}
              />
              {feedback.misconception.repairHref && (
                <Link
                  href={feedback.misconception.repairHref}
                  className="-mt-1 inline-flex items-center gap-1 text-[13px] font-extrabold text-blue-700 min-h-[40px]"
                >
                  Open the fix-it lesson <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              {feedback.prerequisite && (
                <Link
                  href={feedback.prerequisite.href}
                  className="mt-2 flex items-center gap-2 rounded-2xl border-2 border-violet-300 bg-violet-50 px-4 py-3 min-h-[52px] transition-all hover:bg-violet-100"
                >
                  <span className="text-[13px] font-extrabold text-violet-800">
                    Strengthen the foundation first: {feedback.prerequisite.name}
                  </span>
                  <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-violet-700" />
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function LessonPlayer({
  note,
  subjectLabel,
  enhancement,
  english,
  diagnostic,
  independent,
  microCheck,
  nextLesson,
  subjectId,
  examId,
}: {
  note: RevisionNote
  subjectLabel: string
  enhancement: LessonEnhancement | null
  english?: LessonEnglish | null
  diagnostic: LessonQuestion | null
  independent: LessonQuestion[]
  microCheck: LessonQuestion | null
  nextLesson: { topic: string; href: string } | null
  subjectId: string
  examId: string | null
}) {
  const phases: Phase[] = [
    ...(diagnostic ? (['diagnostic'] as Phase[]) : []),
    'teach',
    ...(enhancement?.supported ? (['supported'] as Phase[]) : []),
    ...(independent.length > 0 ? (['independent'] as Phase[]) : []),
    'done',
  ]
  const [phaseIdx, setPhaseIdx] = useState(0)
  const phase = phases[phaseIdx] ?? 'done'

  const [revealedHints, setRevealedHints] = useState(0)
  const [supportedDone, setSupportedDone] = useState(false)
  const [results, setResults] = useState<boolean[]>([])
  const { add } = useWins()
  const [diagnosticDone, setDiagnosticDone] = useState(false)
  const [independentDone, setIndependentDone] = useState(0)
  const [microCheckDone, setMicroCheckDone] = useState(false)
  const [sectionsDone, setSectionsDone] = useState(false)
  const [twins, setTwins] = useState<LessonQuestion[]>([])
  const [twinnedIds, setTwinnedIds] = useState<Set<string>>(new Set())
  const [twinLoading, setTwinLoading] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [closeout, setCloseout] = useState<{ nextReviewAt: string | null; status?: string; streak?: number | null } | null>(null)
  const [reflectionText, setReflectionText] = useState('')
  const [reflectionSubmitted, setReflectionSubmitted] = useState(false)
  const [reflectionError, setReflectionError] = useState<string | null>(null)
  // Frozen at first render: "review in N days" must not shift under re-renders.
  const [nowMs] = useState(() => Date.now())
  // Mirrored from TeachSections so the desktop rail can show where the
  // learner is without owning the reading state.
  const [teachIndex, setTeachIndex] = useState(0)
  const [teachCompleted, setTeachCompleted] = useState<number[]>([])

  const next = () => setPhaseIdx((i) => Math.min(i + 1, phases.length - 1))

  const recordSupported = async () => {
    if (supportedDone) return
    setSupportedDone(true)
    try {
      await recordLessonAttempt({
        subjectId,
        lessonId: note.id,
        questionId: null,
        selectedAnswer: null,
        confidence: null,
        attemptType: 'supported',
      })
    } catch {
      // engagement logging must never block learning
    }
  }

  const requestTwin = async (questionId: string) => {
    if (twinLoading || twinnedIds.has(questionId)) return
    setTwinLoading(true)
    try {
      const twin = await getTwinQuestion(
        subjectId,
        [...independent.map((q) => q.id), ...twins.map((q) => q.id), questionId],
        questionId,
        examId,
      )
      if (twin) {
        setTwins((t) => [...t, twin])
        setTwinnedIds((s) => new Set(s).add(questionId))
      } else {
        // Bank exhausted: withdraw the offer silently, keep the repair.
      }
    } catch {
      // twins are enhancement; failure degrades to the repair already shown
    } finally {
      setTwinLoading(false)
    }
  }

  const finish = async () => {
    if (finishing || closeout) return
    setFinishing(true)
    try {
      // Read-only path (no bank questions yet): nothing to fold into
      // mastery. Never record a 0/total event the learner didn't take.
      if (results.length === 0) {
        setCloseout({ nextReviewAt: null })
        setFinishing(false)
        next()
        return
      }
      const correct = results.filter(Boolean).length
      const summary = await completeLesson({ subjectId, lessonId: note.id, correct, total: results.length })
      celebrateStreakIfNew(summary.streak, add)
      setCloseout(summary)
      celebrate()
    } catch {
      setCloseout({ nextReviewAt: null })
    } finally {
      setFinishing(false)
    }
    next()
  }

  const daysUntil = (iso: string | null): string | null => {
    if (!iso) return null
    const days = Math.max(0, Math.round((new Date(iso).getTime() - nowMs) / 86400000))
    return days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`
  }

  // Core sections are the lesson proper; `Go deeper:` sections are optional
  // depth and never contribute to the section cards.
  const coreSections = note.sections.filter((section) => !isDepthSection(section))
  const depthSections = note.sections.filter(isDepthSection)
  // A lesson with checks inside its section cards does not also need the
  // separate micro-check: the last card already retrieved the idea.
  const hasSectionChecks = coreSections.some((section) => Boolean(section.check))
  const teachGate = (hasSectionChecks && !sectionsDone) || (Boolean(microCheck) && !microCheckDone)

  const readMinutes = readingMinutes(
    [
      note.summary,
      note.examTip ?? '',
      ...note.sections.flatMap((s) => [...(s.paragraphs ?? []), ...s.bullets, s.takeaway ?? '']),
    ].join(' '),
  )
  // The cover belongs to the subject; the exact shade and mark tilt belong
  // to the topic, so two Biology lessons are recognisably different.
  const look = getSubjectLook(note.subject, note.slug)
  const HeroIcon = look.icon

  return (
    <div className="mx-auto max-w-6xl">
      {phase === 'teach' ? (
        <section className={`relative overflow-hidden rounded-[28px] px-6 py-8 text-white sm:px-10 sm:py-10 ${look.hero}`}>
          <div className="relative z-10 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] ${look.pill}`}>
                <HeroIcon className="h-3 w-3" aria-hidden="true" />
                {subjectLabel}
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/50">· Lesson</span>
            </div>
            <h1 className="mt-4 font-display text-[2.1rem] font-semibold leading-[1.05] sm:text-[3rem]">{note.topic}</h1>
            <p className="mt-3 max-w-xl text-[15px] font-semibold leading-relaxed text-white/70">
              <GlossText text={note.summary} />
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5 text-[12px] font-bold text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {readMinutes} min read
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Rows3 className="h-3.5 w-3.5" aria-hidden="true" /> {coreSections.length} sections
              </span>
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -right-8 top-1/2 hidden -translate-y-1/2 sm:block">
            <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-white/10">
              <div className="absolute h-44 w-44 rounded-full border border-dashed border-white/15" />
              <span className="absolute right-9 top-12 h-1.5 w-1.5 rounded-full bg-white/40" />
              <span className="absolute bottom-14 left-8 text-lg font-light text-white/40">+</span>
              <HeroIcon className={`relative h-28 w-28 ${look.rotation} ${look.accent}`} strokeWidth={1} />
            </div>
          </div>
          <div className="absolute right-4 top-4 z-20">
            <ReaderSettings />
          </div>
        </section>
      ) : (
        <header className="flex items-center justify-between gap-3 border-b border-rule pb-3">
          <div className="min-w-0">
            <Link
              href={`/learn/${note.subject}`}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-moss transition-colors hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {subjectLabel}
            </Link>
            <p className="mt-0.5 truncate font-display text-lg font-medium leading-tight text-forest">{note.topic}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden flex-col items-end gap-1 sm:flex">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-moss">
                {PHASE_LABEL[phase]}
              </span>
              <PhaseDots phases={phases} current={phaseIdx} />
            </div>
            <ReaderSettings />
          </div>
        </header>
      )}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="lesson-reader mx-auto w-full">

      {/* 1 — Diagnostic: retrieve before teaching */}
      {phase === 'diagnostic' && diagnostic && (
        <section className="animate-fade-up rounded-2xl border border-rule bg-white p-5 sm:p-8" key="diagnostic">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss">Before we start</p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-forest sm:text-3xl">One question first</h2>
          <p className="mt-2 text-[15px] font-normal text-moss">Answer honestly so your starting point reflects what you know</p>
          <div className="mt-4">
            <BankQuestion
              question={diagnostic}
              attemptType="diagnostic"
              subjectId={subjectId}
              lessonId={note.id}
              ctaLabel="Check"
              onAnswered={(correct, graded) => {
                // Ungraded free-response attempts are recorded but must not
                // count as wrong in the mastery model.
                if (graded) setResults((r) => [...r, correct])
                setDiagnosticDone(true)
              }}
            />
          </div>
          {/* One action at a time: the check is the only primary action until
              it has been answered, then the way forward appears. */}
          {diagnosticDone && (
            <button
              onClick={next}
              className={`${PRIMARY} mt-6 animate-fade-up ${PRIMARY_ON}`}
            >
              Start learning <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </section>
      )}

      {/* 2 — Teach: the lesson as a page, with checks inline and full text
          on demand. Doing starts as fast as possible; reading never walls it. */}
      {phase === 'teach' && (
        <section className="animate-fade-up" key="teach">
          <div className="lesson-prose">
            <TeachSections
              summary={note.summary}
              sections={coreSections}
              onComplete={() => setSectionsDone(true)}
              onIndexChange={setTeachIndex}
              onCompletedChange={setTeachCompleted}
            />
          </div>
          {/* One shared depth module, after all core sections are read (or
              when a lesson carries no core sections at all). */}
          {depthSections.length > 0 && (sectionsDone || coreSections.length === 0) && (
            <details className="group mt-10 border-t border-rule pt-6">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold text-forest">
                  <Lightbulb className="h-4 w-4 shrink-0 text-moss" aria-hidden="true" />
                  Go deeper
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-moss">
                  <span className="group-open:hidden">Show more</span>
                  <span className="hidden group-open:inline">Show less</span>
                  <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                </span>
              </summary>
              <div className="lesson-prose mt-4 space-y-7">
                {depthSections.map((section, sectionIndex) => (
                  <SectionText
                    key={sectionIndex}
                    section={{ ...section, heading: depthTitle(section.heading) }}
                  />
                ))}
              </div>
            </details>
          )}
          {microCheck && !hasSectionChecks && !microCheckDone && (
            <div className="mt-10 rounded-2xl border border-rule bg-white p-5 sm:p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss">Check your understanding</p>
              <div className="mt-4">
                <BankQuestion
                  question={microCheck}
                  attemptType="supported"
                  subjectId={subjectId}
                  lessonId={note.id}
                  ctaLabel="Check"
                  onAnswered={(correct, graded) => {
                    // A free-response micro-check cannot be gated on
                    // correctness, so the gate becomes "attempted".
                    if (graded ? correct : true) setMicroCheckDone(true)
                  }}
                />
              </div>
            </div>
          )}
          {note.examTip && (
            <aside className="mt-8 rounded-xl bg-sun/20 px-4 py-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-forest/70">Exam tip</p>
              <p className="mt-1 text-[15px] font-medium leading-relaxed text-forest"><GlossText text={note.examTip as string} /></p>
            </aside>
          )}
          {enhancement?.workedExamples?.map((example, i) => (
            <WorkedExample key={i} example={example} />
          ))}
          {enhancement?.vocabulary && enhancement.vocabulary.length > 0 && (
            <div className="mt-10">
              <h3 className="font-display text-xl font-medium text-forest">Words to own</h3>
              <p className="mt-1 text-sm font-semibold text-moss">
                You get a plain meaning, a contrast word, and a sentence for each word, so say each sentence aloud once
              </p>
              <dl className="mt-4 divide-y divide-rule">
                {enhancement.vocabulary.map((w) => (
                  <div key={w.word} className="py-4">
                    <dt className="font-display text-base font-medium text-forest"><GlossText text={w.word as string} /></dt>
                    <dd className="mt-1 text-sm font-semibold text-moss">
                      <GlossText text={w.definition as string} />
                      <span className="text-moss/70"> · It does not mean <GlossText text={w.contrast as string} /></span>
                    </dd>
                    <dd className="mt-1.5 text-sm italic font-semibold text-forest/80">“<GlossText text={w.sentence as string} />”</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {english && (english.passages.length > 0 || english.pairs.length > 0 || english.rebuilds.length > 0 || english.reflections.length > 0) && (
            <div className="mt-10 space-y-4">
              <h3 className="font-display text-xl font-medium text-forest">Now use it</h3>
              {english.passages.map((p, i) => (
                <PassageReader
                  key={i}
                  passage={p}
                  onAnswered={(ok) => setResults((prev) => [...prev, ok])}
                />
              ))}
              {english.pairs.map((pair, i) => (
                <PairComparator
                  key={i}
                  pair={pair}
                  onAnswered={(ok) => setResults((prev) => [...prev, ok])}
                />
              ))}
              {english.rebuilds.map((item, i) => (
                <RebuildCard key={i} item={item} />
              ))}
              {english.reflections.map((item, i) => (
                <ReflectionCard key={i} item={item} />
              ))}
            </div>
          )}
          <button
            onClick={next}
            disabled={teachGate}
            className={`${PRIMARY} mt-10 ${teachGate ? PRIMARY_OFF : PRIMARY_ON}`}
          >
            Try it yourself <ArrowRight className="h-4 w-4" />
          </button>

          {nextLesson && (
            <Link
              href={nextLesson.href}
              className="group mt-4 flex items-center justify-between gap-4 rounded-2xl bg-sage p-5 transition-colors hover:bg-sage-deep"
            >
              <span className="min-w-0">
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest/60">Up next</span>
                <span className="mt-1 block truncate font-display text-lg font-semibold text-forest">{nextLesson.topic}</span>
              </span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-forest shadow-sm transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          )}
        </section>
      )}

      {/* 3 — Supported attempt: hints on demand */}
      {phase === 'supported' && enhancement?.supported && (
        <section className="animate-fade-up rounded-2xl border border-rule bg-white p-5 sm:p-8" key="supported">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss">Guided try</p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-forest sm:text-3xl">Your turn, with hints</h2>
          <p className="mt-3 text-lg font-normal leading-relaxed text-forest"><MathText text={enhancement.supported.question as string} /></p>
          <div className="mt-6 space-y-3">
            {revealedHints > 0 && revealedHints <= enhancement.supported.hints.length && (
              <div className="rounded-xl bg-sage p-4 animate-pop">
                <div className="flex gap-2.5">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <p className="text-sm font-bold text-forest">Hint {revealedHints}: <MathText text={enhancement.supported.hints[revealedHints - 1] as string} /></p>
                </div>
              </div>
            )}
            {revealedHints < enhancement.supported.hints.length ? (
              <button
                onClick={() => setRevealedHints((n) => n + 1)}
                className="w-full rounded-full border border-dashed border-forest/25 py-3 text-sm font-extrabold text-forest min-h-[52px] cursor-pointer transition-colors hover:border-forest/50 hover:bg-sage"
              >
                {revealedHints === 0 ? 'Do you want a hint?' : 'Show me the next hint →'} ({revealedHints}/{enhancement.supported.hints.length} used)
              </button>
            ) : (
              <p className="text-xs font-bold text-moss">You have used all the hints, so work it through and then move on</p>
            )}
          </div>
          <button
            onClick={() => { void recordSupported(); next() }}
            className={`${PRIMARY} mt-8 ${PRIMARY_ON}`}
          >
            Attempt it alone <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* 5 — Independent: no support, with calibration. A wrong answer
          earns one checkout twin (same skill, new question). */}
      {phase === 'independent' && (
        <section className="animate-fade-up rounded-2xl border border-rule bg-white p-5 sm:p-8" key="independent">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-moss">On your own</p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-forest sm:text-3xl">Prove it with no help this time</h2>
          <div className="mt-6 space-y-8">
            {[...independent, ...twins].map((q, i) => (
              <div key={q.id} className={i > 0 ? 'border-t border-rule pt-8' : ''}>
                <BankQuestion
                  question={q}
                  attemptType="independent"
                  subjectId={subjectId}
                  lessonId={note.id}
                  ctaLabel="Check"
                  onAnswered={(correct, graded) => {
                    setIndependentDone((n) => n + 1)
                    if (graded) setResults((r) => [...r, correct])
                  }}
                  onWrong={(qid) => {
                    requestTwin(qid)
                  }}
                />
              </div>
            ))}
          </div>
          <button
            onClick={finish}
            disabled={finishing || independentDone < independent.length + twins.length}
            className={`${PRIMARY} mt-8 ${finishing || independentDone < independent.length + twins.length ? PRIMARY_OFF : PRIMARY_ON}`}
          >
            {finishing ? 'Wrapping up your lesson' : `Finish lesson${independentDone < independent.length + twins.length ? ` (${independentDone}/${independent.length + twins.length} checked)` : ''}`} <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* 6 — Close-out */}
      {phase === 'done' && (
        <section className="animate-pop-in rounded-2xl border border-rule bg-white p-5 text-center sm:p-8">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage text-forest">
            <CheckCircle className="h-8 w-8" strokeWidth={2.5} />
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold text-forest sm:text-4xl">Lesson finished</h2>
          <p className="mt-2 text-[15px] font-normal text-moss">
            {results.length > 0
              ? `You got ${results.filter(Boolean).length} of ${results.length} checks right`
              : 'You worked through the whole lesson, from the diagnostic to the practice'}
          </p>
          {closeout?.nextReviewAt && (
            <p className="mt-1 text-sm font-bold text-emerald-700">
              This comes back for review {daysUntil(closeout.nextReviewAt)}
            </p>
          )}
          {!reflectionSubmitted && (
            <div className="mx-auto mt-8 max-w-md text-left">
              <h3 className="font-display text-xl font-medium text-forest">Teach it to someone else</h3>
              <p className="mt-1 text-sm font-semibold text-moss">
                Explain this concept in your own words, as if you are teaching a friend who missed class
              </p>
              <textarea
                value={reflectionText}
                onChange={(e) => setReflectionText(e.target.value)}
                placeholder="Write your explanation here"
                className="mt-3 w-full rounded-xl border border-rule bg-white px-4 py-3 text-sm min-h-[56px] focus:border-forest focus:outline-none focus:ring-4 focus:ring-forest/5"
                rows={3}
              />
              {reflectionError && (
                <p role="alert" className="mt-2 text-sm font-bold text-red-700">{reflectionError}</p>
              )}
              <button
                onClick={async () => {
                  if (!reflectionText.trim()) return
                  setReflectionError(null)
                  try {
                    await saveLessonReflection({ lessonId: note.id, explanation: reflectionText })
                    setReflectionSubmitted(true)
                  } catch {
                    // Best-effort: never block navigation, but say it did not save.
                    setReflectionError('We could not save that explanation, so check your connection and try again')
                  }
                }}
                disabled={!reflectionText.trim()}
                className={`${PRIMARY} mt-3 ${reflectionText.trim() ? PRIMARY_ON : PRIMARY_OFF}`}
              >
                Save explanation
              </button>
            </div>
          )}
          {reflectionSubmitted && (
            <p className="mx-auto mt-8 max-w-md rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
              Your answer is saved, and thanks for putting it in your own words
            </p>
          )}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={`/practice?subject=${encodeURIComponent(note.subject)}`}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-extrabold text-lime hover:bg-forest-deep"
            >
              <Target className="h-4 w-4" />
              Practise this topic
            </Link>
            {nextLesson ? (
              <Link
                href={nextLesson.href}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-rule bg-white px-6 py-3 text-sm font-extrabold text-moss hover:border-forest/30"
              >
                Next: {nextLesson.topic}
              </Link>
            ) : (
              <Link
                href={`/learn/${note.subject}`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-rule bg-white px-6 py-3 text-sm font-extrabold text-moss hover:border-forest/30"
              >
                Back to {getSubjectLabel(note.subject as SubjectSlug)}
              </Link>
            )}
          </div>
        </section>
      )}
      </div>

      {/* Desktop rail: the lesson outline, mirroring the reading column. */}
      <aside className="hidden xl:block">
        <div className="sticky top-24">
          <div className="rounded-2xl border border-rule bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-lg font-semibold text-forest">Lesson outline</p>
              <span className="shrink-0 rounded-full bg-sage px-2.5 py-1 text-[10px] font-extrabold text-forest">
                {teachCompleted.length} / {coreSections.length} complete
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sage">
              <div
                className="h-full rounded-full bg-forest transition-all duration-300"
                style={{ width: `${coreSections.length ? (teachCompleted.length / coreSections.length) * 100 : 0}%` }}
              />
            </div>
            <ol className="mt-3 space-y-1">
              {coreSections.map((section, i) => {
                const active = phase === 'teach' && i === teachIndex
                const done = teachCompleted.includes(i)
                return (
                  <li
                    key={i}
                    aria-current={active ? 'step' : undefined}
                    className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${active ? 'bg-sage' : ''}`}
                  >
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold ${
                      done || active ? 'bg-forest text-lime' : 'bg-sage text-forest/70'
                    }`}>
                      {done ? <Check className="h-3 w-3" strokeWidth={3} /> : String(i + 1).padStart(2, '0')}
                    </span>
                    <span className={`min-w-0 text-[13px] font-bold leading-snug ${active ? 'text-forest' : 'text-moss'}`}>
                      {section.heading || (i === 0 ? 'Introduction' : `Section ${i + 1}`)}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </aside>
      </div>

      <Link
        href="/faq"
        aria-label="Get help"
        className="fixed bottom-24 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-forest text-lime shadow-float transition-transform hover:-translate-y-0.5 lg:bottom-6 lg:right-6"
      >
        <HelpCircle className="h-5 w-5" />
      </Link>
    </div>
  )
}
