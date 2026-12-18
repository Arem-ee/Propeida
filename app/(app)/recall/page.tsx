import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getProStatus } from '@/lib/entitlements'
import { getDueRecallCards } from '@/lib/actions/recall'
import RecallPlayer from '@/components/learn/recall-player'
import UpgradeCard from '@/components/paywall/upgrade-card'

export const metadata = { title: 'Quick recall' }

export default async function RecallPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const pro = user ? await getProStatus(user.id) : { isPro: false, labels: [], source: null, expiresAt: null }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/home"
        className="mb-4 inline-flex min-h-[36px] items-center gap-1 text-sm font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>

      <div className="mb-6">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">One fact at a time</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.6rem]">
          Quick recall
        </h1>
        <p className="mt-2 text-base font-semibold text-ink-soft">
          You see one fact at a time, and you say it in your head before you flip the card
        </p>
      </div>

      {!pro.isPro ? (
        <UpgradeCard
          title="Quick recall is Pro"
          body="It keeps one-fact knowledge in your head until exam day"
          bullets={['You get a short round every time you learn', 'Due cards come back on their own']}
        />
      ) : (
        <RecallBody />
      )}
    </div>
  )
}

async function RecallBody() {
  const cards = await getDueRecallCards(10).catch(() => [])
  if (cards.length === 0) {
    return (
      <div className="rounded-[28px] bg-white p-8 text-center shadow-card animate-pop-in">
        <h2 className="font-display text-2xl font-medium text-ink">Nothing is due for recall right now</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm font-semibold text-ink-soft">
          Learn a lesson or finish some practice, and your recall round comes back here
        </p>
        <Link
          href="/learn"
          className="mt-6 inline-flex min-h-[52px] items-center justify-center rounded-full bg-ink px-7 py-3.5 text-[15px] font-extrabold text-lime hover:bg-black pressable"
        >
          Browse lessons
        </Link>
      </div>
    )
  }
  return <RecallPlayer cards={cards} />
}
