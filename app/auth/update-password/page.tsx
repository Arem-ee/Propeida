'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import AuthShell from '@/components/auth/auth-shell'
import { PasswordField } from '@/components/auth/auth-field'
import { AUTH_PRIMARY } from '@/components/auth/auth-styles'
import { createClient } from '@/lib/supabase/client'
import { friendlyAuthError } from '@/lib/auth-errors'
import { failingPasswordRules } from '@/lib/password'

export default function UpdatePasswordPage() {
  const router = useRouter()
  const supabaseRef = useRef(createClient())
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // A reset link establishes a recovery session through /auth/finish.
    // Without one there is nothing to update, so send the user back to
    // request a fresh link instead of showing an empty form.
    supabaseRef.current.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace('/forgot-password')
        return
      }
      setReady(true)
    })
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const missing = failingPasswordRules(password)
    if (missing.length > 0) {
      setPasswordError(`Your password still needs ${missing.map((rule) => rule.label.toLowerCase()).join(', ')}`)
      return
    }
    setPasswordError(null)

    if (password !== confirm) {
      setConfirmError('Those passwords do not match, so check them and try again')
      return
    }
    setConfirmError(null)

    setLoading(true)
    const { error: authError } = await supabaseRef.current.auth.updateUser({ password })
    setLoading(false)

    if (authError) {
      setError(friendlyAuthError(authError.message, 'login'))
      return
    }

    router.replace('/home')
  }

  if (!ready) {
    return (
      <AuthShell mode="recover">
        <div className="text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-ink" aria-hidden="true" />
          <h1 className="mt-4 font-display text-xl font-semibold text-ink">Checking your link…</h1>
          <p className="mt-2 text-sm text-ink-soft" role="status">One moment while we get your account ready</p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell mode="recover">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Choose a new password</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        The checklist shows what your password still needs, then you can go straight back to your lessons
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{error}</div>
        )}

        <PasswordField
          id="password"
          label="New password"
          value={password}
          onChange={(value) => { setPassword(value); if (passwordError) setPasswordError(null) }}
          autoComplete="new-password"
          placeholder="Create a strong password"
          showRules
          error={passwordError}
        />

        <PasswordField
          id="confirm"
          label="Confirm new password"
          value={confirm}
          onChange={(value) => { setConfirm(value); if (confirmError) setConfirmError(null) }}
          autoComplete="new-password"
          placeholder="Type your new password again"
          error={confirmError}
        />

        <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
          {loading ? 'We are updating your password' : 'Update password'}
        </button>
      </form>
    </AuthShell>
  )
}
