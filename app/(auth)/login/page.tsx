'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { claimReferral } from '@/lib/actions/referral'
import { safeInternalPath } from '@/lib/safe-redirect'
import { friendlyAuthError } from '@/lib/auth-errors'
import { CheckCircle } from 'lucide-react'
import AuthShell from '@/components/auth/auth-shell'
import { GoogleIcon } from '@/components/auth/google-icon'
import { AuthLabel, PasswordField } from '@/components/auth/auth-field'
import { AUTH_INPUT, AUTH_PRIMARY, AUTH_SECONDARY } from '@/components/auth/auth-styles'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const searchParams = useSearchParams()
  const redirect = safeInternalPath(searchParams.get('redirect'))
  const confirmed = searchParams.get('confirmed') === 'true'
  const errParam = searchParams.get('error')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    setLoading(false)

    if (authError) {
      setError(friendlyAuthError(authError.message, 'login'))
      return
    }

    try {
      const pendingRef = localStorage.getItem('pending_ref')
      if (pendingRef) {
        await claimReferral(pendingRef)
      }
    } catch {
      // Referral is best-effort; don't block login
    } finally {
      localStorage.removeItem('pending_ref')
    }

    // Hard navigation, not router.push. The (app) layout decides where a
    // signed-in user belongs (onboarding vs home) with a server redirect;
    // a client push races that redirect and can land on /home with the
    // onboarding gate skipped until the next full load.
    window.location.assign(redirect)
  }

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setError(friendlyAuthError(error.message, 'login'))
      setGoogleLoading(false)
    }
  }

  const linkError =
    errParam === 'verification_failed' ||
    errParam === 'link_expired' ||
    errParam === 'auth_failed' ||
    errParam === 'oauth_failed'
  const showStatus = confirmed || linkError || Boolean(error)

  return (
    <>
      {showStatus && (
        <div className="mt-6 space-y-3">
          {confirmed && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl bg-green-50 px-4 py-3 text-xs font-semibold text-green-700">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
              Your email is confirmed, so log in to continue
            </div>
          )}

          {errParam === 'verification_failed' && (
            <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              We could not verify that link, so it may have expired
            </div>
          )}

          {errParam === 'link_expired' && (
            <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              That link has expired, so go back to sign up and request a new one
            </div>
          )}

          {(errParam === 'auth_failed' || errParam === 'oauth_failed') && (
            <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              We could not finish signing you in, so try again
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{error}</div>
          )}
        </div>
      )}

      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <div>
          <AuthLabel htmlFor="email">Email</AuthLabel>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={AUTH_INPUT}
          />
        </div>

        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder="Enter your password"
        />

        <button type="submit" disabled={loading} className={AUTH_PRIMARY}>
          {loading ? 'We are signing you in' : 'Sign in'}
        </button>

        <div className="text-right">
          <Link href="/forgot-password" className="text-xs font-extrabold text-ink-soft underline underline-offset-2 hover:text-ink">
            Forgot password?
          </Link>
        </div>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-ink/10" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-2 font-semibold text-ink-soft">You can also use Google</span>
        </div>
      </div>

      <button type="button" onClick={handleGoogleSignIn} disabled={googleLoading} className={AUTH_SECONDARY}>
        <GoogleIcon />
        {googleLoading ? 'We are taking you to Google' : 'Sign in with Google'}
      </button>
    </>
  )
}

export default function LoginPage() {
  return (
    <AuthShell mode="login">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Sign in</h1>
      <p className="mt-1.5 text-sm text-ink-soft">You can use your email and password to continue</p>

      <Suspense fallback={<div className="mt-6 text-sm text-ink-soft">We are loading the sign-in form</div>}>
        <LoginForm />
      </Suspense>

      <p className="mt-6 text-center text-sm font-semibold text-ink-soft">
        You can create an account if you are new here
        <Link href="/signup" className="mt-1 block font-extrabold text-ink underline underline-offset-2 hover:text-black">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
