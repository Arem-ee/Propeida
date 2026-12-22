/**
 * Shared auth styling. Kept out of the client component module so server
 * components (the verify page) can import the class strings too: a plain
 * constant exported from a `'use client'` file arrives as a client
 * reference in a server component, and silently renders as nothing.
 */

/** One input voice across every auth screen. */
export const AUTH_INPUT =
  'min-h-[48px] w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-soft/60 focus:border-ink focus:outline-none focus:ring-4 focus:ring-ink/5'

export const AUTH_PRIMARY =
  'pressable inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-extrabold text-lime shadow-card transition-all hover:bg-black disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink/40'

export const AUTH_SECONDARY =
  'pressable flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-ink/10 bg-white px-6 py-3 text-sm font-extrabold text-ink transition-all hover:border-ink/25 hover:bg-cream disabled:opacity-50'
