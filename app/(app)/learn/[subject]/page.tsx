import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, BookOpen, Target } from 'lucide-react'
import { SUBJECTS, isValidSubject } from '@/lib/notes'
import { getNextRecommendedLesson, getSubjectCurriculum } from '@/lib/actions/lessons'
import { getProStatus } from '@/lib/entitlements'
import { FREE_LESSON_COUNT } from '@/lib/freemium'
import { createClient } from '@/lib/supabase/server'
import TopicList from '@/components/learn/topic-list'
import { Mascot } from '@/components/mascot'
import { getSubjectMeta } from '@/lib/subject-look'

export async function generateMetadata({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params
  const found = SUBJECTS.find((s) => s.slug === subject)
  return { title: found ? `Learn ${found.label}` : 'Learn' }
}

export default async function SubjectLessonsPage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params
  if (!isValidSubject(subject)) notFound()

  const meta = SUBJECTS.find((s) => s.slug === subject)
  const subjectMeta = getSubjectMeta(subject)
  const SubjectIcon = subjectMeta.icon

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

  return (
    <div className="mx-auto w-full">
      <section className="relative overflow-hidden rounded-[28px] bg-blue-50 px-6 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-deep shadow-sm">
              <SubjectIcon className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-deep/70">Subject overview</p>
              <h1 className="mt-1 truncate font-display text-[2rem] font-semibold leading-none text-ink sm:text-[2.4rem]">
                {meta?.label ?? subject}
              </h1>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-brand-deep">
            {allLessons.length} available lesson{allLessons.length === 1 ? '' : 's'}
          </span>
        </div>
        <p className="mt-3 max-w-xl text-sm font-semibold text-ink-soft">{subjectMeta.description}</p>
      </section>

      {note && recommendedIsFree && (
        <Link
          href={`/learn/${note.subject}/${note.slug}`}
          className="group mt-4 flex items-center gap-3 rounded-[20px] bg-ink p-4 text-white shadow-card"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-lime">Continue learning</span>
            <span className="mt-0.5 block truncate font-display text-lg font-medium leading-tight">{note.topic}</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-white/60 transition-transform group-hover:translate-x-1" />
        </Link>
      )}

      {hasCurriculum && (
        <div className="mt-4">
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
        <div className="mt-4 rounded-[28px] border border-rule bg-white p-8 text-center">
          <Mascot expression="celebrate" size="lg" className="mx-auto" />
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
              className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-blue-50 px-7 py-3.5 text-[15px] font-extrabold text-brand-deep hover:bg-blue-100"
            >
              Browse subjects
            </Link>
          </div>
        </div>
      )}

      {!note && hasCurriculum && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/practice?subject=${subject}`}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-[15px] font-extrabold text-lime hover:bg-black"
          >
            <Target className="h-5 w-5" />
            Practise this subject
          </Link>
          <Link
            href="/learn"
            className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-blue-50 px-7 py-3.5 text-[15px] font-extrabold text-brand-deep hover:bg-blue-100"
          >
            Browse subjects
          </Link>
        </div>
      )}
    </div>
  )
}
