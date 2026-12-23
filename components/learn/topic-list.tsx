'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronRight, Lock, Search, Sparkles } from 'lucide-react'
import type { CurriculumSection } from '@/lib/actions/lessons'
import { MathText } from '@/components/lessons/math-text'
import PendingLink from '@/components/nav-pending-link'

function Ring({ pct, completed }: { pct: number | null; completed: boolean }) {
  const value = completed ? 100 : pct
  if (value === null) {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-brand-deep">
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </span>
    )
  }
  const r = 14
  const circumference = 2 * Math.PI * r
  return (
    <span
      className="relative flex h-9 w-9 items-center justify-center"
      title={completed ? 'Lesson completed' : `${value}% accuracy so far`}
    >
      <svg viewBox="0 0 36 36" className="absolute inset-0 h-9 w-9 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r={r} fill="none" stroke="#eee7d9" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke="#2563eb"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(circumference * value) / 100} ${circumference}`}
        />
      </svg>
      <span className="relative text-[9px] font-extrabold text-brand-deep">{value}%</span>
    </span>
  )
}

/**
 * The subject's topic map as one surface: search first, then each syllabus
 * section with its topics. A topic with a lesson opens it; a topic without
 * one says so instead of pretending to be a link.
 */
export default function TopicList({
  subject,
  sections,
  recommendedLessonId,
  freeLessonIds,
  isFree,
}: {
  subject: string
  sections: CurriculumSection[]
  recommendedLessonId: string | null
  freeLessonIds: string[]
  isFree: boolean
}) {
  const [query, setQuery] = useState('')
  const freeIds = useMemo(() => new Set(freeLessonIds), [freeLessonIds])
  const needle = query.trim().toLowerCase()

  const filtered = sections
    .map((section) => ({
      ...section,
      topics: section.topics.filter(
        (topic) =>
          !needle ||
          topic.name.toLowerCase().includes(needle) ||
          topic.description.toLowerCase().includes(needle),
      ),
    }))
    .filter((section) => section.topics.length > 0)

  const totalTopics = sections.reduce((n, section) => n + section.topics.length, 0)

  return (
    <section className="rounded-[28px] border border-rule bg-white p-4 sm:p-5">
      <label className="relative block">
        <span className="sr-only">Search topics</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${totalTopics} topics`}
          className="w-full rounded-full border border-rule bg-paper/60 py-3 pl-11 pr-4 text-sm font-semibold text-ink placeholder:text-ink-soft/60 focus:border-brand/30 focus:outline-none focus:ring-4 focus:ring-brand/5"
        />
      </label>

      {filtered.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-blue-50/60 p-6 text-center text-sm font-semibold text-ink-soft">
          No topic matches “{query.trim()}”
        </p>
      ) : (
        filtered.map((section) => (
          <div key={section.key} className="mt-5">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 className="font-display text-lg font-semibold text-ink">{section.title}</h2>
              <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold text-brand-deep">
                {section.topics.length} topic{section.topics.length === 1 ? '' : 's'}
              </span>
            </div>

            <ul className="mt-1 divide-y divide-rule">
              {section.topics.map((topic) => {
                const lesson = topic.lesson
                const locked = Boolean(isFree && lesson && !freeIds.has(lesson.id))
                const isRecommended = Boolean(lesson && lesson.id === recommendedLessonId)
                const completed = Boolean(lesson?.completed)

                const badge = (
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold ${
                    isRecommended ? 'bg-brand text-white' : completed ? 'bg-blue-100 text-brand-deep' : 'bg-blue-50 text-brand-deep'
                  }`}>
                    {completed ? <Check className="h-4 w-4" strokeWidth={3} /> : String(topic.order).padStart(2, '0')}
                  </span>
                )

                const inner = (
                  <>
                    {badge}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-extrabold text-ink">
                          <MathText text={topic.name} />
                        </span>
                        {isRecommended && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-deep">
                            <Sparkles className="h-2.5 w-2.5" /> Next
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-xs font-semibold text-ink-soft">
                        <MathText text={topic.description} />
                      </span>
                    </span>
                    <span className="shrink-0">
                      {!lesson ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-ink-soft/70">
                          <Lock className="h-3.5 w-3.5" /> Coming
                        </span>
                      ) : locked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-extrabold text-brand-deep">
                          <Lock className="h-3 w-3" /> Pro
                        </span>
                      ) : (
                        <Ring pct={lesson.progressPct ?? null} completed={completed} />
                      )}
                    </span>
                  </>
                )

                return (
                  <li key={topic.id}>
                    {lesson ? (
                      <PendingLink
                        href={`/learn/${subject}/${lesson.slug}`}
                        className="group flex items-center gap-3 py-3 transition-colors hover:bg-blue-50/50"
                      >
                        {inner}
                      </PendingLink>
                    ) : (
                      <div className="flex items-center gap-3 py-3 opacity-70">{inner}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))
      )}
    </section>
  )
}
