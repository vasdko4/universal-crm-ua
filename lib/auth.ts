import { currentLetterLook } from '@/lib/design/current-letter'
import { betterAuth } from 'better-auth'
import { emailOTP } from 'better-auth/plugins'
import { createAuthMiddleware, APIError } from 'better-auth/api'
import { pool } from '@/lib/db'
import { sendMail } from '@/lib/mailer'
import { isAllowedEmailDomain, EMAIL_DOMAIN_ERROR } from '@/lib/shop/email-domains'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { CLOUDFLARE_IP_RANGES } from '@/lib/net/cloudflare-ips'
import { authRateLimitStorage } from '@/lib/auth-rate-limit-storage'
import { decryptSecret } from '@/lib/secrets'
import {
  alertNewPlace,
  DEVICE_COOKIE,
  DEVICE_COOKIE_DAYS,
  deviceToken,
  isLoginGuarded,
  recordLoginFailure,
} from '@/lib/security/login-guard'
import { reportError } from '@/lib/server-errors'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getPublicSiteUrl } from '@/lib/seo'
import { buildPasswordResetMail } from '@/lib/shop/auth-emails'
import { normalizeUaPhone } from '@/lib/shop/phone'
import { phoneTakenByOther } from '@/lib/shop/phone-owner'

/**
 * Proxies Better Auth may trust when resolving the client IP from forwarded
 * headers. The TRUSTED_PROXIES env override wins; the default covers the
 * deployments we run.
 *
 * The app port is bound to loopback only (docker-compose.yml), so the TCP
 * peer the app ever sees on the VPS is a Docker bridge gateway (172.16.0.0/12)
 * — a real client can never be the peer here, so trusting that range cannot
 * mistake a client for a proxy. On Vercel/dev the peer is never in this
 * range, so the entry is inert there. Without it the XFF walk has no
 * trusted peer at all and every visitor shares one rate-limit counter.
 * The Cloudflare edge ranges are trusted too: a hop is only vouched for
 * when a real Cloudflare edge appended it (3.4.107 fix 1). The list is
 * refreshed with `pnpm refresh:cloudflare-ips`.
 */
export function trustedAuthProxies(): string[] {
  const raw = process.env.TRUSTED_PROXIES?.trim()
  if (raw) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  // Non-empty list enables XFF chain walking (last untrusted hop = client).
  // Keep this tight — RFC1918 also covers real clients on LAN/VPN.
  return ['127.0.0.1/32', '::1/128', '172.16.0.0/12', ...CLOUDFLARE_IP_RANGES]
}

// Better Auth reads the first header carrying a valid address, so this
// list IS the trust list — and it is walked with trustedProxies, never
// trusted blindly. Only x-forwarded-for is listed: cf-connecting-ip,
// cf-ray and x-real-ip are all client-sendable (3.4.107 fix 1 — the old
// list trusted cf-connecting-ip first, so anyone reaching the origin
// directly could mint any session IP / rate-limit bucket by sending it).
// On Vercel, Better Auth itself reads x-vercel-forwarded-for; it is not
// listed here because off Vercel that header is purely client-controlled.
export const AUTH_IP_ADDRESS_HEADERS: string[] = ['x-forwarded-for']

// Google OAuth credentials are configured in the admin center (Настройки →
// Вход через Google) and stored in the store_settings table. Env vars remain
// as a fallback for deployments configured through Vercel.
type GoogleCreds = { clientId: string; clientSecret: string }

async function readGoogleCreds(): Promise<GoogleCreds> {
  try {
    const { rows } = await pool.query<{ google_auth: Record<string, unknown> | null }>(
      'SELECT google_auth FROM store_settings WHERE id = 1',
    )
    const g = (rows[0]?.google_auth ?? {}) as {
      enabled?: boolean
      clientId?: string
      clientSecret?: string
    }
    // The client secret is stored encrypted at rest (lib/secrets.ts).
    const clientSecret = decryptSecret(g.clientSecret)
    if (g.enabled && g.clientId?.trim() && clientSecret.trim()) {
      return { clientId: g.clientId.trim(), clientSecret: clientSecret.trim() }
    }
  } catch {
    // Table/column may not exist yet (fresh install) — fall through to env.
  }
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    return {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }
  }
  return { clientId: '', clientSecret: '' }
}

/** Endpoints that mail a password reset code. */
const RESET_CODE_PATHS = ['/forget-password/email-otp', '/email-otp/request-password-reset', '/email-otp/send-verification-otp']
/** Better Auth logs an error of the mail function and answers "sent"; the after hook reads it here. */
const resetMailFailed = new Set<string>()
const emailOf = (body: unknown) =>
  String((body as { email?: unknown } | undefined)?.email ?? '').trim().toLowerCase().slice(0, 120)

