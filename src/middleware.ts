import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// /create and /account still require auth — actions inside the
// dashboard (creating polls, account settings) need a real user.
// /dashboard itself is intentionally open: unauthenticated visitors
// see a live demo workspace populated with mock data so they can
// explore the real product before requesting access.
const isProtectedRoute = createRouteMatcher([
  '/create(.*)',
  '/account(.*)',
])

const DASHBOARD_HOST = 'dashboard.saut.app'
const WWW_HOST = 'www.saut.app'

export default clerkMiddleware(async (auth, req) => {
  const host = req.headers.get('host') ?? ''
  const { pathname } = req.nextUrl

  // dashboard.saut.app — rewrite to /dashboard/*. No auth gate at the
  // edge; the dashboard pages themselves render demo data for visitors
  // and real data for signed-in enterprise users.
  if (host === DASHBOARD_HOST || host.startsWith('dashboard.')) {
    if (pathname === '/' || pathname === '') {
      const url = req.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.rewrite(url)
    }

    if (
      !pathname.startsWith('/dashboard') &&
      !pathname.startsWith('/api') &&
      !pathname.startsWith('/_next')
    ) {
      const url = req.nextUrl.clone()
      url.pathname = `/dashboard${pathname}`
      return NextResponse.rewrite(url)
    }

    return NextResponse.next()
  }

  // www.saut.app/dashboard → redirect to dashboard.saut.app
  if ((host === WWW_HOST || host === 'saut.app') && pathname.startsWith('/dashboard')) {
    const dashPath = pathname.replace(/^\/dashboard/, '') || '/'
    return NextResponse.redirect(new URL(`https://${DASHBOARD_HOST}${dashPath}`, req.url), 308)
  }

  // Standard auth protection for other protected routes
  if (isProtectedRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
