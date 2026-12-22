/**
 * Password policy shown to learners while they type. The client enforces
 * these before calling Supabase; the project's own Supabase password policy
 * is still the final authority, and its message is surfaced if it rejects.
 */
export const PASSWORD_MIN_LENGTH = 6

export interface PasswordRule {
  id: string
  label: string
  test: (value: string) => boolean
}

export const PASSWORD_RULES: PasswordRule[] = [
  { id: 'length', label: `At least ${PASSWORD_MIN_LENGTH} characters`, test: (value) => value.length >= PASSWORD_MIN_LENGTH },
  { id: 'lower', label: 'A lowercase letter', test: (value) => /[a-z]/.test(value) },
  { id: 'upper', label: 'An uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { id: 'number', label: 'A number', test: (value) => /\d/.test(value) },
]

/** Rules the value does not satisfy yet, in display order. */
export function failingPasswordRules(value: string): PasswordRule[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(value))
}

export function isPasswordValid(value: string): boolean {
  return failingPasswordRules(value).length === 0
}
