import { NextResponse, type NextRequest } from 'next/server'
import { clientIpFromHeaders } from '@/lib/api/rate-limit'
import { detectAttack } from '@/lib/security/attack-detect'
import { addStrike, autoBanIp, isBannableIp, isIpBanned } from '@/lib/security/ip-bans'

// Payment gateways, cron and the health check: their calls are signed or
// harmless, and a lost one costs an unpaid order or a restarted container.
const MACHINE_PATHS = ['/api/payments/', '/api/cron/', '/api/health']

const MESSAGE = 'Доступ тимчасово обмежено. Спробуйте пізніше.\nДоступ временно ограничен. Попробуйте позже.\n'

function refuse(): NextResponse {
  return new NextResponse(MESSAGE, {
    status: 403,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

/**
 * A signed-in employee, checked against the database: the owner has to reach
 * the blacklist page to lift a ban put on their own address. Asked only for
 * banned or attacking requests that carry a session cookie.
 */
async function isStaff(request: NextRequest): Promise<boolean> {
  if (!request.cookies.getAll().some((c) => c.name.endsWith('better-auth.session_token'))) return false
  try {
    const { getAuth } = await import('@/lib/auth')
    const session = await (await getAuth()).api.getSession({ headers: request.headers })
    const user = session?.user as { role?: string | null; is_active?: boolean } | undefined
    return Boolean(user?.role) && user?.role !== 'customer' && user?.is_active !== false
  } catch {
    return false
  }
}

/** The 403 for a banned address or an attack, or null to let the request on. */
export async function guardRequest(request: NextRequest): Promise<NextResponse | null> {
  const { pathname, search } = request.nextUrl
  if (MACHINE_PATHS.some((p) => pathname.startsWith(p))) return null

  const ip = clientIpFromHeaders(request.headers)
  if ((await isIpBanned(ip)) && !(await isStaff(request))) return refuse()

  // Better Auth checks its own parameters; Google's sign-in codes are random text.
  if (pathname.startsWith('/api/auth/')) return null

  const hit = detectAttack(pathname, search)
  if (!hit) return null
  // A picture or a link on another site can make a visitor's browser ask for
  // any address here. Refuse it, but do not ban the visitor for it.
  const lured = request.headers.get('sec-fetch-site') === 'cross-site'
  if (!lured && isBannableIp(ip) && !(await isStaff(request)) && (hit.certain || addStrike(ip))) {
    void autoBanIp(ip, hit.pattern)
  }
  return refuse()
}
