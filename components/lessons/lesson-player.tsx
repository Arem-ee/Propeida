'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, CheckCircle, ChevronDown, Lightbulb, Target } from 'lucide-react'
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

/** One primary action style across the lesson flow. */
const PRIMARY = 'inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-extrabold transition-all'
const PRIMARY_ON = 'bg-ink text-lime hover:bg-black'
const PRIMARY_OFF = 'cursor-not-allowed bg-ink/10 text-ink/40'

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
                ? 'bg-ink text-lime'
                : 'bg-cream text-ink-soft hover:text-ink'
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
      <p className="font-display text-xl sm:text-2xl font-medium leading-snug text-ink">{question.questionText}</p>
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
                        ? 'border-ink bg-ink text-white'
                        : 'border-ink/10 bg-white hover:border-ink/30'
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold transition-all ${
                  revealed && isCorrectOpt
                    ? 'bg-emerald-500 text-white'
                    : revealed && isSel
                      ? 'bg-amber-500 text-white'
                      : isSel
                        ? 'bg-white text-ink'
                        : 'bg-cream text-ink-soft'
                }`}>
                  {opt.key}
                </span>
                <span className={`text-[15px] font-bold ${isSel && !revealed ? 'text-white' : 'text-ink'}`}>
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
            className="w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-sm min-h-[56px] focus:border-ink focus:outline-none focus:ring-4 focus:ring-ink/5"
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
  const [teachVisited, setTeachVisited] = useState(0)
  const [teachMode, setTeachMode] = useState<'cards' | 'all'>('all')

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

  return (
    <div className="lesson-grid mx-auto max-w-6xl">
      <div className="lesson-reader mx-auto w-full">
      <header className="sticky top-16 z-30 mb-8 border-b border-ink/5 bg-paper/85 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/learn/${note.subject}`}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {subjectLabel}
            </Link>
            <p className="mt-0.5 truncate font-display text-lg font-medium leading-tight text-ink">{note.topic}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {/* Below xl the header is the only phase indicator. On desktop
                the rail says it once, in more detail. */}
            <div className="hidden flex-col items-end gap-1 sm:flex xl:hidden">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                {PHASE_LABEL[phase]}
              </span>
              <PhaseDots phases={phases} current={phaseIdx} />
            </div>
            <ReaderSettings />
          </div>
        </div>
      </header>

      {/* 1 — Diagnostic: retrieve before teaching */}
      {phase === 'diagnostic' && diagnostic && (
        <section className="animate-fade-up" key="diagnostic">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">Before we start</p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">One question first</h2>
          <p className="mt-2 text-base font-semibold text-ink-soft">Answer honestly so your starting point reflects what you know</p>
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
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">Lesson</p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] text-ink sm:text-[2.6rem]">{note.topic}</h1>
          <p className="mt-3 text-lg font-semibold leading-relaxed text-ink-soft">
            <GlossText text={note.summary} />
          </p>
          <div className="lesson-prose mt-8">
            <TeachSections
              summary={note.summary}
              sections={coreSections}
              onComplete={() => setSectionsDone(true)}
              onIndexChange={setTeachIndex}
              onVisitedChange={setTeachVisited}
              onModeChange={setTeachMode}
            />
          </div>
          {/* One shared depth module, after all core sections are read (or
              when a lesson carries no core sections at all). */}
          {depthSections.length > 0 && (sectionsDone || coreSections.length === 0) && (
            <details className="group mt-10 border-t border-ink/10 pt-6">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-extrabold text-ink">
                  <Lightbulb className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
                  Go deeper
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-ink-soft">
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
            <div className="mt-10">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">Check your understanding</p>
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
            <aside className="mt-10 border-l-4 border-sun pl-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Exam tip</p>
              <p className="mt-1 text-base font-semibold leading-relaxed text-ink"><GlossText text={note.examTip as string} /></p>
            </aside>
          )}
          {enhancement?.workedExamples?.map((example, i) => (
            <WorkedExample key={i} example={example} />
          ))}
          {enhancement?.vocabulary && enhancement.vocabulary.length > 0 && (
            <div className="mt-10">
              <h3 className="font-display text-xl font-medium text-ink">Words to own</h3>
              <p className="mt-1 text-sm font-semibold text-ink-soft">
                You get a plain meaning, a contrast word, and a sentence for each word, so say each sentence aloud once
              </p>
              <dl className="mt-4 divide-y divide-ink/5">
                {enhancement.vocabulary.map((w) => (
                  <div key={w.word} className="py-4">
                    <dt className="font-display text-base font-medium text-ink"><GlossText text={w.word as string} /></dt>
                    <dd className="mt-1 text-sm font-semibold text-ink-soft">
                      <GlossText text={w.definition as string} />
                      <span className="text-ink-soft/70"> · It does not mean <GlossText text={w.contrast as string} /></span>
                    </dd>
                    <dd className="mt-1.5 text-sm italic font-semibold text-ink">“<GlossText text={w.sentence as string} />”</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {english && (english.passages.length > 0 || english.pairs.length > 0 || english.rebuilds.length > 0 || english.reflections.length > 0) && (
            <div className="mt-10 space-y-4">
              <h3 className="font-display text-xl font-medium text-ink">Now use it</h3>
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
        </section>
      )}

      {/* 3 — Supported attempt: hints on demand */}
      {phase === 'supported' && enhancement?.supported && (
        <section className="animate-fade-up" key="supported">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">Guided try</p>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">Your turn, with hints</h2>
          <p className="mt-3 text-lg font-semibold leading-relaxed text-ink"><MathText text={enhancement.supported.question as string} /></p>
          <div className="mt-6 space-y-3">
            {revealedHints > 0 && revealedHints <= enhancement.supported.hints.length && (
              <div className="rounded-2xl bg-cream p-4 animate-pop">
                <div className="flex gap-2.5">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                  <p className="text-sm font-bold text-ink">Hint {revealedHints}: <MathText text={enhancement.supported.hints[revealedHints - 1] as string} /></p>
                </div>
              </div>
            )}
            {revealedHints < enhancement.supported.hints.length ? (
              <button
                onClick={() => setRevealedHints((n) => n + 1)}
                className="w-full rounded-full border border-dashed border-ink/25 py-3 text-sm font-extrabold text-ink min-h-[52px] cursor-pointer transition-colors hover:border-ink/50 hover:bg-white"
              >
                {revealedHints === 0 ? 'Do you want a hint?' : 'Show me the next hint →'} ({revealedHints}/{enhancement.supported.hints.length} used)
              </button>
            ) : (
              <p className="text-xs font-bold text-ink-soft">You have used all the hints, so work it through and then move on</p>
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
        <section className="animate-fade-up" key="independent">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">On your own</p>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">Prove it with no help this time</h2>
          <div className="mt-6 space-y-8">
            {[...independent, ...twins].map((q, i) => (
              <div key={q.id} className={i > 0 ? 'border-t border-ink/10 pt-8' : ''}>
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
        <section className="animate-pop-in text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lime text-ink">
            <CheckCircle className="h-8 w-8" strokeWidth={2.5} />
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold text-ink sm:text-4xl">Lesson finished</h2>
          <p className="mt-2 text-base font-semibold text-ink-soft">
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
              <h3 className="font-display text-xl font-medium text-ink">Teach it to someone else</h3>
              <p className="mt-1 text-sm font-semibold text-ink-soft">
                Explain this concept in your own words, as if you are teaching a friend who missed class
              </p>
              <textarea
                value={reflectionText}
                onChange={(e) => setReflectionText(e.target.value)}
                placeholder="Write your explanation here"
                className="mt-3 w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-sm min-h-[56px] focus:border-ink focus:outline-none focus:ring-4 focus:ring-ink/5"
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
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-extrabold text-lime hover:bg-black"
            >
              <Target className="h-4 w-4" />
              Practise this topic
            </Link>
            {nextLesson ? (
              <Link
                href={nextLesson.href}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-ink/10 bg-white px-6 py-3 text-sm font-extrabold text-ink-soft hover:border-ink/30"
              >
                Next: {nextLesson.topic}
              </Link>
            ) : (
              <Link
                href={`/learn/${note.subject}`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-ink/10 bg-white px-6 py-3 text-sm font-extrabold text-ink-soft hover:border-ink/30"
              >
                Back to {getSubjectLabel(note.subject as SubjectSlug)}
              </Link>
            )}
          </div>
        </section>
      )}
      </div>

      {/* Desktop rail: composition, not more content. It answers three
          questions the reading column cannot show at once: where you are,
          what the lesson covers, and what comes after. */}
      <aside className="hidden xl:block">
        <div className="sticky top-24 space-y-4">
          {/* One outline, not three trackers: where you are, then what the
              lesson covers. Sections collapse so the rail stays calm. */}
          <div className="rounded-2xl bg-white p-5 shadow-card">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Lesson outline</p>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft/70">
                Step {phaseIdx + 1} of {phases.length}
              </span>
            </div>
            <p className="mt-1 font-display text-lg font-medium leading-tight text-ink">{PHASE_LABEL[phase]}</p>

            {phase === 'teach' && teachMode === 'cards' && coreSections.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  <span>Section {Math.min(teachVisited + 1, coreSections.length)} of {coreSections.length}</span>
                  <span>{Math.round((Math.min(teachVisited + 1, coreSections.length) / coreSections.length) * 100)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream">
                  <div
                    className="h-full rounded-full bg-ink transition-all duration-300"
                    style={{ width: `${(Math.min(teachVisited + 1, coreSections.length) / coreSections.length) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {coreSections.length > 0 && (
              <details className="group mt-3 border-t border-ink/5 pt-3" open>
                <summary className="flex cursor-pointer list-none items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  Sections
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                </summary>
                <ol className="mt-2.5 space-y-2">
                  {coreSections.map((section, i) => {
                    const trackable = phase === 'teach' && teachMode === 'cards'
                    const current = trackable && i === teachIndex
                    const visited = trackable && i <= teachVisited
                    return (
                      <li key={i} className="flex gap-2.5 text-xs font-bold">
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold ${
                          current
                            ? 'bg-lime text-ink'
                            : visited
                              ? 'bg-ink text-lime'
                              : 'bg-cream text-ink-soft/60'
                        }`}>
                          {visited && !current ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : i + 1}
                        </span>
                        <span className={`min-w-0 pt-0.5 ${current ? 'text-ink' : visited ? 'text-ink-soft' : 'text-ink-soft/60'}`}>
                          {section.heading || (i === 0 ? 'Introduction' : `Section ${i + 1}`)}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </details>
            )}
          </div>

          {nextLesson && (
            <Link href={nextLesson.href} className="group block rounded-2xl bg-ink p-5 text-white shadow-card">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-lime">After this</p>
              <p className="mt-1 font-display text-base font-medium leading-snug">{nextLesson.topic}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-white/60 transition-colors group-hover:text-white">
                Next lesson <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}
        </div>
      </aside>
    </div>
  )
}
