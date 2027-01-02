import { buildFilePath } from '@/lib/build-file-path'
import { isFileDeleted } from '@/lib/deleted-files'
import { isPreviewValue, PREVIEW_HEADER, PREVIEW_PARAM } from '@/lib/design/preview'
import { NextResponse, type NextRequest } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'
import { storefrontAuthShortcut } from '@/lib/shop/auth-shortcuts'
import { localeFromRequest } from '@/lib/i18n/request-locale'
import { safeInternalPath } from '@/lib/safe-url'
import { storageImageOrigin } from '@/lib/net/storage-origin'
import { guardRequest } from '@/lib/security/guard'

// Public storefront account routes that must stay reachable while logged out.
const PUBLIC_ACCOUNT_PATHS = ['/account/login', '/account/register', '/account/forgot-password']

function isProtectedAccountPath(pathname: string) {
  if (!pathname.startsWith('/account')) return false
  if (PUBLIC_ACCOUNT_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return false
  }
  return true
}

// On HTTPS deployments Better Auth prefixes its cookies with "__Secure-",
// while getSessionCookie() only checks the unprefixed name by default. Check
// both explicitly so production sessions are detected at the edge.
function hasSessionCookie(request: NextRequest) {
  if (getSessionCookie(request)) return true
  return (
    request.cookies.has('__Secure-better-auth.session_token') ||
    request.cookies.has('better-auth.session_token')
  )
}

// Storefront pages are bilingual: 'uk' (the default locale) is served
// unprefixed, 'ru' under a leading /ru segment (e.g. /ru/product/5). This is
// what makes both languages independently crawlable/indexable URLs instead of
// one URL whose content silently varies by cookie — see lib/i18n/server.ts.
// Admin, API, the one-time setup wizard and the admin sign-in page are not
// bilingual storefront content, so they're exempt from the /ru rewrite.
const LOCALE_EXEMPT_PREFIXES = ['/admin', '/api', '/sign-in', '/setup']

function isLocaleExempt(pathname: string) {
  return LOCALE_EXEMPT_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))
}

const HSTS = 'max-age=31536000; includeSubDomains; preload'

function contentSecurityPolicy(nonce: string, photoOrigin: string, framed: boolean) {
  // React dev mode (callstack reconstruction) and Turbopack HMR both need
  // eval(), which production never uses — the strict policy below stays intact
  // in real builds, this only loosens it while running `next dev`.
  const scriptSrc =
    process.env.NODE_ENV === 'development'
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
      : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    // Only the preview of the constructor may be framed, and only by the admin.
    `frame-ancestors ${framed ? "'self'" : "'none'"}`,
    // Nonce + strict-dynamic: Next boot scripts and gtag.js (nonce on <Script>)
    // may load further scripts. Host allowlists on script-src are ignored once
    // a nonce is present in CSP3, so they only diluted the policy for scanners.
    scriptSrc,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    // No blanket https: — catalog photos are same-origin (/api/media); Ads/GA pixels only.
    // *.prom.ua / *.prom.st are allowed because order snapshots intentionally
    // embed the original external product photos (see lib/api/safe-image-url.ts).
    // The S3 bucket from the admin settings is added at the end.
    // gtag serves the Ads remarketing pixel (1p-user-list) from the VISITOR's
    // local Google domain — google.com.ua is the shop's market, google.no is
    // the owner's location; a visitor from another country hits the same block
    // on their domain, add it the same way.
    `img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://*.blob.vercel-storage.com https://images.unsplash.com https://*.prom.ua https://*.prom.st https://www.google.com https://www.google.com.ua https://*.google.no https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://www.gstatic.com${photoOrigin ? ` ${photoOrigin}` : ''}`,
    "font-src 'self' data:",
    "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://stats.g.doubleclick.net https://ad.doubleclick.net https://region1.google-analytics.com https://*.vercel-storage.com https://*.blob.vercel-storage.com https://vitals.vercel-insights.com",
    // 'self': the preview of the constructor. YouTube: its video block.
    "frame-src 'self' https://www.youtube-nocookie.com https://www.google.com https://www.googletagmanager.com https://td.doubleclick.net",
    // A shop opened by IP has no https: the browser would load no script at all.
    ...((process.env.BETTER_AUTH_URL ?? '').startsWith('http://') ? [] : ['upgrade-insecure-requests']),
  ].join('; ')
}

