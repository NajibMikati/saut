import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/create(.*)',
  '/account(.*)',
])

const DASHBOARD_HOST = 'dashboard.saut.app'
const WWW_HOST = 'www.saut.app'

export default clerkMiddleware(async (auth, req) => {
  const host = req.headers.get('host') ?? ''
  const { pathname } = req.nextUrl

  // dashboard.saut.app — Clerk only recognises the primary domain (www.saut.app),
  // so sign-in/sign-up must happen there. Redirect auth pages to www with a return URL.
  if (host === DASHBOARD_HOST || host.startsWith('dashboard.')) {
    if (pathname.startsWith('/sign-in') || pathname.startsWith('/sign-up')) {
      const returnTo = `https://${DASHBOARD_HOST}/`
      const dest = `https://${WWW_HOST}${pathname}?redirect_url=${encodeURIComponent(returnTo)}`
      return NextResponse.redirect(dest, 307)
    }

    if (pathname === '/' || pathname === '') {
      const url = req.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.rewrite(url)
    }

    if (!pathname.startsWith('/dashboard') && !pathname.startsWith('/api') && !pathname.startsWith('/_next')) {
      const url = req.nextUrl.clone()
      url.pathname = `/dashboard${pathname}`
      return NextResponse.rewrite(url)
    }

    await auth.protect()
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
