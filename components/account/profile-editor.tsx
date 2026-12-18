'use client'

import Link from 'next/link'
import { Avatar } from '@/components/avatar'

export default function ProfileEditor({
  username,
  email,
}: {
  username: string
  email: string
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-[28px] bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-4">
          <Avatar username={username} size={56} />
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-medium text-black truncate">{username}</h2>
            <p className="truncate text-sm font-semibold text-ink-soft">{email}</p>
          </div>
        </div>
        <Link
          href="/auth/set-username?edit=1&next=/account"
          className="mt-4 inline-flex items-center justify-center rounded-full bg-cream px-5 py-2.5 text-sm font-extrabold text-ink-soft min-h-[48px] hover:text-ink"
        >
          Change username
        </Link>
      </div>
    </div>
  )
}
