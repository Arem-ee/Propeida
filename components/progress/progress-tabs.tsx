'use client'

import Link from 'next/link'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { PROGRESS_VIEWS, type ProgressView } from '@/lib/progress-views'

/**
 * URL-driven tabs that swap panels in the browser. A plain left click updates
 * the URL with pushState and changes the panel immediately, so there is no
 * server round trip and no loading skeleton between views. Links still give
 * deep links, refresh, Back/Forward, keyboard use and a no-JS path.
 *
 * The pill and the panel entrance are CSS transitions only. The global
 * prefers-reduced-motion rule removes both for learners who ask for that.
 */
export function ProgressTabs({
  view,
  panels,
}: {
  view: ProgressView
  panels: Record<ProgressView, ReactNode>
}) {
  const [active, setActive] = useState<ProgressView>(view)
  const [seenView, setSeenView] = useState<ProgressView>(view)
  // A navigation from elsewhere can change the server's view prop. Adjust
  // during render, as React recommends, rather than in an effect.
  if (view !== seenView) {
    setSeenView(view)
    setActive(view)
  }
  const stripRef = useRef<HTMLDivElement>(null)
  const refs = useRef<Partial<Record<ProgressView, HTMLAnchorElement | null>>>({})
  const [pill, setPill] = useState<{ x: number; y: number; width: number; height: number } | null>(null)

  // Back/Forward changes the URL without a server render, so follow it here.
  useEffect(() => {
    const onPopState = () => {
      const raw = new URLSearchParams(window.location.search).get('view')
      const found = PROGRESS_VIEWS.find((tab) => tab.id === raw)
      setActive(found?.id ?? 'overview')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // The pill follows the active tab, including when the row wraps on a phone.
  const measure = useCallback(() => {
    const strip = stripRef.current
    const el = refs.current[active]
    if (!strip || !el) return
    const a = el.getBoundingClientRect()
    const b = strip.getBoundingClientRect()
    setPill({
      x: a.left - b.left + strip.scrollLeft,
      y: a.top - b.top + strip.scrollTop,
      width: a.width,
      height: a.height,
    })
  }, [active])

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  const activate = (id: ProgressView, event?: MouseEvent<HTMLAnchorElement>) => {
    if (event) {
      // Leave modified clicks to the browser: open in new tab, download, etc.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
    }
    if (id === active) return
    window.history.pushState({ progressView: id }, '', `/progress?view=${id}`)
    setActive(id)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, index: number) => {
    const last = PROGRESS_VIEWS.length - 1
    let next = index
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else return

    event.preventDefault()
    const target = PROGRESS_VIEWS[next]!.id
    activate(target)
    refs.current[target]?.focus()
  }

  return (
    <>
      <div
        ref={stripRef}
        role="tablist"
        aria-label="Progress views"
        className="relative flex flex-wrap gap-2 border-b border-gray-200 pb-3"
      >
        {pill && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-0 rounded-xl bg-blue-600 transition-[transform,width,height] duration-300 ease-[var(--ease-settle)]"
            style={{
              width: pill.width,
              height: pill.height,
              transform: `translate(${pill.x}px, ${pill.y}px)`,
            }}
          />
        )}
        {PROGRESS_VIEWS.map((tab, index) => {
          const selected = tab.id === active
          return (
            <Link
              key={tab.id}
              id={`tab-${tab.id}`}
              href={`/progress?view=${tab.id}`}
              ref={(node) => { refs.current[tab.id] = node }}
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={(event) => activate(tab.id, event)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`relative z-10 flex min-h-[44px] items-center rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors duration-200 ${
                selected
                  ? 'border-transparent text-white'
                  : 'border-gray-200 bg-white/60 text-ink-soft hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>

      {PROGRESS_VIEWS.map((tab) => (
        <div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          tabIndex={0}
          hidden={tab.id !== active}
          className={tab.id === active ? 'animate-panel-in pt-5' : 'pt-5'}
        >
          {panels[tab.id]}
        </div>
      ))}
    </>
  )
}
