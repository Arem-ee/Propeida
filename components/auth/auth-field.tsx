'use client'

import { useState } from 'react'
import { Check, Eye, EyeOff } from 'lucide-react'
import { PASSWORD_RULES } from '@/lib/password'
import { AUTH_INPUT } from './auth-styles'

export function AuthLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-ink-soft">
      {children}
    </label>
  )
}

/**
 * Password input with a show/hide control and, when asked, the live policy
 * checklist. The rules are visible while typing, not hidden in a placeholder
 * that disappears on the first keystroke.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete = 'current-password',
  placeholder = 'Enter your password',
  showRules = false,
  error,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete?: 'current-password' | 'new-password'
  placeholder?: string
  showRules?: boolean
  /** Field-level message, wired to the input with aria-describedby. */
  error?: string | null
}) {
  const [visible, setVisible] = useState(false)
  const describedBy = [showRules ? `${id}-rules` : null, error ? `${id}-error` : null].filter(Boolean).join(' ')

  return (
    <div>
      <AuthLabel htmlFor={id}>{label}</AuthLabel>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required
          minLength={showRules ? undefined : 6}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`${AUTH_INPUT} pr-12 ${error ? 'border-red-300 focus:border-red-500 focus:ring-red-100' : ''}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-cream hover:text-ink cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {showRules && (
        <ul id={`${id}-rules`} className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(value)
            return (
              <li
                key={rule.id}
                className={`flex items-center gap-1.5 text-[11px] font-bold ${met ? 'text-ink' : 'text-ink-soft/60'}`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${met ? 'bg-lime text-ink' : 'bg-ink/5'}`}
                  aria-hidden="true"
                >
                  {met ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : <span className="h-1 w-1 rounded-full bg-ink/25" />}
                </span>
                {rule.label}
                <span className="sr-only">{met ? 'met' : 'not met yet'}</span>
              </li>
            )
          })}
        </ul>
      )}

      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
