import type { ReactNode } from 'react'

/**
 * One header for every admin page: eyebrow (optional section label),
 * display title, plain-language description of what this page is for,
 * and an actions slot on the right.
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-[2.6rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-base font-semibold leading-relaxed text-ink-soft">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