function buildAuth(google: GoogleCreds) {
  return betterAuth({
    database: pool,
    // Required in production. Better Auth only falls back to an auto-generated
    // dev secret locally; on Vercel this MUST be set or session calls throw (500).
    secret: process.env.BETTER_AUTH_SECRET,
    plugins: [
      emailOTP({
        otpLength: 6,
        // 15 minutes, as requested for password recovery codes.
        expiresIn: 15 * 60,
        allowedAttempts: 5,
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== 'forget-password') return
          // Google-only accounts have no local password; do not mail a reset code.
          const linked = await pool.query(
            `SELECT a."providerId" FROM account a
             INNER JOIN "user" u ON u.id = a."userId"
             WHERE lower(u.email) = lower($1)`,
            [email],
          )
          const providers = linked.rows.map((r: { providerId: string }) => r.providerId)
          if (providers.includes('google') && !providers.includes('credential')) return
          // Branded, localized OTP mail — same visual language as order emails.
          const settings = await getStoreSettingsInternal().catch(() => null)
          const locale = settings?.defaultLocale === 'ru' ? 'ru' : 'uk'
          const mail = buildPasswordResetMail(locale, otp, {
            storeName: settings?.storeName,
            siteUrl: await getPublicSiteUrl(),
            logoUrl: settings?.logoUrl,
            look: await currentLetterLook(),
            supportEmail: (settings?.emailSettings?.fromEmail as string) || null,
          })
          try {
            const res = await sendMail({ to: email, subject: mail.subject, text: mail.text, html: mail.html })
            // Without SMTP a local run prints the code to the console instead.
            if (!res.sent && process.env.NODE_ENV === 'production') resetMailFailed.add(emailOf({ email }))
          } catch (e) {
            // Broken SMTP = broken password recovery — ping the admin.
            // No PII in the alert: the address stays out of the message.
            void reportError('auth.otp-email', e, { alertAdmin: true })
            resetMailFailed.add(emailOf({ email }))
          }
        },
      }),
    ],
    baseURL:
      process.env.BETTER_AUTH_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : process.env.V0_RUNTIME_URL),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
      // A reset is what one does after a theft: the thief's session must end too.
      revokeSessionsOnPasswordReset: true,
    },
    // The e-mail code plugin is here for password recovery only. Its sign-in
    // would accept a guessed code past login-guard, and no mail warns the owner.
    disabledPaths: ['/sign-in/email-otp', '/email-otp/verify-email'],
    // Google OAuth (enabled only when credentials are configured in the admin
    // center or via env vars). New Google sign-ups always become storefront
    // customers, never staff.
    ...(google.clientId && google.clientSecret
      ? {
          socialProviders: {
            google: {
              clientId: google.clientId,
              clientSecret: google.clientSecret,
              mapProfileToUser: () => ({ role: 'customer' }),
            },
          },
        }
      : {}),
    // If a Google account uses the same email as an existing account, sign the
    // user into that existing account instead of creating a duplicate.
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
      },
    },
    // Storefront sign-up policy: disposable/temporary mailboxes are blocked
    // (see isAllowedEmailDomain — any other real domain is accepted).
    // Internal server-side calls
    // (admin user creation from the admin center) have no HTTP request attached
    // and are exempt from this rule.
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // The phone identifies the customer: it is changed only by the shop's
        // own actions, which check that nobody else has it.
        if (ctx.path === '/update-user' && ctx.request && (ctx.body as { phone?: unknown } | undefined)?.phone !== undefined) {
          throw new APIError('BAD_REQUEST', { message: 'Phone cannot be changed here' })
        }
        if (ctx.path === '/sign-up/email' && ctx.request) {
          const email = String((ctx.body as { email?: string })?.email ?? '')
          if (!isAllowedEmailDomain(email)) {
            throw new APIError('BAD_REQUEST', { message: EMAIL_DOMAIN_ERROR })
          }
        }
        // Each code allows five guesses, so codes are also counted per address:
        // the per-IP limit means little to somebody with many addresses.
        if (RESET_CODE_PATHS.includes(ctx.path) && ctx.request) {
          const email = emailOf(ctx.body)
          if (email && (await isRateLimited('reset-code', email, 10, 60 * 60_000))) {
            throw new APIError('TOO_MANY_REQUESTS', { message: 'Too many codes requested. Try again later.' })
          }
        }
        // Extra budget on top of the per-IP Better Auth rule. Keyed on
        // email+IP so a stranger cannot lock an account from another address
        // (a global per-email counter would be a lockout oracle).
        if (ctx.path === '/sign-in/email' && ctx.request) {
          const email = String((ctx.body as { email?: string })?.email ?? '')
            .trim()
            .toLowerCase()
            .slice(0, 80)
          const ip = clientIpFromHeaders(ctx.request.headers).slice(0, 45)
          if (email && (await isRateLimited('signin-fail', `${email}|${ip}`, 10, 15 * 60_000))) {
            throw new APIError('TOO_MANY_REQUESTS', {
              message: 'Too many sign-in attempts. Try again later.',
            })
          }
          if (email && (await isLoginGuarded(email, ip, ctx.getCookie(DEVICE_COOKIE)))) {
            throw new APIError('TOO_MANY_REQUESTS', {
              message: 'Too many sign-in attempts. Try again later.',
            })
          }
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (RESET_CODE_PATHS.includes(ctx.path) && resetMailFailed.delete(emailOf(ctx.body))) {
          throw new APIError('SERVICE_UNAVAILABLE', { message: 'The code could not be sent' })
        }
        if (ctx.path !== '/sign-in/email' || !ctx.request) return
        const result = ctx.context.returned
        if (result instanceof APIError) {
          const email = String((ctx.body as { email?: string })?.email ?? '').trim().toLowerCase()
          if (result.statusCode === 401 && email) await recordLoginFailure(email, clientIpFromHeaders(ctx.request.headers))
          return
        }
        const user = ctx.context.newSession?.user as { id: string; role?: string | null } | undefined
        if (user?.role && user.role !== 'customer') {
          ctx.setCookie(DEVICE_COOKIE, deviceToken(user.id), {
            httpOnly: true,
            sameSite: 'lax',
            secure: (process.env.BETTER_AUTH_URL ?? '').startsWith('https://') || Boolean(process.env.VERCEL),
            path: '/api/auth',
            maxAge: DEVICE_COOKIE_DAYS * 86_400,
          })
        }
      }),
    },
    // Brute-force protection: per-IP rate limiting on auth endpoints.
    // Sign-in/sign-up/OTP get a stricter budget than the rest of the API.
    // Sign-in: максимум 5 попыток, затем блокировка на 2 минуты (окно
    // сбрасывается через 120 секунд) — защита от перебора пароля.
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customStorage: authRateLimitStorage,
      customRules: {
        // Every page asks who is signed in. Counted per address, it ran out for
        // people behind one address of a mobile network, and they looked signed out.
        '/get-session': false,
        '/sign-in/email': { window: 120, max: 5 },
        '/sign-up/email': { window: 60, max: 5 },
        '/email-otp/send-verification-otp': { window: 300, max: 3 },
        '/email-otp/verify-otp': { window: 300, max: 5 },
      },
    },
    user: {
      additionalFields: {
        role: { type: 'string', required: false, defaultValue: 'customer', input: false },
        is_active: { type: 'boolean', required: false, defaultValue: true, input: false },
        phone: { type: 'string', required: false, input: true },
        // Interface language (uk/ru). Default matches the storefront
        // (DEFAULT_LOCALE). Staff can still switch from the admin sidebar
        // (app/actions/admin-locale.ts); storefront sign-up overwrites this
        // from the current UI locale in finalizeCustomerRole.
        locale: { type: 'string', required: false, defaultValue: 'uk', input: false },
      },
    },
    trustedOrigins: [
      // Local development only: a live shop has no business trusting a page
      // opened from the visitor's own computer.
      ...(process.env.NODE_ENV !== 'production' || !process.env.BETTER_AUTH_URL ? ['http://localhost:3000'] : []),
      // Preview/platform origins only when actually running there. A
      // self-hosted store must not accept CSRF from arbitrary *.vercel.app
      // / *.v0.dev sites.
      ...(process.env.V0_RUNTIME_URL
        ? ['https://*.vusercontent.net', 'https://*.v0.dev', process.env.V0_RUNTIME_URL]
        : []),
      ...(process.env.VERCEL
        ? [
            // Only this project's production + current preview host — never
            // every *.vercel.app site (that would accept CSRF from any Vercel
            // deployment, including an attacker's).
            ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
            ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
              ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
              : []),
            ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
          ]
        : []),
      // Self-hosted deployments: trust the configured public URL(s). APP_URL
      // covers setups where the public domain differs from BETTER_AUTH_URL
      // (e.g. a TLS-terminating proxy/domain in front of the VPS).
      ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
      ...(process.env.APP_URL ? [process.env.APP_URL] : []),
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    // Audit trail: record every successful sign-in (new session) with IP.
    databaseHooks: {
      user: {
        create: {
          // Safety net: ANY account created through a real, public HTTP
          // request — plain email/password sign-up or an OAuth callback —
          // must be a storefront customer, never the default 'manager' role.
          //
          // This used to only apply to OAuth-ish paths (checked via
          // ctx.path.includes('callback'/'social'/'oauth')). But the plain
          // /sign-up/email flow relies entirely on a *client-side, best-effort,
          // post-creation* call (finalizeCustomerRole) to downgrade the role
          // afterwards — nothing enforced this atomically at creation time.
          // additionalFields.role now defaults to 'customer' (3.4.107 fix 3),
          // but this hook stays as defence in depth: the seeded 'manager'
          // role has real permissions (orders/products/customers/reviews),
          // so no public sign-up path may ever depend on the default alone.
          // Without this hook, anyone calling POST /api/auth/sign-up/email
          // directly (bypassing the storefront's RegisterForm JS entirely,
          // e.g. via curl) and never calling finalizeCustomerRole would land
          // with a live session carrying manager-level admin-panel access.
          //
          // ctx.request is only set for requests that went through the real
          // HTTP handler (app/api/auth/[...all]/route.ts) — i.e. any public
          // sign-up, email or social. Internal server-initiated account
          // creation (admin center calling auth.api.signUpEmail() directly
          // to create a staff member, see app/actions/users.ts) has no
          // ctx.request and is correctly exempt from this rule.
          before: async (user, ctx) => {
            if (ctx?.request) {
              // Any account tells the setup wizard that the shop is ready, so
              // a stranger's sign-up on a fresh install would lock the owner out.
              const { rows } = await pool.query('SELECT EXISTS (SELECT 1 FROM "user") AS installed')
              if (!rows[0]?.installed) throw new APIError('FORBIDDEN', { message: 'The shop is not set up yet' })
              // A direct sign-up request skips the form's phone check. A number
              // that is wrong or taken is dropped; the shop then asks for one.
              const phone = normalizeUaPhone(String((user as { phone?: unknown }).phone ?? ''))
              const free = phone && !(await phoneTakenByOther(phone))
              return { data: { ...user, role: 'customer', phone: free ? phone : null } }
            }
            return { data: user }
          },
        },
      },
      session: {
        create: {
          async after(session) {
            try {
              const u = await pool.query('SELECT name, email, role FROM "user" WHERE id = $1', [
                session.userId,
              ])
              const row = u.rows[0]
              // Only staff logins go to the admin audit log, not shoppers.
              if (row && row.role !== 'customer') {
                await alertNewPlace({ id: session.userId, email: row.email }, session.ipAddress ?? null, session.userAgent ?? null)
                await pool.query(
                  `INSERT INTO admin_logs (user_id, user_name, user_email, action, entity, details, ip)
                 VALUES ($1, $2, $3, 'login', 'auth', 'Вход в систему', $4)`,
                  [session.userId, row.name, row.email, session.ipAddress ?? null],
                )
              }
            } catch (e) {
              void reportError('auth.login-audit', e)
            }
          },
        },
      },
    },
    advanced: {
      // Header order is the trust order (see AUTH_IP_ADDRESS_HEADERS
      // above). trustedProxies lets Better Auth walk a multi-value XFF
      // chain instead of treating spoofed single values as the client
      // (FIX-29).
      ipAddress: {
        ipAddressHeaders: AUTH_IP_ADDRESS_HEADERS,
        trustedProxies: trustedAuthProxies(),
      },
      // Secure cookies when the public origin is HTTPS (or Vercel). Do not key
      // off NODE_ENV — `next start` on http://localhost would drop the session.
      // Behind TLS termination set BETTER_AUTH_URL=https://… (FIX-38).
      useSecureCookies:
        Boolean(process.env.VERCEL) ||
        Boolean(process.env.V0_RUNTIME_URL) ||
        (process.env.BETTER_AUTH_URL ?? '').startsWith('https://'),
      ...(process.env.V0_RUNTIME_URL
        ? {
            defaultCookieAttributes: {
              sameSite: 'none' as const,
              secure: true,
            },
          }
        : {
            defaultCookieAttributes: {
              sameSite: 'lax' as const,
            },
          }),
    },
  })
}

export type Auth = ReturnType<typeof buildAuth>

// The instance is cached per credentials so we don't rebuild Better Auth on
// every request. Re-checked at most once per minute (multi-instance safety);
// invalidateAuthCache() applies changes immediately in the current instance.
const CACHE_TTL_MS = 60_000
let cached: { auth: Auth; key: string; at: number } | null = null

export async function getAuth(): Promise<Auth> {
  const now = Date.now()
  if (cached && now - cached.at < CACHE_TTL_MS) return cached.auth
  const creds = await readGoogleCreds()
  const key = `${creds.clientId}:${creds.clientSecret}`
  if (cached && cached.key === key) {
    cached.at = now
    return cached.auth
  }
  cached = { auth: buildAuth(creds), key, at: now }
  return cached.auth
}

// Called after settings are saved in the admin center so new Google keys
// apply without waiting for the TTL or a server restart.
export function invalidateAuthCache() {
  cached = null
}
