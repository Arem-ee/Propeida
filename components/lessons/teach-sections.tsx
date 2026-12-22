'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, CheckCircle2, Columns2, List, Sparkles, XCircle } from 'lucide-react'
import type { NoteSection, SectionCheck } from '@/lib/notes'
import LessonVisualBlock from './visuals'
import { GlossText } from './gloss-text'
import { MascotExplains } from '@/components/celebrations/speech-bubble'
import { WorkedSteps } from '@/components/celebrations/worked-steps'
import { MascotWalkthrough } from '@/components/celebrations/mascot-walkthrough'
import type { WorkedStep } from '@/lib/lessons'
import { MathText, isMathOnly } from './math-text'

/**
 * The core reading flow: one concept per lesson, read as a page. Sections
 * flow continuously by default; a learner who prefers pacing can switch to
 * section-by-section, where each section ends with its ten-second check.
 *
 * Depth is deliberately absent here: `Go deeper:` sections stay in the
 * player's collapsed disclosure and never enter this flow.
 *
 * A section is marked complete by the learner, and completion is what feeds
 * the lesson outline. The two pacing modes share one active-section index,
 * so switching modes never loses the learner's place.
 */
export type TeachSectionData = NoteSection

export type { SectionCheck }

function Progress({
  current,
  total,
  maxVisited,
  onJump,
}: {
  current: number
  total: number
  maxVisited: number
  onJump: (index: number) => void
}) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="Lesson sections">
      {Array.from({ length: total }).map((_, i) => {
        const visited = i <= maxVisited
        return (
          <button
            key={i}
            type="button"
            disabled={!visited}
            onClick={() => visited && onJump(i)}
            aria-current={i === current ? 'step' : undefined}
            aria-label={`Section ${i + 1}`}
            className={`h-1.5 flex-1 cursor-pointer rounded-full transition-all disabled:cursor-not-allowed ${
              i <= current ? 'bg-forest' : 'bg-forest/10'
            } ${visited ? '' : 'opacity-60'}`}
          />
        )
      })}
    </div>
  )
}

function Takeaways({ section }: { section: TeachSectionData }) {
  if (!section.takeaway) return null
  return (
    <div className="mt-6 flex items-start gap-3 rounded-xl bg-sage px-4 py-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-forest">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-extrabold text-forest">Key takeaway</p>
        <p className="mt-0.5 text-sm font-medium leading-relaxed text-forest/80">
          <GlossText text={section.takeaway} />
        </p>
      </div>
    </div>
  )
}

