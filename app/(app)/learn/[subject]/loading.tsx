import { ArrowLeft } from 'lucide-react'
import SlowLoadNotice from '@/components/slow-load-notice'

/** Skeleton for one subject's lesson list, matching the real list shape. */
export default function SubjectLessonsLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-2xl">
      <span className="sr-only">Loading lessons</span>
      <div className="mb-4 flex min-h-[36px] items-center gap-1 text-sm font-bold text-ink/25">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Subjects
      </div>
      <div className="animate-pulse">
        <div className="h-9 w-48 rounded-2xl bg-ink/10" />
        <div className="mt-3 h-4 w-56 rounded-full bg-ink/5" />
        <div className="mt-6 h-12 w-full rounded-full bg-white shadow-card" />
      </div>
      <div className="mt-8 space-y-8">
        {[0, 1].map((section) => (
          <div key={section}>
            <div className="flex items-center gap-2">
              <div className="h-6 w-40 rounded-full bg-ink/10" />
              <div className="h-5 w-16 rounded-full bg-ink/5" />
            </div>
            <div className="mt-2 space-y-1 rounded-3xl bg-white p-2 shadow-card animate-pulse">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center gap-3 rounded-2xl px-3 py-3">
                  <div className="h-11 w-11 shrink-0 rounded-full bg-cream" />
                  <div className="min-w-0 flex-1">
                    <div className="h-4 w-40 max-w-full rounded-full bg-ink/10" />
                    <div className="mt-2 h-3 w-56 max-w-full rounded-full bg-ink/5" />
                  </div>
                  <div className="h-9 w-9 shrink-0 rounded-full bg-ink/5" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <SlowLoadNotice backHref="/learn" backLabel="Back to subjects" />
    </div>
  )
}
