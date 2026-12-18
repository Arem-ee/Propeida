'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  Sigma,
  Newspaper,
  Microscope,
  FlaskConical,
  Atom,
  Landmark,
  TrendingUp,
  Store,
  ArrowRight,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react'
import PendingLink from '@/components/nav-pending-link'

export interface LearnSubject {
  slug: string
  label: string
  lessonCount: number
}

const SUBJECT_META: Record<string, { icon: LucideIcon; tile: string; description: string }> = {
  english: { icon: BookOpen, tile: 'bg-blue-600', description: 'Grammar, comprehension and vocabulary essentials.' },
  mathematics: { icon: Sigma, tile: 'bg-amber-500', description: 'Core topics for objective-style questions.' },
  'current-affairs': { icon: Newspaper, tile: 'bg-emerald-600', description: 'Government, institutions and recent developments.' },
  biology: { icon: Microscope, tile: 'bg-green-600', description: 'From cells to ecosystems, by specimen and system.' },
  chemistry: { icon: FlaskConical, tile: 'bg-violet-600', description: 'Molecules, reactions, rates and measurements.' },
  physics: { icon: Atom, tile: 'bg-sky-600', description: 'Mechanics, waves, electricity and modern physics.' },
  government: { icon: Landmark, tile: 'bg-rose-600', description: 'Politics and institutions in Nigeria and beyond.' },
  economics: { icon: TrendingUp, tile: 'bg-indigo-600', description: 'Markets, business and public policy in Nigeria.' },
  commerce: { icon: Store, tile: 'bg-teal-600', description: 'Business, trade and administration.' },
}
const FALLBACK_META = { icon: BookOpen, tile: 'bg-slate-500', description: 'JAMB syllabus lessons.' }

/**
 * The subject picker as a master-detail: the list is the page, and the
 * preview follows hover or keyboard focus so the wide screen earns its
 * space. The preview only repeats facts we actually hold (icon, label,
 * description, lesson count) and gives one way in.
 */
export default function SubjectList({ subjects }: { subjects: LearnSubject[] }) {
  const [activeSlug, setActiveSlug] = useState(subjects[0]?.slug ?? '')
  const active = subjects.find((subject) => subject.slug === activeSlug) ?? subjects[0]
  const meta = active ? (SUBJECT_META[active.slug] ?? FALLBACK_META) : FALLBACK_META
  const ActiveIcon = meta.icon

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <ul className="divide-y divide-ink/5">
        {subjects.map((subject) => {
          const m = SUBJECT_META[subject.slug] ?? FALLBACK_META
          const Icon = m.icon
          const isActive = subject.slug === active?.slug
          return (
            <li key={subject.slug}>
              <PendingLink
                href={`/learn/${subject.slug}`}
                onMouseEnter={() => setActiveSlug(subject.slug)}
                onFocus={() => setActiveSlug(subject.slug)}
                idleMark={
                  <ChevronRight className="h-5 w-5 shrink-0 text-ink-soft/50 transition-transform group-hover:translate-x-1 group-hover:text-ink" />
                }
                className={`group flex min-h-[76px] items-center gap-4 rounded-2xl px-2 py-4 transition-colors ${
                  isActive ? 'bg-white/70' : 'hover:bg-white/70'
                }`}
              >
                <span className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-full ${m.tile} text-white shadow-[0_8px_20px_-10px_rgba(16,28,51,0.5)]`}>
                  <Icon className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-medium text-ink">{subject.label}</span>
                  <span className="mt-0.5 block truncate text-[13px] font-semibold text-ink-soft">
                    {m.description}
                  </span>
                  <span className="mt-1 block text-xs font-extrabold text-ink-soft/70">
                    {subject.lessonCount} lesson{subject.lessonCount === 1 ? '' : 's'}
                  </span>
                </span>
              </PendingLink>
            </li>
          )
        })}
      </ul>

      {active && (
        <aside className="hidden lg:block">
          <div className="sticky top-10 relative overflow-hidden rounded-[28px] bg-white p-6 shadow-card">
            {/* A ghost of the subject icon gives the panel depth without
                pretending we have subject photography we do not have. */}
            <ActiveIcon
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 text-ink/5"
            />
            <div className="relative">
              <span className={`flex h-16 w-16 items-center justify-center rounded-full ${meta.tile} text-white shadow-[0_14px_30px_-14px_rgba(16,28,51,0.6)]`}>
                <ActiveIcon className="h-8 w-8" />
              </span>
              <p className="mt-5 font-display text-2xl font-medium text-ink">{active.label}</p>
              <p className="mt-1.5 text-sm font-semibold leading-relaxed text-ink-soft">{meta.description}</p>
              <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft/70">
                {active.lessonCount} lesson{active.lessonCount === 1 ? '' : 's'}
              </p>
              <Link
                href={`/learn/${active.slug}`}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-extrabold text-lime hover:bg-black pressable"
              >
                Open {active.label}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </aside>
      )}
    </div>
  )
}
