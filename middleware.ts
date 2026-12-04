import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { safeInternalPath } from '@/lib/safe-redirect'

const PROTECTED_PREFIXES = [
  '/home',
  '/learn',
  '/practice',
  '/mocks',
  '/progress',
  '/results',
  '/account',
  '/target',
  '/admin',
  '/recall',
  '/squad',
  '/diagnostic',
  '/periodic-table',
]
const EXACT_PROTECTED = ['/onboarding']

function isProtectedPath(pathname: string): boolean {
  if (EXACT_PROTECTED.includes(pathname)) return true
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next()
  // Refreshed session cookies must travel with redirects too: Supabase rotates
  // the refresh token, and dropping the new value signs the learner out later.
  let refreshedCookies: { name: string; value: string; options?: Record<string, unknown> }[] = []
  const redirectTo = (url: URL) => {
    const redirect = NextResponse.redirect(url)
    for (const cookie of refreshedCookies) {
      redirect.cookies.set(
        cookie.name,
        cookie.value,
        cookie.options as Parameters<typeof redirect.cookies.set>[2],
      )
    }
    return redirect
  }

  const pathname = request.nextUrl.pathname
  const needsAuth = isProtectedPath(pathname) || pathname === '/auth/set-username'
  const hasAuthCookie = request.cookies
    .getAll()
    .some(({ name }) => name.startsWith('sb-') && name.includes('auth-token'))
  const isAuthPage = pathname === '/login' || pathname === '/signup'

  // Public matched routes (currently just '/') need nothing from this
  // middleware — do not pay for a Supabase round trip to the auth server
  // just to reach the "return response" at the bottom.
  if (hasAuthCookie && !needsAuth && !isAuthPage) {
    return response
  }

  // No session cookie: protected routes bounce immediately and anonymous
  // visitors never pay for a Supabase client on the edge.
  if (!hasAuthCookie) {
    if (needsAuth) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('redirect', pathname)
      return redirectTo(url)
    }
    return response
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          refreshedCookies = cookiesToSet
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  let user
  try {
    // Verified against the auth server — do not substitute getSession(),
    // which only decodes the cookie locally without checking the signature.
    const result = await supabase.auth.getUser()
    user = result.data.user ?? null
  } catch {
    // Fail closed. A stale or unreachable auth server must not turn a
    // protected route into a public one. Auth pages can still render so the
    // learner has a way back in and can retry.
    if (needsAuth) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('redirect', pathname)
      return redirectTo(url)
    }
    return response
  }

  if (!user && needsAuth) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return redirectTo(url)
  }

  if (user && isAuthPage) {
    const url = request.nextUrl.clone()
    // Honor a safe internal destination (e.g. /login?redirect=/learn);
    // otherwise signed-in users land in the app, not the marketing page.
    // Parse the target so a query string survives instead of being pasted
    // into the pathname.
    const target = new URL(safeInternalPath(request.nextUrl.searchParams.get('redirect')), request.url)
    url.pathname = target.pathname
    url.search = target.search
    return redirectTo(url)
  }

  return response
}

export const config = {
  matcher: [
    // '/' is intentionally absent: the landing is a static file rewrite and
    // middleware has nothing to do for anonymous or signed-in visitors there.
    '/home',
    '/learn', '/learn/:path*',
    '/practice', '/practice/:path*',
    '/results', '/results/:path*',
    '/mocks', '/mocks/:path*',
    '/progress',
    '/target', '/target/:path*',
    '/account', '/account/:path*',
    '/admin', '/admin/:path*',
    '/auth/set-username',
    '/login', '/signup',
    '/onboarding',
    '/recall',
    '/squad', '/squad/:path*',
    '/diagnostic',
  ],
}
