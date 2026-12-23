/**
 * The Learn hero's identity per subject, with a deterministic per-topic
 * variation: a subject owns a family of deep tones and one icon, and each
 * topic picks its shade (and a small rotation for the mark) from a hash of
 * its slug. Same lesson, same look; different lesson, different cover.
 *
 * Full class strings are written literally so Tailwind can see them.
 */
import {
  Atom,
  BookOpen,
  FlaskConical,
  Landmark,
  Leaf,
  Microscope,
  Newspaper,
  Sigma,
  Store,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'

export interface SubjectLook {
  /** Deep hero background. */
  hero: string
  /** Subject pill on the hero. */
  pill: string
  /** Decorative mark colour. */
  accent: string
  icon: LucideIcon
  /** Applied to the decorative mark, varied per topic. */
  rotation: string
}

interface SubjectEntry {
  heroes: string[]
  rotations: string[]
  pill: string
  accent: string
  icon: LucideIcon
  description: string
  /** Soft icon tile for lists and overview banners. */
  tile: string
}

const LOOKS: Record<string, SubjectEntry> = {
  english: {
    heroes: ['bg-blue-950', 'bg-indigo-950', 'bg-sky-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-sky-200 text-blue-950',
    accent: 'text-sky-200/70',
    icon: BookOpen,
    description: 'Grammar, comprehension and vocabulary essentials.',
    tile: 'bg-blue-100 text-blue-700',
  },
  mathematics: {
    heroes: ['bg-amber-950', 'bg-orange-950', 'bg-yellow-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-amber-200 text-amber-950',
    accent: 'text-amber-200/70',
    icon: Sigma,
    description: 'Core topics for objective-style questions.',
    tile: 'bg-amber-100 text-amber-700',
  },
  biology: {
    heroes: ['bg-emerald-950', 'bg-green-950', 'bg-teal-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-lime text-emerald-950',
    accent: 'text-lime/70',
    icon: Microscope,
    description: 'From cells to ecosystems, explore how living things work.',
    tile: 'bg-emerald-100 text-emerald-700',
  },
  chemistry: {
    heroes: ['bg-violet-950', 'bg-purple-950', 'bg-fuchsia-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-violet-200 text-violet-950',
    accent: 'text-violet-200/70',
    icon: FlaskConical,
    description: 'Explore matter, chemical reactions and how we measure them.',
    tile: 'bg-violet-100 text-violet-700',
  },
  physics: {
    heroes: ['bg-sky-950', 'bg-cyan-950', 'bg-blue-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-sky-200 text-sky-950',
    accent: 'text-sky-200/70',
    icon: Atom,
    description: 'Mechanics, waves, electricity and modern physics.',
    tile: 'bg-sky-100 text-sky-700',
  },
  government: {
    heroes: ['bg-rose-950', 'bg-red-950', 'bg-pink-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-rose-200 text-rose-950',
    accent: 'text-rose-200/70',
    icon: Landmark,
    description: 'Politics and institutions in Nigeria and beyond.',
    tile: 'bg-rose-100 text-rose-700',
  },
  economics: {
    heroes: ['bg-indigo-950', 'bg-blue-950', 'bg-violet-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-indigo-200 text-indigo-950',
    accent: 'text-indigo-200/70',
    icon: TrendingUp,
    description: 'Markets, business and public policy in Nigeria.',
    tile: 'bg-indigo-100 text-indigo-700',
  },
  commerce: {
    heroes: ['bg-teal-950', 'bg-emerald-950', 'bg-cyan-950'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-teal-200 text-teal-950',
    accent: 'text-teal-200/70',
    icon: Store,
    description: 'Business, trade and administration.',
    tile: 'bg-teal-100 text-teal-700',
  },
  'current-affairs': {
    heroes: ['bg-slate-900', 'bg-zinc-900', 'bg-stone-900'],
    rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
    pill: 'bg-slate-200 text-slate-900',
    accent: 'text-slate-200/70',
    icon: Newspaper,
    description: 'Government, institutions and recent developments.',
    tile: 'bg-emerald-100 text-emerald-700',
  },
}

const FALLBACK: SubjectEntry = {
  heroes: ['bg-ink', 'bg-blue-950'],
  rotations: ['-rotate-12', 'rotate-6', '-rotate-3'],
  pill: 'bg-lime text-ink',
  accent: 'text-lime/70',
  icon: Leaf,
  description: 'JAMB syllabus lessons.',
  tile: 'bg-blue-50 text-brand-deep',
}

/** Icon, soft tile and one-line summary for lists and overview banners. */
export function getSubjectMeta(subject: string): { icon: LucideIcon; description: string; tile: string } {
  const look = LOOKS[subject] ?? FALLBACK
  return { icon: look.icon, description: look.description, tile: look.tile }
}

function hash(value: string): number {
  let h = 0
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0
  return h
}

export function getSubjectLook(subject: string, topic: string): SubjectLook {
  const look = LOOKS[subject] ?? FALLBACK
  const seed = hash(`${subject}:${topic}`)
  return {
    hero: look.heroes[seed % look.heroes.length] ?? look.heroes[0]!,
    rotation: look.rotations[seed % look.rotations.length] ?? look.rotations[0]!,
    pill: look.pill,
    accent: look.accent,
    icon: look.icon,
  }
}
