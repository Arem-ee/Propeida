'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, X } from 'lucide-react'

/**
 * One urgent season milestone (registration close, mock selection, the mock
 * itself) as a dismissible band. The Home page only mounts it when the
 * nearest official milestone is close, and a dismissal is remembered for
 * that exact date so the next milestone still gets through.
 */
export default function SeasonReminder({
  label,
  date,
  daysLeft,
}: {
  label: string
  date: string
  daysLeft: number
}) {
  const storageKey = `propeida-season-dismissed:${date}`
  // 'pending' until we know the stored state, so a dismissed reminder never
  // flashes in before the effect can hide it.
  const [state, setState] = useState<'pending' | 'shown' | 'dismissed'>('pending')

  useEffect(() => {
    let dismissed = false
    try {
      dismissed = localStorage.getItem(storageKey) === '1'
    } catch {
      // private mode: show it
    }
    setState(dismissed ? 'dismissed' : 'shown')
  }, [storageKey])

  if (state !== 'shown') return null

  const when = new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })

  return (
    <div className="mb-5 flex items-center gap-3 rounded-2xl bg-sun/30 px-4 py-3">
      <CalendarClock className="h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm font-bold text-ink">
        {label}{' '}
        {daysLeft === 0 ? 'is today' : daysLeft === 1 ? 'is tomorrow' : `is in ${daysLeft} days`}
        <span className="font-semibold text-ink-soft"> · {when}</span>
      </p>
      <button
        type="button"
        aria-label="Dismiss reminder"
        onClick={() => {
          setState('dismissed')
          try {
            localStorage.setItem(storageKey, '1')
          } catch {
            // dismissal simply does not persist
          }
        }}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-white/70 hover:text-ink"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
