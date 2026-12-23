import Link from 'next/link'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Settings,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { getDashboardData } from '@/lib/actions/dashboard'
import { getProStatus } from '@/lib/entitlements'
import UpgradeCard from '@/components/paywall/upgrade-card'
import HomeTour from '@/components/celebrations/home-tour'
import SeasonReminder from '@/components/home/season-reminder'
import StudyBookMotif from '@/components/study-book-motif'
import { Mascot } from '@/components/mascot'

const PRESENCE_MIN_WEEKLY_ACTIVE = 10

export const metadata = { title: 'Home' }

/** One headline number with an icon tile, exactly as much as it says. */
function Stat({
  icon: Icon,
  tile,
  value,
  label,
}: {
  icon: LucideIcon
  tile: string
  value: React.ReactNode
  label: string
}) {
  return (
    <div className="rounded-2xl border border-rule bg-white p-4">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tile}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-3 font-display text-2xl font-semibold leading-none text-ink">{value}</p>
      <p className="mt-1 text-[11px] font-bold text-ink-soft">{label}</p>
    </div>
  )
}

/** The clock that belongs to a timed mock, drawn from the icon set. */
function ClockMotif() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -right-6 top-1/2 hidden -translate-y-1/2 sm:block">
      <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-white/10">
        <div className="absolute h-32 w-32 rounded-full border border-dashed border-white/15" />
        <Clock className="relative h-20 w-20 text-lime/70" strokeWidth={1} />
        <span className="absolute right-5 top-7 text-lg font-light text-lime/40">+</span>
      </div>
    </div>
  )
}

interface ScheduleItem {
  href: string
  title: string
  meta: string
  icon: LucideIcon
  tone: string
}

