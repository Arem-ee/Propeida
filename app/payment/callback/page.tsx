'use client'

import { Suspense, useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Check, X, Loader2, RefreshCw, ArrowRight } from 'lucide-react'
import Logo from '@/components/logo'

const POLL_INTERVAL = 3000
const MAX_POLL_MS = 60000

function CallbackContent() {
  const searchParams = useSearchParams()
  const reference = searchParams.get('reference')?.slice(0, 128) ?? null
  const [status, setStatus] = useState<'verifying' | 'success' | 'processing' | 'failed'>('verifying')
  const [error, setError] = useState<string | null>(null)
  // Only one poll loop may run at a time. The "Check again" button calls poll
  // directly, so without this each click would spawn a parallel setTimeout
  // chain that only stops on its own terminal state.
  const pollingRef = useRef(false)
  const stopRef = useRef<(() => void) | null>(null)

  const poll = useCallback(async () => {
    if (!reference) {
      setStatus('failed')
      setError('No payment reference found')
      return
    }
    if (pollingRef.current) return
    pollingRef.current = true
    stopRef.current?.()

    setStatus('verifying')
    setError(null)

    const startTime = Date.now()
    let stopped = false
    stopRef.current = () => { stopped = true }

    const tick = async () => {
      if (stopped) {
        pollingRef.current = false
        return
      }

      try {
        const res = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`)
        const data = await res.json()
        // A newer poll may have started while this request was in flight;
        // its status must not be overwritten by this stale answer.
        if (stopped) {
          pollingRef.current = false
          return
        }

        if (data.status === 'success') {
          pollingRef.current = false
          setStatus('success')
          return
        }

        if (data.status === 'failed') {
          pollingRef.current = false
          setStatus('failed')
          setError(data.error ?? 'Transaction could not be completed')
          return
        }
      } catch {}

      if (Date.now() - startTime >= MAX_POLL_MS) {
        pollingRef.current = false
        setStatus('processing')
        setError(null)
        return
      }

      setTimeout(tick, POLL_INTERVAL)
    }

    tick()
  }, [reference])

  useEffect(() => {
    void poll()
    return () => { stopRef.current?.() }
  }, [poll])

  return (
    <div className="w-full max-w-sm rounded-xl border border-gray-100 bg-white p-6 text-center shadow-xs animate-fade-up">
      {status === 'verifying' && (
        <div>
          <Loader2 className="mx-auto h-10 w-10 text-blue-600 animate-spin mb-4" />
          <h1 className="text-lg font-extrabold text-gray-900">Checking your payment</h1>
          <p className="mt-2 text-sm text-gray-500">
            We are checking the payment with Paystack and this should only take a moment
          </p>
        </div>
      )}

      {status === 'success' && (
        <div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600 border border-green-100 mb-4">
            <Check className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-extrabold text-gray-900">Your payment went through</h1>
          <p className="mt-2 text-sm text-gray-500">
            Your Pro account is active and you can use every feature now
          </p>
          <Link
            href="/home"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 min-h-[44px] pressable"
          >
            Go home
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {status === 'processing' && (
        <div>
          <Loader2 className="mx-auto h-10 w-10 text-amber-500 mb-4" />
          <h1 className="text-lg font-extrabold text-gray-900">We are still checking your payment</h1>
          <p className="mt-2 text-sm text-gray-500 leading-relaxed">
            Your payment went through and Pro turns on as soon as Paystack confirms it, so please do not pay again
          </p>
          <p className="mt-3 text-xs text-gray-500 leading-relaxed">
            The dashboard turns Pro on by itself when the confirmation arrives
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              onClick={poll}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 min-h-[44px] cursor-pointer pressable"
            >
              <RefreshCw className="h-4 w-4" />
              Check again
            </button>
            <Link
              href="/home"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 min-h-[44px] pressable"
            >
              Go home
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {status === 'failed' && (
        <div>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 border border-red-100 mb-4">
            <X className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-extrabold text-gray-900">Payment was not completed</h1>
          <p className="mt-2 text-sm text-gray-500">
            {error ?? 'Your payment did not go through and no charge was made'}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/account"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 min-h-[44px] pressable"
            >
              Try again
            </Link>
            <button
              onClick={poll}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 min-h-[44px] cursor-pointer pressable"
            >
              <RefreshCw className="h-4 w-4" />
              Check again
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PaymentCallbackPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 bg-gray-50">
      <Link href="/" className="mb-8 min-h-[44px] flex items-center">
        <Logo />
      </Link>

      <Suspense fallback={
        <div className="w-full max-w-sm rounded-xl border border-gray-100 bg-white p-6 text-center shadow-xs animate-fade-up">
          <Loader2 className="mx-auto h-10 w-10 text-blue-600 animate-spin mb-4" />
          <p className="text-sm text-gray-500">Loading your payment</p>
        </div>
      }>
        <CallbackContent />
      </Suspense>
    </div>
  )
}

