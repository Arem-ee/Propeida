import { BookOpen, Pencil } from 'lucide-react'

/**
 * Decorative study-desk mark for the Learn and Home banners: an open book,
 * a pencil and quiet orbit lines. Pure decoration, built from the icon set
 * rather than new illustration assets, in the Propeida ink-and-blue voice.
 */
export default function StudyBookMotif({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative ${className}`}>
      <div className="absolute inset-0 m-auto h-36 w-36 rounded-full bg-blue-100/70 blur-2xl" />
      <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-brand/10">
        <div className="absolute h-32 w-32 rounded-full border border-dashed border-brand/15" />
        <BookOpen className="relative h-20 w-20 text-brand-deep" strokeWidth={1.2} />
        <Pencil className="absolute bottom-8 right-6 h-8 w-8 rotate-12 text-sun" strokeWidth={1.5} />
        <span className="absolute right-4 top-8 text-lg font-light text-brand/30">+</span>
        <span className="absolute bottom-9 left-5 text-lg font-light text-brand/30">+</span>
      </div>
      <div className="absolute bottom-3 left-1/2 h-1.5 w-28 -translate-x-1/2 rounded-full bg-brand/10" />
    </div>
  )
}
