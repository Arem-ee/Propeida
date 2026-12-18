import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Target } from 'lucide-react'
import { SUBJECTS, isValidSubject } from '@/lib/notes'
import { getNextRecommendedLesson, getSubjectCurriculum } from '@/lib/actions/lessons'
import { getProStatus } from '@/lib/entitlements'
import { FREE_LESSON_COUNT } from '@/lib/freemium'
import { createClient } from '@/lib/supabase/server'
import TopicList from '@/components/learn/topic-list'

export async function generateMetadata({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params
  const found = SUBJECTS.find((s) => s.slug === subject)
  return { title: found ? `Learn ${found.label}` : 'Learn' }
}

export default async function SubjectLessonsPage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params
  if (!isValidSubject(subject)) notFound()

  const meta = SUBJECTS.find((s) => s.slug === subject)
  const { sections, recommendedLessonId } = await getSubjectCurriculum(subject)
  // Free users get the first five lessons of the subject. The server enforces
  // the same rule on the lesson page; the list shows it so nobody clicks
  // through a surprise.
  const freeLessonIds = new Set(
    sections
      .flatMap((s) => s.topics)
      .filter((t) => t.lesson)
      .slice(0, FREE_LESSON_COUNT)
      .map((t) => t.lesson!.id),
  )
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const pro = user ? await getProStatus(user.id) : { isPro: true, labels: [] as string[] }
  const isFree = !pro.isPro
  const hasCurriculum = sections.some((s) => s.topics.length > 0)
  const { note } = await getNextRecommendedLesson(subject)
  const recommendedIsFree = !note || !isFree || freeLessonIds.has(note.id)

  const allLessons = sections.flatMap((s) => s.topics).flatMap((t) => (t.lesson ? [t.lesson] : []))
  const doneCount = allLessons.filter((l) => l.completed).length

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/learn"
        className="mb-4 inline-flex min-h-[36px] items-center gap-1 text-sm font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Subjects
      </Link>

      <header className="mb-6">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">Learn</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.6rem]">
          {meta?.label ?? subject}
        </h1>
        <p className="mt-2 text-base font-semibold text-ink-soft">
          {allLessons.length > 0
            ? doneCount > 0
              ? `${doneCount} of ${allLessons.length} lessons done`
              : `${allLessons.length} lessons, all in one place`
            : note
              ? 'You start with this lesson'
              : 'This is your full curriculum'}
        </p>
      </header>

      {note && recommendedIsFree && (
        <Link
          href={`/learn/${note.subject}/${note.slug}`}
          className="group flex items-center gap-3 rounded-2xl bg-ink p-4 text-white shadow-hero transition-transform hover:-translate-y-0.5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime text-ink">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-lime">Continue</span>
            <span className="mt-0.5 block truncate font-display text-lg font-medium leading-tight">{note.topic}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-white/60 transition-transform group-hover:translate-x-1" />
        </Link>
      )}

      {hasCurriculum && (
        <div className="mt-8">
          <TopicList
            subject={subject}
            sections={sections}
            recommendedLessonId={recommendedLessonId}
            freeLessonIds={[...freeLessonIds]}
            isFree={isFree}
          />
        </div>
      )}

      {!note && !hasCurriculum && (
        <div className="rounded-3xl bg-white p-8 text-center shadow-card">
          <CheckCircle2 className="mx-auto h-14 w-14 text-ink" />
          <h2 className="mt-4 font-display text-2xl font-medium text-ink">All caught up</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm font-semibold text-ink-soft">
            You have completed every lesson in this subject, so it is time to practise or review
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={`/practice?subject=${subject}`}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-[15px] font-extrabold text-lime hover:bg-black"
            >
              <Target className="h-5 w-5" />
              Practise this subject
            </Link>
            <Link
              href="/learn"
              className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-white px-7 py-3.5 text-[15px] font-extrabold text-ink-soft hover:text-ink"
            >
              Browse subjects
            </Link>
          </div>
        </div>
      )}

      {!note && hasCurriculum && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/practice?subject=${subject}`}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-[15px] font-extrabold text-lime hover:bg-black"
          >
            <Target className="h-5 w-5" />
            Practise this subject
          </Link>
          <Link
            href="/learn"
            className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-white px-7 py-3.5 text-[15px] font-extrabold text-ink-soft hover:text-ink"
          >
            Browse subjects
          </Link>
        </div>
      )}
    </div>
  )
}
