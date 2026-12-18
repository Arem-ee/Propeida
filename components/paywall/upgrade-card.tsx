import Link from 'next/link'
import { Lock } from 'lucide-react'

/**
 * The calm paywall. One idea, one action: Pro is what opens this.
 * No timers, no threats, no countdowns. Inline everywhere (locked
 * lesson, review teaser, progress map, mock cap) so it feels like
 * one voice, not a series of pop-ups.
 */
export default function UpgradeCard({
  title,
  body,
  bullets,
}: {
  title: string
  body: string
  bullets?: string[]
}) {
  return (
    <div className="rounded-[28px] bg-white p-5 shadow-card sm:p-6 animate-fade-up">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-lime">
          <Lock className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-medium text-ink">{title}</h2>
          <p className="mt-1 text-sm font-semibold leading-relaxed text-ink-soft">{body}</p>
        </div>
      </div>
      {bullets && bullets.length > 0 ? (
        <ul className="mt-4 space-y-1.5 text-sm font-semibold text-ink-soft">
          {bullets.map((b) => (
            <li key={b} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
              {b}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Link
          href="/account/upgrade"
          className="inline-flex flex-1 items-center justify-center rounded-full bg-lime px-5 py-3 text-sm font-extrabold text-ink hover:bg-lime-deep min-h-[48px] pressable"
        >
          See Pro
        </Link>
        <Link
          href="/home"
          className="inline-flex flex-1 items-center justify-center rounded-full bg-cream px-5 py-3 text-sm font-extrabold text-ink-soft hover:bg-paper min-h-[48px] pressable"
        >
          Not now
        </Link>
      </div>
    </div>
  )
}

export const PRO_BULLETS = [
  'You get every lesson in every subject',
  'You can practise and take as many mocks as you want',
  'Reviews bring topics back before you forget them',
]
