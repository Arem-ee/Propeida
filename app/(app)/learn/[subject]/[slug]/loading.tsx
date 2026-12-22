import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import SlowLoadNotice from '@/components/slow-load-notice'

/**
 * Skeleton for the lesson player while the lesson loads. The chrome stays
 * real (where you are, a way back) and the placeholders match the reading
 * column, so the page never looks frozen or empty.
 */
export default function LessonLoading() {
  return (
    <div role="status" aria-live="polite" className="lesson-reader mx-auto">
      <span className="sr-only">Loading lesson</span>

      <div className="flex items-center justify-between gap-3 border-b border-ink/5 py-3">
        <div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Lesson
          </Link>
          <div className="mt-2 h-4 w-40 max-w-full rounded-full bg-ink/10 animate-pulse" />
        </div>
        <div className="h-10 w-10 shrink-0 rounded-full bg-white shadow-card animate-pulse" />
      </div>

      <div className="mt-8 animate-pulse">
        <div className="h-3 w-24 rounded-full bg-ink/10" />
        <div className="mt-3 h-9 w-3/4 rounded-2xl bg-ink/10" />
        <div className="mt-4 h-4 w-full rounded-full bg-ink/5" />
        <div className="mt-2 h-4 w-5/6 rounded-full bg-ink/5" />

        <div className="mt-8 space-y-3">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3 rounded-2xl bg-white/70 p-4">
              <div className="h-8 w-8 shrink-0 rounded-xl bg-ink/10" />
              <div className="min-w-0 flex-1">
                <div className="h-4 w-40 max-w-full rounded-full bg-ink/10" />
                <div className="mt-2 h-3 w-56 max-w-full rounded-full bg-ink/5" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 h-12 w-full rounded-full bg-ink/10 sm:w-56" />
      </div>

      <SlowLoadNotice backHref="/learn" backLabel="Back to lessons" />
    </div>
  )
}
