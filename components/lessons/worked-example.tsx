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
    <div className="mt-8">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
        Worked example
      </p>
      <p className="mt-1.5 font-display text-lg font-medium leading-snug text-ink">
        <MathText text={example.problem} />
      </p>
      <ol className="mt-4 space-y-4 border-l border-ink/10 pl-5">
        {example.steps.map((step, i) => {
          const operation = step.instruction || step.operation
          const why = step.explanation || step.reason
          const working = step.instruction ? '' : step.result
          return (
            <li key={i}>
              <p className="font-display text-[15px] font-extrabold leading-snug text-ink">
                {step.stepNumber ?? i + 1}. <MathText text={operation} />
              </p>
              {why && (
                <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-soft">
                  <MathText text={why} />
                </p>
              )}
              {working && (
                <p className="mt-1.5 rounded-xl bg-cream px-3 py-2 font-mono text-[13px] font-semibold leading-snug text-ink">
                  <MathText text={working} />
                </p>
              )}
              {step.hint && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs font-extrabold text-ink-soft hover:text-ink">
                    Stuck? A nudge
                  </summary>
                  <p className="mt-1 text-xs font-semibold leading-relaxed text-ink-soft">
                    <MathText text={step.hint} />
                  </p>
                </details>
              )}
            </li>
          )
        })}
      </ol>
      {example.finalAnswer && (
        <p className="mt-4 rounded-2xl bg-lime px-4 py-3 text-sm font-extrabold text-ink">
          Final answer: <MathText text={example.finalAnswer} />
        </p>
      )}
    </div>
  )
}
