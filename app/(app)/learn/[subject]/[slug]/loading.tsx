import { ArrowLeft } from 'lucide-react'

/** Skeleton for the lesson player shell while the lesson loads. */
export default function LessonLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-3xl">
      <span className="sr-only">Loading lesson</span>
      <div className="mb-5 flex items-center justify-between gap-3 animate-pulse">
        <div className="h-3 w-40 rounded-full bg-gray-200" />
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((dot) => (
            <div key={dot} className="h-2.5 w-2.5 rounded-full bg-gray-200" />
          ))}
        </div>
      </div>
      <div className="rounded-3xl border border-blue-100/70 bg-white p-6 sm:p-8 animate-pulse">
        <div className="h-7 w-3/4 rounded-2xl bg-gray-200" />
        <div className="mt-3 h-4 w-full rounded-full bg-gray-100" />
        <div className="mt-2 h-4 w-5/6 rounded-full bg-gray-100" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-4">
              <div className="h-8 w-8 shrink-0 rounded-xl bg-blue-50" />
              <div className="min-w-0 flex-1">
                <div className="h-4 w-40 max-w-full rounded-full bg-gray-200" />
                <div className="mt-2 h-3 w-56 max-w-full rounded-full bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 h-12 w-48 rounded-2xl bg-blue-100" />
      </div>
      <div className="mt-4 flex items-center gap-1 text-xs font-bold text-gray-300">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
      </div>
    </div>
  )
}