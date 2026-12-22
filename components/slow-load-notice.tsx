'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RotateCw } from 'lucide-react'

/**
 * A skeleton that never resolves is a dead end. After a few seconds this
 * says so, and offers the two honest escapes: retry the request, or go
 * back to somewhere that works. It renders nothing before then, so a
 * normal fast load never sees it.
 */
export default function SlowLoadNotice({
  backHref,
  backLabel = 'Go back',
  delayMs = 9000,
}: {
  backHref: string
  backLabel?: string
  delayMs?: number
}) {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), delayMs)
    return () => clearTimeout(timer)
  }, [delayMs])

  if (!slow) return null

  return (
    <div role="status" className="mt-8 rounded-2xl bg-white p-4 shadow-card animate-pop-in sm:p-5">
      <p className="text-sm font-extrabold text-ink">This is taking longer than usual</p>
      <p className="mt-1 text-sm font-semibold text-ink-soft">
        Your connection may be slow. You can try again, or go back and pick something else.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-lime hover:bg-black cursor-pointer pressable"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href={backHref}
          className="inline-flex min-h-[44px] items-center rounded-full bg-cream px-4 py-2 text-sm font-extrabold text-ink-soft hover:text-ink"
        >
          {backLabel}
        </Link>
      </div>
    </div>
  )
}
