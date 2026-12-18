'use client'

import { useEffect, useRef, useState } from 'react'
import { Type, X } from 'lucide-react'
import { getPreferences, setPreference, type ReaderPrefs } from '@/lib/settings'

function currentPrefs(): ReaderPrefs {
  const p = getPreferences()
  return { font: p.font, lineHeight: p.lineHeight, readingWidth: p.readingWidth, theme: p.theme }
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">{label}</p>
      <div className="mt-1.5 flex gap-1 rounded-full bg-cream p-1">{children}</div>
    </div>
  )
}

function Option({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex-1 rounded-full px-2 py-2 text-xs font-extrabold transition-all pressable ${
        active ? 'bg-ink text-lime shadow-card' : 'text-ink-soft hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
}

/**
 * The Aa panel: reading comfort for the lesson page, saved on this device.
 * Text size and theme are the same global preferences the account settings
 * use; line spacing and width are reader-only preferences. Width and leading
 * are applied by CSS from the root data attributes, so the lesson reacts
 * immediately without a re-render of the whole player.
 */
export default function ReaderSettings() {
  const [open, setOpen] = useState(false)
  const [prefs, setPrefs] = useState<ReaderPrefs>(currentPrefs)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('touchstart', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('touchstart', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const update = (patch: Partial<ReaderPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }))
    for (const [key, value] of Object.entries(patch)) {
      setPreference(key as keyof ReaderPrefs, value as string)
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setPrefs(currentPrefs())
          setOpen((v) => !v)
        }}
        aria-expanded={open}
        aria-label="Reading settings"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-card transition-colors hover:bg-cream cursor-pointer"
      >
        <Type className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Reading settings"
          className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-3xl bg-white p-4 shadow-float animate-pop-in"
        >
          <div className="flex items-center justify-between">
            <p className="font-display text-base font-medium text-ink">Reading comfort</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close reading settings"
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-cream cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-3.5">
            <Group label="Text size">
              <Option active={prefs.font === 'standard'} onClick={() => update({ font: 'standard' })} label="A" />
              <Option active={prefs.font === 'large'} onClick={() => update({ font: 'large' })} label="A+" />
              <Option active={prefs.font === 'xlarge'} onClick={() => update({ font: 'xlarge' })} label="A++" />
            </Group>

            <Group label="Line spacing">
              <Option active={prefs.lineHeight === 'snug'} onClick={() => update({ lineHeight: 'snug' })} label="Snug" />
              <Option active={prefs.lineHeight === 'relaxed'} onClick={() => update({ lineHeight: 'relaxed' })} label="Relaxed" />
            </Group>

            <Group label="Reading width">
              <Option active={prefs.readingWidth === 'narrow'} onClick={() => update({ readingWidth: 'narrow' })} label="Narrow" />
              <Option active={prefs.readingWidth === 'wide'} onClick={() => update({ readingWidth: 'wide' })} label="Wide" />
            </Group>

            <Group label="Theme">
              <Option active={prefs.theme === 'default'} onClick={() => update({ theme: 'default' })} label="Paper" />
              <Option active={prefs.theme === 'cream'} onClick={() => update({ theme: 'cream' })} label="Cream" />
              <Option active={prefs.theme === 'sunlight'} onClick={() => update({ theme: 'sunlight' })} label="Sunlight" />
            </Group>
          </div>

          <p className="mt-3 text-[11px] font-semibold text-ink-soft">Saved on this device only</p>
        </div>
      )}
    </div>
  )
}
