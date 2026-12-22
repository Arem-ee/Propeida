'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import AuthShell from '@/components/auth/auth-shell'
import { AuthLabel } from '@/components/auth/auth-field'
import { AUTH_INPUT, AUTH_PRIMARY } from '@/components/auth/auth-styles'
import { createClient } from '@/lib/supabase/client'
import { friendlyAuthError } from '@/lib/auth-errors'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const supabaseRef = useRef(createClient())

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    // The reset link lands on /auth/finish, which turns the token into a
    // session before sending the user to the new-password page.
    const { error: authError } = await supabaseRef.current.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/finish?next=${encodeURIComponent('/auth/update-password')}`,
    })

    setLoading(false)

    if (authError) {
      setError(friendlyAuthError(authError.message, 'login'))
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <AuthShell mode="recover">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lime text-ink">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Check your email</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            We sent a reset link to <strong>{email}</strong>, so click it to choose a new password
          </p>
          <p className="mt-4 text-xs font-semibold text-ink-soft">The link works once and expires soon</p>
          <Link href="/login" className={`${AUTH_PRIMARY} mt-6`}>
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell mode="recover">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Reset your password</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        Enter the email you use on Propeida, and we will send you a link to choose a new password
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{error}</div>
        )}

        <div>
          <AuthLabel htmlFor="email">Email</AuthLabel>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={AUTH_INPUT}
          />
        </div>

        <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
          {loading ? 'We are sending your link' : 'Send reset link'}
        </button>
      </form>

      <p className="mt-5 text-center text-xs font-semibold text-ink-soft">
        You can go back without changing your password
        <Link href="/login" className="mt-1 block font-extrabold text-ink underline underline-offset-2 hover:text-black">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  )
}
