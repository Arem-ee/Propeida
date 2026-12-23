import { BookOpen } from 'lucide-react'
import { getLearnSubjects } from '@/lib/actions/learn-subjects'
import SubjectList from '@/components/learn/subject-list'
import StudyBookMotif from '@/components/study-book-motif'

export const metadata = {
  title: 'Learn',
}

export default async function LearnPage() {
  const subjects = await getLearnSubjects()

  return (
    <div className="mx-auto w-full">
      <section className="relative overflow-hidden rounded-[28px] bg-blue-50 px-6 py-8 sm:px-10 sm:py-10">
        <div className="relative z-10 max-w-md">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-deep/70">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Subject library
          </p>
          <h1 className="mt-2 font-display text-[2.4rem] font-semibold leading-none text-ink sm:text-[3rem]">
            Learn
          </h1>
          <p className="mt-3 text-[15px] font-semibold text-ink-soft">
            Pick a subject and build your understanding one lesson at a time.
          </p>
        </div>
        <StudyBookMotif className="absolute -right-2 top-1/2 hidden -translate-y-1/2 md:block" />
      </section>

      <section className="mt-4 rounded-[28px] border border-rule bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-ink">Browse subjects</h2>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-extrabold text-brand-deep">
            {subjects.length} subject{subjects.length === 1 ? '' : 's'}
          </span>
        </div>
        {subjects.length === 0 ? (
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            No subjects are live yet. They appear here as each one is published.
          </p>
        ) : (
          <SubjectList subjects={subjects} />
        )}
      </section>
    </div>
  )
}
