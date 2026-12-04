'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { headers } from 'next/headers'
import { checkRateLimit, getClientIp, rateLimitKey } from '@/lib/rate-limit'
import type { OrganizationType } from '@/lib/inquiries-config'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_MESSAGE_LENGTH = 2000
const MIN_MESSAGE_LENGTH = 10

export type InquiryType = 'school' | 'sponsor' | 'funding' | 'school-request'

const TYPE_LABELS: Record<InquiryType, string> = {
  school: 'School / Tutorial Centre Partner',
  sponsor: 'Sponsorship / Foundation',
  funding: 'Funding / Partnership',
  'school-request': 'University Request',
}

function validateEmail(email: string): string | null {
  if (!email || typeof email !== 'string') return 'Email is required'
  if (email.length > 254) return 'Email is too long'
  if (!EMAIL_REGEX.test(email)) return 'Invalid email address'
  return null
}

function validateMessage(message: string): string | null {
  if (!message || typeof message !== 'string') return 'Message is required'
  if (message.length < MIN_MESSAGE_LENGTH) return 'Message must be at least 10 characters'
  if (message.length > MAX_MESSAGE_LENGTH) return 'Message is too long'
  return null
}

export async function submitInquiry(data: {
  type: InquiryType
  email: string
  fullName?: string
  phone?: string
  organization?: string
  organizationType?: OrganizationType
  studentCount?: number
  universityName?: string
  course?: string
  message: string
  honeypot?: string
}) {
  if (data.honeypot) {
    return { success: true }
  }

  const emailError = validateEmail(data.email)
  if (emailError) throw new Error(emailError)

  if (data.type === 'school-request' && !data.universityName?.trim()) {
    throw new Error('University name is required')
  }

  if (!Object.prototype.hasOwnProperty.call(TYPE_LABELS, data.type)) {
    throw new Error('Invalid inquiry type')
  }

  const combined = [data.organization, data.message].filter(Boolean).join('.\n')
  const messageError = validateMessage(data.message)
  if (messageError) throw new Error(messageError)
  if (combined.length > MAX_MESSAGE_LENGTH) throw new Error('Message is too long')

  const headersList = await headers()
  const ip = getClientIp((name) => headersList.get(name))
  const { allowed } = await checkRateLimit(rateLimitKey(ip, data.type), 3, 60000)
  if (!allowed) throw new Error('Too many messages. Please wait a moment')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Inbox rows are server-authored: clients hold no INSERT grant on
  // contact_submissions. The honeypot and rate limit above run first.
  const admin = createAdminClient()
  const parts: string[] = [`[${TYPE_LABELS[data.type] ?? data.type}]`]
  if (data.universityName) parts.push(data.universityName)
  if (data.course) parts.push(data.course)
  if (data.fullName) parts.push(data.fullName)
  if (data.organization) parts.push(data.organization)
  parts.push(data.message)

  const { error } = await admin
    .from('contact_submissions')
    .insert({
      user_id: user?.id ?? null,
      email: data.email,
      message: parts.join(' — '),
      full_name: data.fullName || null,
      phone: data.phone || null,
      student_count: data.studentCount != null && data.studentCount > 0 ? data.studentCount : null,
      organization_type: data.type === 'school-request' ? 'university_request' : data.organizationType || null,
      requested_university: data.universityName?.trim() || null,
      requested_course: data.course?.trim() || null,
    })

  if (error) {
    throw new Error('Could not send that message')
  }

  return { success: true }
}