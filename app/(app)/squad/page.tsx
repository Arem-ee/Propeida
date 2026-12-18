import Link from 'next/link'
import { ArrowLeft, CircleDashed, Users, Check } from 'lucide-react'
import { getSquadStatus, getSquadInvitePreview } from '@/lib/actions/squads'
import {
  InviteShare,
  JoinInviteButton,
  JoinSquadButton,
  LeaveSquadButton,
  MockWindowCard,
  SquadIdentityEditor,
  WeeklyGoalCard,
} from '@/components/squad/squad-client'
import { SquadMarkIcon } from '@/components/squad/squad-marks'

export const metadata = { title: 'Study squad' }
export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function first(value: string | string[] | undefined): string | null {
  if (!value) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

export default async function SquadPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const inviteCode = first(params.join)
  const [status, preview] = await Promise.all([
    getSquadStatus(),
    inviteCode ? getSquadInvitePreview(inviteCode) : Promise.resolve(null),
  ])

  if (inviteCode) {
    return (
      <div className="mx-auto max-w-xl">
        <Link
          href="/squad"
          className="mb-4 inline-flex min-h-[36px] items-center gap-1 text-sm font-bold text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back to squad
        </Link>

        <section className="rounded-[32px] bg-white p-6 shadow-card sm:p-8 animate-fade-up">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full p-1.5"
            style={{ backgroundColor: preview ? `${preview.color}1a` : undefined }}
          >
            {preview ? <SquadMarkIcon mark={preview.mark} seedFallback={preview.name} /> : <Users className="h-7 w-7 text-ink" />}
          </span>
          <h1 className="mt-5 font-display text-3xl font-semibold leading-tight text-ink">
            {preview ? `Join “${preview.name}”?` : 'Join this study squad?'}
          </h1>
          {preview && (
            <p className="mt-2 text-sm font-extrabold text-ink-soft">
              {preview.examName}
              {preview.cycleYear ? ` · ${preview.cycleYear} cohort` : ''}
              {' · '}
              {preview.memberCount} of {preview.maxMembers} seats filled
            </p>
          )}
          {status.joined ? (
            <div className="mt-6 rounded-2xl bg-emerald-50 px-5 py-4">
              <p className="flex items-center gap-2 text-sm font-extrabold text-emerald-800">
                <Check className="h-4 w-4" /> You are already in a squad
              </p>
              <Link
                href="/squad"
                className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 py-3 text-sm font-extrabold text-lime hover:bg-black"
              >
                Go to my squad
              </Link>
            </div>
          ) : (
            <JoinInviteButton code={inviteCode} />
          )}
        </section>
      </div>
    )
  }

  if (!status.joined || !status.squad) {
    return (
      <div className="mx-auto max-w-2xl">
        <header className="mb-7">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">Learn together</p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.6rem]">
            Study squad
          </h1>
        </header>

        <section className="rounded-[32px] bg-white p-6 shadow-card sm:p-8 animate-fade-up">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-lime text-ink">
            <Users className="h-8 w-8" />
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold leading-tight text-ink">
            Join your squad
          </h2>
          <p className="mt-2 text-base font-semibold text-ink-soft">
            {status.pathLabel}
          </p>

          {status.eligible ? (
            <>
              <ul className="mt-6 space-y-2.5 text-sm font-semibold text-ink-soft">
                <li className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-deep" />
                  One shared weekly goal that everyone pushes toward
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-deep" />
                  One squad mock time, so nobody sits it alone
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-deep" />
                  Totals stay aggregate, never a ranking of people
                </li>
              </ul>
              <JoinSquadButton />
            </>
          ) : (
            <div className="mt-6">
              <p className="text-sm font-bold text-ink-soft">{status.ineligibleReason}</p>
              {status.ctaHref && status.ctaLabel && (
                <Link
                  href={status.ctaHref}
                  className="mt-4 inline-flex min-h-[52px] items-center rounded-full bg-ink px-6 py-4 text-[15px] font-extrabold text-lime hover:bg-black"
                >
                  {status.ctaLabel}
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    )
  }

  const squad = status.squad
  const seatsOpen = Math.max(0, squad.maxMembers - squad.memberCount)
  const seatPct = Math.round((squad.memberCount / squad.maxMembers) * 100)

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-7">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">Study together</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.6rem]">
          Your squad
        </h1>
      </header>

      {/* Identity hero: the squad's own colour, its mark, and how full it is. */}
      <section className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-white shadow-hero sm:p-8 animate-fade-up">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-20"
          style={{ backgroundColor: squad.color }}
        />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <span
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full p-2"
              style={{ backgroundColor: `${squad.color}33` }}
            >
              <SquadMarkIcon mark={squad.mark} seedFallback={squad.id} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-lime">Your study squad</p>
              <h2 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">{squad.name}</h2>
              <p className="mt-1.5 text-sm font-semibold text-white/60">
                {squad.examName}
                {squad.cycleYear ? ` · ${squad.cycleYear} cohort` : ''}
              </p>
            </div>
          </div>
          <SquadIdentityEditor
            name={squad.name}
            mark={squad.mark}
            color={squad.color}
            isDefaultName={squad.isDefaultName}
          />
        </div>

        <div className="relative mt-6 max-w-md">
          <div className="flex items-baseline justify-between text-[11px] font-extrabold uppercase tracking-[0.12em] text-white/60">
            <span>{squad.memberCount} of {squad.maxMembers} seats filled</span>
            <span>{seatsOpen > 0 ? `${seatsOpen} open` : 'Full'}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${seatPct}%` }} />
          </div>
        </div>
      </section>

      {squad.weekly ? (
        <div className="mt-4 grid grid-cols-3 divide-x divide-ink/5 overflow-hidden rounded-2xl bg-white shadow-card">
          {[
            [squad.weekly.sessions, 'Times practised'],
            [squad.weekly.secured, 'Secured'],
            [squad.weekly.activeMembers, 'Showed up'],
          ].map(([value, label]) => (
            <div key={String(label)} className="px-3 py-4 text-center">
              <p className="font-display text-2xl font-semibold text-ink">{value}</p>
              <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink-soft">
                {label}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-cream px-5 py-4">
          <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" />
          <p className="text-sm font-semibold leading-relaxed text-ink-soft">
            Squad totals appear after three people join
          </p>
        </div>
      )}

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <WeeklyGoalCard
            goal={squad.goal}
            streakWeeks={squad.streakWeeks}
            color={squad.color}
          />
          <MockWindowCard
            mockWindow={squad.mockWindow}
            examName={squad.examName}
            inviteUrl={squad.inviteUrl}
          />
        </div>

        <div className="space-y-4">
          <InviteShare inviteUrl={squad.inviteUrl} shareMessage={squad.shareMessage} />
          <div className="rounded-2xl bg-white p-5 shadow-card">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              Since you joined
            </p>
            <p className="mt-1.5 text-sm font-semibold text-ink-soft">
              You joined on {new Date(squad.joinedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
            <div className="mt-3 border-t border-ink/5 pt-2">
              <LeaveSquadButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
