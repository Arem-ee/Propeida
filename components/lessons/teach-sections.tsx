'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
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
 * The page owns the reading voice (width, leading, text size via the Aa
 * panel). This component never wraps teaching text in a card: interactive
 * checks are the only bounded surfaces, because they are the only thing the
 * learner acts on.
 */
export type TeachSectionData = NoteSection

export type { SectionCheck }

/** Tappable segments - backward jumps free, forward jumps unlock as the learner advances. */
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
              i <= current ? 'bg-ink' : 'bg-ink/10'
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
    <blockquote className="mt-6 border-l-4 border-lime pl-4 animate-pop-in">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
        The line to keep
      </p>
      <p className="mt-1 text-[1.05rem] font-bold leading-snug text-ink">
        <GlossText text={section.takeaway} />
      </p>
    </blockquote>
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
    <div className="mt-6 rounded-2xl bg-cream/70 p-4 sm:p-5">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
        10-second check
      </p>
      <p className="mt-1.5 text-base font-extrabold leading-snug text-ink">
        <GlossText text={check.question} />
      </p>
      <div className="mt-3 space-y-2">
        {check.options.map((option, i) => {
          const isChosen = chosen === i
          const isAnswer = check.answer === i
          const style = !answered
            ? 'border-ink/10 bg-white text-ink hover:border-ink/30'
            : isAnswer
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : isChosen
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-transparent bg-white/60 text-ink-soft'
          return (
            <button
              key={i}
              type="button"
              onClick={() => !answered && onChoose(i)}
              disabled={answered}
              aria-pressed={isChosen}
              className={`flex w-full min-h-[44px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-[0.9375rem] font-bold leading-snug transition-all pressable ${style} ${
                answered ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold ${
                answered && isAnswer ? 'bg-emerald-500 text-white' : 'bg-cream text-ink-soft'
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
          <p key={i} className="mt-5 text-[1.0625rem] font-semibold text-ink">
            <GlossText text={paragraph} />
          </p>
        )
      ))}
      {section.bullets.length > 0 && (
        <ul className="mt-4 space-y-2">
          {section.bullets.map((b, i) => (
            <li key={i} className="flex gap-2.5 text-[0.9375rem] font-semibold text-ink-soft">
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-lime-deep" aria-hidden="true" />
              <GlossText text={b} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function TeachSections({
  summary,
  sections,
  onComplete,
  onIndexChange,
  onVisitedChange,
  onModeChange,
}: {
  summary: string
  sections: TeachSectionData[]
  /** Called once the learner reaches the recap (or finishes read-all mode). */
  onComplete?: () => void
  /** Lets the lesson rail mirror the current section without owning it. */
  onIndexChange?: (index: number) => void
  /** The furthest section reached, for the rail's completion states. */
  onVisitedChange?: (visited: number) => void
  onModeChange?: (mode: 'cards' | 'all') => void
}) {
  // The page is the default: a lesson is something you read, not something
  // you click through. Section pacing stays one tap away for learners who
  // want it.
  const [mode, setMode] = useState<'cards' | 'all'>('all')
  const [index, setIndex] = useState(0)
  const [maxVisited, setMaxVisited] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [finished, setFinished] = useState(false)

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
    onModeChange?.(mode)
  }, [mode, onModeChange])

  const section = sections[index]
  const chosen = answers[index]
  const canAdvance = !section?.check || chosen !== undefined

  if (sections.length === 0) {
    return (
      <div className="mt-4">
        <p className="text-[15px] font-semibold leading-relaxed text-ink-soft">{summary}</p>
      </div>
    )
  }

  if (!section) return null

  const finish = () => {
    setFinished(true)
    onComplete?.()
  }

  if (finished) {
    const recap = sections
      .map((s) => s.takeaway ?? s.bullets[0])
      .filter((line): line is string => Boolean(line))
      .slice(0, 3)
    return (
      <div className="mt-8 text-center">
        <p className="font-display text-xl font-medium text-ink">Quick recap</p>
        <ul className="mx-auto mt-4 max-w-md space-y-2.5 text-left">
          {recap.map((line, i) => (
            <li key={i} className="flex gap-2.5 text-sm font-bold leading-relaxed text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-deep" aria-hidden="true" />
              {line}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => {
            setFinished(false)
            setIndex(0)
            setMaxVisited(0)
            setAnswers({})
          }}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-soft underline underline-offset-2"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Read the sections again
        </button>
      </div>
    )
  }

  return (
    <div>
      {/* One quiet orientation line and a pacing choice. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
          {mode === 'all'
            ? `${sections.length} section${sections.length === 1 ? '' : 's'}`
            : `Section ${index + 1} of ${sections.length}`}
        </p>
        <div className="inline-flex rounded-full bg-cream p-1">
          <button
            type="button"
            onClick={() => setMode('all')}
            aria-pressed={mode === 'all'}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition-all pressable ${
              mode === 'all' ? 'bg-white text-ink shadow-card' : 'text-ink-soft hover:text-ink'
            }`}
          >
            Read all
          </button>
          <button
            type="button"
            onClick={() => setMode('cards')}
            aria-pressed={mode === 'cards'}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition-all pressable ${
              mode === 'cards' ? 'bg-white text-ink shadow-card' : 'text-ink-soft hover:text-ink'
            }`}
          >
            Section by section
          </button>
        </div>
      </div>
      {mode === 'cards' && (
        // On desktop the lesson rail already shows this progress, so the
        // in-flow bar is only needed while the rail is hidden.
        <div className="mt-3 xl:hidden">
          <Progress current={index} total={sections.length} maxVisited={maxVisited} onJump={setIndex} />
        </div>
      )}

      {mode === 'all' ? (
        <div className="mt-8 space-y-12">
          {sections.map((s, i) => (
            <section key={i}>
              {s.heading && (
                <h3 className="font-display text-2xl font-semibold leading-snug text-ink">{s.heading}</h3>
              )}
              <SectionBody section={s} />
              {s.visual && <LessonVisualBlock visual={s.visual} />}
              <Takeaways section={s} />
            </section>
          ))}
          <button
            type="button"
            onClick={finish}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3 text-sm font-extrabold text-lime min-h-[48px] hover:bg-black"
          >
            I&apos;ve read this <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-6">
          <div className="animate-fade-up" key={index}>
            {section.heading && (
              <h3 className="font-display text-[1.6rem] font-semibold leading-snug text-ink">
                {section.heading}
              </h3>
            )}
            <SectionBody section={section} />
            {section.visual && <LessonVisualBlock visual={section.visual} />}
            <Takeaways section={section} />
            {section.check && (
              <CheckBlock
                check={section.check}
                chosen={chosen}
                onChoose={(choice) => setAnswers((a) => ({ ...a, [index]: choice }))}
              />
            )}
          </div>

          <div className="mt-8 flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                className="rounded-full border border-ink/10 bg-white px-5 py-2.5 text-sm font-extrabold text-ink-soft min-h-[48px] hover:bg-cream pressable"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (index + 1 < sections.length) setIndex((i) => i + 1)
                else finish()
              }}
              disabled={!canAdvance}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-extrabold min-h-[48px] transition-colors pressable ${
                canAdvance ? 'bg-ink text-lime hover:bg-black' : 'cursor-not-allowed bg-ink/10 text-ink/40'
              }`}
            >
              {index + 1 < sections.length ? 'Next section' : 'Recap'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
