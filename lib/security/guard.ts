import { NextResponse, type NextRequest } from 'next/server'
import { clientIpFromHeaders } from '@/lib/api/rate-limit'
import { detectAttack } from '@/lib/security/attack-detect'
import { addStrike, autoBanIp, getSecuritySettings, isBannableIp, isIpBanned } from '@/lib/security/ip-bans'
import { isCountedPage, overPageLimit } from '@/lib/security/page-limit'
import { isSearchBot } from '@/lib/security/search-bot'

// Payment gateways, the Telegram bot, cron and the health check: their calls are signed or
// harmless, and a lost one costs an unpaid order or a restarted container.
const MACHINE_PATHS = ['/api/payments/', '/api/telegram/', '/api/cron/', '/api/health']

const MESSAGE = 'Доступ тимчасово обмежено. Спробуйте пізніше.\nДоступ временно ограничен. Попробуйте позже.\n'

const TOO_FAST = 'Забагато сторінок за короткий час. Спробуйте за хвилину.\nСлишком много страниц за короткое время. Попробуйте через минуту.\n'

function refuse(status: 403 | 429 = 403): NextResponse {
  return new NextResponse(status === 429 ? TOO_FAST : MESSAGE, {
    status,
    headers: {
      ...(status === 429 && { 'Retry-After': '60' }),
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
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

/**
 * Copying of the whole catalog: 429, never a ban, because an office or a
 * mobile operator can put many shoppers behind one address.
 */
async function isScraping(request: NextRequest, ip: string): Promise<boolean> {
  if (!isBannableIp(ip) || !isCountedPage(request.nextUrl.pathname, request.method)) return false
  const { botLimitEnabled, botLimitPerMinute } = await getSecuritySettings()
  if (!botLimitEnabled || !overPageLimit(ip, botLimitPerMinute, request.headers.get('sec-fetch-dest'))) return false
  return !(await isSearchBot(ip, request.headers.get('user-agent')))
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
  if (!hit) return (await isScraping(request, ip)) ? refuse(429) : null
  // A picture or a link on another site can make a visitor's browser ask for
  // any address here. Refuse it, but do not ban the visitor for it.
  const lured = request.headers.get('sec-fetch-site') === 'cross-site'
  const spared = lured || !isBannableIp(ip) || (await isStaff(request)) || (await isSearchBot(ip, request.headers.get('user-agent')))
  if (!spared && (hit.certain || addStrike(ip))) {
    void autoBanIp(ip, hit.pattern)
  }
  return refuse()
}
