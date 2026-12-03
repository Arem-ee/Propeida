'use client'

/**
 * Display + feedback preferences. Local-first (no account needed, works
 * offline); a learner's comfort settings must never depend on sync.
 */

export type FontScale = 'standard' | 'large'
export type Theme = 'default' | 'cream' | 'sunlight'

const FONT_SCALES: readonly FontScale[] = ['standard', 'large']
const THEMES: readonly Theme[] = ['default', 'cream', 'sunlight']

const KEYS = {
  font: 'propeida-font',
  theme: 'propeida-theme',
  sound: 'propeida-sound',
  haptics: 'propeida-haptics',
} as const

/**
 * A stored value can be old, hand-edited or written by a browser extension.
 * Accept only values we understand, or the learner gets a broken layout with
 * no way to tell why.
 */
function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value && allowed.includes(value as T) ? (value as T) : fallback
  } catch {
    return fallback
  }
}

function readSwitch(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key)
    if (value === 'on' || value === 'true' || value === '1') return true
    if (value === 'off' || value === 'false' || value === '0') return false
    return fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // private mode etc: preferences simply don't persist
  }
}

export function getPreferences(): { font: FontScale; theme: Theme; sound: boolean; haptics: boolean } {
  if (typeof window === 'undefined') {
    return { font: 'standard', theme: 'default', sound: true, haptics: true }
  }
  return {
    font: readChoice(KEYS.font, FONT_SCALES, 'standard'),
    theme: readChoice(KEYS.theme, THEMES, 'default'),
    sound: readSwitch(KEYS.sound, true),
    haptics: readSwitch(KEYS.haptics, true),
  }
}

export function setPreference(key: 'font' | 'theme' | 'sound' | 'haptics', value: string) {
  // Never persist an unusable value, even if a caller passes one.
  if (key === 'font' && !FONT_SCALES.includes(value as FontScale)) return
  if (key === 'theme' && !THEMES.includes(value as Theme)) return
  write(KEYS[key], value)
  applyPreferences()
}

/** Apply to the live document. Called on boot and on every change. */
export function applyPreferences() {
  if (typeof document === 'undefined') return
  const prefs = getPreferences()
  document.documentElement.dataset.font = prefs.font
  document.body.dataset.theme = prefs.theme
}
