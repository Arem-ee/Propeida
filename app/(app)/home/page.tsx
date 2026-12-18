import Link from 'next/link'
import { ChevronRight, CalendarCheck, Target, ArrowRight } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { getDashboardData } from '@/lib/actions/dashboard'
import { getProStatus } from '@/lib/entitlements'
import { Mascot } from '@/components/mascot'
import UpgradeCard from '@/components/paywall/upgrade-card'
import HomeTour from '@/components/celebrations/home-tour'

const PRESENCE_MIN_WEEKLY_ACTIVE = 10

export const metadata = { title: 'Home' }

/**
 * The hero is always the same dark statement surface: one strong card,
 * one clear next action. The label chip carries the type, so five very
 * different situations still read as one voice.
 */
function HeroCard({
  href,
  tour,
  label,
  tone,
  children,
}: {
  href?: string
  tour?: boolean
  label: string
  tone: string
  children: React.ReactNode
}) {
  const className =
    `group relative overflow-hidden rounded-[32px] bg-ink p-6 text-white shadow-hero sm:col-span-2 sm:p-8 animate-fade-up ${href ? 'card-lift' : ''}`
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-white/5"
      />
      <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] ${tone}`}>
        {label}
      </span>
      {children}
    </>
  )
  const tourAttr = tour ?? Boolean(href)
  return href ? (
    <Link href={href} data-tour={tourAttr ? 'hero' : undefined} className={className}>
      {inner}
    </Link>
  ) : (
    <div data-tour={tourAttr ? 'hero' : undefined} className={className}>
      {inner}
    </div>
  )
}

function HeroCta({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-5 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-lime px-6 py-3 text-sm font-extrabold text-ink">
      {children}
      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </span>
  )
}

/** One headline number. A stat is a distinct object, so it earns a tile. */
function Stat({ value, label, tone }: { value: React.ReactNode; label: string; tone: string }) {
  return (
    <div className={`rounded-2xl p-4 ${tone}`}>
      <p className="font-display text-2xl font-semibold leading-none">{value}</p>
      <p className="mt-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] opacity-70">{label}</p>
    </div>
  )
}

export default async function HomePage() {
  const supabase = await createClient()
  const user = await getCurrentUser()
  let subjectsPending = false
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('subjects_pending')
      .eq('id', user.id)
      .single()
    subjectsPending = profile?.subjects_pending ?? false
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

  // Today, in priority order: spaced review first (it is time-sensitive),
  // then anything already in progress, then the weakest subject. No invented
  // times: each row says honestly why it is there.
  const schedule: { href: string; title: string; meta: string; badge: string; tone: string }[] = []
  for (const item of review.due.slice(0, 3)) {
    schedule.push({
      href: `/practice?subject=${encodeURIComponent(item.subjectSlug)}`,
      title: item.subjectName,
      meta: 'Review due today',
      badge: item.subjectName.slice(0, 1).toUpperCase(),
      tone: 'bg-grape text-white',
    })
  }
  if (continueLesson) {
    schedule.push({
      href: `/learn/${continueLesson.subject}/${continueLesson.slug}`,
      title: continueLesson.topic,
      meta: 'Continue lesson',
      badge: 'L',
      tone: 'bg-mint text-ink',
    })
  }
  if (continueSession) {
    schedule.push({
      href: continueSession.mode === 'mock' ? `/mocks/session/${continueSession.id}` : `/practice/session/${continueSession.id}`,
      title: continueSession.examName,
      meta: continueSession.mode === 'mock' ? 'Mock in progress' : 'Practice in progress',
      badge: 'S',
      tone: 'bg-coral text-ink',
    })
  }
  if (weakest) {
    schedule.push({
      href: `/learn/${weakest.subjectSlug}`,
      title: weakest.subjectName,
      meta: 'Your weakest subject',
      badge: 'W',
      tone: 'bg-brand text-white',
    })
  }

  const practiseHref = weakest ? `/learn/${weakest.subjectSlug}` : '/learn'

  // One hero next-action (docs §3): timed mock, due review, lesson,
  // weakest practice, else begin. Everything else renders secondary.
  const hero: 'mock' | 'review' | 'lesson' | 'practice' | 'start' =
    continueSession && continueSession.mode === 'mock'
      ? 'mock'
      : review.due.length > 0
        ? 'review'
        : continueLesson
          ? 'lesson'
          : continueSession || weakest
            ? 'practice'
            : 'start'

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
            Your study desk
          </p>
          <h1 className="mt-1.5 font-display text-[34px] font-semibold leading-[1.05] text-ink sm:text-[44px]">
            {username ? `Welcome back, ${username}` : 'Welcome back'}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {presence && presence.weeklyActiveStudents >= PRESENCE_MIN_WEEKLY_ACTIVE && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink-soft shadow-card">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                {presence.weeklyActiveStudents.toLocaleString()} people studied this week
                {cohort?.verified && cohort.daysLeft !== null && (
                  <span className="text-ink">
                    · {cohort.daysLeft} day{cohort.daysLeft === 1 ? '' : 's'} to {cohort.examName}
                  </span>
                )}
              </p>
            )}
            {learningDays > 0 && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-sun/40 py-1 pl-1 pr-3 text-xs font-extrabold text-ink">
                <Mascot expression="streak" size="xs" motion="flicker" className="shrink-0" />
                {learningDays} learning {learningDays === 1 ? 'day' : 'days'} so far
              </p>
            )}
          </div>

          {subjectsPending && (
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-sun/30 px-4 py-3">
              <svg className="mt-0.5 h-5 w-5 shrink-0 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M20.386 14.586a5 5 0 10-7.072-7.072 7 7 0 117.072 7.072z" />
              </svg>
              <p className="text-xs font-bold text-ink">
                Pick your subjects so your questions and lessons match what you study
                <Link href="/onboarding" className="ml-1 font-extrabold underline underline-offset-2">
                  Edit here
                </Link>
              </p>
            </div>
          )}
        </div>
        <Mascot expression="welcome" size="md" className="hidden shrink-0 sm:block" priority />
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid grid-cols-1 gap-4 auto-rows-min sm:grid-cols-2 lg:gap-5">
        {/* Headline numbers: what today actually looks like, no invented data. */}
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-4 sm:gap-3">
          <Stat value={learningDays} label="Learning days" tone="bg-sun/50" />
          <Stat value={review.due.length} label="Reviews due" tone="bg-grape/15" />
          <Stat value={review.trackedCount > 0 ? `${review.securedCount}/${review.trackedCount}` : '–'} label="Subjects secured" tone="bg-mint/30" />
          <Stat value={cohort?.daysLeft ?? '–'} label={cohort ? `Days to ${cohort.examName}` : 'Days to exam'} tone="bg-ink text-white" />
        </div>

        {/* Optional: first-time placement check */}
        {!data.profile?.onboarding_completed && (
          <Link
            href="/diagnostic"
            className="group relative overflow-hidden rounded-[28px] bg-lime p-6 text-ink shadow-card transition-all card-lift sm:col-span-2 animate-fade-up"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/60">Placement check</p>
                <h2 className="mt-1.5 font-display text-2xl font-medium">Where should you start?</h2>
                <p className="mt-1 text-sm font-semibold text-ink/70">
                  Five quick questions in English and Maths, and your answers show where you should start
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-lime transition-transform group-hover:translate-x-1">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
          </Link>
        )}

        {/* Hero: the single next action. Secondary modules follow. */}
        {hero === 'mock' && continueSession && (
          <HeroCard
            href={`/mocks/session/${continueSession.id}`}
            label="Mock in progress"
            tone="bg-coral text-ink"
          >
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">
              {continueSession.examName}
            </h2>
            <p className="mt-1.5 max-w-xl text-[15px] font-semibold text-white/70">
              Your timed exam is still running and the clock has not stopped
            </p>
            <HeroCta>Resume mock</HeroCta>
          </HeroCard>
        )}

        {hero === 'review' && review.due[0] && (
          !isPro ? (
            <div className="sm:col-span-2">
              <UpgradeCard
                title={`You have ${review.due.length} ${review.due.length === 1 ? 'thing' : 'things'} waiting for review`}
                body="Pro brings each topic back at the moment you are about to forget it"
                bullets={['You get a review whenever a topic is due', 'Topics you find hard come back sooner']}
              />
            </div>
          ) : (
            <HeroCard label="Due today" tone="bg-grape text-white" tour>
              <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">
                Today&apos;s review
              </h2>
              <Link
                href="/recall"
                className="mt-4 flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 transition-colors hover:bg-white/20"
              >
                <span className="text-[15px] font-extrabold text-white">Quick recall</span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lime px-3 py-1.5 text-xs font-extrabold text-ink">
                  Start
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </Link>
              {review.due.length > 1 && (
                <Link
                  href={`/practice?subjects=${review.due.map((d) => encodeURIComponent(d.subjectSlug)).join(',')}`}
                  className="mt-2 flex min-h-[52px] items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 transition-all hover:shadow-lg"
                >
                  <span className="text-[15px] font-extrabold text-grape">
                    Mixed review · {review.due.length} subjects
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-grape px-3 py-1.5 text-xs font-extrabold text-white">
                    Start
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              )}
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {review.due.map((item) => (
                  <Link
                    key={item.subjectId}
                    href={`/practice?subject=${encodeURIComponent(item.subjectSlug)}`}
                    className="group flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 transition-all hover:bg-white/15"
                  >
                    <span className="text-[15px] font-extrabold text-white">{item.subjectName}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lime px-3 py-1.5 text-xs font-extrabold text-ink">
                      Review
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </HeroCard>
          )
        )}

        {hero === 'lesson' && continueLesson && (
          <HeroCard
            href={`/learn/${continueLesson.subject}/${continueLesson.slug}`}
            label="Next lesson"
            tone="bg-mint text-ink"
          >
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">
              {continueLesson.topic}
            </h2>
            <p className="mt-1.5 max-w-xl text-[15px] font-semibold text-white/70">
              You get a quick check, a worked example, and then practice
            </p>
            <HeroCta>Continue</HeroCta>
          </HeroCard>
        )}

        {hero === 'practice' && (continueSession || weakest) && (
          <HeroCard
            href={continueSession && continueSession.mode !== 'mock' ? `/practice/session/${continueSession.id}` : practiseHref}
            label="Practice"
            tone="bg-brand text-white"
          >
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">
              {continueSession && continueSession.mode !== 'mock' ? continueSession.examName : (weakest?.subjectName ?? 'Practice')}
            </h2>
            <HeroCta>Start</HeroCta>
          </HeroCard>
        )}

        {hero === 'start' && (
          <HeroCard href="/learn" label="Start here" tone="bg-lime text-ink">
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">
              Start your first lesson
            </h2>
            <HeroCta>Begin</HeroCta>
          </HeroCard>
        )}

        {cohort && (
          <div className="relative overflow-hidden rounded-[28px] bg-ink p-5 text-white shadow-card sm:p-6">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rounded-full bg-lime/10"
            />
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-lime">
              Class of {cohort.examName} {cohort.year}
            </p>
            {cohort.daysLeft !== null ? (
              <>
                <p className="mt-2 font-display text-5xl font-semibold leading-none">{cohort.daysLeft}</p>
                <p className="mt-1.5 text-sm font-bold text-white/60">
                  day{cohort.daysLeft === 1 ? '' : 's'} to go
                </p>
              </>
            ) : (
              <p className="mt-2 font-display text-xl font-medium leading-snug">
                There is no official date yet, so keep studying and we will count down when it is announced
              </p>
            )}
            {cohort.nextMilestone && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-extrabold text-lime">
                <CalendarCheck className="h-3.5 w-3.5" />
                {cohort.nextMilestone.label}{' '}
                {cohort.nextMilestone.daysLeft === 0
                  ? 'today'
                  : `in ${cohort.nextMilestone.daysLeft} day${cohort.nextMilestone.daysLeft === 1 ? '' : 's'}`}
              </p>
            )}
            {cohort.weeklyActive >= PRESENCE_MIN_WEEKLY_ACTIVE && (
              <p className="mt-3 text-[13px] font-semibold text-white/60">
                {cohort.weeklyActive.toLocaleString()} people are studying with you this week
              </p>
            )}
          </div>
        )}

        {/* 1 — Continue learning (suppressed when it is the hero) */}
        {hero !== 'mock' && continueSession && continueSession.mode === 'mock' ? (
          <Link
            href={`/mocks/session/${continueSession.id}`}
            className="group rounded-[28px] bg-coral p-5 text-ink shadow-card transition-all card-lift sm:col-span-2 sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/60">Mock in progress</p>
                <h2 className="mt-1.5 font-display text-2xl font-medium leading-tight">{continueSession.examName}</h2>
                <p className="mt-1 text-sm font-semibold text-ink/70">
                  Your timed exam is still running, so pick up where you left off
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-lime transition-transform group-hover:translate-x-1">
                <ChevronRight className="h-6 w-6" />
              </span>
            </div>
          </Link>
        ) : hero !== 'lesson' && continueLesson ? (
          <Link
            href={`/learn/${continueLesson.subject}/${continueLesson.slug}`}
            className="group rounded-[28px] bg-mint p-5 text-ink shadow-card transition-all card-lift sm:col-span-2 sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/60">Continue</p>
                <h2 className="mt-1.5 font-display text-2xl font-medium leading-tight">{continueLesson.topic}</h2>
                <p className="mt-1 text-sm font-semibold text-ink/70">
                  You get a quick check, a worked example, and then practice
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-lime transition-transform group-hover:translate-x-1">
                <ChevronRight className="h-6 w-6" />
              </span>
            </div>
          </Link>
        ) : hero !== 'practice' && continueSession ? (
          <Link
            href={`/practice/session/${continueSession.id}`}
            className="group rounded-[28px] bg-white p-5 shadow-card transition-all card-lift sm:col-span-2 sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">In progress</p>
                <h2 className="mt-1.5 font-display text-2xl font-medium leading-tight text-ink">{continueSession.examName}</h2>
                <p className="mt-1 text-sm font-semibold text-ink-soft">
                  {continueSession.mode === 'mock' ? 'Your mock exam' : 'Your practice'} is in progress
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform group-hover:translate-x-1">
                <ChevronRight className="h-6 w-6" />
              </span>
            </div>
          </Link>
        ) : hero !== 'start' ? (
          <Link
            href="/learn"
            className="group rounded-[28px] bg-brand p-5 text-white shadow-card transition-all card-lift sm:col-span-2 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-medium">Start your first lesson</h2>
              <ChevronRight className="h-7 w-7 text-white/60 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ) : null}

        {/* 2 — Today's review (suppressed when it is the hero) */}
        {hero !== 'review' && review.due.length > 0 && (
          !isPro ? (
            <div className="sm:col-span-2">
              <UpgradeCard
                title={`${review.due.length} ${review.due.length === 1 ? 'review waiting' : 'reviews waiting'}`}
                body="Pro brings each topic back at the moment you are about to forget it"
              />
            </div>
          ) : (
            <div className="rounded-[28px] bg-white p-5 shadow-card sm:col-span-2 sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-grape text-white">
                  <CalendarCheck className="h-5 w-5" />
                </span>
                <h2 className="font-display text-xl font-medium text-ink">Today&apos;s review</h2>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {review.due.map((item) => (
                  <Link
                    key={item.subjectId}
                    href={`/practice?subject=${encodeURIComponent(item.subjectSlug)}`}
                    className="flex min-h-[52px] items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3.5 transition-colors hover:bg-grape/10"
                  >
                    <span className="text-[15px] font-extrabold text-ink">{item.subjectName}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-grape px-3 py-1.5 text-xs font-extrabold text-white">
                      Review now
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )
        )}

        {/* 3 — Practise a skill (suppressed when it is the hero, unless a
            session also waits — different content, keep both) */}
        {(hero !== 'practice' || continueSession) && weakest ? (
          <Link
            href={practiseHref}
            className="group rounded-[28px] bg-brand p-5 text-white shadow-card transition-all card-lift sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/60">Practise</p>
                <h2 className="mt-1.5 font-display text-2xl font-medium leading-tight">{weakest.subjectName}</h2>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-brand transition-transform group-hover:translate-x-1">
                <Target className="h-6 w-6" />
              </span>
            </div>
          </Link>
        ) : hero !== 'start' ? (
          <Link
            href="/learn"
            className="group rounded-[28px] bg-white p-5 shadow-card transition-all card-lift sm:p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Practise</p>
                <h2 className="mt-1.5 font-display text-2xl font-medium leading-tight text-ink">
                  Finish a lesson before you practise
                </h2>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream text-ink transition-colors group-hover:bg-brand group-hover:text-white">
                <Target className="h-6 w-6" />
              </span>
            </div>
          </Link>
        ) : null}
        </div>

        {/* Right rail: the day, then one warm invite. Chat is deliberately
            absent, because the squad page owns conversation. */}
        <aside className="hidden xl:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-card">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">Today</p>
                {cohort && cohort.daysLeft !== null && (
                  <span className="text-[11px] font-bold text-ink-soft">
                    {cohort.daysLeft} days to {cohort.examName}
                  </span>
                )}
              </div>
              {schedule.length === 0 ? (
                <div className="mt-3">
                  <p className="text-sm font-semibold text-ink-soft">Nothing is waiting yet, so start with a subject</p>
                  <Link href="/learn" className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-extrabold text-ink">
                    Browse lessons <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <ul className="-mx-2 mt-2">
                  {schedule.map((item, i) => (
                    <li key={`${item.href}-${i}`}>
                      <Link href={item.href} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-cream">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${item.tone}`}>
                          {item.badge}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-extrabold text-ink">{item.title}</span>
                          <span className="block text-[11px] font-bold text-ink-soft">{item.meta}</span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft/40 transition-colors group-hover:text-ink" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {review.due.length > 3 && (
                <Link href="/practice" className="mt-1 inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-extrabold text-ink-soft hover:text-ink">
                  and {review.due.length - 3} more review{review.due.length - 3 === 1 ? '' : 's'} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {referralCode && (
              <div className="rounded-2xl bg-lime p-5 text-ink shadow-card">
                <p className="font-display text-lg font-medium">Bring a friend</p>
                <p className="mt-1 text-xs font-semibold text-ink/70">Share your code and you both keep the momentum</p>
                <p className="mt-3 rounded-full bg-white/70 px-3 py-2 text-center font-mono text-xs font-extrabold tracking-[0.2em]">{referralCode}</p>
                <Link href="/account" className="mt-3 inline-flex min-h-[40px] items-center gap-1 text-xs font-extrabold underline underline-offset-2">
                  Share your link <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
      {learningDays === 0 && <HomeTour enabled />}
    </div>
  )
}
