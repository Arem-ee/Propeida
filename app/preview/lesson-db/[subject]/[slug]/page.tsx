import { createClient } from '@/lib/supabase/server'
import TeachSections from '@/components/lessons/teach-sections'
import { WorkedExample } from '@/components/lessons/worked-example'
import { toLessonVisual } from '@/lib/notes/visual'
import type { NoteSection } from '@/lib/notes'
import type { WalkthroughExplanation, WorkedExample as WorkedExampleData } from '@/lib/lessons'

export const dynamic = 'force-dynamic'
export const metadata = {
  robots: { index: false, follow: false },
}

type LessonBlockContent = {
  heading?: unknown
  paragraphs?: unknown
  bullets?: unknown
  takeaway?: unknown
  check?: {
    question: unknown
    options: unknown
    answer: unknown
    why?: unknown
    summaryVerdict?: unknown
    steps?: unknown
    takeawayRule?: unknown
  }
  visual?: unknown
  title?: unknown
  body?: unknown
  problem?: unknown
  finalAnswer?: unknown
  steps?: unknown
  question?: unknown
  hints?: unknown
}

type Row = { block_type: string; content: LessonBlockContent }

/** Walkthrough shape (v3): verdict plus title/explanation/workings steps. */
function toWalkthrough(check: NonNullable<LessonBlockContent['check']>): WalkthroughExplanation | undefined {
  if (typeof check.summaryVerdict !== 'string' || !Array.isArray(check.steps)) return undefined
  const steps: WalkthroughExplanation['steps'] = []
  for (const raw of check.steps) {
    if (!raw || typeof raw !== 'object') continue
    const s = raw as Record<string, unknown>
    const title = typeof s.title === 'string' ? s.title : ''
    if (!title) continue
    steps.push({
      stepNumber: typeof s.stepNumber === 'number' ? s.stepNumber : steps.length + 1,
      title,
      explanation: typeof s.explanation === 'string' ? s.explanation : '',
      workings: Array.isArray(s.workings) ? s.workings.map(String) : [],
    })
  }
  if (steps.length === 0) return undefined
  return {
    summaryVerdict: check.summaryVerdict,
    steps,
    ...(typeof check.takeawayRule === 'string' && check.takeawayRule.trim()
      ? { takeawayRule: check.takeawayRule.trim() }
      : {}),
  }
}

/** Inline-check validation, matching the server-action contract in
 *  lib/actions/lessons.ts: a malformed check is dropped, not rendered. */
function toSectionCheck(value: LessonBlockContent['check']): NoteSection['check'] {
  if (!value || typeof value !== 'object') return undefined
  const question = typeof value.question === 'string' ? value.question.trim() : ''
  const options = Array.isArray(value.options) ? value.options.map(String) : []
  const answer = typeof value.answer === 'number' ? value.answer : -1
  if (!question || options.length < 2 || answer < 0 || answer >= options.length) return undefined
  const why = typeof value.why === 'string' && value.why.trim() ? value.why.trim() : undefined
  const walkthrough = toWalkthrough(value)
  return {
    question,
    options,
    answer,
    ...(why ? { why } : {}),
    ...(walkthrough ? { walkthrough } : {}),
  }
}

/** The v2 worked example as stored, with the legacy fields defaulted. */
function toWorkedExample(content: LessonBlockContent): WorkedExampleData {
  const steps = Array.isArray(content.steps) ? content.steps : []
  return {
    problem: String(content.problem ?? ''),
    ...(typeof content.finalAnswer === 'string' && content.finalAnswer.trim()
      ? { finalAnswer: content.finalAnswer }
      : {}),
    steps: steps.map((raw, index) => {
      const step = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
      return {
        stepNumber: typeof step.stepNumber === 'number' ? step.stepNumber : index + 1,
        instruction: String(step.instruction ?? ''),
        hint: String(step.hint ?? ''),
        explanation: String(step.explanation ?? ''),
        operation: String(step.operation ?? ''),
        reason: String(step.reason ?? ''),
        result: String(step.result ?? ''),
        predictPrompt: String(step.predictPrompt ?? ''),
      }
    }),
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ subject: string; slug: string }>
}) {
  const { subject, slug } = await params
  const db = await createClient()
  const { data: subjectRow } = await db.from('subjects').select('id').eq('slug', subject).single()
  if (!subjectRow) return <main className="p-4">Subject not found: {subject}</main>
  const { data: lesson } = await db
    .from('lessons')
    .select('id, title')
    .eq('subject_id', subjectRow.id)
    .eq('slug', slug)
    .eq('status', 'published')
    .single()
  if (!lesson) return <main className="p-4">Lesson not found: {slug}</main>

  const { data: blocks } = await db
    .from('lesson_blocks')
    .select('block_type, content')
    .eq('lesson_id', lesson.id)
    .order('position')

  const rows = (blocks ?? []) as Row[]
  const texts = rows.filter((b) => b.block_type === 'text')
  const firstParagraphs = Array.isArray(texts[0]?.content.paragraphs)
    ? texts[0]!.content.paragraphs.map(String)
    : []
  const summary = firstParagraphs[0] ?? ''
  const sections: NoteSection[] = texts
    .slice(1)
    .filter((b) => !/^go deeper/i.test(String(b.content.heading ?? '')))
    .map((b) => {
      const visual = toLessonVisual(b.content.visual)
      const paragraphs = Array.isArray(b.content.paragraphs)
        ? b.content.paragraphs.map(String)
        : []
      const bullets = Array.isArray(b.content.bullets)
        ? b.content.bullets.map(String)
        : []
      const takeaway = typeof b.content.takeaway === 'string' && b.content.takeaway.trim()
        ? b.content.takeaway.trim()
        : undefined
      const check = toSectionCheck(b.content.check)
      return {
        heading: String(b.content.heading ?? ''),
        paragraphs,
        bullets,
        ...(takeaway ? { takeaway } : {}),
        ...(check ? { check } : {}),
        ...(visual ? { visual } : {}),
      }
    })

  const callout = rows.find((b) => b.block_type === 'callout')
  const guided = rows.find((b) => b.block_type === 'guided_question')
  const worked = rows.filter((b) => b.block_type === 'worked_example')
  const guidedHints = Array.isArray(guided?.content.hints) ? guided!.content.hints.map(String) : []

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="font-display text-xl font-medium text-black">{lesson.title}</h1>
      <TeachSections summary={summary} sections={sections} />
      {callout && String(callout.content.body ?? '').trim() && (
        <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
          <p className="font-display text-base font-medium text-amber-900">Exam tip</p>
          <p className="mt-1 text-sm font-semibold leading-relaxed text-amber-900">
            {String(callout.content.body)}
          </p>
        </div>
      )}
      {worked.map((row, index) => (
        <WorkedExample key={index} example={toWorkedExample(row.content)} />
      ))}
      {guided && String(guided.content.question ?? '').trim() && (
        <div className="rounded-2xl border border-blue-100 bg-white p-4">
          <p className="font-display text-base font-medium text-black">Your turn, with hints</p>
          <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-soft">
            {String(guided.content.question)}
          </p>
          {guidedHints.length > 0 && (
            <ul className="mt-2 space-y-1 text-[13px] font-semibold text-blue-900">
              {guidedHints.map((hint, i) => (
                <li key={i}>Hint {i + 1}: {hint}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </main>
  )
}
