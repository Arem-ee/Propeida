import { ChevronRight } from 'lucide-react'
import SlowLoadNotice from '@/components/slow-load-notice'

/** Skeleton for the subject list, matching the real card shape. */
export default function LearnSubjectLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-2xl">
      <span className="sr-only">Loading subjects</span>
      <div className="animate-pulse">
        <div className="h-9 w-40 rounded-2xl bg-ink/10" />
        <div className="mt-3 h-4 w-64 rounded-full bg-ink/5" />
      </div>
      <div className="mt-7 space-y-3.5">
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="flex min-h-[76px] items-center gap-4 rounded-3xl bg-white p-5 shadow-card animate-pulse"
          >
            <div className="h-13 w-13 shrink-0 rounded-2xl bg-cream" />
            <div className="min-w-0 flex-1">
              <div className="h-5 w-32 rounded-full bg-ink/10" />
              <div className="mt-2 h-3 w-48 max-w-full rounded-full bg-ink/5" />
              <div className="mt-2 h-3 w-20 rounded-full bg-ink/5" />
            </div>
            <ChevronRight className="h-6 w-6 shrink-0 text-ink/15" aria-hidden="true" />
          </div>
        ))}
      </div>
      <SlowLoadNotice backHref="/home" backLabel="Back to home" />
    </div>
  )
}
