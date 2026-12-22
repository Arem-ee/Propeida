import Link from 'next/link'
import { MailCheck } from 'lucide-react'
import AuthShell from '@/components/auth/auth-shell'
import { AUTH_PRIMARY } from '@/components/auth/auth-styles'

export default function VerifyPage() {
  return (
    <AuthShell mode="verify">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lime text-ink">
          <MailCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Verify your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          You need to confirm your email before you can sign in, so open the link we sent you and your account is ready
        </p>
        <Link href="/login" className={`${AUTH_PRIMARY} mt-6`}>
          Go to sign in
        </Link>
      </div>
    </AuthShell>
  )
}
