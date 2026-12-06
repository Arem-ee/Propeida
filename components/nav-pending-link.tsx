'use client'

import Link, { useLinkStatus } from 'next/link'
import { Loader2 } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

/**
 * A navigation card that acknowledges the tap immediately.
 *
 * A plain <Link> to a dynamic route gives no feedback while the server
 * renders, so a learner cannot tell whether the tap registered. This wraps
 * the link and swaps its trailing mark for a spinner the moment the
 * navigation is pending, then restores the mark if the tap is cancelled.
 *
 * Pair it with a `loading.tsx` at the destination so Next.js prefetches the
 * route and the destination appears as soon as the data is ready.
 */
function PendingMark({ idle }: { idle?: ReactNode }) {
  const { pending } = useLinkStatus()
  if (pending) {
    return (
      <span aria-busy="true" className="flex shrink-0 items-center">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" aria-hidden="true" />
        <span className="sr-only">Opening</span>
      </span>
    )
  }
  return <>{idle}</>
}

export default function PendingLink({
  children,
  idleMark,
  className,
  ...props
}: ComponentProps<typeof Link> & { idleMark?: ReactNode }) {
  return (
    <Link {...props} className={`pressable ${className ?? ''}`}>
      {children}
      <PendingMark idle={idleMark} />
    </Link>
  )
}