function CheckBlock({
  check,
  chosen,
  onChoose,
}: {
  check: SectionCheck
  chosen: number | undefined
  onChoose: (index: number) => void
}) {
  const answered = chosen !== undefined
  const correct = answered && chosen === check.answer
  return (
    <div className="mt-6 rounded-xl bg-[#f6f8f1] p-4 sm:p-5">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-forest/60">
        10-second check
      </p>
      <p className="mt-1.5 text-[15px] font-bold leading-snug text-forest">
        <GlossText text={check.question} />
      </p>
      <div className="mt-3 space-y-2">
        {check.options.map((option, i) => {
          const isChosen = chosen === i
          const isAnswer = check.answer === i
          const style = !answered
            ? 'border-rule bg-white text-forest hover:border-forest/30'
            : isAnswer
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : isChosen
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-transparent bg-white/60 text-moss'
          return (
            <button
              key={i}
              type="button"
              onClick={() => !answered && onChoose(i)}
              disabled={answered}
              aria-pressed={isChosen}
              className={`flex w-full min-h-[44px] items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold leading-snug transition-all pressable ${style} ${
                answered ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold ${
                answered && isAnswer ? 'bg-emerald-500 text-white' : 'bg-sage text-forest'
              }`}>
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1">
                <GlossText text={option} />
              </span>
              {answered && isAnswer && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              )}
              {answered && isChosen && !isAnswer && (
                <XCircle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="mt-3.5 animate-pop-in">
          <MascotExplains
            correct={correct}
            explanation={check.why
              ? `${correct ? 'You got it right' : `Not quite, the answer is ${String.fromCharCode(65 + check.answer)}`}, ${check.why}`
              : correct ? 'You got it right' : `Not quite, the answer is ${String.fromCharCode(65 + check.answer)}`}
            steps={
              check.walkthrough
                ? <MascotWalkthrough walkthrough={check.walkthrough} />
                : check.steps && check.steps.length > 0
                  ? <WorkedSteps steps={check.steps as WorkedStep[]} />
                  : (
                  <span className="text-sm font-semibold leading-relaxed text-ink-soft">
                    {correct ? 'You got it right' : `Not quite, the answer is ${String.fromCharCode(65 + check.answer)}`}
                    {check.why ? <>, <GlossText text={check.why} /></> : null}
                  </span>
                )
            }
          />
        </div>
      )}
    </div>
  )
}

function SectionBody({ section }: { section: TeachSectionData }) {
  return (
    <>
      {(section.paragraphs ?? []).map((paragraph, i) => (
        isMathOnly(paragraph) ? (
          <MathText key={i} text={paragraph} display />
        ) : (
          <p key={i} className="mt-4 text-[15px] font-normal text-moss">
            <GlossText text={paragraph} />
          </p>
        )
      ))}
      {section.bullets.length > 0 && (
        <ul className="mt-4 space-y-2">
          {section.bullets.map((b, i) => (
            <li key={i} className="flex gap-2.5 text-[15px] font-normal text-moss">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest/40" aria-hidden="true" />
              <GlossText text={b} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** One section, as the reference card: eyebrow, heading, prose, takeaway. */
function SectionCard({
  section,
  index,
  completed,
  onMarkComplete,
  showCheck,
  chosen,
  onChoose,
}: {
  section: TeachSectionData
  index: number
  completed: boolean
  onMarkComplete: (index: number) => void
  showCheck?: boolean
  chosen?: number
  onChoose?: (choice: number) => void
}) {
  return (
    <article className={`rounded-2xl border bg-white p-5 transition-colors sm:p-8 ${
      completed ? 'border-sage-deep' : 'border-rule'
    }`}>
      <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-moss">
        <span className="h-px w-5 bg-forest/40" aria-hidden="true" />
        Section {String(index + 1).padStart(2, '0')}
      </p>
      {(section.heading || index === 0) && (
        <h3 className="mt-3 font-display text-[1.7rem] font-semibold leading-[1.15] text-forest sm:text-[2rem]">
          {section.heading || 'Introduction'}
        </h3>
      )}
      <SectionBody section={section} />
      {section.visual && <LessonVisualBlock visual={section.visual} />}
      <Takeaways section={section} />
      {showCheck && section.check && onChoose && (
        <CheckBlock check={section.check} chosen={chosen} onChoose={onChoose} />
      )}
      <button
        type="button"
        onClick={() => onMarkComplete(index)}
        disabled={completed}
        aria-pressed={completed}
        className={`mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-extrabold transition-colors ${
          completed
            ? 'cursor-default bg-forest text-lime'
            : 'cursor-pointer bg-sage text-forest hover:bg-sage-deep pressable'
        }`}
      >
        <Check className="h-4 w-4" aria-hidden="true" />
        {completed ? 'Section complete' : 'Mark section complete'}
      </button>
    </article>
  )
}

export default function TeachSections({
  summary,
  sections,
  onComplete,
  onIndexChange,
  onVisitedChange,
  onCompletedChange,
  onModeChange,
}: {
  summary: string
  sections: TeachSectionData[]
  /** Called once every section is marked complete. */
  onComplete?: () => void
  /** Lets the lesson rail mirror the current section without owning it. */
  onIndexChange?: (index: number) => void
  /** The furthest section reached, for the rail's completion states. */
  onVisitedChange?: (visited: number) => void
  /** Which sections are complete, for the outline's count and ticks. */
  onCompletedChange?: (completed: number[]) => void
  onModeChange?: (mode: 'cards' | 'all') => void
}) {
  // The page is the default: a lesson is something you read, not something
  // you click through. Section pacing stays one tap away for learners who
  // want it.
  const [mode, setMode] = useState<'cards' | 'all'>('all')
  const [index, setIndex] = useState(0)
  const [maxVisited, setMaxVisited] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [completed, setCompleted] = useState<Set<number>>(new Set())
  const sectionRefs = useRef<(HTMLElement | null)[]>([])
  const previousMode = useRef(mode)

  useEffect(() => {
    setMaxVisited((max) => Math.max(max, index))
  }, [index])

  useEffect(() => {
    onIndexChange?.(index)
  }, [index, onIndexChange])

  useEffect(() => {
    onVisitedChange?.(Math.max(maxVisited, index))
  }, [index, maxVisited, onVisitedChange])

  useEffect(() => {
    onCompletedChange?.([...completed].sort((a, b) => a - b))
  }, [completed, onCompletedChange])

  useEffect(() => {
    onModeChange?.(mode)
  }, [mode, onModeChange])

  // Continuous reading has no page boundary, so the section in view is the
  // active one: the rail and the mode toggle follow it, and switching to
  // section-by-section lands where the learner was reading.
  useEffect(() => {
    if (mode !== 'all') return
    if (typeof IntersectionObserver === 'undefined') return
    const nodes = sectionRefs.current.filter((node): node is HTMLElement => node !== null)
    if (nodes.length === 0) return
    const visible = new Map<number, boolean>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const raw = entry.target.getAttribute('data-section-index')
          const i = raw === null ? NaN : Number(raw)
          if (!Number.isNaN(i)) visible.set(i, entry.isIntersecting)
        }
        const first = [...visible.entries()]
          .filter(([, isVisible]) => isVisible)
          .map(([i]) => i)
          .sort((a, b) => a - b)[0]
        if (first !== undefined) setIndex(first)
      },
      { rootMargin: '-15% 0px -55% 0px' },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [mode, sections.length])

  // Returning from section-by-section should resume at that section, not
  // drop the learner back at the top of the page. The guard means later
  // scroll-driven index changes never move the viewport themselves.
  useEffect(() => {
    if (mode === 'all' && previousMode.current !== 'all') {
      sectionRefs.current[index]?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }
    previousMode.current = mode
  }, [mode, index])

  const section = sections[index]
  const chosen = answers[index]
  const canAdvance = !section?.check || chosen !== undefined

  if (sections.length === 0) {
    return (
      <div className="mt-4">
        <p className="text-[15px] font-normal leading-relaxed text-moss">{summary}</p>
      </div>
    )
  }

  if (!section) return null

  const markComplete = (i: number) => {
    if (completed.has(i)) return
    const next = new Set(completed).add(i)
    setCompleted(next)
    if (next.size === sections.length) onComplete?.()
  }

  const advance = () => {
    markComplete(index)
    if (index + 1 < sections.length) setIndex(index + 1)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-rule bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('all')}
            aria-pressed={mode === 'all'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all pressable ${
              mode === 'all' ? 'bg-forest text-lime shadow-sm' : 'text-moss hover:text-forest'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            Read all
          </button>
          <button
            type="button"
            onClick={() => setMode('cards')}
            aria-pressed={mode === 'cards'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all pressable ${
              mode === 'cards' ? 'bg-forest text-lime shadow-sm' : 'text-moss hover:text-forest'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            Section by section
          </button>
        </div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-moss">
          {mode === 'all'
            ? `${completed.size} of ${sections.length} complete`
            : `Section ${index + 1} of ${sections.length}`}
        </p>
      </div>

      {/* The rail carries this on desktop; on smaller screens the flow
          needs its own sense of position. */}
      <div className="mt-3 xl:hidden">
        <Progress current={index} total={sections.length} maxVisited={maxVisited} onJump={setIndex} />
      </div>

      {mode === 'all' ? (
        <div className="mt-5 space-y-4">
          {sections.map((s, i) => (
            <section
              key={i}
              ref={(node) => { sectionRefs.current[i] = node }}
              data-section-index={i}
              className="scroll-mt-28"
            >
              <SectionCard
                section={s}
                index={i}
                completed={completed.has(i)}
                onMarkComplete={markComplete}
              />
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-5">
          <div className="animate-fade-up" key={index}>
            <SectionCard
              section={section}
              index={index}
              completed={completed.has(index)}
              onMarkComplete={markComplete}
              showCheck
              chosen={chosen}
              onChoose={(choice) => setAnswers((a) => ({ ...a, [index]: choice }))}
            />
          </div>

          <div className="mt-4 flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                className="rounded-full border border-rule bg-white px-5 py-2.5 text-sm font-extrabold text-moss min-h-[48px] hover:bg-sage pressable"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={advance}
              disabled={!canAdvance}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-extrabold min-h-[48px] transition-colors pressable ${
                canAdvance ? 'bg-forest text-lime hover:bg-forest-deep' : 'cursor-not-allowed bg-forest/10 text-forest/40'
              }`}
            >
              {index + 1 < sections.length ? 'Next section' : 'Finish reading'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
