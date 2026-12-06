import { ArrowLeft } from 'lucide-react'

/** Skeleton for one subject's lesson list, matching the real card shape. */
export default function SubjectLessonsLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-2xl">
      <span className="sr-only">Loading lessons</span>
      <div className="mb-4 flex items-center gap-1 text-sm font-bold text-gray-300">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Subjects
      </div>
      <div className="animate-pulse">
        <div className="h-9 w-48 rounded-2xl bg-gray-200" />
        <div className="mt-3 h-4 w-56 rounded-full bg-gray-100" />
      </div>
      <div className="mt-8 space-y-8">
        {[0, 1].map((section) => (
          <div key={section}>
            <div className="flex items-center gap-2">
              <div className="h-6 w-40 rounded-full bg-gray-200" />
              <div className="h-5 w-16 rounded-full bg-gray-100" />
            </div>
            <div className="mt-3 space-y-1.5">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-3.5 animate-pulse"
                >
                  <div className="h-8 w-8 shrink-0 rounded-xl bg-blue-50" />
                  <div className="min-w-0 flex-1">
                    <div className="h-4 w-40 max-w-full rounded-full bg-gray-200" />
                    <div className="mt-2 h-3 w-56 max-w-full rounded-full bg-gray-100" />
                  </div>
                  <div className="h-4 w-14 shrink-0 rounded-full bg-gray-100" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}