function withSecurityHeaders(response: NextResponse, csp?: string) {
  response.headers.set('Strict-Transport-Security', HSTS)
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (csp) response.headers.set('Content-Security-Policy', csp)
  return response
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // A broken address ("%E0%A4%A") fails deep inside Next with a 500. No page has one.
  try {
    decodeURIComponent(pathname)
  } catch {
    return withSecurityHeaders(new NextResponse('Not found', { status: 404 }))
  }

  // IP blacklist + attack detector, see lib/security/guard.ts.
  const refusal = await guardRequest(request)
  if (refusal) return withSecurityHeaders(refusal)
  if (isFileDeleted(pathname)) return withSecurityHeaders(new NextResponse(null, { status: 404 }))
  // Some proxies and antivirus programs re-encode an address, and Next knows its files only by one spelling.
  const buildFile = buildFilePath(pathname)
  if (buildFile !== pathname) {
    const url = request.nextUrl.clone()
    url.pathname = buildFile
    return NextResponse.rewrite(url)
  }
  // Only guarded: these need neither a language nor a CSP nonce.
  if (pathname.startsWith('/api/auth/') || pathname.startsWith('/_next/')) return NextResponse.next()

  let locale: 'uk' | 'ru' = 'uk'
  let innerPathname = pathname
  if (!isLocaleExempt(pathname) && (pathname === '/ru' || pathname.startsWith('/ru/'))) {
    locale = 'ru'
    innerPathname = pathname.slice(3) || '/'
  }

  // Legacy /ua/ prefix (the old Ukrainian locale prefix; 'uk' is now served
  // unprefixed — LOCALES is ['uk', 'ru'] only, and nothing legitimate lives
  // under /ua/). Without this, /ua/* URLs still in Google's index 404.
  // Strip the prefix: /ua/p/<slug> flows into the /p/ canonicalization
  // below (one redirect total from the browser's view); everything else
  // gets a permanent redirect to the unprefixed canonical URL.
  if (pathname === '/ua' || pathname.startsWith('/ua/')) {
    const stripped = pathname.slice(3) || '/'
    if (stripped === '/p' || stripped.startsWith('/p/')) {
      innerPathname = stripped
    } else {
      const url = request.nextUrl.clone()
      url.pathname = stripped
      url.search = request.nextUrl.search
      url.hash = ''
      return withSecurityHeaders(NextResponse.redirect(url, 301))
    }
  }

  const shortcut = storefrontAuthShortcut(innerPathname)
  if (shortcut) {
    const dest = locale === 'ru' ? `/ru${shortcut}` : shortcut
    const url = request.nextUrl.clone()
    url.pathname = dest
    url.search = request.nextUrl.search
    url.hash = ''
    return withSecurityHeaders(NextResponse.redirect(url))
  }

  // Canonicalize legacy /p/<slug> URLs to /<slug> (permanent).
  // Bare /<slug> serves info pages only (see app/(shop)/[slug]/page.tsx);
  // products live at /product/<slug>, so a /p/<product-slug> link lands on
  // /<slug> first and the [slug] page redirects it on to /product/<slug>
  // when the slug matches a product. Keeping /p/<slug> renderable would
  // leave two 200-OK copies of every info page (duplicate content).
  // Checked against the un-prefixed path so /ru/p/<slug> lands on
  // /ru/<slug>.
  if (innerPathname === '/p' || innerPathname.startsWith('/p/')) {
    const rest = innerPathname.slice(2) || '/'
    const dest = locale === 'ru' ? `/ru${rest}` : rest
    const url = request.nextUrl.clone()
    url.pathname = dest
    url.search = request.nextUrl.search
    url.hash = ''
    return withSecurityHeaders(NextResponse.redirect(url, 301))
  }

  // Guard the protected storefront account area at the edge, before rendering.
  // Doing the auth check here (instead of a redirect() inside the async
  // AccountLayout) avoids aborting a Server Component mid-render, which the
  // React dev profiler mis-times and reports as a "negative time stamp" crash.
  // Checked against the un-prefixed path so it applies the same under /ru.
  if (isProtectedAccountPath(innerPathname)) {
    if (!hasSessionCookie(request)) {
      const loginPath = locale === 'ru' ? '/ru/account/login' : '/account/login'
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = loginPath
      loginUrl.search = ''
      loginUrl.hash = ''
      const redirectTo = safeInternalPath(pathname, '/account')
      loginUrl.searchParams.set('redirect', redirectTo)
      return withSecurityHeaders(NextResponse.redirect(loginUrl))
    }
  }

  // Expose the current pathname and resolved locale to server components via
  // request headers: the admin layout uses x-pathname for per-tab permission
  // checks, and lib/i18n/server.ts's getLocale() treats x-locale (derived from
  // the URL, not a cookie) as authoritative so the same URL always renders the
  // same language for every visitor, including crawlers with no cookies.
  const nonce = crypto.randomUUID().replace(/-/g, '')
  const isPreview = isPreviewValue(request.nextUrl.searchParams.get(PREVIEW_PARAM)) && !isLocaleExempt(innerPathname)
  const csp = contentSecurityPolicy(nonce, await storageImageOrigin(), isPreview)
  const requestHeaders = new Headers(request.headers)
  // The shop shows the draft only when the session may edit it (lib/design/current.ts).
  if (isPreview) requestHeaders.set(PREVIEW_HEADER, '1')
  else requestHeaders.delete(PREVIEW_HEADER)
  requestHeaders.set('x-pathname', innerPathname)
  // API URLs carry no language: keep the one the client asked for (the app
  // sends ?locale= or x-locale, a shop page is known by its Referer).
  const isApi = innerPathname === '/api' || innerPathname.startsWith('/api/')
  requestHeaders.set('x-locale', isApi ? localeFromRequest(request) : locale)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  let response: NextResponse
  if (innerPathname !== pathname) {
    const url = request.nextUrl.clone()
    url.pathname = innerPathname
    response = NextResponse.rewrite(url, { request: { headers: requestHeaders } })
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } })
  }
  withSecurityHeaders(response, csp)
  if (isPreview) {
    response.headers.set('X-Frame-Options', 'SAMEORIGIN')
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.set('X-Robots-Tag', 'noindex')
  }
  return response
}

export const config = {
  matcher: [
    // Skip static assets and the image proxy — catalog grids hit
    // /api/media dozens of times per page and don't need a CSP nonce.
    '/((?!_next/static|_next/image|favicon.ico|api/media|api/email-image).*)',
    // Build files are served without the proxy, except addresses with "#", "$",
    // "{" or "<" in them: no build file has those, template injections do.
    '/_next/static/(.*(?:%23|%24|%7[bB]|%3[cC]|\\$).*)',
    // Addresses spelled in another way, see buildFilePath().
    '/_next/static/(.*(?:%28|%29|%5b|%5d|\\[|\\]).*)',
  ],
}
