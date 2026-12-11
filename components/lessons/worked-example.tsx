'use client'

import { MathText } from './math-text'
import type { WorkedExample as WorkedExampleData } from '@/lib/lessons'

/**
 * WorkedExample: the process-oriented worked example from the lesson JSON
 * (v2 shape), shown in full. Cognitive load theory is why it exists: a
 * novice learns more from studying a complete solution than from solving
 * the equivalent problem, as long as the why sits beside each operation
 * and nothing has to be mentally integrated from separate sources.
 *
 * - instruction: what was done (the operation)
 * - explanation: why it was done, with the working next to it
 * - hint: a nudge for a stuck learner, kept collapsed so it is never a gate
 * - finalAnswer: stated plainly at the bottom, after the steps
 */
export function WorkedExample({ example }: { example: WorkedExampleData }) {
  if (!example || example.steps.length === 0) return null
  return (
    <div className="mt-6 rounded-2xl border border-blue-100 bg-white p-4 sm:p-5">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-blue-700">
        Worked example
      </p>
      <p className="mt-1.5 text-[15px] font-extrabold leading-snug text-black">
        <MathText text={example.problem} />
      </p>
      <ol className="mt-3 space-y-3">
        {example.steps.map((step, i) => {
          const operation = step.instruction || step.operation
          const why = step.explanation || step.reason
          const working = step.instruction ? '' : step.result
          return (
            <li key={i} className="rounded-xl border border-blue-100 bg-blue-50/40 p-3">
              <p className="font-display text-[13px] font-extrabold leading-snug text-black">
                {step.stepNumber ?? i + 1}. <MathText text={operation} />
              </p>
              {why && (
                <p className="mt-1 text-[13px] font-semibold leading-relaxed text-ink-soft">
                  <MathText text={why} />
                </p>
              )}
              {working && (
                <p className="mt-1.5 rounded-lg border border-blue-100 bg-white/70 px-2.5 py-1.5 font-mono text-[12px] font-semibold leading-snug text-blue-900">
                  <MathText text={working} />
                </p>
              )}
              {step.hint && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-[12px] font-extrabold text-blue-700">
                    Stuck? A nudge
                  </summary>
                  <p className="mt-1 text-[12px] font-semibold leading-relaxed text-ink-soft">
                    <MathText text={step.hint} />
                  </p>
                </details>
              )}
            </li>
          )
        })}
      </ol>
      {example.finalAnswer && (
        <p className="mt-3 rounded-xl border-2 border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] font-extrabold text-emerald-900">
          Final answer: <MathText text={example.finalAnswer} />
        </p>
      )}
    </div>
  )
}
