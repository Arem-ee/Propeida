'use client'

import { usePathname } from 'next/navigation'
import Link, { useLinkStatus } from 'next/link'
import {
  Home, BookOpen, BarChart3, Timer, TrendingUp, User, LogOut, Settings, X, Download, Crosshair, Users, ChevronLeft, ChevronRight, Sparkles, Loader2, Atom, Search,
} from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import Logo from '@/components/logo'
import { WinToastList } from '@/components/celebrations/win-toast-list'
import { ReferralClaim } from '@/components/referrals/referral-claim'

const TABS = [
  { href: '/home', label: 'Home', icon: Home, tour: 'home-tab' },
  { href: '/learn', label: 'Learn', icon: BookOpen, tour: 'learn-tab' },
  { href: '/practice', label: 'Practice', icon: BarChart3, tour: 'practice-tab' },
  { href: '/mocks', label: 'Mocks', icon: Timer, tour: 'mocks-tab' },
  { href: '/progress', label: 'Progress', icon: TrendingUp, tour: 'progress-tab' },
]

const ACCOUNT_LINKS = [
  { href: '/account', label: 'Profile', icon: User },
  { href: '/account/upgrade', label: 'Pro plans', icon: Sparkles },
  { href: '/squad', label: 'Study squad', icon: Users },
  { href: '/target', label: 'My target', icon: Crosshair },
  { href: '/account/downloads', label: 'Downloads', icon: Download },
  { href: '/account/settings', label: 'Settings', icon: Settings },
]

const ACCOUNT_ITEMS = [
  { href: '/account', label: 'Profile', caption: 'Your account details', icon: User },
  { href: '/account/upgrade', label: 'Pro plans', caption: 'What Pro opens', icon: Sparkles },
  { href: '/squad', label: 'Study squad', caption: 'Practise with people', icon: Users },
  { href: '/target', label: 'My target', caption: 'The course you want', icon: Crosshair },
  { href: '/account/downloads', label: 'Downloads', caption: 'Your files', icon: Download },
  { href: '/account/settings', label: 'Settings', caption: 'Your preferences', icon: Settings },
]

const PERIODIC_TABLE_LINK = { href: '/periodic-table', label: 'Periodic Table', icon: Atom }
const PERIODIC_TABLE_ITEM = { href: '/periodic-table', label: 'Periodic Table', caption: 'IUPAC Chemistry elements', icon: Atom }

/** Top-bar title per route; the app's spine, not a full sitemap. */
const PAGE_TITLES: Record<string, string> = {
  '/home': 'Home',
  '/learn': 'Learn',
  '/practice': 'Practice',
  '/mocks': 'Mocks',
  '/progress': 'Progress',
  '/squad': 'Study squad',
  '/account': 'Account',
  '/target': 'My target',
  '/recall': 'Quick recall',
  '/periodic-table': 'Periodic table',
}

function pageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]!
  if (pathname.startsWith('/learn')) return 'Learn'
  if (pathname.startsWith('/practice')) return 'Practice'
  if (pathname.startsWith('/mocks')) return 'Mocks'
  if (pathname.startsWith('/account')) return 'Account'
  if (pathname.startsWith('/admin')) return 'Admin'
  return 'Propeida'
}

