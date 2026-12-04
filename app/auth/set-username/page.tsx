'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { safeInternalPath } from '@/lib/safe-redirect'
import { Check, X, Loader2 } from 'lucide-react'
import Logo from '@/components/logo'

const PLACEHOLDER_USERNAME = /^user_[a-f0-9]{8}$/

/**
 * Onboarding uses this page to choose a first username. A learner can also
 * reach it from Profile to change an existing one, so the page has two modes:
 * onboarding keeps the old "already chosen? move on" guard, while edit mode
 * prefills the current name, allows keeping it, and returns to the profile.
 */
export default function SetUsernamePage() {
  const [username, setUsername] = useState('')
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [returnTo, setReturnTo] = useState('/account')
  const router = useRouter()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const checkRef = useRef(0)
  const userIdRef = useRef<string | null>(null)
  const supabaseRef = useRef(createClient())

  useEffect(() => {
    // Read the query in an effect: useSearchParams would force a Suspense
    // boundary on this prerendered page.
    const params = new URLSearchParams(window.location.search)
    const isEdit = params.get('edit') === '1'
    const next = params.get('next')
    setEditing(isEdit)
    if (isEdit && next) setReturnTo(safeInternalPath(next, '/home'))

    supabaseRef.current.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        router.push('/login')
        return
      }
      userIdRef.current = user.id
      const { data } = await supabaseRef.current
        .from('profiles')
        .select('id, username')
        .eq('id', user.id)
        .single()

      if (isEdit) {
        setUsername(data?.username ?? '')
        setLoading(false)
        return
      }
      if (data && !PLACEHOLDER_USERNAME.test(data.username)) {
        router.push('/home')
        return
      }
      setLoading(false)
    })
  }, [router])

  const checkUsername = async (value: string) => {
    if (value.length < 2) { setUsernameStatus('idle'); setSuggestion(null); return }
    const token = ++checkRef.current
    setUsernameStatus('checking')
    // A security-definer RPC: profiles RLS only exposes the caller's own row,
    // so a direct ilike query could never see another learner's username.
    const { data: available } = await supabaseRef.current
      .rpc('username_available', { p_username: value })
    // A slower earlier check must never overwrite the latest answer.
    if (token !== checkRef.current) return

    if (available === false) {
      setUsernameStatus('taken')
      let counter = 1
      let alt = `${value}${counter}`
      // Bound the lookup: after 50 suffixes, stop querying and offer a
      // UUID-based fallback rather than hammering the API forever.
      while (counter <= 50) {
        const { data: altAvailable } = await supabaseRef.current
          .rpc('username_available', { p_username: alt })
        if (token !== checkRef.current) return
        if (altAvailable !== false) break
        counter++
        alt = `${value}${counter}`
      }
      setSuggestion(counter > 50 ? `${value}_${Math.random().toString(36).slice(2, 8)}` : alt)
    } else {
      setUsernameStatus('available')
      setSuggestion(null)
    }
  }

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '')
    setUsername(value)
    setError(null)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (value.length < 2) { checkRef.current++; setUsernameStatus('idle'); setSuggestion(null); return }
    debounceRef.current = setTimeout(() => void checkUsername(value), 400)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (usernameStatus === 'taken') { setError(`Username "${username}" is already taken, so try "${suggestion}" instead`); return }
    if (username.length < 2) { setError('Username must be at least 2 characters'); return }
    setSaving(true)
    setError(null)

    const { data: { user } } = await supabaseRef.current.auth.getUser()
    if (!user) { setSaving(false); router.push('/login'); return }

    const { error: updateError } = await supabaseRef.current
      .from('profiles')
      .update({ username })
      .eq('id', user.id)

    if (updateError) {
      setError(
        updateError.code === '23505'
          ? 'That username was just taken, so please choose another one'
          : 'We could not save your username, so please try again',
      )
      setSaving(false)
      return
    }

    router.push(editing ? returnTo : '/home')
    router.refresh()
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <Link href="/" className="mb-8 min-h-[44px] flex items-center">
        <Logo />
      </Link>

      <div className="w-full max-w-sm rounded-xl border border-gray-100 bg-white p-6 shadow-xs animate-fade-up">
        <h1 className="text-xl font-extrabold text-gray-900">
          {editing ? 'Change your username' : 'Choose your username'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {editing
            ? 'This is the name other learners see on your profile'
            : 'One last step before you can start practising'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 animate-fade-up">{error}</div>}

          <div>
            <label htmlFor="username" className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Username
            </label>
            <div className="relative">
              <input
                id="username"
                type="text"
                required
                minLength={2}
                value={username}
                onChange={handleUsernameChange}
                placeholder="YourPublicName"
                autoFocus
                className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-10 text-sm focus:border-blue-600 focus:outline-none min-h-[44px]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && <Loader2 className="h-4 w-4 text-gray-500 animate-spin" />}
                {usernameStatus === 'available' && <Check className="h-4 w-4 text-green-500" />}
                {usernameStatus === 'taken' && <X className="h-4 w-4 text-red-500" />}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">
              Use your real name or a nickname, whichever you are comfortable with
            </p>
            {usernameStatus === 'taken' && suggestion && (
              <p className="mt-1 text-xs text-red-600">
                That name is already taken, so try <button type="button" onClick={() => { setUsername(suggestion); void checkUsername(suggestion) }} className="font-bold text-blue-600 hover:text-blue-700 underline cursor-pointer">{suggestion}</button> instead
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || usernameStatus === 'checking' || usernameStatus === 'taken'}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-400 min-h-[44px] cursor-pointer pressable"
          >
            {saving ? 'Saving your username' : editing ? 'Save username' : 'Continue'}
          </button>
          {editing ? (
            <Link
              href={returnTo}
              className="block w-full text-center text-xs font-semibold text-gray-500 hover:text-gray-700 mt-4"
            >
              Cancel and go back
            </Link>
          ) : (
            <Link
              href="/home"
              className="block w-full text-center text-xs font-semibold text-gray-500 hover:text-gray-700 mt-4"
            >
              Skip this for now and choose a username later
            </Link>
          )}
        </form>
      </div>
    </div>
  )
}
