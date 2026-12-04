import { createClient } from '@/lib/supabase/server'
import { logError } from '@/lib/error-log'
import { type NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  const subscription = body as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null
  const endpoint = typeof subscription?.endpoint === 'string' ? subscription.endpoint : null
  const p256dh = subscription?.keys?.p256dh
  const auth = subscription?.keys?.auth
  if (
    !endpoint || endpoint.length > 2048 ||
    typeof p256dh !== 'string' || p256dh.length > 256 ||
    typeof auth !== 'string' || auth.length > 256
  ) {
    return NextResponse.json({ error: 'Missing subscription fields' }, { status: 400 })
  }

  // The push service URL is stored and later handed to web-push, so an
  // attacker-supplied endpoint would become a server-side POST target.
  // Restrict to the browser push services in use.
  let endpointUrl: URL
  try {
    endpointUrl = new URL(endpoint)
  } catch {
    return NextResponse.json({ error: 'Invalid endpoint' }, { status: 400 })
  }
  const host = endpointUrl.hostname.toLowerCase()
  const allowedHostSuffixes = [
    'fcm.googleapis.com',       // Chrome / Android push
    'push.services.mozilla.com', // Firefox push (update.push.services.mozilla.com)
    'web.push.apple.com',       // Safari push
    'notify.windows.com',       // Edge / WNS (*.notify.windows.com)
  ]
  const hostAllowed =
    endpointUrl.protocol === 'https:' &&
    allowedHostSuffixes.some((s) => host === s || host.endsWith(`.${s}`))
  if (!hostAllowed) {
    return NextResponse.json({ error: 'Unsupported push endpoint' }, { status: 400 })
  }

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: user.id,
      endpoint,
      p256dh,
      auth,
    },
    { onConflict: 'user_id,endpoint', ignoreDuplicates: false }
  )

  if (error) {
    // A Postgres error can echo the endpoint and user id in `details`.
    logError('push/subscribe', error)
    return NextResponse.json({ error: 'Failed to save subscription' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
