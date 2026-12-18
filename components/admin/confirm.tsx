'use client'

import { useCallback, useEffect, useId, useState } from 'react'
import { AlertTriangle } from 'lucide-react'

interface ConfirmOptions {
  title: string
  body?: string
  confirmLabel?: string
  /** danger styles the confirm button in red */
  tone?: 'danger' | 'default'
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void
}

/**
 * Promise-based confirmation dialog: drop-in replacement for window.confirm
 * that matches the admin design system and stays keyboard accessible.
 *
 *   const { confirm, dialog } = useConfirm()
 *   if (await confirm({ title: 'Delete 3 questions?', tone: 'danger' })) { ... }
 *   return <>{dialog}</>
 */
export function useConfirm() {
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const titleId = useId()

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  )

  const settle = useCallback((value: boolean) => {
    setPending((current) => {
      current?.resolve(value)
      return null
    })
  }, [])

  // Escape closes from anywhere, regardless of which child holds focus
  useEffect(() => {
    if (!pending) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') settle(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pending, settle])

  const dialog = pending ? (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default bg-black/45"
        onClick={() => settle(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md rounded-[28px] bg-white p-6 shadow-float"
      >
        <div className="flex items-start gap-3">
          <div className={`rounded-full p-2.5 ${pending.tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-cream text-ink'}`}>
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-lg font-medium leading-snug text-ink">
              {pending.title}
            </h2>
            {pending.body && (
              <p className="mt-1.5 text-sm font-semibold leading-relaxed text-ink-soft">{pending.body}</p>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => settle(false)}
            className="cursor-pointer rounded-full bg-cream px-4 py-2.5 text-sm font-bold text-ink-soft hover:text-ink min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => settle(true)}
            className={`cursor-pointer rounded-full px-4 py-2.5 text-sm font-bold min-h-[44px] ${
              pending.tone === 'danger' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-ink text-lime hover:bg-black'
            }`}
          >
            {pending.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  ) : null

  return { confirm, dialog }
}