export default async function HomePage() {
  const supabase = await createClient()
  const user = await getCurrentUser()
  let subjectsPending = false
  let subjectCount = 0
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('subjects_pending, subject_combinations')
      .eq('id', user.id)
      .single()
    subjectsPending = profile?.subjects_pending ?? false
    subjectCount = Array.isArray(profile?.subject_combinations) ? profile.subject_combinations.length : 0
  }
  const proStatus = user
    ? await getProStatus(user.id)
    : { isPro: true, labels: [] as string[], source: null, expiresAt: null }
  const isPro = proStatus.isPro
  const data = await getDashboardData()
  const username = data.profile.username
  const review = data.review
  const continueSession = data.continueSession
  const continueLesson = data.continueLesson
  const presence = data.presence
  const cohort = data.cohort
  const weakest = data.weakest
  const learningDays = data.streak?.current_streak ?? 0
  const referralCode = data.profile.referralCode

  const mockSession = continueSession?.mode === 'mock' ? continueSession : null

  // One continue card, for the thing that is actually mid-flight.
  const continueItem = continueLesson
    ? {
        href: `/learn/${continueLesson.subject}/${continueLesson.slug}`,
        title: continueLesson.topic,
        meta: 'Pick up the lesson where you stopped',
      }
    : continueSession && continueSession.mode !== 'mock'
      ? {
          href: `/practice/session/${continueSession.id}`,
          title: continueSession.examName,
          meta: 'Your practice is in progress',
        }
      : null

  // Today, in priority order: spaced review first (it is time-sensitive),
  // then anything already in progress, then the weakest subject.
  const schedule: ScheduleItem[] = []
  for (const item of review.due.slice(0, 3)) {
    schedule.push({
      href: `/practice?subject=${encodeURIComponent(item.subjectSlug)}`,
      title: item.subjectName,
      meta: 'Review due today',
      icon: Check,
      tone: 'bg-grape/15 text-grape',
    })
  }
  if (isPro && review.due.length > 0) {
    schedule.push({
      href: '/recall',
      title: 'Quick recall',
      meta: 'Bring back what is due, one prompt at a time',
      icon: Sparkles,
      tone: 'bg-blue-50 text-brand-deep',
    })
  }
  if (continueLesson) {
    schedule.push({
      href: `/learn/${continueLesson.subject}/${continueLesson.slug}`,
      title: continueLesson.topic,
      meta: 'Continue lesson',
      icon: BookOpen,
      tone: 'bg-blue-50 text-brand-deep',
    })
  }
  if (continueSession) {
    schedule.push({
      href: continueSession.mode === 'mock' ? `/mocks/session/${continueSession.id}` : `/practice/session/${continueSession.id}`,
      title: continueSession.examName,
      meta: continueSession.mode === 'mock' ? 'Mock in progress' : 'Practice in progress',
      icon: Clock,
      tone: 'bg-sun/30 text-amber-700',
    })
  }
  if (weakest && !continueLesson) {
    schedule.push({
      href: `/learn/${weakest.subjectSlug}`,
      title: weakest.subjectName,
      meta: 'Your weakest subject',
      icon: Target,
      tone: 'bg-blue-50 text-brand-deep',
    })
  }

  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

  return (
    <div className="mx-auto w-full">
      {/* The desk banner: who you are, one way to tune the desk, one motif. */}
      <section
        data-tour="hero"
        className="relative overflow-hidden rounded-[28px] bg-blue-50 px-6 py-8 sm:px-10 sm:py-10"
      >
        <div className="relative z-10 max-w-xl">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-deep/70">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Your study desk
          </p>
          <h1 className="mt-2 font-display text-[2.2rem] font-semibold leading-[1.05] text-ink sm:text-[3rem]">
            Welcome back{username ? `, ${username}` : ''}.
          </h1>
          <p className="mt-2 text-[15px] font-semibold text-ink-soft">
            Pick up where you left off and plan your next study session.
          </p>
          <Link
            href="/account"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-brand-deep shadow-sm transition-colors hover:bg-cream"
          >
            <Settings className="h-4 w-4" aria-hidden="true" /> Edit study preferences
          </Link>
          {presence && presence.weeklyActiveStudents >= PRESENCE_MIN_WEEKLY_ACTIVE && (
            <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {presence.weeklyActiveStudents.toLocaleString()} people studied this week
            </p>
          )}
        </div>
        <div className="absolute right-2 top-1/2 hidden -translate-y-1/2 items-center gap-2 lg:flex">
          <Mascot expression="welcome" size="md" priority />
          <StudyBookMotif />
        </div>
      </section>

      {subjectsPending && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-sun/30 px-4 py-3">
          <svg className="mt-0.5 h-5 w-5 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M20.386 14.586a5 5 0 10-7.072-7.072 7 7 0 117.072 7.072z" />
          </svg>
          <p className="text-xs font-bold text-ink">
            Pick your subjects so your questions and lessons match what you study
            <Link href="/account" className="ml-1 font-extrabold underline underline-offset-2">
              Edit here
            </Link>
          </p>
        </div>
      )}

      {cohort?.nextMilestone && cohort.nextMilestone.daysLeft <= 21 && (
        <div className="mt-4">
          <SeasonReminder
            label={cohort.nextMilestone.label}
            date={cohort.nextMilestone.date}
            daysLeft={cohort.nextMilestone.daysLeft}
          />
        </div>
      )}

      {/* Today at a glance, no invented data. */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={BarChart3} tile="bg-blue-50 text-brand-deep" value={learningDays} label="Learning days" />
        <Stat icon={Check} tile="bg-grape/15 text-grape" value={review.due.length} label="Reviews due" />
        <Stat icon={BookOpen} tile="bg-mint/20 text-teal-700" value={subjectCount} label="Study subjects" />
        <Stat icon={Clock} tile="bg-sky/15 text-sky-700" value={cohort?.daysLeft ?? '–'} label="Days to exam" />
      </div>

      {/* The timed session owns the dark card; otherwise the card invites one. */}
      {mockSession ? (
        <Link
          href={`/mocks/session/${mockSession.id}`}
          className="group relative mt-4 block overflow-hidden rounded-[28px] bg-ink p-6 text-white shadow-card sm:p-7"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-ink" /> Mock in progress
          </span>
          <h2 className="mt-3 max-w-md font-display text-2xl font-semibold leading-tight sm:text-3xl">
            {mockSession.examName}
          </h2>
          <p className="mt-1 text-sm font-semibold text-white/60">Your practice timer is still running.</p>
          <span className="relative z-10 mt-4 inline-flex items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-sm font-extrabold text-ink">
            Resume mock <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
          <ClockMotif />
        </Link>
      ) : (
        <Link
          href="/mocks"
          className="group relative mt-4 block overflow-hidden rounded-[28px] bg-ink p-6 text-white shadow-card sm:p-7"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink">
            <Clock className="h-3 w-3" /> Mocks
          </span>
          <h2 className="mt-3 max-w-md font-display text-2xl font-semibold leading-tight sm:text-3xl">
            Practise under real timing
          </h2>
          <p className="mt-1 text-sm font-semibold text-white/60">
            A timed mock shows you exactly where you stand before the hall does.
          </p>
          <span className="relative z-10 mt-4 inline-flex items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-sm font-extrabold text-ink">
            Go to mocks <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
          <ClockMotif />
        </Link>
      )}

      {continueItem && (
        <Link
          href={continueItem.href}
          className="group mt-4 flex items-center gap-4 rounded-[28px] bg-blue-50 p-5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-deep/70">
              Continue learning
            </span>
            <span className="mt-0.5 block truncate font-display text-lg font-medium text-ink">
              {continueItem.title}
            </span>
            <span className="mt-0.5 block truncate text-xs font-semibold text-ink-soft">{continueItem.meta}</span>
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-deep transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      )}

      {/* Today: everything waiting, then the way to change the plan. */}
      <section className="mt-4 rounded-[28px] border border-rule bg-white p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-ink">Today</h2>
          <span className="text-xs font-bold text-ink-soft">{todayLabel}</span>
        </div>
        <ul className="mt-2 divide-y divide-rule">
          {schedule.map((item, i) => {
            const Icon = item.icon
            return (
              <li key={`${item.href}-${i}`}>
                <Link href={item.href} className="group flex items-center gap-3 py-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold text-ink">{item.title}</span>
                    <span className="block truncate text-[11px] font-bold text-ink-soft">{item.meta}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft/40 transition-colors group-hover:text-ink" aria-hidden="true" />
                </Link>
              </li>
            )
          })}
          {review.due.length > 3 && (
            <li>
              <Link href="/practice" className="flex items-center gap-1 py-3 text-xs font-extrabold text-ink-soft hover:text-ink">
                and {review.due.length - 3} more review{review.due.length - 3 === 1 ? '' : 's'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </li>
          )}
          <li>
            <Link href="/account" className="group flex items-center gap-3 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand-deep">
                <Settings className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-extrabold text-ink">Study preferences</span>
                <span className="block truncate text-[11px] font-bold text-ink-soft">Subjects and exam date</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft/40 transition-colors group-hover:text-ink" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      {/* A review pays off only if the learner can act on it. */}
      {!isPro && review.due.length > 0 && (
        <div className="mt-4">
          <UpgradeCard
            title={`You have ${review.due.length} ${review.due.length === 1 ? 'thing' : 'things'} waiting for review`}
            body="Pro brings each topic back at the moment you are about to forget it"
            bullets={['You get a review whenever a topic is due', 'Topics you find hard come back sooner']}
          />
        </div>
      )}

      {referralCode && (
        <Link
          href="/account"
          className="group mt-4 flex items-center gap-4 rounded-[28px] bg-blue-50 p-5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-medium text-ink">Bring a friend</span>
            <span className="block text-xs font-semibold text-ink-soft">Share your study desk link</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-brand-deep transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}

      {learningDays === 0 && <HomeTour enabled />}
    </div>
  )
}
