'use client'

import { ChevronRight } from 'lucide-react'
import { getSubjectMeta } from '@/lib/subject-look'
import PendingLink from '@/components/nav-pending-link'

export interface LearnSubject {
  slug: string
  label: string
  lessonCount: number
}

/**
 * The subject picker: one calm row per subject, each carrying only the
 * facts we actually hold (icon, label, description, lesson count) and one
 * way in.
 */
export default function SubjectList({ subjects }: { subjects: LearnSubject[] }) {
  return (
    <ul className="mt-1 divide-y divide-rule">
      {subjects.map((subject) => {
        const meta = getSubjectMeta(subject.slug)
        const Icon = meta.icon
        return (
          <li key={subject.slug}>
            <PendingLink
              href={`/learn/${subject.slug}`}
              idleMark={
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-soft/50 transition-transform group-hover:translate-x-1 group-hover:text-ink" />
              }
              className="group flex min-h-[76px] items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-blue-50/60"
            >
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${meta.tile}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-medium text-ink">{subject.label}</span>
                <span className="mt-0.5 block truncate text-[13px] font-semibold text-ink-soft">
                  {meta.description}
                </span>
              </span>
              <span className="shrink-0 text-xs font-extrabold text-ink-soft">
                {subject.lessonCount} lesson{subject.lessonCount === 1 ? '' : 's'}
              </span>
            </PendingLink>
          </li>
        )
      })}
    </ul>
  )
}
