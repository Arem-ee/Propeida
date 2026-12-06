import { ChevronRight } from 'lucide-react'

/** Skeleton for the subject list, matching the real card shape. */
export default function LearnSubjectLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-2xl">
      <span className="sr-only">Loading subjects</span>
      <div className="animate-pulse">
        <div className="h-9 w-40 rounded-2xl bg-gray-200" />
        <div className="mt-3 h-4 w-64 rounded-full bg-gray-100" />
      </div>
      <div className="mt-7 space-y-3.5">
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="flex min-h-[76px] items-center gap-4 rounded-3xl border border-blue-100/70 bg-white p-5 animate-pulse"
          >
            <div className="h-13 w-13 shrink-0 rounded-2xl bg-blue-100" />
            <div className="min-w-0 flex-1">
              <div className="h-5 w-32 rounded-full bg-gray-200" />
              <div className="mt-2 h-3 w-48 max-w-full rounded-full bg-gray-100" />
              <div className="mt-2 h-3 w-20 rounded-full bg-gray-100" />
            </div>
            <ChevronRight className="h-6 w-6 shrink-0 text-gray-200" aria-hidden="true" />
          </div>
        ))}
      </div>
    </div>
  )
}