/** The Learn tab reads as a trail: Learn › Biology. */
function learnCrumb(pathname: string): string {
  const segment = pathname.split('/')[2]
  if (!segment) return 'Subjects'
  return segment
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function SidebarTabLink({
  item,
  active,
  collapsed,
}: {
  item: (typeof TABS)[number]
  active: boolean
  collapsed: boolean
}) {
  const { pending } = useLinkStatus()
  const Icon = item.icon
  return (
    <Link
      key={item.href}
      data-tour={item.tour}
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      aria-busy={pending}
      className={`group flex items-center gap-3 rounded-2xl py-3 text-[15px] font-extrabold min-h-[52px] transition-all pressable ${
        collapsed ? 'justify-center px-0' : 'px-3.5'
      } ${
        active
          ? 'bg-ink text-white shadow-[0_14px_30px_-14px_rgba(11,15,26,0.65)]'
          : 'text-ink-soft hover:text-ink hover:bg-white'
      }`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
        active ? 'bg-white/10 text-lime' : 'bg-white text-ink group-hover:bg-cream'
      }`}>
        {pending && !active
          ? <Loader2 className="h-[18px] w-[18px] animate-spin" />
          : <Icon className="h-[18px] w-[18px]" />}
      </span>
      {!collapsed && item.label}
      {!collapsed && pending && !active ? (
        <span className="ml-auto h-1.5 w-8 overflow-hidden rounded-full bg-ink/10">
          <span className="block h-full w-3 rounded-full bg-ink animate-tab-progress" />
        </span>
      ) : null}
    </Link>
  )
}

function BottomTabLink({
  item,
  active,
}: {
  item: (typeof TABS)[number]
  active: boolean
}) {
  const { pending } = useLinkStatus()
  const Icon = item.icon
  return (
    <Link
      key={item.href}
      data-tour={item.tour}
      href={item.href}
      aria-current={active ? 'page' : undefined}
      aria-busy={pending}
      className={`relative flex flex-col items-center justify-center gap-1 min-w-0 flex-1 px-1 py-1.5 rounded-2xl transition-all pressable min-h-[52px] ${
        active ? 'text-ink' : 'text-gray-400 hover:text-gray-500'
      }`}
    >
      <span className={`flex h-8 items-center justify-center rounded-full px-3 transition-all duration-200 ${
        active ? 'bg-ink text-lime' : ''
      }`}>
        {pending && !active
          ? <Loader2 className="h-[22px] w-[22px] animate-spin" />
          : <Icon className="h-[22px] w-[22px] transition-transform duration-200" strokeWidth={active ? 2.5 : 2} />}
      </span>
      <span className={`text-[10px] leading-tight ${active ? 'font-extrabold' : 'font-bold'}`}>{item.label}</span>
    </Link>
  )
}

export default function AppShell({ children, email, isAdmin, subjectCombinations, onLogout }: {
  children: React.ReactNode
  email: string | null
  isAdmin: boolean
  subjectCombinations: string[]
  onLogout: () => void
}) {
  const pathname = usePathname()
  const [accountOpen, setAccountOpen] = useState(false)
  // Desktop rail collapse, remembered across visits. Read after mount: the
  // server cannot know this device's preference.
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('propeida-sidebar') === 'collapsed')
    } catch {
      // private mode: just stay expanded
    }
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value
      try {
        localStorage.setItem('propeida-sidebar', next ? 'collapsed' : 'expanded')
      } catch {
        // preference simply does not persist
      }
      return next
    })
  }

  // Quick search: a real destination switcher, not a decorative field.
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((value) => !value)
      }
      if (event.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus()
  }, [searchOpen])

  const closeSearch = () => {
    setSearchOpen(false)
    setQuery('')
  }

  useEffect(() => {
    if (!accountOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [accountOpen])

  useEffect(() => {
    setAccountOpen(false)
  }, [pathname])

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')
  const initial = (email?.[0] ?? '?').toUpperCase()
  // The periodic table is a Chemistry tool: learners whose chosen subjects
  // include Chemistry see it while learning and practising; admins see it
  // everywhere (including during mocks, where candidates never do).
  const onLearningOrPractice = pathname.startsWith('/learn') || pathname.startsWith('/practice')
  const canSeePeriodicTable = isAdmin || (subjectCombinations.includes('chemistry') && onLearningOrPractice)
  const accountItems = canSeePeriodicTable ? [...ACCOUNT_ITEMS, PERIODIC_TABLE_ITEM] : ACCOUNT_ITEMS
  const accountLinks = canSeePeriodicTable ? [...ACCOUNT_LINKS, PERIODIC_TABLE_LINK] : ACCOUNT_LINKS
  const paletteItems = [
    ...TABS.map((item) => ({ href: item.href, label: item.label, icon: item.icon })),
    ...accountItems.map((item) => ({ href: item.href, label: item.label, icon: item.icon })),
  ]
  const paletteResults = paletteItems.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <div className="min-h-screen flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-blue-600 focus:px-4 focus:py-3 focus:text-sm focus:font-extrabold focus:text-white focus:shadow-lg"
      >
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-cream/85 backdrop-blur z-40 transition-[width] duration-300 ${collapsed ? 'lg:w-20' : 'lg:w-68'}`}>
        <div className={`flex items-center h-20 shrink-0 ${collapsed ? 'justify-center' : 'px-6'}`}>
          <Link href="/home" aria-label="Propeida home">
            <Logo showText={!collapsed} />
          </Link>
        </div>

        <nav className={`flex-1 py-3 space-y-2 overflow-y-auto ${collapsed ? 'px-2' : 'px-4'}`} aria-label="Primary">
          {TABS.map((item) => {
            const active = isActive(item.href)
            return (
              <SidebarTabLink key={item.href} item={item} active={active} collapsed={collapsed} />
            )
          })}
        </nav>

        <div className={`py-4 ${collapsed ? 'px-2' : 'px-4'}`}>
          {isAdmin && (
            <Link
              href="/admin/questions"
              title={collapsed ? 'Admin' : undefined}
              className={`mb-1 flex items-center gap-3 rounded-xl py-2 text-sm font-bold text-ink-soft hover:text-ink hover:bg-white min-h-[40px] ${collapsed ? 'justify-center' : 'px-3'}`}
            >
              <Settings className="h-4 w-4 text-gray-500" />
              {!collapsed && 'Admin'}
            </Link>
          )}
          <button
            onClick={() => setAccountOpen((v) => !v)}
            title={collapsed ? email ?? 'Account' : undefined}
            className={`flex w-full items-center gap-3 rounded-2xl bg-white py-2.5 text-left shadow-card cursor-pointer hover:shadow-float transition-shadow ${collapsed ? 'justify-center px-0' : 'px-3.5'}`}
            aria-expanded={accountOpen}
            aria-controls="account-menu-desktop"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[15px] text-lime">
              {initial}
            </span>
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-extrabold text-ink">{email}</span>
                  <span className="block text-[11px] font-bold text-ink-soft">Account</span>
                </span>
                <ChevronRight className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${accountOpen ? 'rotate-90' : ''}`} />
              </>
            )}
          </button>
        </div>

        <button
          onClick={toggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className="absolute -right-3 top-24 z-50 hidden h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white text-ink-soft shadow-card transition-colors hover:text-ink lg:flex"
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* Desktop top bar: the workspace header. Search and account are real;
          the bar is the frame every page sits in. */}
      <div
        className="fixed right-0 top-0 z-30 hidden h-16 items-center gap-3 border-b border-ink/5 bg-paper/85 px-6 backdrop-blur transition-[left] duration-300 lg:flex"
        style={{ left: collapsed ? '5rem' : '17rem' }}
      >
        {pathname.startsWith('/learn') ? (
          <p className="flex min-w-0 items-center gap-2 text-sm font-bold text-ink-soft">
            <span className="shrink-0">Learn</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink/30" aria-hidden="true" />
            <span className="truncate font-display text-lg font-medium text-ink">{learnCrumb(pathname)}</span>
          </p>
        ) : (
          <p className="font-display text-lg font-medium text-ink">{pageTitle(pathname)}</p>
        )}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="ml-4 flex h-10 w-64 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink-soft shadow-card transition-colors hover:text-ink cursor-pointer"
        >
          <Search className="h-4 w-4" />
          Search Propeida
          <kbd className="ml-auto rounded-md bg-cream px-1.5 py-0.5 text-[10px] font-extrabold text-ink-soft">Ctrl K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin/questions"
              title="Admin"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-soft shadow-card transition-colors hover:text-ink"
            >
              <Settings className="h-4 w-4" />
            </Link>
          )}
          {/* Compact trigger: the avatar alone. The email lives in the
              account menu, not next to search and settings on every page. */}
          <Link
            href="/account"
            aria-label="Your account"
            title="Your account"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-card transition-shadow hover:shadow-float"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-display text-sm text-lime">
              {initial}
            </span>
          </Link>
        </div>
      </div>

      {/* Desktop account panel: floats on the right-hand side, away from the sidebar */}
      {accountOpen && (
        <>
          <button
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setAccountOpen(false)}
            className="fixed inset-0 z-40 hidden cursor-default bg-black/15 lg:block"
            aria-label="Close account menu"
          />
          <div
            role="dialog"
            aria-modal="false"
            id="account-menu-desktop"
            aria-label="Account menu"
            className={`fixed bottom-4 z-50 hidden w-[340px] rounded-3xl bg-white p-4 shadow-float animate-pop-in lg:block ${
              collapsed ? 'max-w-[calc(100vw-6rem)]' : 'max-w-[calc(100vw-17rem-1rem)]'
            }`}
            style={{ left: collapsed ? 'calc(5rem + 0.75rem)' : 'calc(17rem + 0.75rem)' }}
          >
            <div className="flex items-center gap-3 border-b border-ink/5 pb-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-base text-lime">
                {initial}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-extrabold text-ink">{email}</span>
                <span className="block text-[11px] font-bold text-ink-soft">Your Propeida account</span>
              </span>
            </div>
            <nav aria-label="Account" className="mt-2 space-y-1">
              {accountItems.map((item) => {
                const Icon = item.icon
                const active = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex items-center gap-3.5 rounded-2xl px-3 py-2.5 transition-colors min-h-[52px] ${
                      active ? 'bg-cream' : 'hover:bg-cream'
                    }`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-ink text-lime' : 'bg-cream text-ink'
                    }`}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold text-ink">{item.label}</span>
                      <span className="block text-[11px] font-semibold text-ink-soft">{item.caption}</span>
                    </span>
                    <ChevronRight className={`h-4 w-4 shrink-0 ${active ? 'text-ink' : 'text-gray-300 group-hover:text-gray-400'}`} />
                  </Link>
                )
              })}
            </nav>
            <button
              onClick={onLogout}
              className="mt-2 flex w-full items-center gap-3.5 rounded-2xl border-t border-ink/5 px-3 pb-2 pt-3 text-left cursor-pointer hover:bg-red-50/60"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
                <LogOut className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold text-red-600">Sign out</span>
                <span className="block text-[11px] font-semibold text-ink-soft">Sign out of Propeida</span>
              </span>
            </button>
          </div>
        </>
      )}

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-paper/90 backdrop-blur border-b border-ink/5">
        <div className="flex items-center justify-between h-16 px-4">
          <Link href="/home" aria-label="Propeida home">
            <Logo size={28} />
          </Link>
          <button
            onClick={() => setAccountOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ink font-display text-base text-lime cursor-pointer"
            aria-label="Account menu"
            aria-expanded={accountOpen}
            aria-controls="account-menu-mobile"
          >
            {initial}
          </button>
        </div>
        {accountOpen && (
          <div id="account-menu-mobile" className="border-t border-ink/5 bg-paper px-4 py-3 animate-pop-in">
            <p className="truncate px-1 text-xs font-extrabold text-black">{email}</p>
            <div className="mt-1 space-y-0.5">
              {accountLinks.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-bold text-ink-soft min-h-[48px]"
                  >
                    <Icon className="h-5 w-5 text-gray-500" />
                    {item.label}
                  </Link>
                )
              })}
              {isAdmin && (
                <Link
                  href="/admin/questions"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-bold text-ink-soft min-h-[48px]"
                >
                  <Settings className="h-5 w-5 text-gray-500" />
                  Admin
                </Link>
              )}
              <button
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm font-extrabold text-red-600 min-h-[48px] cursor-pointer"
              >
                <LogOut className="h-5 w-5" />
                Sign out
              </button>
              <button
                onClick={() => setAccountOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2 text-xs font-bold text-gray-500 min-h-[40px] cursor-pointer"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className={`app-canvas flex-1 pt-16 pb-28 lg:pb-0 focus:outline-none transition-[margin] duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-68'}`}
      >
        <WinToastList />
        <ReferralClaim />
        {/* Home and Learn are workspaces, not articles: they fill the space
            beside the fixed rail. Other pages keep their centred measure. */}
        <div className={`mx-auto px-4 py-6 sm:px-6 lg:py-10 ${
          pathname === '/home' || pathname.startsWith('/learn') ? 'max-w-none' : 'max-w-5xl'
        }`}>
          {children}
        </div>
      </main>

      {/* Mobile bottom tabs: a floating pill bar, active tab inked */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 px-3 safe-area-bottom" aria-label="Primary">
        <div className="mb-3 flex items-center justify-around h-[68px] rounded-[26px] border border-ink/5 bg-white/95 px-1 shadow-float backdrop-blur">
          {TABS.map((item) => {
            const active = isActive(item.href)
            return (
              <BottomTabLink key={item.href} item={item} active={active} />
            )
          })}
        </div>
      </nav>

      {/* Quick search palette (Ctrl/Cmd+K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[80] bg-ink/30 backdrop-blur-sm"
          onClick={closeSearch}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search Propeida"
            onClick={(event) => event.stopPropagation()}
            className="mx-auto mt-24 w-[min(36rem,calc(100vw-2rem))] rounded-3xl bg-white p-3 shadow-float animate-pop-in"
          >
            <div className="flex items-center gap-2 rounded-2xl bg-cream px-4">
              <Search className="h-4 w-4 shrink-0 text-ink-soft" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Where do you want to go?"
                className="h-12 flex-1 bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink-soft/70"
              />
              <kbd className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-ink-soft">Esc</kbd>
            </div>
            <ul className="mt-2 max-h-80 overflow-y-auto">
              {paletteResults.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={closeSearch}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-cream"
                    >
                      <Icon className="h-4 w-4 text-ink-soft" />
                      {item.label}
                      <ChevronRight className="ml-auto h-4 w-4 text-ink-soft/40" />
                    </Link>
                  </li>
                )
              })}
              {paletteResults.length === 0 && (
                <li className="px-3 py-6 text-center text-sm font-semibold text-ink-soft">
                  Nothing matches “{query}”
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}


