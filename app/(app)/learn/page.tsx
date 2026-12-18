import { getLearnSubjects } from '@/lib/actions/learn-subjects'
import SubjectList from '@/components/learn/subject-list'

export const metadata = {
  title: 'Learn',
}

export default async function LearnPage() {
  const subjects = await getLearnSubjects()

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-7">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">Your subjects</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.6rem]">
          Learn
        </h1>
        <p className="mt-2 text-base font-semibold text-ink-soft">
          You learn one idea at a time, so pick a subject
        </p>
      </div>

      {subjects.length === 0 ? (
        <p className="text-[15px] font-semibold text-ink-soft">
          No subjects are live yet. They appear here as each one is published.
        </p>
      ) : (
        <SubjectList subjects={subjects} />
      )}
    </div>
  )
}
