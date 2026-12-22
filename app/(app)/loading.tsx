import { Mascot } from '@/components/mascot'
import SlowLoadNotice from '@/components/slow-load-notice'

/**
 * Skeleton matching the app's repeating content shape (heading + intro,
 * a primary card, and a list), so transitions swap in without a jump and
 * the learner sees exactly where things will land before they land.
 */
export default function AppLoading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-2xl">
      <span className="sr-only">Loading</span>

      {/* Heading + intro */}
      <div className="animate-pulse">
        <div className="h-9 w-56 rounded-2xl bg-ink/10" />
        <div className="mt-3 h-4 w-72 rounded-full bg-ink/5" />
      </div>

      {/* Primary card skeleton */}
      <div className="mt-6 rounded-3xl bg-white p-5 shadow-card animate-pulse">
        <div className="h-6 w-40 max-w-full rounded-full bg-lime/40" />
        <div className="mt-4 h-5 w-3/4 rounded-lg bg-ink/10" />
        <div className="mt-2 h-4 w-full rounded-lg bg-ink/5" />
        <div className="mt-2 h-4 w-2/3 rounded-lg bg-ink/5" />
        <div className="mt-4 h-10 w-28 rounded-full bg-ink/10" />
      </div>

      {/* List skeleton */}
      <div className="mt-4 space-y-2.5">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-4 animate-pulse">
            <div className="h-9 w-9 rounded-xl bg-cream" />
            <div className="min-w-0 flex-1">
              <div className="h-4 w-40 max-w-full rounded-full bg-ink/10" />
              <div className="mt-2 h-3 w-56 max-w-full rounded-full bg-ink/5" />
            </div>
            <div className="h-4 w-14 rounded-full bg-ink/5" />
          </div>
        ))}
      </div>

      <SlowLoadNotice backHref="/home" backLabel="Back to home" />

      {/* Living mascot accent. On phones it follows the skeleton; from the
          tablet breakpoint up the skeleton can be taller than the viewport,
          so pin it above the bottom nav (or above the fold on desktop) rather
          than letting it disappear at the end of the scroll. */}
      <div className="pointer-events-none mt-6 flex items-center justify-end gap-3 sm:fixed sm:bottom-24 sm:right-6 sm:z-10 lg:bottom-8 lg:right-8">
        <Mascot expression="thinking" size="sm" priority />
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="loading-dot"
              style={{ animationDelay: `${dot * 160}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
