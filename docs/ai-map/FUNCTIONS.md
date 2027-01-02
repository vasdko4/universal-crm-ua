# Все функции

<!-- Сгенерировано: pnpm map. Не править руками. -->

Всего 2997. Сигнатуры, вызовы и таблицы: `functions.jsonl` или `pnpm map:find <имя>`. **Жирным** выделены экспортируемые. «Вызовов» — число мест в коде, где функция используется (без тестов).

## i18n — Локализация uk/ru

### app/actions/admin-locale.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **setAdminLocale** | 14 | function | 1 | Persists the signed-in admin's interface language to the DB (user.locale), so it's tied to their account and never has to be re-asked on th… |

### app/actions/locale.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| actionClientIp | 13 | function | 2 | Client IP for server actions (no Request object available — use headers). |
| **setLocale** | 18 | function | 2 |  |
| **getLocaleForCurrentIp** | 54 | function | 1 | Looks up a previously-chosen locale for the visitor's current IP. |

### components/shop/locale-switcher.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **LocaleSwitcher** | 11 | component | 2 |  |

### lib/i18n/account-errors.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| PAIRS | 40 | function | 1 |  |
| **accountError** | 45 | function | 4 | The message in the shopper's language; an unknown text is returned as is. |

### lib/i18n/admin/context.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminLocaleProvider** | 31 | component | 1 | Admin-center locale provider. |
| **useAdminI18n** | 59 | hook | 125 |  |

### lib/i18n/admin/dictionaries.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getAdminDictionary** | 8245 | function | 62 |  |

### lib/i18n/admin/stock-names.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **stockName** | 17 | function | 5 | A built-in name in the language of the admin; a name the owner typed stays as it is. |

### lib/i18n/client.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **persistLocaleClientSide** | 23 | function | 4 | Writes the locale cookie directly on the client and notifies all mounted LocaleProviders. |
| **LocaleProvider** | 29 | component | 1 |  |
| **useI18n** | 51 | hook | 55 |  |

### lib/i18n/config.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isLocale** | 7 | function | 5 |  |
| **normalizeLocale** | 11 | function | 8 |  |
| **localizedPath** | 23 | function | 91 | Prefixes a site-relative path with the /ru segment for the 'ru' locale. |
| **stripLocalePrefix** | 30 | function | 10 | Strips a leading /ru locale prefix from a path, if present. |
| **pickLocalized** | 47 | function | 14 | Pick a localized value from bilingual DB fields with fallback. |
| **localizeContent** | 57 | function | 4 | A page or article for the public API: texts in one language, without the *Ru columns. |
| **ownMeta** | 76 | function | 2 | Meta title/description of a page or article: one field, written for the main language. |

### lib/i18n/dictionaries.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getDictionary** | 2125 | function | 43 |  |
| **fillTemplate** | 2135 | function | 10 | Fills `{{name}}`-style placeholders in a dictionary string, e.g. |

### lib/i18n/plural.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **pluralize** | 5 | function | 11 | Slavic plural-form picker (ru/uk share the same 3-form pluralization rules: one / few / many, e.g. |

### lib/i18n/request-locale.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **localeFromRequest** | 10 | function | 14 | Locale for public API routes. |

### lib/i18n/server-messages.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| plain | 329 | function | 2 | "від'ємна", "від’ємна" and "відʼємна" are one message. |
| toPattern | 333 | function | 1 |  |
| PAIRS | 336 | function | 1 |  |
| **serverMessage** | 344 | function | 8 | The message in the admin's language; an unknown text is returned as is. |

### lib/i18n/server.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getLocale** | 18 | function | 54 | Resolves the active locale for the current request (server components / actions / route handlers). |
| **getServerDictionary** | 26 | function | 25 |  |

### lib/i18n/setup-locale.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readLocaleCookie | 8 | function | 1 |  |
| subscribeLocale | 20 | function | 1 |  |
| getLocaleServerSnapshot | 27 | function | 1 |  |
| **useSetupLocale** | 31 | hook | 2 |  |

### lib/i18n/setup.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getSetupDictionary** | 504 | function | 4 |  |

## setup — Мастер установки

### app/actions/db-config.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getDatabaseStatus** | 35 | function | 3 | Reports the health of the connection the running app actually uses (the shared pool). |
| **saveDatabaseConfig** | 62 | function | 1 | Validate the provided credentials with a throwaway connection, apply the schema if the database is empty, then persist DATABASE_URL to .env… |

### app/actions/demo-catalog.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **loadDemoCatalog** | 14 | function | 1 | Loads the demo catalog (idempotent by SKU/slug). |
| **countDemoProducts** | 77 | function | 1 |  |
| **removeDemoCatalog** | 83 | function | 1 | Removes the demo products nobody has edited and their (now empty) categories. |

### app/actions/setup.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isSetupNeeded** | 71 | function | 4 |  |
| detectSiteUrl | 105 | function | 1 | Auto-detects the store's public domain from the incoming request headers. |
| **runSetup** | 126 | function | 1 |  |

### app/api/cron/demo-cleanup/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 15 | route-handler | 0 | Removes demo goods and pictures from a shop that has its own products (lib/demo-cleanup.ts). |

### app/setup/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 11 | function | 0 |  |
| **SetupPage** | 16 | component | 0 |  |

### components/setup/database-setup.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DatabaseSetup** | 16 | component | 1 |  |

### components/setup/setup-lang-switch.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SetupLangSwitch** | 6 | component | 2 |  |

### components/setup/setup-wizard.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SetupWizard** | 44 | component | 1 |  |
| Stepper | 507 | component | 1 |  |
| StepShell | 530 | component | 1 |  |
| FeatureRow | 553 | component | 1 |  |
| Row | 562 | component | 1 |  |
| DbCheckRow | 571 | component | 1 |  |

### components/setup/use-setup-token.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readSetupToken | 7 | function | 1 |  |
| getServerSnapshot | 18 | function | 1 |  |
| subscribeNoop | 25 | function | 1 | The setup token never changes after mount (it is a one-shot value read from the URL or sessionStorage), so there is nothing to subscribe to… |
| **useSetupToken** | 35 | hook | 2 | One-shot setup token from `?token=` or sessionStorage, read as an external store. |

### lib/demo-catalog.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **demoProductSlug** | 81 | function | 2 |  |
| **DEMO_SLUGS** | 85 | function | 1 |  |

### lib/demo-cleanup.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **countDemoRows** | 27 | function | 1 |  |
| hasOwnProducts | 33 | function | 1 | The shop sells something of its own. |
| **deleteDemoRows** | 48 | function | 2 | Deletes demo products with everything attached, then demo categories left empty. |
| **usedDemoImages** | 97 | function | 1 | Demo pictures that some product, category, article, order or setting still shows. |
| ownsPublicFiles | 115 | function | 1 | Only the server's own copy is cleaned, never a developer's git checkout. |
| **deleteUnusedDemoImages** | 120 | function | 2 | Deletes demo pictures nothing refers to. |
| **runDemoCleanup** | 151 | function | 1 | The files are looked at once per start (an update brings them back) and again whenever demo products were removed: the check reads every co… |

### lib/setup-token.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isUsableSetupToken** | 34 | function | 1 |  |
| secretsMatch | 43 | function | 1 |  |
| **getConfiguredSetupToken** | 50 | function | 2 |  |
| **ensureSetupToken** | 65 | function | 1 | Create a token if none is configured. |
| persistSetupToken | 81 | function | 1 | Best-effort persistence so the token survives restarts and the admin can find it in `.setup-token`. |
| **authorizeSetupToken** | 91 | function | 2 |  |
| **revokeSetupToken** | 109 | function | 1 | Revoke the install token after a completed setup, making the "one-shot" semantics real. |
| **isBlockedPostgresHost** | 126 | function | 1 | Hosts that must never be used as a Postgres target from the public wizard: cloud metadata, unspecified, multicast. |
| **postgresHostFromUrl** | 152 | function | 1 |  |

## auth — Авторизация и права

### app/(shop)/account/(protected)/verify-email/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **VerifyEmailPage** | 11 | component | 0 |  |

### app/(shop)/account/forgot-password/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 7 | function | 0 |  |
| **ForgotPasswordPage** | 12 | component | 0 |  |

### app/(shop)/account/login/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 12 | function | 0 |  |
| **LoginPage** | 17 | component | 0 |  |

### app/(shop)/account/register/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 11 | function | 0 |  |
| **RegisterPage** | 16 | component | 0 |  |

### app/actions/shop-auth.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| codeSent | 28 | function | 4 | False when the code did not leave: the mail server's refusal must not become an error page. |
| isGoogleLinked | 37 | function | 8 |  |
| requireVerifiedCurrentEmail | 60 | function | 4 | 3.4.109 #44 (low-friction only — this must NOT gate checkout or sign-in): email/password change flows require the CURRENT email to be verif… |
| **checkPhoneAvailable** | 71 | function | 1 | Pre-registration check used by the sign-up form BEFORE creating the account, so we never end up with an account that has a duplicate phone. |
| **finalizeCustomerRole** | 88 | function | 1 | After a client-side signUp, ensure the new account is a storefront customer and has the phone persisted. |
| **sendEmailVerification** | 112 | function | 3 |  |
| **confirmEmailVerification** | 159 | function | 1 |  |
| **saveCustomerPhone** | 196 | function | 1 | After a Google sign-up the account has no phone yet. |
| **updateCustomerProfile** | 214 | function | 1 | The phone is intentionally NOT updatable here: it is set once at registration and used as a stable identifier for orders. |
| **getEmailChangeAvailability** | 234 | function | 0 | Exposed for the profile page to decide whether to render the change-email UI. |
| **requestOldEmailChangeCode** | 249 | function | 1 | Step 0 (passwordless accounts only): send a 6-digit code to the CURRENT email so the owner can prove the old address before the new-address… |
| **requestEmailChange** | 291 | function | 1 | Step 1: user requests a change — we email a 6-digit code to the NEW address. |
| **confirmEmailChange** | 387 | function | 1 | Step 2: user submits the code — verify and swap the email. |
| hasCredentialPassword | 462 | function | 4 |  |
| **getProfileSecurity** | 471 | function | 0 | Google-only accounts cannot change email or password. |
| **requestPasswordChange** | 485 | function | 1 |  |
| revokeOtherSessions | 535 | function | 2 | Revokes all of the user's sessions except the one making this request, so a stolen session on another device does not survive a credential… |
| **confirmPasswordChange** | 546 | function | 1 |  |

### app/actions/staff-2fa.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| cookieSecret | 32 | function | 1 |  |
| consumeCode | 48 | function | 3 | Checks a code against the user's active secret and burns it, so the same code is never accepted twice. |
| **getStaffTwoFactorState** | 84 | function | 2 |  |
| setTwoFactorCookie | 115 | function | 2 |  |
| **beginStaffTwoFactor** | 130 | function | 1 |  |
| **confirmStaffTwoFactor** | 174 | function | 1 |  |
| **disableStaffTwoFactor** | 207 | function | 1 |  |
| **verifyStaffTwoFactorLogin** | 237 | function | 1 |  |
| **clearStaffTwoFactorCookie** | 259 | function | 1 |  |
| **currentUserRequiresTwoFactor** | 264 | function | 1 |  |
| **regenerateRecoveryCodes** | 279 | function | 1 | Replaces all recovery codes. |
| **setStaffTwoFactorRequired** | 304 | function | 1 | Owner switch: staff without 2FA only get the page where they can enable it. |

### app/actions/users.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **listUsers** | 25 | function | 1 |  |
| requireExistingRole | 42 | function | 2 |  |
| requireAdminGuard | 48 | function | 7 |  |
| **createUser** | 61 | function | 1 |  |
| **updateUserRole** | 121 | function | 1 |  |
| **setUserActive** | 144 | function | 1 |  |
| **deleteUser** | 178 | function | 1 |  |
| **listRoles** | 224 | function | 1 | Roles CRUD |
| **saveRole** | 233 | function | 1 |  |
| **deleteRole** | 299 | function | 1 |  |

### app/admin/access-denied/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 10 | function | 0 |  |
| **AccessDeniedPage** | 16 | component | 0 |  |

### app/admin/security/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminSecurityPage** | 9 | component | 0 |  |

### app/admin/users/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **UsersPage** | 7 | component | 0 |  |

### app/api/auth/[...all]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 5 | route-handler | 0 | The Better Auth instance is created lazily so Google OAuth credentials can be read from the database (configured in the admin center). |
| **POST** | 10 | route-handler | 0 |  |

### app/sign-in/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 12 | function | 0 |  |
| **SignInPage** | 21 | component | 0 |  |

### components/auth/sign-in-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SignInForm** | 15 | component | 1 |  |

### components/shop/auth/auth-dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **useAuthDialog** | 21 | hook | 2 |  |
| **AuthDialogProvider** | 32 | component | 1 | Holds the auth dialog state at the layout level so the dialog survives client-side navigations and session refetches (previously the dialog… |
| **AuthDialog** | 91 | component | 2 | Trigger wrapper: clicking the child opens the shared auth dialog. |

### components/shop/auth/email-verify-banner.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **EmailVerifyBanner** | 9 | component | 1 |  |

### components/shop/auth/forgot-password-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ForgotPasswordForm** | 14 | component | 1 |  |

### components/shop/auth/google-sign-in-button.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| GoogleIcon | 11 | component | 1 |  |
| **GoogleSignInButton** | 39 | component | 3 | "Continue with Google" button + "or" divider. |

### components/shop/auth/login-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **LoginForm** | 17 | component | 2 |  |

### components/shop/auth/phone-guard.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PhoneGuard** | 12 | component | 1 | Asks a customer who came through Google for the phone, right after the first sign-in; staff are never asked. |

### components/shop/auth/phone-required-dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PhoneRequiredDialog** | 19 | component | 1 | Blocking dialog shown to customers without a phone number (e.g. |

### components/shop/auth/register-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **RegisterForm** | 17 | component | 2 |  |

### components/shop/auth/verify-email-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **VerifyEmailForm** | 14 | component | 1 |  |

### components/staff-2fa-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StaffTwoFactorCard** | 19 | component | 2 |  |

### components/users/users-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **UsersManager** | 67 | component | 1 |  |
| UsersTab | 126 | component | 1 |  |
| UserRow | 290 | component | 1 |  |
| RolesTab | 415 | component | 1 |  |
| RoleDialog | 514 | component | 1 |  |

### lib/auth.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **trustedAuthProxies** | 43 | function | 1 | Proxies Better Auth may trust when resolving the client IP from forwarded headers. |
| readGoogleCreds | 71 | function | 1 |  |
| emailOf | 102 | function | 1 |  |
| buildAuth | 105 | function | 2 |  |
| **getAuth** | 431 | function | 10 |  |
| **invalidateAuthCache** | 446 | function | 1 | Called after settings are saved in the admin center so new Google keys apply without waiting for the TTL or a server restart. |

### lib/permissions.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ALL_PERMISSIONS** | 170 | function | 2 |  |
| **permissionLabel** | 180 | function | 2 | A section in the language of the admin; `label` above is the fallback. |
| **GRANTABLE_PERMISSIONS** | 191 | function | 2 | What the role editor offers: owner-only screens refuse staff whatever the role says. |
| **isOwner** | 197 | function | 3 |  |
| **writePermission** | 201 | function | 4 |  |
| **readPermission** | 205 | function | 4 |  |
| **hasPermission** | 209 | function | 13 |  |
| **canWrite** | 226 | function | 7 | Mutating a section: `*` or `{key}:write`. |
| **permissionForPath** | 237 | function | 1 | Map a path to the permission that guards it. |

### lib/session.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| validateSessionBinding | 23 | function | 2 | Anti-stealer protection: binds the session to the IP and User-Agent it was created with. |
| **sameSubnet24** | 85 | function | 1 | Same-subnet check for session binding: IPv4 tolerates a /24 rotation, IPv6 a /64 rotation (privacy extensions rotate the interface ID routi… |
| parseIPv4 | 102 | function | 1 | Dotted quad, or an IPv4-mapped IPv6 address (::ffff:192.0.2.1). |
| parseIPv6 | 113 | function | 1 | Expands :: compression; returns the eight 16-bit groups, or null for anything that is not a plain IPv6 address (zone ids are stripped). |
| **browserOf** | 140 | function | 1 | A User-Agent without its version numbers. |
| killSession | 144 | function | 1 |  |
| **getAdminUser** | 169 | function | 22 | Memoized per server render: the layout, the page and every guard ask for the same user, and each lookup costs several queries. |
| getAdminUserInner | 180 | function | 1 |  |
| **loadStaff** | 202 | function | 1 | The staff member as the admin center would see them now, without a session. |
| toAdminUser | 207 | function | 2 |  |
| **getShopUser** | 256 | function | 40 | Returns the current logged-in storefront user (any role, including customer). |
| **getStaffSessionId** | 311 | function | 2 |  |
| **staffTwoFactorRequired** | 323 | function | 2 | Owner's "2FA is mandatory for staff" switch (Безпека входу). |
| **mustEnrollTwoFactor** | 337 | function | 9 | True when 2FA is mandatory and this user has not enabled it yet. |
| **staffTwoFactorSatisfied** | 346 | function | 12 |  |
| **requireAdmin** | 379 | function | 5 |  |
| **requirePermission** | 395 | function | 26 | Guard a page by permission. |
| **requireOwner** | 403 | function | 6 | Guard a technical page (logs, cron, updates) to the owner role ('*') only — staff roles never see these screens, even if granted the key. |
| **requireWritePermission** | 411 | function | 5 | Guard a page by write permission. |
| **assertPermission** | 419 | function | 79 | Guard a server action or API route by permission. |
| **getAdminUserWithPermission** | 429 | function | 7 | Guard for admin-only API routes: returns the user or null (caller returns 401/403). |
| **getAdminUserWithWritePermission** | 438 | function | 16 |  |
| **assertOwner** | 445 | function | 17 | Server-action counterpart of requireOwner(): technical actions are for the owner role ('*') only. |
| **assertWritePermission** | 454 | function | 124 |  |

### lib/shop/auth-emails.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| esc | 20 | function | 1 |  |
| **codeMailHtml** | 28 | function | 2 |  |
| **buildPasswordResetMail** | 85 | function | 1 | Password-recovery OTP email (better-auth `forget-password` flow). |

### lib/shop/auth-shortcuts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **storefrontAuthShortcut** | 15 | function | 1 |  |

### lib/shop/email-change-reauth.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **requiredReauthForEmailChange** | 11 | function | 1 |  |

### lib/shop/email-domains.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getEmailDomain** | 27 | function | 1 |  |
| **isAllowedEmailDomain** | 33 | function | 2 |  |

### lib/shop/email-verification.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isSixDigitCode** | 5 | function | 1 |  |
| **emailVerificationMail** | 9 | function | 1 |  |

### lib/shop/verification-codes.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **hashVerificationCode** | 15 | function | 7 | Hash for the 6-digit email/password codes stored in Better Auth's `verification` table (value is JSON: { codeHash } / { email, codeHash }). |

### lib/staff-2fa.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| toBase32 | 6 | function | 2 |  |
| fromBase32 | 22 | function | 1 |  |
| hotp | 40 | function | 1 |  |
| **generateTotpSecret** | 57 | function | 1 | RFC 6238 TOTP (SHA-1, 30s, 6 digits). |
| **totpAt** | 61 | function | 1 |  |
| **verifyTotp** | 66 | function | 0 |  |
| **matchTotpStep** | 71 | function | 3 | The 30-second step the code belongs to, or null when it is wrong. |
| **generateRecoveryCodes** | 94 | function | 2 | One-time codes for a lost phone, 50 random bits each: "ABCDE-FGHIJ". |
| **recoveryCodeHash** | 102 | function | 3 | Hash for storage, or null when the input is not shaped like a recovery code. |
| **otpauthUrl** | 108 | function | 1 |  |
| **twoFactorCookieValue** | 114 | function | 2 |  |
| **twoFactorCookieValid** | 118 | function | 1 |  |

## security — Инфраструктура безопасности

### app/actions/ip-bans.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getIpBansAdmin** | 25 | function | 1 |  |
| **addIpBanAction** | 32 | function | 1 | `minutes = null` — permanent ban. |
| **removeIpBanAction** | 57 | function | 1 |  |
| **saveIpBanSettingsAction** | 74 | function | 1 |  |

### app/admin/ip-bans/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminIpBansPage** | 8 | component | 0 |  |

### components/security/ip-bans-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatDate | 33 | function | 1 |  |
| Setting | 44 | component | 1 |  |
| NumberField | 62 | component | 1 | Saved when the field is left, and only if the number has changed. |
| **IpBansManager** | 79 | component | 1 |  |

### components/stale-version-notice.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StaleVersionNotice** | 19 | component | 1 | A tab opened before an update calls server functions the new version does not have; Next.js answers 409 and the button silently does nothin… |

### lib/api/csrf.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **csrfCheck** | 36 | function | 24 | Origin-based CSRF guard for state-changing API routes (3.4.109, audit #5). |
| originOf | 43 | function | 2 |  |
| **configuredAllowedOrigins** | 52 | function | 1 | Configured public origins, read at call time (mirrors lib/auth.ts trustedOrigins). |
| matchesAllowedOrigin | 69 | function | 1 |  |
| **isAllowedOrigin** | 86 | function | 1 |  |

### lib/api/rate-limit.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trustedProxyCidrs | 38 | function | 1 | CIDRs the rate limiter trusts as proxies when walking X-Forwarded-For. |
| isValidIp | 49 | function | 1 |  |
| **clientIpFromHeaders** | 59 | function | 23 |  |
| **unknownIpCeiling** | 97 | function | 1 | Higher ceiling when the IP cannot be resolved, so shoppers sharing the sentinel key do not 429 each other (FIX-33). |
| **clientIp** | 101 | function | 33 |  |
| **isRateLimited** | 105 | function | 85 |  |
| **isRateLimitedMemory** | 128 | function | 0 | Hot read paths (image proxy): in-process burst first, then Upstash as a shared ceiling across instances. |
| **isRateLimitedHot** | 137 | function | 3 |  |
| **isPublicReadLimited** | 151 | function | 6 | One shared budget per address for the public GETs under /api (articles, pages, reviews, questions). |
| upstashLimited | 155 | function | 2 |  |
| postgresLimited | 194 | function | 1 |  |
| memoryLimited | 212 | function | 3 |  |

### lib/api/safe-image-url.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **allowedImageOrigin** | 14 | function | 2 | Map a hostname onto a server-controlled https origin. |
| **isAllowedImageHost** | 59 | function | 0 |  |
| sanitizeImagePath | 69 | function | 1 |  |
| **buildAllowedImageUrl** | 94 | function | 4 | Rebuilds `?src=` as `literalOrigin + sanitizedPath + search`. |
| **parseAllowedImageUrl** | 119 | function | 0 | Parses `?src=` for the image proxy. |

### lib/cron-auth.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isUsableCronSecret** | 49 | function | 2 | True when the value is a real secret rather than missing, blank, too short or one of the well-known placeholders shipped in example env fil… |
| secretsMatch | 59 | function | 1 | Constant-time comparison so a wrong header can't be brute-forced by timing. |
| **authorizeCronRequest** | 72 | function | 11 | Authorizes a cron request against the configured secret. |

### lib/http.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **fetchWithTimeout** | 12 | function | 10 | fetch() with a hard timeout and a labeled error. |

### lib/net/cloudflare-ips.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isCloudflareIp** | 49 | function | 0 | True when `ip` belongs to a Cloudflare edge range. |

### lib/net/ip.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **parseIPv4** | 13 | function | 2 | Parse a dotted-quad IPv4 address into 4 octets, or null. |
| parseV6Group | 26 | function | 1 |  |
| **parseIPv6** | 36 | function | 1 | Parse an IPv6 address into 8 x 16-bit groups, or null. |
| **parseIp** | 90 | function | 5 | Parse an IPv4 or IPv6 address (zone id stripped), or null. |
| **maskV6Groups** | 102 | function | 1 | Apply a /prefix mask to 8 IPv6 groups; returns a new array. |
| **maskV4Octets** | 112 | function | 1 | Apply a /prefix mask to 4 IPv4 octets; returns a new array. |
| **isIPv4MappedIPv6** | 122 | function | 1 | True when the 8 groups are an IPv4-mapped IPv6 address (::ffff:a.b.c.d). |
| **ipv4ToV6Groups** | 135 | function | 1 | Embed 4 IPv4 octets as an IPv4-mapped IPv6 address (::ffff:a.b.c.d). |
| **v6GroupsToIPv4** | 140 | function | 2 | Extract the IPv4 octets from an IPv4-mapped IPv6 address, or null. |
| **isIpInCidr** | 150 | function | 1 | True when `ip` lies in `cidr` ("192.0.2.0/24", "2001:db8::/32"). |
| **isIpInCidrs** | 177 | function | 3 | True when `ip` lies in any of the given CIDR ranges. |
| **networkOf** | 182 | function | 3 | The network an address belongs to: IPv4 /24, IPv6 /64. |

### lib/net/storage-origin.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **originForCsp** | 11 | function | 1 | `https://host` of the bucket address, or '' when it is empty or not https. |
| load | 21 | function | 1 |  |
| **storageImageOrigin** | 39 | function | 1 | Photo bucket origin for the CSP header. |

### lib/safe-url.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| hasControlChars | 7 | function | 2 |  |
| **safeInternalPath** | 15 | function | 2 | Same-origin path for post-login redirects. |
| **safeOpenUrl** | 34 | function | 3 | Relative app paths (`/api/...`) or absolute URLs whose scheme is allowlisted. |

### lib/secrets.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| masterSecret | 31 | function | 1 |  |
| dataKey | 42 | function | 2 |  |
| encryptionKeyV2 | 51 | function | 1 | Dedicated encryption key (audit item 39). |
| dataKeyV2 | 56 | function | 2 |  |
| **isEncryptedSecret** | 63 | function | 4 |  |
| **encryptSecret** | 71 | function | 5 | Encrypt a plaintext secret. |
| **decryptSecret** | 101 | function | 16 | Decrypt a stored secret. Plaintext values (not yet migrated) pass through unchanged. |
| decryptWithKey | 116 | function | 1 |  |
| **encryptConfigSecrets** | 128 | function | 4 | Shallow-copy `config`, encrypting the listed keys. |
| **decryptConfigSecrets** | 141 | function | 10 | Shallow-copy `config`, decrypting the listed keys (plaintext passes through). |
| **getBackupDataKey** | 168 | function | 0 | Backup encryption key (3.4.109 backup-encryption design §3): a dedicated 32-byte KEK, base64 in env — deliberately NOT derived from BETTER_… |

### lib/security/alerts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| escapeHtml | 11 | function | 1 |  |
| deliver | 13 | function | 1 |  |
| **securityAlert** | 31 | function | 5 | Tells the owner about something that looks like a break-in: Telegram, or the admin e-mail when Telegram is off. |

### lib/security/attack-detect.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| decodeRun | 37 | function | 1 | Decodes one run of %XX; bytes that are not UTF-8 become Latin-1 characters. |
| decodeRepeated | 50 | function | 1 | Decode percent-escapes a few rounds. |
| **detectAttack** | 131 | function | 1 | Inspect a request URL. `pathname` and `search` come from `request.nextUrl` (search includes the leading '?'). |

### lib/security/guard.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| refuse | 16 | function | 1 |  |
| isStaff | 32 | function | 1 | A signed-in employee, checked against the database: the owner has to reach the blacklist page to lift a ban put on their own address. |
| isScraping | 48 | function | 1 | Copying of the whole catalog: 429, never a ban, because an office or a mobile operator can put many shoppers behind one address. |
| **guardRequest** | 56 | function | 1 | The 403 for a banned address or an attack, or null to let the request on. |

### lib/security/ip-bans.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isBannableIp** | 82 | function | 5 |  |
| **normalizeIp** | 89 | function | 1 | Normalize for storage/comparison: trim, lowercase, drop the zone id. |
| **banKey** | 98 | function | 8 | What a ban is stored under. |
| applyLocal | 138 | function | 3 |  |
| load | 144 | function | 1 |  |
| clampMinutes | 188 | function | 3 |  |
| clampPages | 195 | function | 2 | At least 30: fewer would stop people who browse quickly. |
| refreshIfStale | 200 | function | 3 |  |
| **isIpBanned** | 219 | function | 1 | True when the IP is currently banned (manual or unexpired auto-ban). |
| **getSecuritySettings** | 226 | function | 3 |  |
| alertOnWave | 233 | function | 1 |  |
| **addStrike** | 248 | function | 1 | Counts a doubtful request; true when the address has earned a ban. |
| **autoBanIp** | 270 | function | 1 | Ban an IP for attacking; each repeat lasts longer. |
| **listIpBans** | 312 | function | 1 | All bans for the admin center, active first, newest first. |
| **addManualBan** | 333 | function | 1 | Manual ban from the admin center; `minutes = null` means permanent. |
| **removeBan** | 355 | function | 1 |  |
| **saveIpBanSettings** | 365 | function | 1 |  |

### lib/security/login-guard.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| emailKey | 23 | function | 2 |  |
| accountOf | 27 | function | 2 |  |
| isStaffRole | 34 | function | 2 |  |
| countUp | 36 | function | 1 |  |
| **recordLoginFailure** | 49 | function | 1 | Called after a wrong password. |
| usedNetworks | 69 | function | 2 |  |
| deviceSignature | 79 | function | 2 |  |
| **deviceToken** | 84 | function | 1 | Marks a browser that has signed in to this account; opens nothing by itself. |
| **isKnownDevice** | 88 | function | 1 |  |
| **isLoginGuarded** | 96 | function | 1 | True when this sign-in must be refused before the password is looked at. |
| **alertNewPlace** | 116 | function | 1 | Called for a new staff session, before it gets into the log. |

### lib/security/page-limit.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isCountedPage** | 22 | function | 1 |  |
| **overPageLimit** | 27 | function | 1 | Counts one page; true when the address is over its limit. |

### lib/security/search-bot.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| same | 21 | function | 1 |  |
| check | 23 | function | 1 |  |
| **isSearchBot** | 33 | function | 2 |  |

### lib/shop/sanitize.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sanitizeContent** | 22 | function | 0 |  |
| **stripToPlainText** | 38 | function | 5 | Strip user-submitted review/question text down to plain text (3.4.109, #7). |
| **parseStrictRating** | 50 | function | 1 | Strict 1..5 integer rating (3.4.109, #7). |
| **safeTextField** | 56 | function | 2 | Trim + cap a free-text field (3.4.109, #7); empty, blank or non-string input is null. |
| **textStart** | 63 | function | 1 | The beginning of a text for search engines, cut at a word: for a page without a description of its own. |

### proxy.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isProtectedAccountPath | 15 | function | 1 |  |
| hasSessionCookie | 26 | function | 1 | On HTTPS deployments Better Auth prefixes its cookies with "__Secure-", while getSessionCookie() only checks the unprefixed name by default. |
| isLocaleExempt | 42 | function | 1 |  |
| contentSecurityPolicy | 48 | function | 1 |  |
| withSecurityHeaders | 87 | function | 1 |  |
| **proxy** | 96 | function | 0 |  |

### scripts/encrypt-secrets.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| masterSecret | 39 | function | 2 |  |
| encryptionKeyV2 | 48 | function | 1 |  |
| encryptSecretV2 | 57 | function | 1 |  |
| decryptV1 | 65 | function | 1 |  |
| encryptSecret | 76 | function | 1 |  |
| isPlainSecret | 92 | function | 1 |  |
| main | 95 | function | 1 |  |

### scripts/refresh-cloudflare-ips.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| validOctets | 23 | function | 1 |  |
| fetchRanges | 30 | function | 1 |  |
| quote | 50 | function | 1 |  |

## db — База данных

### app/actions/db-migrate.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getDbMigrationStatus** | 15 | function | 1 |  |
| **applyDbMigrations** | 20 | function | 1 |  |

### app/api/cron/db-backup/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 18 | route-handler | 0 | Nightly PostgreSQL backup → local disk (BACKUP_DIR, named volume), 10-day retention, plus an off-site copy when BACKUP_S3_BUCKET is set. |

### lib/db/advisory-lock.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **tryAdvisoryLock** | 21 | function | 7 |  |

### lib/db/config.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readEnvLocal | 8 | function | 2 | Parse a simple KEY=value .env file into a record (best effort). |
| **getConnectionString** | 34 | function | 4 | Resolve the Postgres connection string. |
| **saveDatabaseUrl** | 46 | function | 1 | Persist DATABASE_URL to .env.local (preserving other keys) and update the live process so scripts started later in this process see it too. |
| **resolveSslCa** | 76 | function | 1 | Resolve the CA certificate for verified TLS (sslmode=verify-ca / verify-full). |
| **sslForConnectionString** | 97 | function | 2 | Decide the SSL setting for a connection string. |
| **stripSslParams** | 127 | function | 2 | Remove libpq-style SSL query params (`sslmode`, `channel_binding`) from a connection string. |
| **buildConnectionString** | 138 | function | 1 | Build a Postgres connection string from individual fields (setup wizard). |

### lib/db/errors.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isUniqueViolation** | 6 | function | 7 | True when the error is a Postgres unique-violation (SQLSTATE 23505), unwrapping driver `cause` chains. |

### lib/db/index.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| toInt | 32 | function | 1 | Pool sizing for high concurrency. |
| initClient | 73 | function | 1 |  |
| **dbForClient** | 108 | function | 33 | Drizzle bound to a borrowed pool client — use inside withDbClient(). |
| **withDbClient** | 117 | function | 30 | Run `fn` in a single Postgres transaction on one connection. |

### lib/db/migrate-runner.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| errorMessage | 24 | function | 2 |  |
| **migrationSqlHash** | 28 | function | 2 |  |
| **splitSqlStatements** | 32 | function | 2 |  |
| **getMigrationStatus** | 95 | function | 1 |  |
| **applyMigrations** | 140 | function | 1 |  |

### lib/db/not-installed.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **meansNotInstalled** | 13 | function | 1 | Whether a failed check means a store that was never set up. |

### lib/db/schema.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **designClicks** | 477 | function | 0 | Показы и нажатия блоков витрины по дням. |
| **schemaMigrations** | 969 | function | 0 |  |

### lib/shop/backup-crypto.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **currentBackupKeyId** | 55 | function | 1 | The keyId stamped on backups written with the current key. |
| isCurrentBackupKeyId | 67 | function | 1 | Whether BACKUP_ENCRYPTION_KEY made a backup stamped with `keyId`. |
| decodeBackupKey | 72 | function | 2 |  |
| **resolveBackupKey** | 100 | function | 1 | Resolve the key for a backup stamped with `keyId`: a retained old key in BACKUP_ENCRYPTION_KEY_&lt;keyId> wins; otherwise the current key in B… |
| **currentBackupKey** | 125 | function | 1 | The key + keyId the writer uses. |
| **hasBackupEncryptionKey** | 145 | function | 2 | True when a backup encryption key is configured (3.4.111). |
| **encodeBackupHeader** | 151 | function | 1 | Serialize a header to its on-disk form (magic + 2-byte length + JSON). |
| **decodeBackupHeader** | 161 | function | 1 | Parse (and validate) a header from the start of a buffer. |
| **isEncryptedBackupMagic** | 200 | function | 0 | True when the buffer starts with the encrypted-backup magic. |
| **BackupEncryptStream._transform** | 222 | method | 0 |  |
| **BackupEncryptStream._flush** | 235 | method | 0 |  |
| **BackupDecryptStream._transform** | 267 | method | 0 |  |
| **BackupDecryptStream._flush** | 286 | method | 0 |  |
| collect | 301 | function | 2 |  |
| **encryptBackupBytes** | 308 | function | 0 | Encrypt whole bytes (header + ciphertext + tag). |
| **decryptBackupBytes** | 315 | function | 0 | Decrypt whole bytes produced by encryptBackupBytes (key resolved by keyId from env). |

### lib/shop/db-backup.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **backupFilenameFor** | 90 | function | 1 | Filenames look like 2026-10-01-003015.jsonl.gz.enc (seconds included so two runs started in the same minute never share a filename — defens… |
| parseBackupDate | 96 | function | 2 |  |
| **backupsToDelete** | 107 | function | 2 | Pure: which backup filenames are older than retentionDays relative to `now`. |
| listBackupFilenames | 115 | function | 2 |  |
| **listBackups** | 127 | function | 1 | Local backups, newest first, for the admin cron page. |
| **pruneOldBackups** | 139 | function | 1 |  |
| quoteIdent | 168 | function | 2 |  |
| ByteCounter._transform | 178 | method | 0 |  |
| **runDatabaseBackup** | 196 | function | 2 | Dumps every public table as gzipped NDJSON to the local backup dir, then prunes backups older than the retention window. |
| collectSequences | 352 | function | 1 | Serial columns (nextval defaults) with their current sequence positions. |

### scripts/db-restore-backup.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| latestLocalBackup | 40 | function | 1 | Path of the newest nightly backup on this server, if there is one. |
| revive | 58 | function | 1 |  |
| loadBackup | 69 | function | 1 |  |
| linesOf | 123 | function | 1 | Audit F2 (3.4.96): split a stream into lines incrementally — the previous gunzipSync + split + byTable Map held ~4-6x the decompressed dump… |
| gunzippedLines | 141 | function | 1 |  |
| isCurrentBackupKeyId | 171 | function | 1 | Without an explicit id the app stamps the month of the backup, so the one key it has fits every month: last month's backup must open in thi… |
| decodeBackupKey | 176 | function | 1 |  |
| resolveBackupKey | 196 | function | 1 | Resolve the key for a backup stamped with `keyId`: a retained old key in BACKUP_ENCRYPTION_KEY_&lt;keyId> wins; otherwise the current key in B… |
| BackupDecryptStream._transform | 226 | method | 0 |  |
| BackupDecryptStream._flush | 242 | method | 0 |  |
| splitStream | 260 | function | 1 | Read exactly `n` bytes from the head of a stream, returning the head plus a stream that replays any surplus and then continues the source. |
| concatStream | 277 | function | 1 |  |
| backupLines | 291 | function | 1 | Open the dump as plaintext lines — decrypting first when the file is an encrypted backup. |
| quoteIdent | 346 | function | 1 |  |

### scripts/db-restore.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 20 | function | 1 |  |
| run | 67 | function | 1 |  |
| main | 73 | function | 1 |  |

### scripts/db-setup.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 40 | function | 1 |  |
| run | 82 | function | 1 |  |
| migrationSqlHash | 97 | function | 1 | sha256 of db/migrate.sql, exactly as lib/db/migrate-runner.ts migrationSqlHash() computes it: that function hashes the *bundle* (lib/db/mig… |
| stampMigrationMarker | 102 | function | 1 |  |
| main | 116 | function | 1 |  |
| returnOldBuildFiles | 165 | function | 1 | The container runs this script before the server, so older build files are returned here. |

### scripts/dump-db.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 28 | function | 1 |  |
| cleanConnString | 34 | function | 1 |  |
| q | 40 | function | 1 |  |
| main | 42 | function | 1 |  |

## payments — Платежи

### app/(shop)/checkout/pay/[orderNumber]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 11 | function | 0 |  |
| **PayPage** | 28 | component | 0 |  |

### app/(shop)/checkout/return/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| resolveOrderRef | 14 | function | 2 | WayForPay "returnUrl" (approvedUrl / declinedUrl). |
| redirectTo | 61 | function | 2 |  |
| **POST** | 72 | route-handler | 0 |  |
| **GET** | 77 | route-handler | 0 |  |

### app/actions/checkbox.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| candidate | 19 | function | 1 | Form values with blank secrets filled from the saved settings. |
| **testCheckbox** | 28 | function | 1 |  |
| **checkboxShift** | 35 | function | 1 |  |
| **fiscalizeOrderAction** | 53 | function | 1 | Manual fiscalization from the order card (COD, or retry after an error). |
| **fiscalizeRefundAction** | 62 | function | 1 | Issue a return receipt by hand: after an error, or for a refund made before receipts existed. |

### app/actions/payments.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getGateways** | 45 | function | 1 |  |
| getGateway | 60 | function | 5 |  |
| **updateGateway** | 74 | function | 1 |  |
| **getPayments** | 183 | function | 1 |  |
| **getPaymentEvents** | 217 | function | 0 | SECURITY: no permission check — reachable directly as a server action regardless of whether any current page imports it. |
| logEvent | 226 | function | 4 |  |
| genOrderRef | 242 | function | 1 |  |
| **createPayment** | 246 | function | 1 |  |
| **refreshPaymentStatus** | 363 | function | 1 |  |
| finalizeRefundReserve | 426 | function | 2 | CAS: move a pending refund reserve into confirmed refunded_amount/status. |
| clearRefundReserve | 447 | function | 2 | CAS: release a pending reserve without touching refunded_amount/status. |
| completeRefundOrderSideEffects | 465 | function | 2 | Order-side completion of a confirmed refund (gateway success, or a crashed attempt completed by reconciliation): order paymentStatus, histo… |
| reconcilePendingRefundAtGateway | 513 | function | 2 | Reconciles a pending refund reserve against the gateway (CHECK_STATUS). |
| **refundPayment** | 549 | function | 2 |  |
| **resolvePendingRefund** | 579 | function | 1 | Closes a refund whose answer never came, by what the admin saw in the gateway cabinet. |
| runRefund | 622 | function | 1 |  |
| **markPaymentPaid** | 870 | function | 1 |  |

### app/admin/payments/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PaymentsPage** | 10 | component | 0 |  |

### app/api/cron/expire-pending/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 21 | route-handler | 0 | Cancels storefront orders that stayed in pending_payment after the gateway window (FIX-07). |

### app/api/payments/liqpay/callback/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 17 | route-handler | 0 | Browsers may land here with GET if the callback URL is mistakenly used as a redirect URL. |
| **POST** | 25 | route-handler | 0 | LiqPay server_url callback: form fields data + signature. |

### app/api/payments/monobank/callback/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 18 | route-handler | 0 | Browsers may land here with GET if the webhook URL is mistakenly used as a redirect URL. |
| **POST** | 26 | route-handler | 0 | Monobank Acquiring webhook. |

### app/api/payments/wayforpay/callback/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 19 | route-handler | 0 | Browsers may land here with GET if the merchant cabinet mistakenly uses the Service URL as approvedUrl/declinedUrl. |
| isBrowserNavigation | 27 | function | 1 | WayForPay redirects the shopper's browser to returnUrl with a POST. |
| **POST** | 36 | route-handler | 0 | WayForPay "Service URL": server-to-server payment notifications. |

### components/payments/gateways-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| gatewayFields | 24 | function | 1 |  |
| usePublicOrigin | 50 | hook | 1 | Base URL for gateway callbacks — the domain the admin panel is opened on. |
| CopyUrlRow | 54 | component | 1 |  |
| GatewayUrls | 91 | component | 1 |  |
| GatewayCard | 136 | component | 1 |  |
| **GatewaysTab** | 275 | component | 1 |  |

### components/payments/payment-methods-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| StatusBadge | 20 | component | 2 |  |
| ToggleMethodCard | 31 | component | 1 |  |
| RequisitesCard | 104 | component | 1 |  |
| **PaymentMethodsTab** | 265 | component | 1 |  |

### components/payments/payments-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| statusMeta | 74 | function | 1 |  |
| money | 87 | function | 1 |  |
| tpl | 102 | function | 1 |  |
| **PaymentsManager** | 118 | component | 1 |  |
| StatCard | 649 | component | 1 |  |

### components/payments/pending-refund.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **hasPendingRefund** | 12 | function | 1 | Whether a payment shows the 'refund pending' badge in the admin payments list. |

### components/settings/checkbox-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CheckboxSection** | 17 | component | 1 |  |

### components/shop/pay-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PayForm** | 16 | component | 1 |  |

### components/shop/payment-delivery-badges.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| Badge | 20 | component | 1 |  |
| **PaymentDeliveryBadges** | 29 | component | 1 |  |

### components/ui/checkbox.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Checkbox** | 9 | component | 6 |  |

### lib/checkbox-queue.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isCheckboxOn | 19 | function | 3 |  |
| **runFiscalReceipt** | 25 | function | 2 | Issue the receipt and schedule (or cancel) the next attempt. |
| **queueFiscalReceipt** | 64 | function | 1 | Queue the receipt of a just-paid order and issue it once the response is sent. |
| **queueRefundReceipts** | 92 | function | 5 | Queue a return receipt for whatever part of the order's refunded money has none yet. |
| **runRefundReceipt** | 133 | function | 3 | Issue one return receipt and schedule (or cancel) the next attempt. |
| **retryDueFiscalReceipts** | 164 | function | 1 | Retry due receipts. Called by the expire-pending cron. |

### lib/checkbox.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **checkboxApiBase** | 24 | function | 2 |  |
| **isCheckboxConfigured** | 28 | function | 7 |  |
| kopiyky | 54 | function | 2 |  |
| shareDiscount | 57 | function | 1 | Checkbox rejects a receipt whose discount is bigger than the line it is on. |
| **buildReceiptPayload** | 80 | function | 1 | Build a Checkbox sell-receipt payload. |
| **buildRefundReceiptPayload** | 137 | function | 1 | Turn a sell payload into the return receipt for it. |
| checkboxFetch | 166 | function | 2 |  |
| cashierToken | 207 | function | 2 |  |
| asCashier | 219 | function | 5 |  |
| **getShiftState** | 240 | function | 5 |  |
| ensureShiftOpen | 251 | function | 2 |  |
| **openShift** | 263 | function | 1 |  |
| **closeShift** | 268 | function | 1 |  |
| **testCheckboxConnection** | 273 | function | 1 |  |
| readReceipt | 301 | function | 2 |  |
| sendReceipt | 316 | function | 2 | Send a receipt and wait briefly for the signature. |
| loadOrder | 336 | function | 3 |  |
| sellPayload | 347 | function | 2 |  |
| receiptNote | 374 | function | 2 |  |
| saveSaleDone | 384 | function | 2 |  |
| **fiscalizeOrder** | 398 | function | 2 | Issue (or re-read) the fiscal receipt for an order. |
| **fiscalizeRefund** | 460 | function | 1 | Issue (or re-read) one return receipt from fiscal_refunds. |

### lib/payments/clients.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isGatewayConfigured** | 5 | function | 2 | True when the gateway row is active AND has real credentials (not seed placeholders). |
| **isSupportedGatewayCurrency** | 47 | function | 3 | True only for currencies both gateways support. |
| **wfpStatusFromTransaction** | 81 | function | 2 | Maps a raw WayForPay transactionStatus to our internal status, or null when the answer carries no known status (error payload, empty body,… |
| **monoStatusFromInvoice** | 98 | function | 1 | Same rule as wfpStatusFromTransaction, for Monobank invoice statuses. |
| currencyCode | 106 | function | 3 | ISO letters from a gateway's currency field (Monobank sends the number). |
| positiveAmount | 111 | function | 5 |  |
| **monoRefundedAmount** | 117 | function | 1 | Sum of the refunds Monobank has carried out on an invoice. |
| brokenRefund | 132 | function | 3 | A refund request that broke off midway (timeout, lost connection, unreadable answer): the money may be gone already, so it must not be sent… |
| **reconcilePendingRefund** | 157 | function | 1 | Decides what a retry may do with a pending refund reserve, from the gateway's normalized CHECK_STATUS answer (refundPayment reconciles the… |
| wfpSignature | 181 | function | 5 |  |
| wfpRequest | 190 | function | 3 |  |
| **wayforpayCreateInvoice** | 203 | function | 2 |  |
| **wayforpayCheckStatus** | 282 | function | 4 |  |
| **wayforpayRefund** | 327 | function | 1 |  |
| **wayforpayVerifyCallback** | 385 | function | 1 | Verifies the merchantSignature WayForPay sends to the Service URL and maps the transaction status to our internal status. |
| **wayforpayCallbackResponse** | 417 | function | 1 | Builds the mandatory acknowledgment WayForPay expects in the webhook response. |
| monoRequest | 429 | function | 3 |  |
| **monobankCreateInvoice** | 449 | function | 2 |  |
| **monobankCheckStatus** | 496 | function | 5 |  |
| **monobankRefund** | 536 | function | 1 |  |
| **liqpayStatusFromPayment** | 586 | function | 2 | Same rule as wfpStatusFromTransaction, for LiqPay statuses. |
| liqpaySignature | 595 | function | 2 | base64(sha1(private_key + data + private_key)). |
| liqpayData | 601 | function | 1 |  |
| liqpayRequest | 607 | function | 3 |  |
| **liqpayCreateInvoice** | 631 | function | 2 | Creates a LiqPay invoice (action invoice_send) and returns the hosted payment page URL (href). |
| **liqpayCheckStatus** | 678 | function | 4 |  |
| **liqpayRefund** | 711 | function | 1 |  |
| **liqpayVerifyCallback** | 746 | function | 1 | Verifies the LiqPay callback signature (base64 sha1 of private+data+private) and decodes the payload. |

### lib/payments/expire-pending.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **expirePendingPayments** | 27 | function | 2 | Re-probes gateways for stale `pending_payment` orders, then cancels anything still unpaid (FIX-07). |
| postpone | 155 | function | 1 |  |

### lib/payments/iban-qr.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| byteLength | 7 | function | 1 |  |
| **buildIbanQrPayload** | 15 | function | 1 | NBU QR payment link (the format Ukrainian banking apps scan to prefill a transfer), version 002: the data lines in base64url after the NBU… |
| **ibanQrDataUrl** | 43 | function | 1 |  |

### lib/payments/pagination.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizePaymentPage** | 11 | function | 1 | Shared pagination contract for payment list actions. |
| **totalPages** | 20 | function | 1 | Total pages for a paginated list. |

### lib/payments/public-requisites.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **publicRequisitesFromConfig** | 10 | function | 3 | Safe subset of the requisites payment config — never includes extra keys. |
| **formatRequisitesPreview** | 62 | function | 3 |  |
| **localizeRequisitesBody** | 101 | function | 2 | Re-render a persisted requisites block's labels in the viewer's locale. |
| **parseRequisitesBody** | 120 | function | 1 | The account details an order was placed with, read back from its note. |
| **formatRequisitesNote** | 139 | function | 1 |  |
| **composeCheckoutNote** | 145 | function | 1 | Keep bank details and the shopper's checkout comment in the same column. |
| **noteLooksLikeRequisites** | 153 | function | 3 |  |
| **splitOrderNote** | 165 | function | 5 | Split a persisted order.note into the bank-requisites block (if any) and the remaining customer/admin comment. |
| **requisitesBody** | 179 | function | 3 | Body of the requisites block without the locale prefix — for copy/email. |

### lib/payments/receipt.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **extractGatewayReceiptUrl** | 26 | function | 1 |  |
| findUrlByKeys | 36 | function | 1 | Shallow-then-one-level-deep search: gateways sometimes nest the receipt under a "receipt"/"checkbox" sub-object rather than at the top leve… |
| **generateReceiptQrDataUrl** | 53 | function | 1 | PNG data URL for the receipt QR code — small enough to inline directly into the page/print output with no extra request or file storage. |

### lib/payments/refund.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **refundPlan** | 6 | function | 3 |  |
| **classifyWebhookRefund** | 34 | function | 1 | Cabinet / webhook `Refunded` is not always a full refund (FIX-05). |

### lib/payments/settle.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **settlePayment** | 18 | function | 7 | Applies a verified gateway status update to the payment record and the linked storefront order (matched by orderReference === orders.orderN… |
| recordGatewayRefund | 439 | function | 1 | Ledger side of a refund the gateway reported; also covers invoices without an order. |
| flagPaidAfterCancel | 473 | function | 1 | Records a payment that landed on a cancelled order and alerts the admin. |

### lib/receipts/build-receipt.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **buildOrderReceipt** | 23 | function | 1 |  |

## delivery — Доставка (Нова Пошта)

### app/actions/courier.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| line | 16 | function | 4 |  |
| visitor | 17 | function | 3 |  |
| activeCourier | 18 | function | 2 |  |
| **searchCourierAddress** | 21 | function | 1 | Public: what the shopper types at checkout → addresses. |
| **searchStreets** | 28 | function | 3 | Public: streets of the chosen city from the Nova Poshta directory. |
| **checkCourierZone** | 34 | function | 1 | Public: does our own courier go there? |
| **findCourierStart** | 42 | function | 1 | Where the courier starts, for the distance: the street, or the middle of its town. |
| **checkCourierKey** | 49 | function | 1 | The button "Check" in the admin: the typed key, or a stored one. |

### app/actions/nova-poshta.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isNpSearchRateLimited | 16 | function | 2 | SECURITY: these are public server actions that proxy to the Nova Poshta API with the store's key. |
| getApiKey | 20 | function | 2 |  |
| npRequest | 30 | function | 2 |  |
| **searchCities** | 54 | function | 3 |  |
| **loadNovaPoshtaSender** | 76 | function | 1 |  |
| **searchWarehouses** | 117 | function | 3 |  |

### app/actions/ttn.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| npConfig | 45 | function | 3 |  |
| persistSenderRefs | 54 | function | 1 |  |
| defaultPayer | 72 | function | 2 | The buyer must not pay twice: delivery already in the order, or promised free, is on the shop. |
| **getDefaultTtnPayer** | 81 | function | 1 | Who pays Nova Poshta unless the order card says otherwise (Доставка → Нова Пошта). |
| **createTtnForOrder** | 88 | function | 2 |  |
| **printTtnForOrder** | 531 | function | 1 |  |

### app/admin/delivery/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DeliveryPage** | 7 | component | 0 |  |

### app/api/admin/np-label/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 15 | route-handler | 0 | Proxies Nova Poshta printDocument PDF so the API key never lands in the browser URL / history (the NP print URL embeds apiKey as a path seg… |

### app/api/cron/delivery-sync/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 26 | route-handler | 0 | Hourly Vercel Cron endpoint (see vercel.json) that refreshes Nova Poshta delivery statuses for in-flight orders and emails customers about… |

### app/api/v1/delivery/nova-poshta/cities/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 16 | route-handler | 0 | GET /api/v1/delivery/nova-poshta/cities?q= — city search for the app's checkout. |

### app/api/v1/delivery/nova-poshta/warehouses/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 18 | route-handler | 0 | GET /api/v1/delivery/nova-poshta/warehouses?cityRef=&q= — branch list for a city, for the app's checkout. |

### components/delivery/city-input.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CityInput** | 9 | component | 3 | A settlement typed by hand or taken from the suggestions of Nova Poshta. |

### components/delivery/courier-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CourierCard** | 23 | component | 1 |  |

### components/delivery/courier-zone-field.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **zoneDraft** | 29 | function | 1 |  |
| **zoneOfDraft** | 41 | function | 1 | What to save; null while the zone is not finished. |
| Cities | 51 | component | 1 |  |
| Distance | 109 | component | 1 |  |
| **CourierZoneField** | 168 | component | 1 |  |

### components/delivery/delivery-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| priceFormOf | 25 | function | 2 |  |
| NovaPoshtaCard | 30 | component | 1 |  |
| SimpleCard | 227 | component | 1 | A method with nothing but a switch and a price. |
| **DeliveryManager** | 311 | component | 1 |  |

### components/delivery/delivery-price-fields.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DeliveryPriceFields** | 11 | component | 3 | What the buyer pays for this delivery method; both empty = by the carrier's tariff. |

### components/delivery/google-keys-field.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| empty | 16 | function | 2 |  |
| **keyDrafts** | 18 | function | 1 |  |
| **keysOfDrafts** | 24 | function | 1 | What to save; null when a limit is not a number. |
| **GoogleKeysField** | 31 | component | 1 | Keys of Google in the order they are used, each with its own limit. |

### components/delivery/nova-poshta-search.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NovaPoshtaSearch** | 16 | component | 1 |  |

### components/shop/address-input.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AddressInput** | 11 | component | 4 | Free text with suggestions: addresses of Google or streets of the Nova Poshta directory. |

### lib/delivery/courier-zone.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| remember | 21 | function | 2 |  |
| withKey | 30 | function | 2 | Asks Google with the first key that has something left today and is not refused. |
| **googleSuggestions** | 45 | function | 2 |  |
| locate | 52 | function | 2 |  |
| inCities | 64 | function | 1 |  |
| **courierZone** | 82 | function | 2 | The same answer for the form and for the order itself: the form can be skipped, the order cannot. |

### lib/delivery/door-address.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **formatDoorAddress** | 4 | function | 1 |  |
| **parseDoorAddress** | 8 | function | 2 |  |

### lib/delivery/google-keys.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isDaily | 23 | function | 2 |  |
| isKey | 24 | function | 1 |  |
| open | 28 | function | 3 |  |
| storedKeys | 36 | function | 5 |  |
| **hasGoogleKeys** | 52 | function | 1 |  |
| **googleKeys** | 55 | function | 2 | For the server only. A key that can no longer be read is left out. |
| **keysForForm** | 62 | function | 1 | The list for the browser, without the keys. |
| **mergeGoogleKeys** | 66 | function | 1 | The form's list over the stored one, ready for the database. |
| **googleKeysUsed** | 93 | function | 1 | Requests of the last day by key; empty when the counters live outside the database. |
| **restGoogleKey** | 108 | function | 1 | A refused key waits, so that every letter of a shopper does not ask it again. |
| **wakeGoogleKey** | 111 | function | 1 | The owner has just seen it work. |
| **usableGoogleKeys** | 114 | function | 1 | Keys with something left today, one after another; taking one spends a request of its limit. |

### lib/delivery/google-places.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| toGoogle | 15 | function | 1 |  |
| **courierOptions** | 20 | function | 7 | What the courier's row in delivery_methods says; the key never leaves the server. |
| withoutCountry | 34 | function | 1 | Every address is in Ukraine, so the country only takes room on a parcel. |
| ask | 39 | function | 2 |  |
| **suggestAddresses** | 61 | function | 2 |  |
| **placeDetails** | 91 | function | 1 |  |

### lib/delivery/nova-poshta.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| npRequest | 40 | function | 6 |  |
| demoWarehouses | 70 | function | 1 |  |
| **trackDocuments** | 110 | function | 1 | Запрашивает статусы накладных (ТТН) через TrackingDocument/getStatusDocuments. |
| **saveInternetDocument** | 145 | function | 1 |  |
| **findRecentDocumentsByPhone** | 183 | function | 1 | Lists the sender's waybills created in the last `daysBack` days, filtered to the recipient phone. |
| **parseNpDateTime** | 225 | function | 1 | Parses a Nova Poshta `DateTime` (`dd.mm.yyyy hh:mm:ss`) into epoch ms. |
| **matchRecentDocument** | 253 | function | 1 | Picks the waybill to bind when reconciling a TTN create whose response was lost. |
| **fetchSenderProfile** | 277 | function | 2 |  |
| **searchCities** | 345 | function | 3 |  |
| **searchWarehouses** | 361 | function | 2 |  |
| **resolveRecipientWarehouse** | 412 | function | 1 | Finds the refs for a city and branch stored as text: orders made by phone, from a saved address, or with the branch typed instead of picked. |

### lib/delivery/np-sender.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| str | 11 | function | 6 |  |
| asRows | 17 | function | 2 |  |
| cityRefOf | 34 | function | 2 |  |
| pickAddress | 45 | function | 2 |  |
| pickContact | 53 | function | 1 |  |
| phoneOf | 57 | function | 1 |  |
| **parseSenderProfile** | 65 | function | 1 | Picks the first Sender counterparty + first usable warehouse address + first contact. |
| **cityNameFromAddress** | 101 | function | 1 |  |

### lib/delivery/np-streets.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| bare | 6 | function | 1 | "вул. Хрещатик" → "Хрещатик": the directory is searched by the name alone. |
| isRef | 8 | function | 2 |  |
| ask | 11 | function | 2 | One question to the Nova Poshta directory; public data, answered without a key. |
| pointOf | 26 | function | 2 |  |
| **streetsOf** | 29 | function | 2 | Streets of a settlement. In small towns the directory has no places for them: `point` is null. |
| **placeOfStreet** | 41 | function | 2 | The place of a street, or the middle of its town (`exact: false`) when the directory knows no better. |

### lib/delivery/sync-tracking.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **syncNovaPoshtaTracking** | 32 | function | 1 | Synchronizes Nova Poshta delivery statuses for all in-flight orders with a TTN. |

### lib/delivery/ttn.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **parcelBoxCm** | 31 | function | 1 | Box for the whole order: items stacked on top of each other. |
| **parseCodMode** | 56 | function | 3 |  |
| **digitsPhone** | 63 | function | 6 |  |
| **declaredCost** | 79 | function | 2 | The declared value Nova Poshta actually stores for a waybill: the cost rounded to whole hryvnias, at least 1. |
| **kyivDate** | 84 | function | 2 | dd.mm.yyyy in Kyiv, the day Nova Poshta counts by; the server usually runs in UTC. |
| **buildInternetDocumentPayload** | 96 | function | 1 | Builds InternetDocument.save methodProperties for a warehouse-to-warehouse parcel. |
| **parseWeightKg** | 165 | function | 2 | Sum product weights × qty; fall back to default when none of the lines have weight. |
| **parcelWeightKg** | 170 | function | 1 |  |
| **cleanTtn** | 196 | function | 2 | Carriers show the number in groups ("20 4500 1234 5678"); their API wants the digits alone. |
| **parseTtnFromSaveResponse** | 201 | function | 0 |  |
| **novaPoshtaPrintUrl** | 210 | function | 0 |  |
| **novaPoshtaPrintUrlMany** | 217 | function | 2 | One PDF with labels for several waybills (bulk print). |
| **novaPoshtaTrackingUrl** | 223 | function | 1 |  |
| **carrierTrackingUrl** | 228 | function | 4 | Public tracking page of the carrier; null for a courier or a pickup. |
| **isNovaPoshtaOrder** | 241 | function | 3 | Waybills made and printed from the shop: branches only. |

### lib/delivery/zone.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| coordinate | 13 | function | 1 |  |
| toPoint | 14 | function | 1 |  |
| **parseZone** | 20 | function | 3 | '' = the courier goes everywhere; undefined = broken text, never treated as "everywhere". |
| **plainCity** | 43 | function | 3 | "м. Бровари, Броварський р-н, Київська обл." → "бровари". |
| **hasRegion** | 46 | function | 2 | A name from the directory says its region, one typed by hand may not. |
| **sameCity** | 47 | function | 2 |  |
| short | 53 | function | 1 | Five digits are a metre. |
| **zoneText** | 54 | function | 2 |  |
| **distanceKm** | 60 | function | 1 |  |
| **inZone** | 68 | function | 1 |  |
| **zoneBounds** | 80 | function | 1 | The rectangle around the zone: Google looks for an address there first. |

## prom — Prom.ua: импорт и синхронизация

### app/actions/prom-import.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **startPromImport** | 93 | function | 1 | Starts a new Prom.ua shop import: discovers every product link, then returns a task id to poll. |
| ensureCategoryLevel | 161 | function | 1 | Finds or creates ONE category level under `parentId`, serialized against concurrent import workers by a blocking advisory lock on the sibli… |
| ensureCategoryPath | 212 | function | 1 | Finds or creates the category chain for a product's uk/ru breadcrumbs, returns the leaf id. |
| guessColorHex | 269 | function | 1 | Best-effort hex for a free-text Prom.ua color name; undefined if unrecognized. |
| isJunkChoice | 286 | function | 3 |  |
| splitAttrValues | 290 | function | 2 |  |
| sizesFromOptions | 298 | function | 2 | Size values for listing cards (`product.sizes` → «Обрати розмір»). |
| variantsFromSizeAttribute | 305 | function | 1 |  |
| buildVariants | 330 | function | 1 | Turns a product's size/color siblings (from ProductVariationQuery, each a separate Prom.ua product id with its own stock) into this store's… |
| sizeHintFromListing | 411 | function | 1 |  |
| stripSizeSuffix | 415 | function | 1 |  |
| saveVariants | 430 | function | 1 | Writes the variants of an imported product. |
| mergeSizeIntoProduct | 503 | function | 1 | Adds one size (from a standalone Prom listing) onto an already-imported canonical product, then retires the duplicate row if this listing w… |
| findSizeFamily | 576 | function | 1 | The product that already holds the sizes of this listing. |
| **continuePromImport** | 602 | function | 1 | Processes the next small batch of a Prom.ua import job. |
| runImportBatch | 629 | function | 1 |  |
| **getUnfinishedPromImports** | 1117 | function | 1 | Prom.ua import jobs left mid-way (e.g. |

### app/actions/prom.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **triggerPromSync** | 13 | function | 1 | Manual "Sync now" from Настройки → Prom. |

### app/api/cron/prom-sync/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 22 | route-handler | 0 | Hourly cron endpoint (see vercel.json) that pulls prices, stock and characteristics from the Prom.ua seller API into the engine catalog. |

### components/settings/prom-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PromSection** | 34 | component | 1 |  |

### lib/prom-import/category-lock.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **categoryLockKey** | 12 | function | 2 | Lock key for one sibling slot: the parent id plus the category name. |

### lib/prom-import/download-images.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sourceFileBase** | 15 | function | 1 | File name (without extension) made from the source address: importing the same photo again gives the same file, not a copy. |
| **processImportedImage** | 38 | function | 1 | Marketplace photos often carry wide white margins (a narrow sofa centred on a tall white canvas), so in a square card/gallery the product l… |
| fingerprint | 88 | function | 1 |  |
| samePicture | 99 | function | 1 | Same picture up to re-compression (stored photos are WebP of the original). |
| currentPhotos | 110 | function | 1 | Photos the product already has. |
| **downloadImageLocally** | 136 | function | 1 | Download a remote image, convert to WebP, and store it in the configured photo storage (local disk / Vercel Blob / S3 bucket — lib/storage.… |
| **downloadImagesLocally** | 228 | function | 2 | Download multiple images, preserving order. |

### lib/prom-import/hygiene.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| capitalize | 35 | function | 1 |  |
| **cleanUkrainianDescription** | 39 | function | 1 |  |
| stripTags | 57 | function | 1 |  |
| normalizeMah | 65 | function | 1 |  |
| **findCapacityMismatch** | 81 | function | 1 | Returns a mismatch when the title names a capacity (mAh) that never appears in the description body. |

### lib/prom-import/scraper.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readCappedText** | 53 | function | 3 | Reads a fetch Response body as text with a hard byte cap. |
| **sanitizePromUrl** | 94 | function | 2 | Rebuild a Prom.ua URL from host *literals* (never interpolate the parsed hostname). |
| **isAllowedPromUrl** | 122 | function | 1 |  |
| fetchHtml | 168 | function | 2 | Fetch a Prom.ua URL as a signed-out browser, validating every redirect. |
| extractApolloState | 212 | function | 2 | Extracts the `window.ApolloCacheState = {...}` object embedded in a Prom.ua page. |
| fastCache | 244 | function | 3 |  |
| **fetchListingPage** | 249 | function | 1 | Reads one page of a shop's catalog listing (CompanyListingQuery). |
| **withPage** | 277 | function | 1 | Builds the next page URL for a shop catalog page (Prom.ua uses `?page=N`, 1-based). |
| getProductCard | 283 | function | 1 |  |
| getVariationItems | 295 | function | 1 | Reads the size/color siblings from `window.ApolloCacheState`'s ProductVariationQuery, embedded on every product page that has a choice (e.g. |
| parseProductCard | 318 | function | 1 |  |
| **toSafePrice** | 354 | function | 4 | Safe price from an untrusted Prom.ua payload: finite, >= 0 and inside numeric(10,2) (&lt; 100M). |
| **honestOldPrice** | 364 | function | 3 | Prom.ua listing "discounts" are often a doubled strike-through (exactly 2×). |
| cutPromCta | 373 | function | 1 | Drop Prom.ua marketplace leftovers from &lt;title> / meta description. |
| splitTitleParts | 382 | function | 1 |  |
| **stripPromMarketplaceCopy** | 400 | function | 2 |  |
| **metaDescription** | 422 | function | 2 | The text ends at the quote it began with: an apostrophe inside ("м'яч") belongs to it. |
| extractHeadMeta | 428 | function | 1 | Pulls the rendered `&lt;title>` and `&lt;meta name="description">` out of a fetched product page. |
| **productPath** | 437 | function | 1 | Product path as used on listing pages, e.g. |
| **fetchProduct** | 449 | function | 0 |  |
| **fetchProductDetailed** | 457 | function | 2 | Same as fetchProduct but returns the failure reason for logging. |
| **slugify** | 518 | function | 2 | Ukrainian-aware slugify, matching scripts/prom-import-v2.mjs so re-imports stay consistent. |

### lib/prom-import/size-families.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **extractSizeFromName** | 14 | function | 2 |  |
| **extractSizeFromUrlText** | 42 | function | 1 |  |
| **familyKeyFromParts** | 55 | function | 1 |  |

### lib/prom/client.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| asNumber | 47 | function | 2 |  |
| asString | 58 | function | 1 |  |
| pick | 67 | function | 2 |  |
| **normalizePromProduct** | 76 | function | 2 | Normalize one raw product object from the Prom API into PromProduct. |
| **promInStock** | 117 | function | 1 | Decide in-stock from Prom's quantity/presence markers. |
| apiGet | 127 | function | 2 |  |
| extractList | 150 | function | 1 |  |
| **fetchAllPromProducts** | 163 | function | 1 | Fetch every product from the Prom catalog (paginated). |
| **fetchPromProductDetails** | 218 | function | 1 | Fetch a single product with full details (used to pull characteristics when the list endpoint doesn't include them). |

### lib/prom/scheduler.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isPromSyncDue** | 36 | function | 1 | Pure decision: is a sync due right now? |
| readSchedule | 51 | function | 1 | Read the raw prom JSONB straight from the DB, bypassing the 1h settings cache — the scheduler must see toggles the moment they are saved. |
| **runSync** | 72 | function | 1 | The storefront cache can be cleared only inside a request, so the sync goes through its cron endpoint; run from this timer, new prices and… |
| tick | 90 | function | 1 |  |
| **startPromScheduler** | 113 | function | 1 | Start the minute-tick. Idempotent; never throws. |

### lib/prom/sync.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| normName | 63 | function | 1 |  |
| normSku | 68 | function | 1 | Normalize a SKU for matching (Prom and the engine may differ in case). |
| applyCharacteristics | 80 | function | 1 | Fill missing characteristic names / replace empty values from Prom data. |
| saveStock | 112 | function | 1 | Writes the stock together with its line in the product's stock history. |
| mapWithConcurrency | 130 | function | 1 | Run `fn` over items with at most `limit` concurrent executions. |
| newSyncResult | 165 | function | 1 |  |
| **syncPromProducts** | 179 | function | 3 |  |
| runSyncPromProducts | 214 | function | 1 |  |

### lib/shop/prom-image.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isPromHost | 4 | function | 1 |  |
| resizePromUrl | 9 | function | 2 |  |
| **listingPromImageUrl** | 23 | function | 2 | Listing / card thumbnail — 400px is enough for a 2-col phone grid. |
| **upgradePromImageUrl** | 29 | function | 4 | Product gallery / OG / Merchant — large enough, not the 4MP original. |
| **upgradePromImageList** | 34 | function | 0 |  |
| **listingPromImageList** | 38 | function | 0 |  |

### scripts/prom-import-v2.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| stripEdgeDashes | 12 | function | 1 |  |
| slugify | 20 | function | 1 |  |

### scripts/prom-scrape-v2.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| extractApolloState | 21 | function | 1 |  |
| getProduct | 52 | function | 1 |  |
| fetchHtml | 58 | function | 1 |  |
| parseProduct | 70 | function | 1 |  |

### scripts/prom-scrape-v3.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| fetchHtml | 34 | function | 1 |  |
| cleanHtml | 47 | function | 1 | The RSC payload escapes quotes/angle brackets; normalize before regex parsing. |
| extractLd | 55 | function | 1 |  |
| extractPayload | 71 | function | 1 |  |
| extractDescription | 86 | function | 1 |  |
| textLength | 97 | function | 1 | Visible-text length without regex tag-stripping: single pass, skipping everything between &lt; and >. |
| extractBreadcrumbs | 108 | function | 1 |  |
| parsePage | 118 | function | 1 |  |

## rozetka — Rozetka: импорт товаров продавца

### app/actions/rozetka-import.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **startRozetkaImport** | 71 | function | 1 | Starts a Rozetka seller import: discovers product links, returns a task id to poll. |
| ensureCategoryLevel | 157 | function | 1 | Finds or creates one category level, serialized like the Prom importer. |
| ensureCategoryPath | 202 | function | 1 |  |
| **continueRozetkaImport** | 215 | function | 1 | Processes the next small batch. |
| runImportBatch | 239 | function | 1 |  |
| **getUnfinishedRozetkaImports** | 489 | function | 1 | Rozetka import jobs left mid-way so the UI can offer a "Продолжить" button. |

### lib/rozetka-import/scraper.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sanitizeRozetkaUrl** | 42 | function | 6 | Rebuild a Rozetka URL from host literals (never interpolate the parsed hostname) — same SSRF pattern as sanitizePromUrl. |
| **isAllowedRozetkaUrl** | 72 | function | 0 |  |
| **isRozetkaSellerGoodsUrl** | 77 | function | 1 | Seller goods URL: /ua/seller/&lt;slug>/goods/ or /seller/&lt;slug>/goods/. |
| **rozetkaSku** | 110 | function | 1 | SKU the importer stores: stable dedup key across re-imports. |
| fetchHtml | 114 | function | 2 |  |
| **parseListingHtml** | 151 | function | 1 | Product links on a listing page. |
| **listingPageUrls** | 165 | function | 1 | Next listing page URLs to try, most likely first. |
| **fetchListingPage** | 174 | function | 1 |  |
| stripTags | 184 | function | 5 |  |
| paragraphsToHtml | 198 | function | 2 |  |
| **extractJsonLd** | 210 | function | 2 | All JSON-LD blocks of the page, flattened (arrays and @graph included). |
| asRecord | 233 | function | 6 |  |
| jsonLdProduct | 237 | function | 1 |  |
| jsonLdBreadcrumbs | 246 | function | 1 |  |
| **parsePriceText** | 258 | function | 1 |  |
| **availabilityFromText** | 263 | function | 1 |  |
| **parseGalleryImages** | 274 | function | 1 | Gallery images on Rozetka's content CDN, largest known size, deduped. |
| **parseCharacteristics** | 287 | function | 2 | Characteristics from dt/dd pairs or name/value list items. |
| htmlPrice | 305 | function | 1 |  |
| **parseProductHtml** | 317 | function | 1 | Parse one product page (either language) into the shared shape. |
| apiUrl | 394 | function | 3 |  |
| fetchJson | 399 | function | 3 |  |
| dataRecord | 424 | function | 3 |  |
| **parseSearchApiResponse** | 430 | function | 1 | Goods ids + pagination from one search API response. |
| **availabilityFromApi** | 445 | function | 1 |  |
| **parseProductApiMain** | 466 | function | 1 | product-api get-main payload (one language). |
| **parseProductApiDescription** | 496 | function | 1 | product-api get-goods-description payload -> description HTML. |
| **parseProductApiCharacteristics** | 502 | function | 1 | product-api get-characteristic payload -> name/value pairs. |
| fetchProductApiMain | 523 | function | 2 |  |
| **resolveRozetkaSellerId** | 531 | function | 1 | Numeric seller_id for one known product id (slug alone does not resolve). |
| **sellerIdFromUrl** | 536 | function | 1 | Explicit ?seller_id=&lt;id> on the seller URL, when the admin added it. |
| **fetchSellerProductIdsViaApi** | 557 | function | 1 | All product ids of a seller via the search API (ids only; details come from product-api). |
| fetchRozetkaProductViaApi | 588 | function | 1 | One product via product-api in both locales; null when API fails. |
| **fetchRozetkaProductDetailed** | 646 | function | 1 | Fetches one product (uk + ru): JSON API first, storefront HTML as fallback. |

## analytics — Аналитика и реклама

### app/actions/analytics.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| adminLocale | 41 | function | 4 |  |
| productNameExpr | 46 | function | 2 |  |
| categoryNameExpr | 52 | function | 1 |  |
| assertDashboardOrStatistics | 62 | function | 1 | getStatsSummary() backs both /admin (dashboard) and /admin/statistics, which are gated by different permissions — a 'manager' role has 'das… |
| **getBestsellers** | 89 | function | 1 | Real bestsellers computed from paid/completed order items, enriched with the product record so we can show image, price and the "top sale"… |
| **toggleProductPopular** | 129 | function | 1 |  |
| trend | 191 | function | 1 |  |
| kyivWindowStart | 212 | function | 16 | SQL fragment: start of the statistics window — midnight Europe/Kyiv (days - 1) days ago, as an absolute timestamp. |
| **getStatsSummary** | 221 | function | 3 |  |
| **getTopReferrers** | 377 | function | 1 | Where visitors come from: normalized referrer hosts ("direct" if none). |
| **getTimeseries** | 401 | function | 1 |  |
| **getTopPaths** | 464 | function | 1 |  |
| **getVisitorSplit** | 522 | function | 1 | Humans vs bots, counted from pageview events. |
| **getTopBots** | 547 | function | 1 | Top bots by hits, classified with the same patterns as the tracker (lib/analytics/visitor.ts) so the dashboard and the data agree. |
| **getGeoStats** | 582 | function | 1 | Geography of HUMAN pageview traffic (bots skew geo, so they are excluded). |
| **trackEvent** | 642 | function | 1 | Public tracker (called from storefront or other apps via API). |
| **getRevenueTimeseries** | 713 | function | 1 | Daily revenue/profit/orders from real orders (not analytics events). |
| **getOrderStatusBreakdown** | 758 | function | 1 |  |
| **getDeliveryBreakdown** | 774 | function | 1 |  |
| **getPaymentBreakdown** | 790 | function | 1 |  |
| **getTopProductsPeriod** | 816 | function | 2 | Top products by revenue for the selected period. |
| **getCategorySales** | 856 | function | 1 | Revenue per category over the period (products may sit in multiple categories — we attribute the sale to each linked category once). |
| **getCustomerInsights** | 892 | function | 1 |  |
| **getWeekdayActivity** | 962 | function | 1 | Orders per day of week (1 = Monday ... |
| **getAbandonedCartStats** | 984 | function | 1 |  |
| **resetAnalyticsTraffic** | 1015 | function | 1 | Clears collected storefront traffic statistics: every analytics_events row, the geo cache, and the denormalized per-product view counters. |
| **getProductAnalytics** | 1062 | function | 1 | Aggregated funnel for a single product over the given period (days). |
| **getProductViewCounts** | 1110 | function | 0 | Views per product over the period — used for the admin products table column. |
| validDateStr | 1135 | function | 1 |  |
| parseDateRange | 1149 | function | 3 | Normalizes the from/to date filter (YYYY-MM-DD, Europe/Kyiv calendar days). |
| **getCampaignReport** | 1185 | function | 1 | Campaign -> orders -> ROAS report. |
| **saveCampaignSpend** | 1232 | function | 1 | Saves the ad spend entered for the shown period. |
| **getCheckoutFunnel** | 1271 | function | 1 | Measurable checkout funnel: cart sessions -> checkout page sessions -> placed orders -> paid orders -> fulfilled orders. |

### app/admin/analytics/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AnalyticsPage** | 6 | component | 0 | Merged into Статистика → Кампанії та ROAS tab. |

### app/admin/bestsellers/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BestsellersPage** | 6 | component | 0 | Merged into Статистика → Топ продажів tab. |

### app/admin/statistics/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StatisticsPage** | 41 | component | 0 | One statistics section with three tabs — sales, campaigns/ROAS and top products used to be three separate sidebar screens (Статистика, Камп… |
| SalesTab | 79 | component | 1 |  |
| CampaignsTab | 151 | component | 1 |  |
| BestsellersTab | 158 | component | 1 |  |

### app/api/cron/analytics-retention/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 60 | route-handler | 0 | Drops storefront analytics_events older than 90 days so `/api/track` cannot grow the table without bound (FIX-32). |

### app/api/cron/anomaly-alert/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 25 | route-handler | 0 | Vercel Cron endpoint (see vercel.json) that watches for shop anomalies and pings the admin Telegram chat: - zero orders in the last N hours… |

### app/api/track/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **POST** | 10 | route-handler | 0 |  |

### components/analytics/analytics-dashboard.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| numberLocale | 20 | function | 2 |  |
| money | 24 | function | 1 |  |
| formatCount | 28 | function | 1 |  |
| formatRoas | 32 | function | 1 |  |
| stepLabel | 39 | function | 1 |  |
| untrackedLabel | 54 | function | 1 |  |
| **AnalyticsDashboard** | 71 | component | 1 | New dates start with a fresh form: the spend shown for the old period stayed in the fields, and "Save" booked it on the new one. |
| PeriodDashboard | 75 | component | 1 |  |

### components/products/product-analytics-panel.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatUah | 6 | function | 1 |  |
| **ProductAnalyticsPanel** | 12 | component | 1 | Server component: funnel metrics for one product over the last 30 days. |

### components/shop/analytics-tracker.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AnalyticsTracker** | 13 | component | 1 | Tracks a pageview on every storefront route change. |
| **ProductViewTracker** | 30 | component | 1 | Tracks a product detail view. |

### components/shop/cookie-consent-modal.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| subscribeNoop | 8 | function | 1 |  |
| **CookieConsentModal** | 23 | component | 1 | Lightweight Google Consent Mode v2 prompt, as a modal dialog instead of a bottom bar. |

### components/shop/google-ads.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isValidAdsId | 16 | function | 2 |  |
| isValidGaId | 17 | function | 8 |  |
| itemId | 21 | function | 7 |  |
| **GoogleTag** | 40 | component | 1 | Loads the gtag.js snippet once and configures Google Ads conversion tracking and/or GA4 (Google Analytics), whichever are enabled in Настро… |
| pageTypeFor | 88 | function | 1 | Best-effort mapping from a storefront path to the dynamic-remarketing page type Google Ads expects. |
| **pageViewParams** | 98 | function | 1 | One page_view carries both the path and the remarketing type: two events counted every page twice. |
| **GoogleAnalyticsPageview** | 106 | component | 1 | GA4's own `config` call only reports a page_view for the very first load; client-side route changes (this is a SPA) need a manual page_view… |
| fireGtagEvent | 126 | function | 5 |  |
| ecommParams | 135 | function | 7 | Dynamic remarketing parameters, sent as extra fields alongside the normal GA4/Ads event params. |
| **trackViewItem** | 144 | function | 1 | GA4 recommended e-commerce event: fired once per product page view. |
| **trackAddToCart** | 157 | function | 1 | GA4 recommended e-commerce event: fired whenever an item is added to cart. |
| **trackBeginCheckout** | 178 | function | 1 | GA4 recommended e-commerce event: fired once when the checkout page is first opened with a non-empty cart/buy-now item. |
| ga4Items | 194 | function | 3 | Shared GA4 item mapping used by the e-commerce events below. |
| **trackAddShippingInfo** | 208 | function | 1 | GA4 recommended e-commerce event: fired once per checkout-page visit when the shipping step is complete (delivery method chosen + branch/ci… |
| **trackAddPaymentInfo** | 236 | function | 1 | GA4 recommended e-commerce event: fired once per checkout-page visit when the visitor explicitly picks a payment method. |
| normalizeEmail | 263 | function | 1 | Normalizes email/phone the way Google Ads Enhanced Conversions requires before hashing: lowercase + trim for email, digits-only E.164-ish f… |
| normalizePhone | 266 | function | 1 |  |
| **GoogleAdsPurchase** | 284 | component | 3 | Fires the Google Ads purchase conversion and, if configured, the GA4 `purchase` event on the order confirmation page. |

### components/statistics/bestsellers-list.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BestsellersList** | 12 | component | 1 |  |

### components/statistics/stats-dashboard.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| dayOptions | 58 | function | 1 |  |
| statusLabels | 67 | function | 1 |  |
| methodLabels | 88 | function | 1 |  |
| weekdayLabels | 104 | function | 1 |  |
| numberLocale | 116 | function | 4 |  |
| formatDate | 120 | function | 1 |  |
| money | 129 | function | 1 |  |
| shortCount | 134 | function | 1 | For the axis of a chart: "800 тис." fits where 800000 was cut. |
| formatCount | 138 | function | 1 |  |
| botShareLabel | 142 | function | 1 |  |
| countryFlag | 146 | function | 1 |  |
| TrendBadge | 151 | component | 1 |  |
| **StatsDashboard** | 173 | component | 1 |  |

### lib/ads/offline-conversions.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| env | 67 | function | 1 |  |
| **getAdsCredentials** | 73 | function | 2 | Null when the integration is not configured — callers treat it as no-op. |
| **isOfflineConversionsConfigured** | 93 | function | 0 |  |
| **sha256Hex** | 97 | function | 1 |  |
| **normalizeEmailForHash** | 105 | function | 1 | Normalization mirrors the client-side gtag user_data normalization in components/shop/google-ads.tsx so hashes match Google's expectations:… |
| **normalizePhoneForHash** | 109 | function | 1 |  |
| **formatConversionDateTime** | 119 | function | 1 | "YYYY-MM-DD HH:MM:SS±HH:MM" in the shop timezone — the format the conversionDateTime field requires. |
| **buildClickConversion** | 159 | function | 1 | Pure payload builder — unit-testable without credentials or network. |
| fetchAccessToken | 185 | function | 1 |  |
| **uploadOfflineConversion** | 213 | function | 1 | Uploads one paid order as an offline conversion. |

### lib/analytics/anomaly.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| numEnv | 44 | function | 1 |  |
| **readAnomalyConfig** | 49 | function | 3 |  |
| **kyivHour** | 60 | function | 2 | Current hour (0-23) in the shop timezone. |
| **isDaytime** | 71 | function | 3 |  |
| **zeroOrderLookbackHours** | 81 | function | 1 | How far back "no orders" has to look so that it covers `zeroOrderHours` of daytime. |
| **usualOrders** | 94 | function | 1 | Orders a shop with this history normally gets in `zeroOrderHours` of daytime. |
| **evaluateAnomalies** | 116 | function | 1 |  |
| **runAnomalyCheck** | 159 | function | 1 | Runs both anomaly checks against the DB and pings the admin Telegram chat when something fires. |
| escapeHtml | 221 | function | 1 |  |

### lib/analytics/financial.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **moneyReceivedWhere** | 33 | function | 4 | The same for an aliased orders table. |
| **financialOrdersWhere** | 37 | function | 17 |  |
| **financialPaymentsJoin** | 42 | function | 9 | The LEFT JOIN that makes netOrderTotal() available. |
| **netOrderTotal** | 52 | function | 9 | Net order amount: total minus whatever was already refunded (0 when the order has no payment row, e.g. |
| **itemRefund** | 61 | function | 2 | Part of the order's refund that falls on one line, by its price. |
| **netItemTotal** | 70 | function | 6 | Line amount after the order's discount (promo code, automatic promotion), spread over the lines by their price. |

### lib/analytics/funnel.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ratePercent** | 78 | function | 2 | Percentage of `numerator` in `denominator`. |
| **perVisitor** | 85 | function | 1 | Average number of events per unique visitor (a ratio, not a percentage). |
| **buildFunnel** | 90 | function | 1 |  |
| **buildCheckoutFunnel** | 163 | function | 1 |  |

### lib/analytics/ga4.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **buildGa4PurchasePayload** | 38 | function | 1 |  |
| **readGa4Creds** | 62 | function | 1 |  |
| **browserCounts** | 70 | function | 1 | True when the storefront tag reports purchases to this property itself. |
| **reportGa4Purchase** | 81 | function | 2 | Sends a server-side GA4 `purchase` for a paid order (matched by orderNumber). |

### lib/analytics/roas.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **spendKey** | 29 | function | 3 |  |
| **calcRoas** | 38 | function | 1 | ROAS = revenue / spend. Returns null when spend is unknown or zero — reporting "infinite" ROAS for a campaign with unentered spend would be… |
| dayMs | 47 | function | 2 |  |
| addDays | 48 | function | 1 |  |
| daysBetween | 49 | function | 1 |  |
| round2 | 50 | function | 3 |  |
| spendInside | 53 | function | 2 | The part of a spend entry that falls on the days from..to, spread evenly over its own days. |
| **mergeSpendIntoReport** | 67 | function | 1 | Joins manual spend onto the DB rows. |
| **validateSpendChanges** | 94 | function | 1 | Sanitizes the spend form payload. |
| **applySpendChanges** | 119 | function | 1 | Replaces the spend of the changed campaigns inside the period; what lies outside it stays. |

### lib/analytics/track-validation.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isValidTrackPath** | 11 | function | 2 | A shop pathname: must start with '/' (never an absolute URL, and never protocol-relative '//host'). |
| **normalizeTrackReferrer** | 27 | function | 1 | The client-supplied referrer is untrusted: keep it only when it parses as an http(s) URL, otherwise drop it (null). |

### lib/analytics/visitor.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **detectBot** | 63 | function | 3 |  |
| **botName** | 71 | function | 1 |  |
| **hashIp** | 75 | function | 3 |  |
| geoBudgetAvailable | 86 | function | 1 |  |
| lookupIpWhoIs | 99 | function | 1 | Audit P2 (3.4.108): the old geo lookup went over plain HTTP, so visitor IPs leaked in cleartext to the network. |
| **resolveVisitorGeo** | 136 | function | 1 | Resolve geo for a visitor IP. |

### lib/shop/consent.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readConsentCookie** | 14 | function | 2 |  |
| **writeConsentCookie** | 21 | function | 1 |  |
| **updateGtagConsent** | 27 | function | 1 |  |

### lib/shop/track.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getAnalyticsSessionId** | 12 | function | 1 |  |
| getExternalReferrer | 36 | function | 1 | External referrer for traffic-source reports; internal navigation is ignored so each visit's source is counted only once. |
| **sendAnalyticsEvent** | 47 | function | 3 |  |

### lib/shop/utm.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **captureUtmFromLocation** | 31 | function | 1 | Reads utm_* from the current URL. |

## feeds — Фиды и SEO

### app/api/app-icon/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 11 | route-handler | 0 | Icon of the installed shop, made from its own favicon or logo. |

### app/feed/google-merchant.xml/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 15 | route-handler | 0 | Google Merchant Center product feed (RSS 2.0 + the `g:` product namespace). |

### app/feed/meta.xml/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 8 | route-handler | 0 | Facebook / Instagram catalog feed (Meta Commerce Manager accepts the Google RSS + g: namespace format). |

### app/feed/tiktok.xml/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 7 | route-handler | 0 | TikTok catalog feed (XML). |

### app/manifest.webmanifest/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 11 | route-handler | 0 | "Install as an app": name, colours and icon of this shop. |

### app/robots.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **robots** | 11 | function | 0 | Uses the domain configured in store settings; honors the global indexing switch (pre-launch stores can stay fully hidden from crawlers). |

### app/sitemap.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sitemap** | 18 | function | 0 |  |

### lib/seo.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getSiteUrl** | 16 | function | 3 | Resolves the canonical public origin of the store from environment only. |
| **getCanonicalSiteUrl** | 31 | function | 17 | Canonical origin with the domain configured in store settings (setup wizard or Настройки → SEO) taking priority over environment variables. |
| **normalizeOrigin** | 45 | function | 2 | Normalizes user input like "mystore.com/" into "https://mystore.com". |
| **toAbsolute** | 62 | function | 8 | Joins a base origin with a path. |
| **absoluteUrl** | 69 | function | 0 | Build an absolute URL from a path against the site origin (env-based). |
| **canonicalUrl** | 79 | function | 3 | Async variant of absoluteUrl that honors the domain configured in store settings (Настройки → SEO) over env vars — use this (not `absoluteU… |
| **resolveOgImageUrl** | 95 | function | 3 | Resolves the absolute URL of an Open Graph image with a fallback chain: the page's own image (category photo, article cover, product photo)… |
| **buildBreadcrumbLd** | 118 | function | 4 | Builds a BreadcrumbList JSON-LD object from ordered crumb name/path pairs. |
| **buildFaqPageLd** | 142 | function | 1 | Builds a FAQPage JSON-LD object from the product's answered questions (the "Питання" module, `product_questions` table). |
| **extractBrand** | 165 | function | 4 | Extracts a brand/manufacturer name from a product's characteristic list. |
| **merchantReturnPolicy** | 180 | function | 1 | A merchant return policy that reflects Ukrainian consumer law (14-day return window). |
| **shippingDetails** | 198 | function | 1 | Basic shipping details (Nova Poshta / Ukrposhta, delivery across Ukraine). |
| **getPublicSiteUrl** | 214 | function | 15 | Canonical origin for links that leave the shop (emails, payment gateways), or '' when no real domain is configured — a localhost link is us… |

### lib/shop/app-icon-url.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **appIconUrl** | 5 | function | 2 | Address of the picture the phone puts on its home screen. |

### lib/shop/app-icon.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **squareIcon** | 10 | function | 1 |  |
| **appIcon** | 23 | function | 1 | The favicon of the shop, else its square logo. |

### lib/shop/backfill-feed-titles.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| run | 28 | function | 1 |  |
| **ensureFeedTitlesBackfill** | 58 | function | 1 |  |

### lib/shop/catalog-feed.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **buildTiktokItemXml** | 26 | function | 1 | TikTok catalog XML item. TikTok Shop / Ads catalog accepts an XML feed with sku_id/title/description/availability/condition/price/link/ ima… |
| cachedFeed | 61 | function | 1 |  |
| **catalogFeedResponse** | 82 | function | 3 | Shared catalog feed handler: - google: /feed/google-merchant.xml (Merchant Center) - meta: /feed/meta.xml (Facebook/Instagram catalog — Met… |

### lib/shop/feed-title.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **trimFeedTitle** | 18 | function | 3 | Trims a product name to at most `max` chars, cutting at the last space so words stay whole. |

### lib/shop/google-merchant-feed.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| toAbsolute | 8 | function | 1 |  |
| **escapeXml** | 54 | function | 3 |  |
| **htmlToPlainText** | 73 | function | 3 | Feed descriptions must be plain text — admin copy is rich HTML. |
| **priceTag** | 81 | function | 3 |  |
| **formatShippingPrice** | 90 | function | 2 | Google requires `g:shipping > g:price` as `80.00 UAH`. |
| **formatShippingWeightKg** | 102 | function | 1 |  |
| **normalizeGtin** | 108 | function | 3 | GTIN/EAN/UPC: 8, 12, 13 or 14 digits after stripping punctuation. |
| **variantColorSize** | 118 | function | 1 |  |
| variantLive | 151 | function | 1 |  |
| **expandFeedOffers** | 156 | function | 1 | One Merchant row per purchasable offer (parent, or each in-stock variant). |
| **buildItemXml** | 219 | function | 1 |  |
| **buildMerchantRss** | 294 | function | 1 |  |

## promotions — Акции и промокоды

### app/(shop)/account/(protected)/promocodes/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 6 | function | 0 |  |
| **PromocodesPage** | 12 | component | 0 |  |

### app/(shop)/promotions/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 16 | function | 0 |  |
| **PromotionsPage** | 60 | component | 0 |  |

### app/actions/customer-promos.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getMyPromocodes** | 25 | function | 2 | Active promo codes currently available to the signed-in customer, plus a flag for codes they already used (matched via their own orders — b… |

### app/actions/festive.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readFestive | 18 | function | 3 |  |
| **getPublicFestive** | 28 | function | 1 | Decoration and game for today; null where nothing is switched on. |
| **playGame** | 55 | function | 1 | Called after a won round: the prize is drawn here, the round itself runs in the browser. |
| **getFestiveAdmin** | 72 | function | 1 |  |
| store | 91 | function | 2 |  |
| **saveEffects** | 97 | function | 1 |  |
| **saveGame** | 110 | function | 1 |  |

### app/actions/modal-ads.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| parseAdDate | 55 | function | 2 | The form sends an exact moment (ISO with a zone); a plain date means the whole day in the shop timezone. |
| validate | 64 | function | 2 |  |
| toValues | 125 | function | 2 |  |
| **getModalAds** | 147 | function | 1 |  |
| **createModalAd** | 177 | function | 1 |  |
| **updateModalAd** | 191 | function | 1 |  |
| **toggleModalAdActive** | 210 | function | 1 |  |
| **deleteModalAd** | 224 | function | 1 |  |
| **resetModalAdStats** | 236 | function | 1 |  |
| **getActiveModalAds** | 275 | function | 1 |  |
| **trackModalAdEvent** | 312 | function | 1 | Storefront analytics: bump the denormalized counter for a campaign. |

### app/actions/promotions.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| assertUniquePromoCode | 48 | function | 2 |  |
| validateTargetIds | 77 | function | 1 |  |
| validate | 88 | function | 2 |  |
| validateTargets | 165 | function | 2 | Drops targets that no longer exist: one product deleted since then must not block every later edit of the promotion. |
| **generatePromoCode** | 191 | function | 2 |  |
| **getPromotions** | 199 | function | 2 |  |
| **getPromotionsCount** | 228 | function | 1 |  |
| **getPromotionById** | 234 | function | 1 |  |
| **getTargetOptions** | 246 | function | 2 | Options for the form: all groups, the first products and every already selected one. |
| **searchTargetProducts** | 270 | function | 1 | Product search for the promotion form (name in either language or SKU). |
| promotionValues | 289 | function | 2 | Shared insert/update payload for promotions. |
| **createPromotion** | 309 | function | 2 |  |
| **updatePromotion** | 333 | function | 1 |  |
| **togglePromotionActive** | 364 | function | 2 |  |
| **deletePromotion** | 379 | function | 1 |  |
| loadGroupMemberships | 424 | function | 2 |  |
| groupEligibleBase | 433 | function | 1 |  |
| isWholesaleLine | 443 | function | 1 | Shared eligibility + discount-amount calculation for a single promotion row, used by both the promo-code path (evaluatePromoCode) and the a… |
| withSalesTypes | 447 | function | 2 |  |
| computePromoDiscount | 458 | function | 2 |  |
| **evaluatePromoCode** | 502 | function | 2 | Core promo-code logic shared by the checkout UI (preview) and order creation (authoritative). |
| **validatePromoCode** | 559 | function | 1 | Public action used by the checkout UI to preview a promo code against the current cart. |
| **findBestAutomaticDiscount** | 574 | function | 3 | Finds the best (highest-discount) currently-active automatic promotion ("Скидка" / type: 'discount') applicable to this cart, with no promo… |
| **previewAutomaticDiscount** | 616 | function | 1 | Public action used by the checkout UI to preview the automatic discount against the current cart, so it can be shown to the shopper before… |

### app/actions/wheel.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readWheel | 14 | function | 3 |  |
| **getPublicWheel** | 20 | function | 1 | The wheel as the storefront shows it: no codes, no chances. |
| **spinWheel** | 41 | function | 1 | The browser only plays the animation: the segment is drawn here. |
| **getWheelAdmin** | 52 | function | 1 |  |
| **saveWheel** | 66 | function | 1 |  |

### app/admin/modal-ads/festive/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FestivePage** | 12 | component | 0 |  |

### app/admin/modal-ads/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ModalAdsPage** | 9 | component | 0 |  |

### app/admin/modal-ads/wheel/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **WheelPage** | 9 | component | 0 |  |

### app/admin/promotions/[id]/edit/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **EditPromotionPage** | 8 | component | 0 |  |

### app/admin/promotions/new/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NewPromotionPage** | 5 | component | 0 |  |

### app/admin/promotions/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PromotionsPage** | 7 | component | 0 |  |

### app/api/v1/promotions/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 29 | route-handler | 0 | Public list of live automatic-discount campaigns for the store REST API v1 (Android shop app, promotions showcase). |

### components/modal-ads/festive-settings.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| shown | 38 | function | 2 |  |
| stored | 39 | function | 1 |  |
| PeriodFields | 45 | component | 2 | Two dates as day.month; both empty = the holiday's own days. |
| **FestiveSettings** | 84 | component | 1 |  |
| EffectsForm | 108 | component | 1 |  |
| GamesForm | 226 | component | 1 |  |

### components/modal-ads/modal-ads-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatDate | 90 | function | 1 |  |
| toLocalInput | 96 | function | 2 |  |
| ctr | 103 | function | 1 |  |
| emptyForm | 128 | function | 1 |  |
| fromAd | 148 | function | 1 |  |
| **ModalAdsManager** | 168 | component | 1 |  |
| StatCard | 897 | component | 1 |  |
| AdStat | 911 | component | 1 |  |
| ThemeSwatch | 921 | component | 1 | Abstract CSS-only miniature of a popup theme (decorative). |

### components/modal-ads/prize-settings.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| newSegment | 30 | function | 1 |  |
| **Section** | 38 | component | 4 |  |
| **Toggle** | 50 | component | 4 |  |
| NumberField | 65 | component | 1 | Keeps what is typed; an emptied field means `fallback`. |
| **PrizeList** | 97 | component | 2 | Prizes with their chances: promo codes of the shop or "no prize". |
| **PrizeTexts** | 214 | component | 2 | Texts and showing, the same for the wheel and the games. |

### components/modal-ads/wheel-settings.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **WheelSettings** | 21 | component | 1 |  |
| newSegmentStub | 124 | function | 1 | Sample segment for the preview while the wheel has no prizes of its own. |

### components/promotions/promotion-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| kyivDateStr | 40 | function | 2 |  |
| todayStr | 51 | function | 1 |  |
| toDateInput | 55 | function | 1 |  |
| asIdList | 62 | function | 1 |  |
| **PromotionForm** | 67 | component | 2 |  |
| TypeCard | 588 | component | 1 |  |
| RadioRow | 618 | component | 1 |  |
| CheckRow | 655 | component | 1 |  |
| ProductPicker | 683 | component | 1 | Chips with a server search: the catalog may be far larger than the first options. |
| ChipSelect | 740 | component | 2 |  |
| StatBox | 777 | component | 1 |  |

### components/promotions/promotions-list.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| statusTabs | 60 | function | 1 |  |
| numberTag | 68 | function | 2 |  |
| formatMoney | 72 | function | 1 |  |
| formatDate | 76 | function | 1 |  |
| **PromotionsList** | 86 | component | 1 |  |
| Hero | 276 | component | 1 |  |
| PromotionCard | 319 | component | 1 |  |

### components/shop/account/promo-list.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatDate | 14 | function | 1 |  |
| **PromoList** | 23 | component | 1 |  |

### components/shop/festive-art.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| petals | 5 | function | 1 |  |
| ribbon | 12 | function | 1 |  |
| **FestiveArt** | 286 | component | 8 |  |

### components/shop/festive-layer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| subscribe | 13 | function | 1 |  |
| isOff | 24 | function | 1 |  |
| setOff | 32 | function | 1 |  |
| useEffectsOff | 44 | hook | 2 | Undefined on the server: nothing is drawn until the visitor's choice is known. |
| spread | 47 | function | 1 | Same "random" number for the same piece on every render. |
| **FestivePieces** | 52 | component | 2 |  |
| **FestiveStrip** | 76 | component | 2 |  |
| **FestiveLayer** | 87 | component | 1 | Falling pieces and the strip under the header. |
| **FestiveSwitch** | 102 | component | 1 | Lets the visitor stop the animation; sits in the footer. |

### components/shop/game-host.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| GameWindow | 10 | component | 1 |  |
| **GameHost** | 13 | component | 1 | Holiday game of today on the storefront. |

### components/shop/game-window.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| Round | 28 | component | 1 |  |
| **GameWindow** | 79 | component | 2 | A holiday game: rules, the round, then the prize drawn by the server. |

### components/shop/games/arcade-board.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| chance | 12 | function | 1 |  |
| **ArcadeBoard** | 15 | component | 1 | Runs one arcade game on a canvas: input, sparks, sprites, score. |

### components/shop/games/motion-games.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| starsForTime | 9 | function | 2 | Quick = more stars. |
| **EggGame** | 15 | component | 1 | Scratch the paint off a pysanka. |
| **IcecreamGame** | 106 | component | 1 | Drop each scoop right over the cone. |
| SunflowerPicture | 160 | component | 1 |  |
| mixedUp | 179 | function | 1 |  |
| **SunflowerGame** | 187 | component | 1 | Swap tiles until the picture is whole. |
| hideAll | 224 | function | 1 | Places on a loose 4×4 grid, so nothing overlaps. |
| **PumpkinsGame** | 234 | component | 1 | Find the pumpkins with a torch. |

### components/shop/games/parts.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **roll** | 17 | function | 3 |  |
| **shuffled** | 19 | function | 2 |  |
| **Stars** | 33 | component | 2 |  |
| **Hud** | 44 | component | 5 | Line above the board: points and stars on the left, lives and time on the right. |
| **useCountdown** | 87 | hook | 2 | Seconds left in the round; `take` is a penalty. |
| **useFrames** | 103 | hook | 1 | Runs `step` every frame with the milliseconds since the last one. |
| **useFinish** | 118 | hook | 4 | Ends the round a moment after the result is known, so the last move is seen. |
| **boardPoint** | 132 | function | 2 | Pointer position on the board in percent of its size. |

### components/shop/modal-ad.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| localizeHref | 26 | function | 1 |  |
| contrastText | 38 | function | 1 |  |
| CtaButton | 67 | component | 1 |  |
| DismissLink | 107 | component | 1 |  |
| AdImage | 130 | component | 1 |  |
| **ModalAdVisual** | 214 | component | 2 |  |
| **ModalAdHost** | 478 | component | 1 |  |

### components/shop/prize-burst.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| PIECES | 2 | component | 1 | Paper pieces flying out over a new prize; the look is in app/(shop)/popup-motion.css. |
| **PrizeBurst** | 13 | component | 1 |  |

### components/shop/prize-host.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PrizeHost** | 18 | component | 2 | Floating button and window for the wheel or a holiday game, on browsing pages only. |

### components/shop/prize-result.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PrizeResult** | 47 | component | 2 | Result of the wheel or a game: the code with its conditions, or a kind word. |

### components/shop/promo-popup.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isPromoPopupEligiblePath** | 43 | function | 1 | The entry popup is shown only on storefront browsing pages: home, catalog, categories, and product pages (locale-prefix aware). |
| **promoDiscountLabel** | 55 | function | 1 | Honest discount label — the same rendering as /promotions. |
| **PromoPopupHost** | 65 | component | 1 | Entry popup: shows the currently-live campaign once per session, on site entry. |

### components/shop/promo-timer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **formatRemaining** | 20 | function | 1 | Formats a remaining duration for the promo countdown. |
| **PromoTimer** | 41 | component | 4 | Live "Акція діє ще: …" countdown for a product covered by a real, currently-active automatic promotion with a deadline (see getProductPromo… |

### components/shop/wheel-graphic.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| at | 33 | function | 3 | Point on a circle, clockwise from the top; rounded so server and browser agree. |
| around | 38 | function | 2 |  |
| slice | 40 | function | 1 |  |
| Dots | 47 | component | 1 |  |
| Label | 139 | component | 1 | Label along the radius of its segment, two lines when it is long. |
| **WheelGraphic** | 161 | component | 3 |  |

### components/shop/wheel-host.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| WheelWindow | 11 | component | 1 |  |
| **WheelHost** | 19 | component | 1 | Discount wheel on the storefront. |

### components/shop/wheel-window.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| offCentre | 16 | function | 1 | Where inside the segment the pointer stops, −1…1: a real wheel never stops dead centre. |
| **WheelWindow** | 40 | component | 1 | Wheel and texts of the discount window; the dialog around it is in wheel-host.tsx. |

### lib/shop/festive-calendar.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| monthDay | 33 | function | 2 |  |
| **easterDay** | 36 | function | 1 | Easter by the Julian paschal cycle, as the Ukrainian churches keep it (Gregorian date). |
| nthWeekday | 46 | function | 1 | The `n`-th given weekday (0 = Sunday) of a month (0 = January). |
| **defaultPeriod** | 66 | function | 3 |  |
| **kyivToday** | 79 | function | 3 | Today in Ukraine, whatever the clock of the server says. |
| **inPeriod** | 84 | function | 4 |  |
| **cleanMonthDay** | 89 | function | 3 | MM-DD of a real day, or '' for "take the holiday's own dates". |
| **periodOf** | 95 | function | 4 |  |

### lib/shop/festive-effects.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isOccasion | 51 | function | 1 |  |
| **normalizeEffects** | 53 | function | 2 |  |
| **occasionToday** | 74 | function | 1 | Holidays come before seasons in OCCASIONS, so a holiday wins over its season. |
| **publicEffect** | 81 | function | 1 |  |

### lib/shop/festive-games.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isGameId** | 113 | function | 3 |  |
| **normalizeGame** | 115 | function | 2 |  |
| **gamesToday** | 129 | function | 2 | Games switched on whose dates include today, holidays before seasons. |
| **prizeLadder** | 140 | function | 2 | Prizes by stars for the game window: labels only, no codes, no chances. |

### lib/shop/modal-ad-rules.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **emptyCapState** | 28 | function | 2 |  |
| **classifyStorefrontPath** | 38 | function | 3 |  |
| matchesPage | 64 | function | 1 |  |
| daysMs | 70 | function | 1 |  |
| **pickEligibleAd** | 75 | function | 2 | First eligible campaign, or null when a popup would feel like spam. |
| **markShown** | 100 | function | 2 |  |
| **markDismissed** | 111 | function | 1 |  |

### lib/shop/modal-ad-storage.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readJson | 9 | function | 1 |  |
| numberMap | 18 | function | 1 |  |
| **loadCapState** | 28 | function | 2 |  |
| **persistCapState** | 59 | function | 2 |  |

### lib/shop/modal-ad-themes.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizeModalAdTheme** | 17 | function | 6 |  |

### lib/shop/prize-draw.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **toPromo** | 45 | function | 3 |  |
| **promosOf** | 52 | function | 5 |  |
| **promoOptions** | 62 | function | 2 | Promo codes an admin can put up as a prize. |
| visitorToken | 79 | function | 1 |  |
| visitorHashOf | 95 | function | 2 |  |
| **knownVisitorHash** | 98 | function | 1 | Hash of a visitor who has already drawn, or null. |
| **drawLimited** | 104 | function | 2 | True when this address has drawn too often today, over the wheel and all games. |
| **drawPrize** | 114 | function | 2 | One prize per visitor (cookie) and game in `repeatDays`; a second try answers with the first prize. |

### lib/shop/promo-dates.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **kyivDayBoundary** | 15 | function | 7 |  |
| **promoState** | 37 | function | 3 | What a promotion really does now: a switched-on one may be over, not started yet or used up. |

### lib/shop/promo-usage.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **claimPromoSlotTx** | 36 | function | 4 | The single gate for promo slots (3.4.109): atomically bumps `usedCount` by 1 iff the promotion is unlimited or still under its `usageLimit`. |
| **claimPromoSlot** | 63 | function | 0 | claimPromoSlotTx without a caller transaction: one statement, atomic alone. |
| **recordPromoLedgerTx** | 74 | function | 4 | Ledger half of the split: writes the `promotion_usages` row and adds the order/discount amounts to the promotion totals. |
| **recordPromoLedger** | 100 | function | 0 | recordPromoLedgerTx without a caller transaction (own transaction). |
| **recordPromotionUsageInternal** | 127 | function | 0 | Records that a promotion was applied to an order: the combined claim-then-record path, kept for legacy callers (the admin `recordPromotionU… |
| resolvePromoLegs | 187 | function | 3 | The promo legs of an order, from its stored fields — the same derivation recordPromoUsageForOrder always used (manual amount = discountTota… |
| **reapExpiredReservationsTx** | 242 | function | 4 | Lazy-reaps expired active reservations for one promotion: status -> 'expired' (rows are never DELETE-d — they are the audit trail) and one… |
| **sweepExpiredReservations** | 271 | function | 1 | Backstop sweeper for the expire-pending cron: reaps expired active reservations across ALL promotions (lazy reap only covers the promotion… |
| freePromoSlotTx | 292 | function | 3 |  |
| closeHoldTx | 302 | function | 2 | Closes a hold; false when a parallel cancel or expiry already did, so its slot is freed once. |
| reserveLegTx | 311 | function | 1 |  |
| **reservePromoUsageForOrder** | 382 | function | 3 | Reserves the promo slots for an order (3.4.109): lazy-reaps expired holds, claims one slot per leg through the single conditional-UPDATE ga… |
| consumePromoReservationsTx | 415 | function | 2 | Converts this order's live reservations into recorded redemptions, one leg at a time: status -> 'consumed', ledger row + totals from the OR… |
| **consumePromoReservation** | 455 | function | 0 | Public consume step (see consumePromoReservationsTx): converts the order's live reservations into redemptions. |
| releaseStaleReservationsTx | 472 | function | 1 | Releases this order's active reservations for promotions that are no longer among its processed legs (an admin edited the code off the orde… |
| **recordPromoUsageForOrder** | 512 | function | 2 | Records promo usage for an order from its stored promo fields. |
| releaseReservationsTx | 582 | function | 2 | Releases the ACTIVE reservations of an order (cancel / failed or expired payment / full refund): status -> 'released' and one `usedCount` d… |
| **releasePromoReservationForOrder** | 619 | function | 0 | Public release step (see releaseReservationsTx). |
| **releasePromotionUsageForOrder** | 647 | function | 6 | Releases promo usage recorded for an order: deletes its ledger rows and reverses the promotion counters (usedCount, totals), floored at zer… |
| releaseWith | 676 | function | 1 |  |

### lib/shop/wheel-looks.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| look | 75 | function | 1 |  |
| **segmentTone** | 174 | function | 1 | Colour of a segment; the last one never repeats the colour of the first. |

### lib/shop/wheel-storage.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| keyOf | 8 | function | 2 | 'wheel' or the id of a holiday game. |
| **readSpin** | 11 | function | 2 |  |
| **saveSpin** | 20 | function | 1 |  |
| **currentSpin** | 29 | function | 1 | The saved spin while it still counts, i.e. |
| **wonCode** | 34 | function | 1 | The code won, while it still works. |
| **latestCode** | 41 | function | 1 | The newest working code from the wheel and the games, for the promo field of the checkout. |

### lib/shop/wheel.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isPromoLive** | 88 | function | 3 | The checkout would accept this code right now (cart conditions aside). |
| **promoLabel** | 95 | function | 2 |  |
| **segmentLabel** | 101 | function | 5 |  |
| **liveSegments** | 110 | function | 5 | Segments that can come up now: a code that has ended or run out leaves the wheel. |
| **pickSegment** | 117 | function | 1 | `roll` is a whole number from 0 up to the sum of the weights. |
| **totalWeight** | 126 | function | 2 |  |
| **drawnSegments** | 131 | function | 2 | A wheel of two to four prizes looks empty, so its segments go round twice. |
| **landingAngle** | 136 | function | 1 | Clockwise turn that brings the middle of segment `index` under the top pointer. |
| **labelLines** | 142 | function | 1 | Splits a long label at the space closest to its middle. |
| text | 150 | function | 1 |  |
| whole | 152 | function | 1 |  |
| **normalizeWheel** | 158 | function | 3 | Stored or submitted settings with every field in range. |

## notifications — Уведомления

### app/(shop)/unsubscribe/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **UnsubscribePage** | 10 | component | 0 | Opened from the last line of a reminder letter. |

### app/actions/notifications.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sendTestTelegram** | 28 | function | 1 | Sends a test message to verify the stored Telegram bot token + chat id. |
| mainChat | 59 | function | 1 |  |
| **getTelegramSetup** | 67 | function | 1 |  |
| **connectTelegramBot** | 75 | function | 1 | Saves a new token (none = the saved one) and points the bot at this shop. |

### app/actions/reminders.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **requestStockAlert** | 16 | function | 1 | Storefront: "tell me when it is back". |
| **unsubscribe** | 51 | function | 1 | The button on /unsubscribe. |

### app/api/cron/notification-retry/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 18 | route-handler | 0 | Retries failed order notifications from notification_outbox (audit item 33). |

### app/api/cron/reminders/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 15 | route-handler | 0 | Letters the shop sends on its own: back in stock, abandoned carts, review requests, and the low-stock message to Telegram (lib/reminders/ru… |

### app/api/email-image/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 15 | route-handler | 0 | Image proxy for transactional emails. |

### app/api/orders/[id]/message/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **POST** | 21 | route-handler | 0 |  |

### components/settings/reminders-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **RemindersCard** | 14 | component | 1 | What the shop sends on its own, without staff (cron job `reminders`). |

### components/shop/stock-alert-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StockAlertForm** | 12 | component | 1 | Asks for an address when the product (or the chosen size) is sold out. |

### components/shop/unsubscribe-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **UnsubscribeForm** | 8 | component | 1 |  |

### lib/mailer.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sendMail** | 30 | function | 10 | Sends an email using the SMTP settings configured in the admin (Settings → Email). |

### lib/notifications.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| money | 17 | function | 6 |  |
| **sendTelegramMessage** | 29 | function | 6 | Sends a Telegram message via the Bot API. |
| **sendTelegramPhoto** | 59 | function | 1 | Sends a photo with an HTML caption via the Telegram Bot API. |
| escHtml | 99 | function | 2 |  |
| safeUrl | 113 | function | 1 | URL sanitizer for href/src attributes. |
| orderDiscount | 121 | function | 3 | The discount that explains why the lines add up to more than the total. |
| lineNote | 130 | function | 3 | Variant and preorder mark after the name. |
| orderDelivery | 136 | function | 3 | What the buyer pays for the delivery on top of the goods; without it the lines do not add up to the total. |
| buildAdminOrderText | 141 | function | 1 | Plain-text version for the admin alert email. |
| **buildAdminOrderHtml** | 173 | function | 1 | Rich HTML template for Telegram: clickable product links, payment method + paid/unpaid badge, delivery and a direct link to the order in th… |
| **buildAdminOrderTelegramHtml** | 273 | function | 2 |  |
| **nextAttemptDelayMs** | 335 | function | 1 | Retry delay for a failed send: 2^attempts minutes, capped at 6h. |
| **enqueueNotification** | 349 | function | 2 | Queue a failed send for the retry worker. |
| loadOrderNotificationContext | 377 | function | 3 | Shared order/items/settings load for the notify functions and the retry worker. |
| sendNewOrderCustomerEmail | 442 | function | 2 | One channel of the new-order notification. |
| sendNewOrderAdminEmail | 477 | function | 2 |  |
| sendNewOrderTelegram | 502 | function | 2 |  |
| sendShippedOrderEmail | 526 | function | 2 |  |
| sendDeliveryStatusEmail | 560 | function | 1 | Delivery-status email for a Nova Poshta status change (kind 'delivery-status', sent by the outbox worker — see lib/delivery/sync-tracking.t… |
| **notifyNewOrder** | 595 | function | 4 | Fire-and-forget notifications for a newly placed order: confirmation email to the customer, alert email + Telegram message to the admin. |
| sendNewOrderNotifications | 599 | function | 1 |  |
| normalizeOrder | 630 | function | 1 | pg snake_case rows -> camelCase shape expected by the message builders. |
| normalizeItem | 654 | function | 1 |  |
| **notifyShippedOrder** | 659 | function | 1 | Email the customer when a TTN appears (admin entered it or NP sync). |
| sendShippedNotification | 663 | function | 1 |  |
| sendOutboxRow | 679 | function | 1 |  |
| reapStaleOutboxClaims | 719 | function | 1 | Reaper for claims stuck in 'sending': a worker that dies between the atomic claim and the final status UPDATE (deploy restart, OOM, the not… |
| **processNotificationOutbox** | 757 | function | 1 | Retry worker for notification_outbox (cron job 'notification-retry'). |

### lib/order-messages.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| money | 9 | function | 1 |  |
| esc | 16 | function | 1 |  |
| safeUrl | 26 | function | 1 | URL sanitizer for href/src attributes in email HTML. |
| **isValidOrderMessageKind** | 39 | function | 2 | Runtime allowlist: kind arrives unchecked from the admin message route — reject anything else with 400 there, never render a mystery kind. |
| **isValidOrderMessageChannel** | 50 | function | 1 | Runtime allowlist for the channel: an unknown channel used to fall through to `links[channel] ?? |
| **buildOrderMessage** | 69 | function | 4 |  |

### lib/reminders/carts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sendCartLetter** | 27 | function | 2 |  |
| currentLines | 59 | function | 1 | What of a stored cart can still be bought, with the shop's own names and prices. |
| **remindCarts** | 83 | function | 1 | One letter per address a week, and none to somebody who has bought since. |

### lib/reminders/enabled.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **stockAlertsOn** | 4 | function | 1 | The storefront offers a letter only when the shop is able to send it. |

### lib/reminders/letter.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **letterShop** | 35 | function | 5 |  |
| **letterMoney** | 47 | function | 2 |  |
| esc | 50 | function | 1 |  |
| **renderLetter** | 54 | function | 2 | Names may come from a shopper's own cart: everything is escaped here. |
| **deliver** | 139 | function | 3 |  |

### lib/reminders/low-stock.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| esc | 8 | function | 1 |  |
| **reportLowStock** | 11 | function | 1 | One message for all products that ran low since the last check; each is named once until it is restocked. |

### lib/reminders/optout.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| normalize | 4 | function | 3 |  |
| **signLink** | 7 | function | 5 | Signs a link that arrives by mail; `scope` keeps one kind of link from opening another. |
| **isSignedLink** | 13 | function | 3 |  |
| **unsubscribePath** | 20 | function | 1 |  |
| **isUnsubscribeLink** | 25 | function | 2 |  |
| **optOut** | 30 | function | 1 | No more reminders and no waiting "back in stock" letters for this address. |

### lib/reminders/reviews.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **reviewKey** | 23 | function | 1 | Goes into the link of the letter and proves that the author bought the product. |
| **orderForReview** | 26 | function | 1 | The order behind a link from the letter, when it holds this product. |
| **requestReviews** | 37 | function | 1 |  |

### lib/reminders/run.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **runReminders** | 11 | function | 1 | Everything the shop sends on its own (cron job `reminders`). |

### lib/reminders/stock-alerts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **sendStockAlerts** | 24 | function | 1 |  |

## cron — Планировщик

### app/actions/cron.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getCronJobsAdmin** | 21 | function | 2 |  |
| **setCronJobEnabledAction** | 40 | function | 1 |  |
| **runCronJobNow** | 66 | function | 1 | Trigger a job right now via its HTTP endpoint (same path the scheduler uses). |

### app/admin/cron/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminCronPage** | 9 | component | 0 |  |

### app/api/cron/bot-report/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 12 | route-handler | 0 | The daily summary of the shop for staff who work through the Telegram bot, each at the hour they chose. |

### app/api/cron/design-plans/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 17 | route-handler | 0 | Removes demo goods and pictures from a shop that has its own products (lib/design-plans.ts). |

### components/cron/cron-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatDate | 32 | function | 1 |  |
| scheduleLabel | 45 | function | 1 |  |
| StatusBadge | 50 | component | 1 |  |
| **CronManager** | 79 | component | 1 |  |

### instrumentation.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **register** | 1 | function | 0 |  |

### lib/cron/registry.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CRON_JOB_IDS** | 98 | function | 0 |  |

### lib/cron/scheduler.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| baseUrl | 48 | function | 1 |  |
| **runJob** | 53 | function | 1 |  |
| **tick** | 108 | function | 1 |  |
| **startCronScheduler** | 151 | function | 1 | Start the minute-tick. Idempotent; never throws. |

### lib/cron/store.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| ensureRows | 18 | function | 1 |  |
| **getCronJobStates** | 35 | function | 1 |  |
| **isCronJobEnabled** | 63 | function | 12 |  |
| **setCronJobEnabled** | 75 | function | 1 |  |
| **cronClock** | 84 | function | 1 | Database time, for `cronErrorRecordedSince`: its clock stamps the runs. |
| **cronErrorRecordedSince** | 93 | function | 1 | Whether the job itself saved an error after `since`. |
| **recordCronRun** | 106 | function | 12 |  |

### lib/cron/with-cron-lock.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **withCronLock** | 38 | function | 12 | Run `fn` under the per-job advisory lock. |

## cart — Корзина и оформление

### app/(shop)/cart/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 12 | function | 0 |  |
| **CartPage** | 22 | component | 0 |  |

### app/(shop)/checkout/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 23 | function | 0 |  |
| publicCourier | 34 | function | 1 | Picked one by one: the rest of the config holds the key of Google. |
| **CheckoutPage** | 39 | component | 0 |  |

### app/actions/abandoned-carts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **saveAbandonedCart** | 31 | function | 1 | Public (storefront) action: upserts an abandoned-cart snapshot keyed by a client-generated token. |
| **getAbandonedCarts** | 108 | function | 3 |  |
| **sendCartReminder** | 145 | function | 2 | Sends a reminder email to the visitor who abandoned the cart. |
| **dismissAbandonedCarts** | 179 | function | 2 | Removes carts from the list (e.g. |

### app/actions/cart.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getFreshCartLines** | 22 | function | 1 | Current name, price and stock for cart lines: the cart lives in the browser and can be weeks old, while checkout always charges the price f… |

### app/admin/abandoned-carts/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AbandonedCartsPage** | 7 | component | 0 |  |

### app/api/v1/orders/one-click/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| toPositiveInt | 10 | function | 1 | Positive integer that never lets NaN/Infinity/floats through. |
| **POST** | 36 | route-handler | 0 | Public one-click ("Купити в 1 клік") order for the store REST API v1 (Android shop app). |

### components/abandoned-carts/abandoned-carts-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tpl | 20 | function | 2 |  |
| statusLabels | 27 | function | 1 |  |
| money | 35 | function | 1 |  |
| timeAgo | 40 | function | 1 |  |
| **AbandonedCartsManager** | 50 | component | 1 |  |
| StatCard | 244 | component | 1 |  |

### components/shop/cart-drawer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CartDrawer** | 23 | component | 1 |  |

### components/shop/cart-view.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CartView** | 14 | component | 1 |  |

### components/shop/checkout-flow.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isRetryableCheckoutResult | 73 | function | 1 | A3: the order exists, but its gateway invoice is still being created. |
| **CheckoutFlow** | 93 | component | 1 |  |
| OwnerNote | 1739 | component | 1 |  |
| SectionHeader | 1743 | component | 1 |  |
| Field | 1767 | component | 1 |  |
| OptionCard | 1795 | component | 1 |  |
| OrderSuccess | 1836 | component | 1 |  |

### components/shop/one-click-buy.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| matchVariant | 26 | function | 1 |  |
| variantLabel | 33 | function | 1 |  |
| **OneClickBuyButton** | 55 | component | 2 | "Купити в 1 клік" trigger + modal. |
| OneClickModal | 109 | component | 1 |  |

### lib/shop/cart-context.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **cartKey** | 36 | function | 3 |  |
| clampQty | 65 | function | 3 |  |
| **withFreshPrices** | 72 | function | 1 | Applies current names, prices and stock; the same array back when nothing changed. |
| emitCart | 93 | function | 1 |  |
| subscribeCart | 97 | function | 1 |  |
| parseCart | 109 | function | 1 |  |
| getCartSnapshot | 123 | function | 2 |  |
| getServerCartSnapshot | 140 | function | 1 |  |
| persistCart | 144 | function | 2 |  |
| **addCartLine** | 160 | function | 1 | Adds to the stored cart, not to the rendered one: several adds in one click (the bundle button) must not overwrite each other. |
| readBuyNow | 180 | function | 1 |  |
| **CartProvider** | 189 | component | 1 |  |
| **useCart** | 314 | hook | 9 |  |

### lib/shop/checkout-stock.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **applyStockLine** | 18 | function | 0 |  |
| **checkoutStockError** | 27 | function | 0 |  |

### lib/shop/checkout-validation.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| cap | 71 | function | 1 |  |
| **toIntInRange** | 78 | function | 4 | Positive-integer parser that never lets NaN/Infinity/floats through. |
| **validateCheckoutInput** | 86 | function | 1 |  |
| **mergeCheckoutItems** | 186 | function | 1 | Collapse duplicate product/variant lines so stock is checked against the summed quantity, not each row in isolation (FIX-13). |
| **stockVariantId** | 214 | function | 2 | Which variant gives its stock when the shopper had nothing to choose (the only axis is "Типорозмір"). |
| **parseAdminNumber** | 263 | function | 1 | Parses an admin form value into a finite number. |
| **isAdminNumberInRange** | 275 | function | 1 | True when the value is a finite number inside [min, max). |
| **adminStringTooLong** | 281 | function | 4 | True when the trimmed string exceeds the column's max length. |

### lib/shop/one-click.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| toInt | 30 | function | 1 | Positive-integer parser that never lets NaN/Infinity/floats through. |
| **toUuid** | 37 | function | 3 | UUIDv4-shaped string check for the idempotency key. |
| **validateOneClickInput** | 48 | function | 1 | Validates the one-click form payload. |
| variantLabel | 127 | function | 1 |  |
| **resolveOneClickLine** | 141 | function | 1 | Recomputes the one-click line item from authoritative DB rows — the server action never trusts the client for the price. |
| **createOneClickGuard** | 211 | function | 1 | Double-click guard for the submit button. |

## staff-bot — Telegram-бот для сотрудников

### components/my-bot-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **MyBotCard** | 12 | component | 2 | Links the signed-in staff member's own Telegram to the bot of the shop (lib/bot). |

### components/settings/telegram-setup.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TelegramSetup** | 20 | component | 1 | The bot of the shop: its token, then one link instead of looking for a Chat ID. |

### components/telegram-link.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TelegramLink** | 14 | component | 2 | A link and a QR code to the bot; notices by itself that "Start" was pressed. |

### lib/bot/access.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| hour | 21 | function | 1 |  |
| **readPrefs** | 23 | function | 1 |  |
| **isQuiet** | 34 | function | 2 |  |
| **staffOf** | 49 | function | 2 | Null when the account behind the row may not enter the admin center any more. |
| toUser | 54 | function | 2 |  |
| **botUser** | 62 | function | 3 |  |
| **botUsers** | 67 | function | 3 |  |
| **can** | 72 | function | 19 |  |
| **savePrefs** | 79 | function | 3 |  |

### lib/bot/api.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **botToken** | 6 | function | 6 |  |
| **callBot** | 11 | function | 14 | `error` is Telegram's own words, or 'network'. |
| **sendTo** | 29 | function | 3 | News the person did not ask for: without a sound in their quiet hours. |

### lib/bot/chats.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| list | 12 | function | 1 |  |
| **threadScreen** | 27 | function | 2 |  |
| **answerThread** | 52 | function | 2 | Sends the answer to the site. |
| change | 62 | function | 1 |  |
| quick | 64 | function | 2 |  |
| sendQuick | 71 | function | 1 |  |

### lib/bot/marketing.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| carts | 11 | function | 1 |  |
| cart | 24 | function | 1 |  |
| inDays | 50 | function | 1 |  |
| promos | 60 | function | 1 |  |
| newPromo | 77 | function | 1 |  |
| createPromo | 87 | function | 1 |  |
| promo | 105 | function | 1 |  |
| cartWrite | 106 | function | 1 |  |

### lib/bot/notify.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **notifyStaff** | 14 | function | 2 | Tells everybody who works through the bot, may see this section and did not switch the topic off. |
| orderButtons | 25 | function | 2 |  |
| **announceOrder** | 30 | function | 1 | The same news about a new order as in the main chat, for everybody else, with buttons. |
| **mainChatExtras** | 34 | function | 1 | How the main chat gets a new order: buttons and quiet hours only when it belongs to a linked person. |
| **announceFeedback** | 49 | function | 2 | A new review or question, waiting for somebody to look at it. |
| **sendReports** | 58 | function | 1 | Daily summaries whose hour has come (cron job `bot-report`). |

### lib/bot/orders.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| label | 20 | function | 3 |  |
| row | 21 | function | 3 |  |
| **orderRows** | 24 | function | 2 |  |
| list | 27 | function | 1 |  |
| customerHistory | 36 | function | 1 |  |
| **orderScreen** | 48 | function | 3 |  |
| ofCustomer | 100 | function | 1 |  |
| confirm | 104 | function | 2 |  |
| setStatus | 106 | function | 1 |  |
| makeTtn | 112 | function | 1 |  |
| isKind | 120 | function | 1 |  |
| attention | 122 | function | 1 |  |
| view | 137 | function | 1 |  |
| change | 138 | function | 1 |  |

### lib/bot/products.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| row | 14 | function | 2 |  |
| **productRows** | 16 | function | 1 |  |
| low | 27 | function | 1 |  |
| **productScreen** | 43 | function | 1 |  |
| change | 85 | function | 1 |  |
| **numberOf** | 87 | function | 1 | «1 250,50» → 1250.5; NaN for anything that is not a plain number. |

### lib/bot/reviews.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **pendingFeedback** | 10 | function | 1 |  |
| **reviewScreen** | 19 | function | 1 | Without an id: the oldest one nobody has looked at, or the next one after `after`. |
| **questionScreen** | 53 | function | 1 |  |
| change | 79 | function | 1 |  |

### lib/bot/router.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| homeScreen | 19 | function | 1 |  |
| merge | 57 | function | 2 |  |
| **BUTTONS** | 58 | function | 3 |  |
| **INPUTS** | 59 | function | 1 |  |
| allowed | 73 | function | 1 |  |
| **actionOf** | 76 | function | 1 | The action behind a command or a word of the keyboard. |
| **welcome** | 82 | function | 2 | Greets a linked person: their commands, the keyboard and the menu. |
| search | 92 | function | 1 |  |
| **makeMainChat** | 106 | function | 2 | From a link of the admin center: this chat gets new orders and warnings. |
| act | 119 | function | 2 | Runs a button or the reply to a question with the rights of this person. |
| remember | 134 | function | 3 | A reply to a screen with a conversation goes to its visitor; the message may have shown another one before. |
| show | 146 | function | 1 |  |
| askFor | 158 | function | 1 |  |
| **press** | 171 | function | 1 | A pressed button. `n:` in front opens the answer as a new message and keeps the old one. |
| deliver | 179 | function | 2 |  |
| **typed** | 186 | function | 1 | A typed message: a command, the reply to a question or to a visitor, or something to find. |
| reply | 218 | function | 1 |  |

### lib/bot/sections.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **refusal** | 10 | function | 7 | Result of a server action: its own words when it refused. |

### lib/bot/settings.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| at | 17 | function | 3 |  |
| **setMainChat** | 20 | function | 2 | The chat that gets new orders and warnings. |
| **settingsScreen** | 26 | function | 3 |  |
| mine | 53 | function | 1 |  |
| quickList | 55 | function | 1 |  |
| setReport | 65 | function | 1 |  |
| setQuiet | 76 | function | 1 |  |

### lib/bot/stats.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **dayNumbers** | 14 | function | 2 | One Kyiv day, `back` days ago. |
| **change** | 34 | function | 1 |  |
| trend | 41 | function | 1 |  |
| report | 43 | function | 1 |  |
| **dailyReport** | 66 | function | 1 | The daily summary: in the morning about yesterday, later about today. |
| **counters** | 91 | function | 2 | What is waiting, by the rights of this person; a section they may not see counts as zero. |
| **waiting** | 102 | function | 2 |  |

### lib/bot/system.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| state | 11 | function | 1 |  |
| errors | 52 | function | 1 |  |
| best | 65 | function | 1 | Buyers of the last 90 days who spent the most. |

### lib/bot/ui.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **btn** | 19 | function | 36 |  |
| **link** | 22 | function | 4 |  |
| **chunk** | 24 | function | 9 |  |
| **lines** | 28 | function | 24 | Lines are dropped whole, so a tag is never cut in two. |
| **pager** | 41 | function | 2 | ‹ 2/5 › under a list; empty when everything fits. |
| **keyboard** | 52 | function | 3 |  |
| **uah** | 56 | function | 12 |  |
| **when** | 59 | function | 9 |  |
| **kyivDay** | 62 | function | 6 | YYYY-MM-DD in Kyiv. |
| **kyivClock** | 63 | function | 3 |  |
| **idOf** | 66 | function | 17 | A positive database id, or 0. |

### lib/staff-context.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **actAs** | 11 | function | 3 | Runs `work` as this staff member, without a browser session: every server action called inside checks their permissions and signs the journ… |
| **actingStaff** | 13 | function | 2 |  |

## chat — Онлайн-чат

### app/actions/chat.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isId | 14 | function | 5 |  |
| **replyInChat** | 16 | function | 1 |  |
| **closeChat** | 25 | function | 1 |  |
| **deleteChat** | 30 | function | 1 |  |
| **getChatSetup** | 39 | function | 1 |  |
| **connectChatBot** | 63 | function | 1 |  |
| **addChatOperator** | 68 | function | 1 |  |
| **setChatOperatorActive** | 79 | function | 1 |  |
| **removeChatOperator** | 84 | function | 1 |  |
| me | 93 | function | 4 |  |
| **getMyBot** | 100 | function | 1 |  |
| **linkMyBot** | 114 | function | 2 | A code for the link to the bot, good for half an hour and one use. |
| **isMyLinkUsed** | 128 | function | 1 | The admin center waits for "Start" to be pressed. |
| **unlinkMyBot** | 133 | function | 1 |  |

### app/admin/chat/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ChatPage** | 7 | component | 0 |  |

### app/api/admin/chat/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| fresh | 7 | function | 1 |  |
| **GET** | 14 | route-handler | 0 | Polled by the admin: `?count` for the alert, `?thread=ID` for the open conversation, else the list. |

### app/api/chat/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| currentThread | 18 | function | 2 |  |
| field | 23 | function | 1 |  |
| fresh | 26 | function | 1 | One person's letters: a CDN told to "cache everything" must not keep them. |
| **GET** | 33 | route-handler | 0 | New messages of this visitor's conversation; the window asks every few seconds. |
| **POST** | 43 | route-handler | 0 |  |

### app/api/telegram/chat/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **POST** | 11 | route-handler | 0 | The bot: chat operators and staff (lib/bot). |

### components/chat/chat-alert.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ChatAlert** | 10 | component | 1 | A sound and a message when a visitor writes while the admin is open on another page. |

### components/chat/chat-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ChatManager** | 25 | component | 1 |  |

### components/settings/chat-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ChatSection** | 27 | component | 1 | Live chat on the storefront, the operators and their Telegram. |

### components/shop/chat-panel.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readId | 18 | function | 1 |  |
| hasChat | 19 | function | 1 |  |
| saveRead | 20 | function | 1 |  |
| **ChatPanel** | 26 | component | 1 | The conversation of this visitor. |

### lib/beep.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **beep** | 2 | function | 2 | A short sound for the open admin page. |

### lib/chat/hours.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| minutes | 5 | function | 1 |  |
| **isShopOpen** | 11 | function | 1 | Is somebody in the shop now, by the hours from Settings → Contacts (Kyiv time). |

### lib/chat/public.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **publicChat** | 7 | function | 1 | What the chat window shows, or null when the chat is off. |

### lib/chat/store.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| hash | 5 | function | 2 |  |
| toMessage | 8 | function | 3 |  |
| **findThread** | 16 | function | 1 |  |
| **createThread** | 21 | function | 1 |  |
| **addVisitorMessage** | 36 | function | 1 | A new message of the visitor reopens a closed conversation. |
| **addStaffMessage** | 48 | function | 2 | Null when the conversation is gone or Telegram delivers the same reply again. |
| **messagesOf** | 69 | function | 3 | The newest 200 messages after `afterId`. |
| **markVisitorSeen** | 77 | function | 1 |  |
| **listThreads** | 84 | function | 3 |  |
| **countUnread** | 105 | function | 2 | Conversations where the last word is the visitor's and nobody has read it. |
| **markStaffRead** | 113 | function | 2 |  |
| **closeThread** | 122 | function | 2 |  |
| **threadInfo** | 127 | function | 3 |  |

### lib/chat/telegram.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **webhookSecret** | 18 | function | 2 | Telegram sends it back with every update, so nobody else can post "replies". |
| toOperators | 21 | function | 2 | Sends to everybody who answers the chat and remembers each copy, so that any of them can be answered. |
| **announceVisitor** | 38 | function | 1 |  |
| **announceStaff** | 51 | function | 2 | The others see that the visitor is already being helped. |
| **botStatus** | 64 | function | 5 | With `connect` also points the bot at this shop, unless another program uses it. |

### lib/chat/webhook.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| link | 33 | function | 1 | `/start &lt;code>` from the admin center. |
| linkGroup | 64 | function | 1 | `/start group-…` in a group: it only receives messages, its members get no rights. |
| moveMainChat | 81 | function | 1 | Without this, orders stop coming as soon as Telegram turns the group into a supergroup. |
| **handleUpdate** | 91 | function | 1 | One update of the bot. Only private chats: a group would let every member act. |

## design — Конструктор витрины

### app/actions/design.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getDesignAdmin** | 50 | function | 1 |  |
| stampOf | 92 | function | 2 | A state the editor saw, or null to write over what another person did. |
| **saveDesignDraft** | 98 | function | 1 | Called after every change in the editor; visitors see nothing of it. |
| **reloadDesignDraft** | 111 | function | 1 | What is stored now, for an editor that fell behind another one. |
| log | 117 | function | 5 |  |
| refreshShop | 122 | function | 4 | At once, not "stale while revalidate": the owner opens the shop right after this. |
| **setDesignOff** | 129 | function | 1 | Everything made in the constructor is kept; only visitors stop seeing it. |
| **saveDesignTemplate** | 138 | function | 1 |  |
| **getDesignTemplate** | 147 | function | 1 |  |
| **deleteDesignTemplate** | 152 | function | 1 |  |
| complete | 159 | function | 4 | The version names its template, so a later return brings back both. |
| **publishDesignDraft** | 165 | function | 1 |  |
| **addDesignPlan** | 178 | function | 1 | A design for some days; without the last day it stays. |
| **removeDesignPlan** | 192 | function | 1 |  |
| **getDesignPlan** | 202 | function | 1 |  |
| **deleteDesignFont** | 207 | function | 1 |  |
| **previewDesignLetter** | 214 | function | 1 | A letter with the colours of this draft, to look at before publishing. |
| **discardDesignDraft** | 233 | function | 1 | Back to what is on the site now. |
| **openDesignVersion** | 241 | function | 1 | An earlier version opens as a draft: it is looked at first, then published. |
| **findDesignProducts** | 248 | function | 1 |  |
| **getDesignProducts** | 257 | function | 1 | Names of the products already chosen in a block. |
| **refreshDesignPreview** | 269 | function | 1 | New data for the page in the preview frame. |

### app/admin/design/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DesignPage** | 5 | component | 0 |  |

### app/api/admin/design-font/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| refuse | 8 | function | 1 |  |
| **POST** | 11 | route-handler | 0 | Font for the constructor: what it is comes from the bytes, not from the name. |

### app/api/design-font/[id]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 5 | route-handler | 0 | A font uploaded in the constructor. |

### app/api/design-stat/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **POST** | 13 | route-handler | 0 | Blocks seen and pressed during one visit of a page. |

### components/design/block-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BlockForm** | 13 | component | 1 | Settings of one block: its content, its repeated parts, its look. |

### components/design/block-list.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BlockList** | 16 | component | 1 |  |
| **StatsLine** | 160 | component | 2 | Views and presses for the last month; nothing until the block was seen. |
| ChoiceCard | 170 | component | 1 |  |
| PickedActions | 179 | component | 1 |  |

### components/design/code-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CodeForm** | 20 | component | 1 | Own CSS of the template, and the whole design as text. |

### components/design/editor.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DesignEditor** | 45 | component | 1 |  |

### components/design/fonts-box.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FontsBox** | 13 | component | 1 | Uploaded fonts; they stand in the font lists of the theme. |

### components/design/inputs.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FieldList** | 25 | component | 4 | Draws any list of fields described in lib/design. |
| FieldRow | 37 | component | 1 |  |
| Control | 72 | component | 1 |  |
| PartsInput | 152 | component | 1 | Order and presence of the parts of a page. |
| DraftInput | 182 | component | 2 | Sends the value when the typing is over: half an address is not an address. |
| ColorInput | 193 | component | 1 |  |
| DraftHex | 211 | component | 1 |  |
| ImageInput | 226 | component | 1 |  |
| ProductsInput | 273 | component | 1 |  |

### components/design/item-button.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ItemButton** | 6 | component | 3 | A button that may sit inside &lt;summary>: the click must not fold the card. |

### components/design/letter-sample.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **LetterSample** | 13 | component | 1 | The letter as it would leave with this draft. |

### components/design/menu-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| link | 12 | function | 1 |  |
| **similarPages** | 17 | function | 1 | Two pages about the same: "Returns" and "Return of goods". |
| **MenuForm** | 28 | component | 1 |  |

### components/design/page-options.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PageOptions** | 4 | component | 2 | Options of a page select, grouped: a shop may have a hundred categories. |

### components/design/plans-box.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PlansBox** | 18 | component | 1 | Designs for some days: what is open in the editor now is put on the calendar. |

### components/design/preview-pane.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PreviewPane** | 18 | component | 1 | The real shop page with the draft, in a frame as wide as the chosen device and scaled down to fit. |
| Frame | 122 | component | 1 |  |

### components/design/templates-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TemplatesTab** | 18 | component | 1 | Own templates, a design file and the published versions. |

### components/design/theme-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ThemeForm** | 19 | component | 1 | Template and everything that can be changed on top of it. |
| WheelSample | 95 | component | 1 | The page never shows the wheel by itself, so it is drawn here. |

### components/design/unsaved.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **keepUnsaved** | 8 | function | 1 |  |
| **readUnsaved** | 17 | function | 1 |  |

### components/design/use-history.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **useHistory** | 10 | hook | 1 | State with undo and redo. `mark` names what is being changed. |

### components/shop/blocks/announcement-bar.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AnnouncementBar** | 9 | component | 1 | Strip above the header, set in the constructor. |

### components/shop/blocks/block-stats.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BlockStats** | 15 | component | 1 | Which blocks of the constructor were seen and pressed on this page, sent once when the visitor leaves it. |

### components/shop/blocks/countdown.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Countdown** | 13 | component | 1 | The whole block goes away when the time is over, even on a page left open. |

### components/shop/blocks/frame.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| emptyNote | 7 | function | 1 | Said in the preview in place of a block that has nothing to show yet; buyers get no such line. |
| **BlockFrame** | 20 | component | 2 | Background, spacing, width and audience of a block. |

### components/shop/blocks/index.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DesignBlock** | 40 | component | 2 | A block added in the constructor. |

### components/shop/blocks/media-blocks.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| shade | 9 | function | 2 |  |
| grid | 10 | function | 2 |  |
| **BannerBlock** | 13 | component | 1 |  |
| **TilesBlock** | 33 | component | 1 |  |
| **SliderBlock** | 55 | component | 1 |  |
| **MediaBlock** | 71 | component | 1 |  |
| **GalleryBlock** | 92 | component | 1 |  |
| **VideoBlock** | 112 | component | 1 |  |
| **LogosBlock** | 124 | component | 1 |  |

### components/shop/blocks/page-blocks.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PageBlocks** | 10 | component | 9 | Blocks of the constructor around a page; a page nobody changed is printed as it is. |

### components/shop/blocks/parts.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SmartLink** | 15 | component | 4 | A page of the shop in the language of the visitor, or an outside address in a new tab. |
| **MaybeLink** | 28 | component | 6 | Wraps the content in a link only when the owner gave an address. |
| **BlockButton** | 33 | component | 5 |  |
| **Section** | 45 | component | 18 | Section of the page with the heading of the template. |
| **Photo** | 59 | component | 7 |  |
| bold | 63 | function | 1 |  |
| **RichText** | 67 | component | 6 | Paragraphs, "- " lists and **bold**: plain text in, no HTML. |

### components/shop/blocks/preview-bridge.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PreviewBridge** | 12 | component | 1 | Lives only in the preview frame of the constructor: reloads the page data after a change, outlines the chosen block and reports the clicked… |

### components/shop/blocks/recent-products.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **RecentProducts** | 11 | component | 1 | The history lives in the browser, so a new visitor simply does not see the block. |

### components/shop/blocks/shop-blocks.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductRow** | 24 | component | 1 |  |
| **ProductsBlock** | 32 | component | 1 |  |
| **ChosenCategoriesBlock** | 62 | component | 1 |  |
| **RecentBlock** | 88 | component | 1 |  |

### components/shop/blocks/text-blocks.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| columns | 13 | function | 1 |  |
| **TextBlock** | 15 | component | 1 |  |
| **HtmlBlock** | 28 | component | 1 | Markup of the owner; scripts, styles and frames never get through. |
| **StepsBlock** | 43 | component | 1 |  |
| **TickerBlock** | 61 | component | 1 |  |
| **CountdownBlock** | 78 | component | 1 |  |
| **CtaBlock** | 93 | component | 1 |  |
| **SpacerBlock** | 111 | component | 1 |  |
| **ArticlesBlock** | 124 | component | 1 |  |

### components/shop/blocks/trust-blocks.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| columns | 19 | function | 2 |  |
| **FeaturesBlock** | 21 | component | 1 |  |
| **StatsBlock** | 42 | component | 1 |  |
| **FaqBlock** | 59 | component | 1 |  |
| **ReviewsBlock** | 91 | component | 1 |  |
| **ContactsBlock** | 115 | component | 1 |  |

### components/shop/blocks/video-player.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **VideoPlayer** | 8 | component | 1 | YouTube is asked for nothing until the visitor presses play. |

### lib/design/blocks.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| count | 53 | function | 1 |  |
| columns | 56 | function | 1 |  |
| startingWith | 60 | function | 2 | Puts the usual choice of a block first: the first option is the default. |
| view | 61 | function | 1 |  |
| ratio | 65 | function | 1 |  |
| **isBlockType** | 374 | function | 1 |  |
| record | 375 | function | 1 |  |
| **newId** | 378 | function | 4 | Not crypto.randomUUID: a shop opened by IP has no secure context. |
| **emptyItem** | 380 | function | 1 |  |
| **newBlock** | 382 | function | 8 |  |
| normalizeBlock | 386 | function | 3 |  |
| **fitsPage** | 405 | function | 2 |  |
| **normalizeBlocks** | 412 | function | 2 | Unknown blocks are dropped, ids stay unique, a ready-made section appears once. |
| **templateBlocks** | 431 | function | 2 | The home page as the template builds it. |
| **isShown** | 435 | function | 2 |  |
| **isPlain** | 438 | function | 1 | A block nobody restyled is printed without a wrapper, exactly as the template does it. |
| **isSection** | 442 | function | 1 |  |

### lib/design/clicks.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **cleanIds** | 10 | function | 1 |  |
| **countBlocks** | 14 | function | 1 | One visit of a page; ids are checked against the design by the caller. |
| **readBlockStats** | 27 | function | 1 | The last month; a database without the table yet has no numbers. |

### lib/design/code.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| unescapeCss | 11 | function | 1 | Escapes like `\75rl(` read as the browser reads them. |
| withoutComments | 19 | function | 1 |  |
| isBalanced | 22 | function | 1 | An unclosed string, comment or block would swallow the rules after it. |
| **codeProblem** | 42 | function | 2 |  |
| **codeCss** | 56 | function | 1 | What the page prints; nothing at all when the code is broken. |
| **cleanCode** | 62 | function | 1 |  |

### lib/design/color.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| clip | 5 | function | 3 |  |
| toLinear | 6 | function | 1 |  |
| toGamma | 7 | function | 1 |  |
| parse | 10 | function | 3 | #rrggbb or oklch(l c h) as sRGB channels 0–1. |
| **toHex** | 27 | function | 3 |  |
| **luminance** | 31 | function | 3 |  |
| **contrast** | 36 | function | 3 |  |
| **mix** | 42 | function | 3 | `share` of the second colour over the first. |
| **isDark** | 47 | function | 1 |  |
| **inkOn** | 50 | function | 5 | Text for a surface: a tinted ink or white, whichever reads better. |
| **readable** | 62 | function | 2 | The same colour, darkened or lightened just enough to be read on every given surface. |

### lib/design/config.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizeDesign** | 59 | function | 12 | The only way a stored or received design gets in: unknown parts are dropped. |
| **isBarShown** | 85 | function | 1 |  |

### lib/design/current-letter.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **currentLetterLook** | 6 | function | 5 | A letter must leave whatever happens to the design. |

### lib/design/current.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getDesign** | 46 | function | 11 | Design of this request. The draft is shown only to staff allowed to edit it: the header alone (set by proxy.ts for ?design-preview=&lt;value>)… |

### lib/design/fields.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isRecord | 53 | function | 3 |  |
| str | 54 | function | 2 |  |
| **partsOf** | 57 | function | 3 | Every part once: first as the owner put them, then the ones added to the shop later. |
| **cleanLink** | 69 | function | 1 | Pages of the shop and ordinary links; a script address never gets through. |
| **defaultValue** | 75 | function | 4 |  |
| cleanValue | 96 | function | 1 |  |
| **cleanValues** | 141 | function | 7 | Keeps only known fields, each of them valid. |
| **sameValue** | 146 | function | 1 |  |
| **reader** | 149 | function | 9 | Typed readers: a block component must not care how a value is stored. |
| **inDates** | 167 | function | 4 | Dates are whole Kyiv days: from 00:00 of the first to 23:59:59 of the last. |

### lib/design/font-file.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tag | 13 | function | 3 |  |
| u16 | 14 | function | 2 |  |
| u32 | 15 | function | 1 |  |
| **readFont** | 18 | function | 1 | Null when the file is not a font. |
| plainTables | 31 | function | 1 |  |
| woff2Tables | 37 | function | 1 |  |

### lib/design/font-value.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **fontValue** | 2 | function | 1 | How a theme names an uploaded font, see OWN_FONT in fields.ts. |

### lib/design/fonts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **listFonts** | 11 | function | 3 |  |
| **addFont** | 17 | function | 1 | Null when there are too many already. |
| **readFontFile** | 26 | function | 1 |  |
| **deleteFont** | 32 | function | 1 |  |

### lib/design/letter-look.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **letterLook** | 23 | function | 2 |  |
| **letterFooter** | 38 | function | 3 | Own text at the bottom of a letter, one language falling back to the other. |

### lib/design/pages.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **infoPage** | 22 | function | 2 |  |
| **categoryPage** | 23 | function | 2 |  |
| isInfoPage | 24 | function | 2 |  |
| **isCategoryPage** | 25 | function | 3 |  |
| isPageKey | 26 | function | 1 |  |
| **pageKind** | 28 | function | 3 |  |
| **contentBlock** | 34 | function | 2 | The page itself; the same id everywhere, the preview finds it by it. |
| **canHideContent** | 37 | function | 2 | Only a page written by the owner may give way to blocks: a shop page without goods is broken. |
| **normalizePage** | 39 | function | 1 |  |
| **normalizePages** | 50 | function | 1 | Pages nobody added anything to are not kept. |
| **pageBlocks** | 61 | function | 1 | Blocks of the first of these pages that has its own: the category, its parent, all categories. |

### lib/design/plan-days.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **planProblem** | 7 | function | 1 | What is wrong with the days of a new plan, null when nothing. |
| **activePlan** | 13 | function | 3 | Of several plans of one day the one that started last is shown. |

### lib/design/plans.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readPlanRows** | 15 | function | 1 | The newest first: of two plans with the same days it is the one shown. |
| **listPlans** | 20 | function | 3 |  |
| **addPlan** | 26 | function | 1 | Null when there are too many already. |
| **readPlan** | 35 | function | 1 |  |
| **deletePlan** | 40 | function | 2 |  |

### lib/design/presets.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| t | 10 | function | 5 |  |
| steps | 18 | function | 1 |  |
| faq | 26 | function | 1 |  |
| question | 33 | function | 1 |  |
| fresh | 40 | function | 1 |  |
| reviews | 41 | function | 1 |  |
| look | 42 | function | 1 |  |
| **starterBlock** | 136 | function | 1 |  |

### lib/design/preview.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **previewUrl** | 9 | function | 2 | Every opening has a value of its own. |
| **isPreviewValue** | 10 | function | 1 |  |

### lib/design/reviews.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getBestReviews** | 9 | function | 1 | Approved reviews with a text, newest first, about products still on sale. |

### lib/design/settle-plans.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **settlePlans** | 9 | function | 1 | Publishes the started plans without the last day and removes the finished ones. |

### lib/design/shop-fields.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| hide | 6 | function | 1 |  |
| hasBanner | 48 | function | 1 |  |
| letters | 98 | function | 1 |  |
| **SHOP_FIELDS** | 115 | function | 2 |  |
| shown | 120 | function | 2 |  |
| **productParts** | 121 | function | 1 |  |
| **productTabs** | 122 | function | 1 |  |

### lib/design/store.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readLiveRow | 15 | function | 1 |  |
| **readShownDesign** | 33 | function | 4 | What visitors see: the plan of these days over the live version. |
| **readDraftDesign** | 46 | function | 4 | The draft, or the live version when nothing is being changed. |
| UPSERT | 55 | function | 2 |  |
| **designStamp** | 69 | function | 4 |  |
| write | 74 | function | 2 | One writer at a time; nothing is written when the stamp is old. |
| **writeDraft** | 98 | function | 2 |  |
| **deleteDraft** | 103 | function | 1 |  |
| **publishDesign** | 111 | function | 2 | Puts a version on the site in one transaction: the live one becomes an old one, the template of the version is switched on, the draft is go… |
| **listVersions** | 134 | function | 3 |  |
| **readVersion** | 142 | function | 1 |  |
| **switchDesign** | 148 | function | 1 | The switch of the constructor acts at once: it is the way out of a broken design. |
| **isDesignOff** | 153 | function | 1 | Whether visitors see the template without the constructor. |
| **listOwnTemplates** | 162 | function | 3 |  |
| **saveOwnTemplate** | 176 | function | 1 | A new template, or the chosen one written over. |
| **readOwnTemplate** | 186 | function | 1 |  |
| **deleteOwnTemplate** | 191 | function | 1 |  |

### lib/design/theme-extra.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| hide | 10 | function | 1 |  |
| options | 115 | function | 1 |  |
| sector | 116 | function | 1 |  |
| **themeWheel** | 128 | function | 2 | The wheel of the template with the owner's choice on top. |
| **extraCss** | 144 | function | 1 | CSS of the fields above; `page` is the shop wrapper, `body` the page with it. |

### lib/design/theme.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| options | 55 | function | 1 |  |
| THEME_FIELDS | 134 | function | 1 |  |
| **themeFieldsFor** | 140 | function | 1 |  |
| **normalizeTheme** | 144 | function | 2 | Only what the owner changed: everything else keeps following the template. |
| color | 149 | function | 2 |  |
| **themeColors** | 154 | function | 2 | Colours for what lies outside the page (browser bar, installed app): plain #rrggbb. |
| **themePalette** | 164 | function | 8 | CSS variables for the chosen colours. |
| **adjustedColors** | 214 | function | 1 | Chosen colours that had to be moved to stay readable: key → colour in use. |
| **themeScheme** | 227 | function | 2 |  |
| **themeLayout** | 234 | function | 2 | Header, first screen and card: the owner's choice over the template's own. |
| **themeMobileScale** | 245 | function | 1 | Headline size on top of the one the font needs. |
| **themeTabletScale** | 246 | function | 1 |  |
| **themeTitleScale** | 247 | function | 1 |  |
| **themeTemplate** | 250 | function | 1 | The template with the owner's fonts, for templateFontCss. |
| **themeCss** | 282 | function | 2 | CSS of the changed settings; empty when nothing was changed. |

### lib/design/video.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **youtubeId** | 2 | function | 1 | Video id from any form of a YouTube address; null for everything else. |

## orders — Заказы

### app/(shop)/order/[orderNumber]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 64 | function | 0 |  |
| **OrderConfirmationPage** | 75 | component | 0 |  |

### app/actions/orders.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **listOrders** | 38 | function | 6 |  |
| **getOrderStats** | 130 | function | 2 |  |
| **getOrder** | 143 | function | 3 |  |
| **searchProductsForOrder** | 180 | function | 1 | Product search for the order builder. |
| addHistory | 243 | function | 3 |  |
| **getOpsQueue** | 253 | function | 1 |  |
| **bulkUpdateOrderStatus** | 309 | function | 1 |  |
| **refundOrder** | 338 | function | 1 |  |
| **createOrder** | 369 | function | 2 |  |
| **updateOrderStatus** | 611 | function | 4 |  |
| **updateOrderPayment** | 763 | function | 2 |  |
| **updateOrderDelivery** | 905 | function | 3 |  |
| **updateOrderNote** | 995 | function | 1 |  |

### app/actions/shop.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| needsVariantChoice | 69 | function | 2 | Same rule as listingNeedsSizeChoice() on the storefront. |
| localizedProductName | 73 | function | 2 | Product name in the shopper's language: it goes into the order, the emails and the receipt. |
| cancelUnpaidCheckout | 82 | function | 1 | Online order whose gateway invoice could not be created. |
| setGuestAccessCookie | 99 | function | 1 |  |
| guestTokenFromCookie | 115 | function | 1 |  |
| issueGuestAccessToken | 128 | function | 3 | Issues a fresh guest access token for an order: stores only its SHA-256 hash on the order row and puts the plaintext token in the cookie. |
| isSameShopper | 139 | function | 2 | An idempotency key only repeats the shopper's own submit. |
| canAccessGuestOrder | 144 | function | 2 |  |
| actionClientIp | 156 | function | 4 | Client IP for server actions (no Request object available — use headers). |
| readUtmAttribution | 163 | function | 2 | Reads the utm_attribution cookie written by lib/shop/utm.ts on landing, so the order this checkout produces is tagged with whichever campai… |
| variantLabel | 188 | function | 1 |  |
| getBaseUrl | 198 | function | 1 | Public base URL for building gateway callback/return links. |
| pickLiveGateway | 213 | function | 1 | Picks the gateway that should handle an "online" storefront payment: active, not in test mode, configured, and one we know how to invoice. |
| waitForInvoicePaymentUrl | 304 | function | 1 |  |
| buildIdempotentCheckoutResult | 345 | function | 1 | Success payload for an already-created order found by idempotency key (lookup hit or unique-violation winner): payment URL, requisites prev… |
| **createStorefrontOrder** | 399 | function | 2 | Creates a storefront order: validates stock against the DB (never trusts client prices), decrements inventory, links the customer + account… |
| **createOneClickOrder** | 1023 | function | 2 | One-click ("Купити в 1 клік") order: name + phone only, no cart, no promo, no online payment — the manager calls back and confirms delivery… |
| **getOrderNumberByGuestToken** | 1341 | function | 1 | Resolves a guest access token (the pf_last_order cookie value) to its order number via the stored SHA-256 hash. |
| **getOrderByNumber** | 1351 | function | 4 |  |
| **checkOrderPaymentStatus** | 1369 | function | 1 | Storefront "check payment status" button on the pay/return page. |
| orderOwnership | 1466 | function | 3 | Order history is keyed by the account only. |
| **getMyOrders** | 1470 | function | 4 |  |
| **getMyOrderSummary** | 1523 | function | 1 | Dashboard aggregates over ALL of the shopper's orders (no LIMIT): the real order count and lifetime spend. |
| **getMyOrderDetail** | 1540 | function | 2 |  |
| resolveFeedbackProductId | 1568 | function | 2 | Validates a public product id and confirms the product exists. |
| **submitReview** | 1585 | function | 2 |  |
| **submitQuestion** | 1629 | function | 2 |  |
| isFeedbackRateLimited | 1660 | function | 2 | Shared per-IP limiter for the storefront review/question forms (server actions can't read the IP from a Request object, so resolve it via h… |

### app/admin/attention/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AttentionPage** | 10 | component | 0 |  |

### app/admin/orders/[id]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **OrderDetailPage** | 10 | component | 0 |  |

### app/admin/orders/new/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NewOrderPage** | 7 | component | 0 |  |

### app/admin/orders/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **OrdersPage** | 8 | component | 0 |  |

### app/api/orders/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 12 | route-handler | 0 |  |
| **POST** | 50 | route-handler | 0 |  |

### app/api/v1/me/orders/[id]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 24 | route-handler | 0 | Logged-in customer's order detail for the store REST API v1 (Android shop app). |

### app/api/v1/me/orders/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 26 | route-handler | 0 | Logged-in customer's order history for the store REST API v1 (Android shop app). |

### app/api/v1/orders/[number]/payment/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 36 | route-handler | 0 | Public payment-status check (REST API v1, Android shop app) — the app calls this after a WayForPay/Monobank redirect to learn whether the p… |

### app/api/v1/orders/[number]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 34 | route-handler | 0 | Public order-status lookup (REST API v1, Android shop app). |

### app/api/v1/orders/lookup/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **POST** | 30 | route-handler | 0 | Public order-status lookup (REST API v1, Android shop app). |

### app/api/v1/orders/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| cap | 63 | function | 1 |  |
| toPositiveInt | 69 | function | 1 |  |
| isRecord | 75 | function | 2 |  |
| validateV1OrderBody | 85 | function | 1 | Structural validation of the API body + mapping onto CheckoutInput. |
| **POST** | 187 | route-handler | 0 |  |

### components/orders/delivery-place.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isDoorDelivery** | 12 | function | 3 | Brought to the door: the place is an address, not a branch. |
| **placeFields** | 16 | function | 2 |  |
| **DeliveryPlaceFields** | 22 | component | 2 | City and street or branch of an order: typed by hand, suggestions only help. |

### components/orders/order-builder.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| money | 62 | function | 1 |  |
| **OrderBuilder** | 67 | component | 1 |  |

### components/orders/order-detail.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| money | 68 | function | 1 |  |
| formatDate | 74 | function | 1 |  |
| **OrderDetail** | 86 | component | 1 |  |

### components/orders/order-receipt-section.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **OrderReceiptSection** | 9 | component | 1 |  |

### components/orders/order-receipt.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **OrderReceipt** | 18 | component | 1 |  |

### components/orders/orders-list.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| money | 57 | function | 1 |  |
| formatDate | 63 | function | 1 |  |
| **OrdersList** | 75 | component | 1 |  |

### components/orders/status-badge.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StatusBadge** | 23 | component | 4 |  |
| **PaymentBadge** | 34 | component | 2 |  |

### components/shop/account/order-status-badge.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **orderStatusBadgeClass** | 20 | function | 1 | Badge color classes for an order status value. |
| **paymentStatusBadgeClass** | 33 | function | 1 | Badge color classes for a payment status value. |
| **OrderStatusBadge** | 38 | component | 3 |  |
| **PaymentStatusBadge** | 46 | component | 3 |  |

### components/shop/account/recent-orders.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **RecentOrders** | 15 | component | 1 | Compact recent-orders preview for the account dashboard. |

### components/shop/order-purchase.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **OrderPurchase** | 10 | component | 2 | The sale for Google Ads and GA4, from the stored order. |

### lib/api/order-lookup.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **lookupOrderByNumberAndPhone** | 41 | function | 2 |  |

### lib/order-status.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isOrderStatusTransitionAllowed** | 59 | function | 1 |  |
| **isPaymentStatusTransitionAllowed** | 80 | function | 1 |  |
| **getOrderStatusLabel** | 87 | function | 9 | Admin-panel order status label. |
| **getOrderStatusOptions** | 92 | function | 2 |  |
| **getPaymentStatusLabel** | 96 | function | 6 |  |
| **getPaymentStatusOptions** | 101 | function | 2 |  |
| **getPaymentMethodLabel** | 121 | function | 4 |  |
| **getDeliveryMethodLabel** | 143 | function | 9 |  |

### lib/orders/attention.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getAttentionGroups** | 55 | function | 2 | Orders the shop has to do something about, grouped by reason. |
| **countAttention** | 80 | function | 2 | Orders on the page; one order can be there for two reasons, but it is counted once. |

### lib/orders/guest-token.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **createGuestAccessToken** | 29 | function | 2 |  |
| **hashGuestAccessToken** | 34 | function | 3 |  |
| **isGuestAccessTokenFormat** | 38 | function | 1 |  |
| **verifyGuestAccessToken** | 48 | function | 1 | Constant-time check of a presented token against a stored SHA-256 hex hash. |

### lib/orders/left-cart.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **closeLeftCart** | 16 | function | 1 | A cart is saved while the form is being filled in, so an ordinary order has one too. |
| **reopenCartOfUnpaidOrder** | 35 | function | 2 | Placing an order closes the cart. |

### lib/orders/order-number.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| randomOrderNumber | 15 | function | 1 | SECURITY: order numbers used to double as the only access token for guest confirmation/pay pages. |
| **generateUniqueOrderNumber** | 24 | function | 3 | `orders.order_number` is unique in the DB, but a random candidate can (rarely) collide, which used to surface as an unhandled unique-constr… |

### lib/shop/order-fulfillment.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| exec | 8 | function | 5 |  |
| **adjustStockForOrder** | 16 | function | 2 | `sign: 1` restores stock (cancel / full refund), `sign: -1` re-deducts it. |
| shortageLabel | 109 | function | 1 |  |
| noteShortage | 126 | function | 1 | A reopened order takes what is left; the person who packs it has to know that it is not all. |
| bumpProductStock | 135 | function | 1 | Returns how many pieces really moved: a write-off stops at zero. |
| takeAvailable | 225 | function | 1 | Writes off what a preorder line can take from the shelf, down to zero. |
| **claimStockRestore** | 263 | function | 1 | Atomically claim the one-time restock for an order. |
| **claimStockRededuct** | 277 | function | 1 | Atomically claim a re-deduct after a cancelled order is reopened. |
| **restoreStockOnce** | 298 | function | 4 | Restore stock for a fully refunded / cancelled order exactly once. |
| **cancelRefundedUnshipped** | 327 | function | 3 | A fully refunded order that has not left the shop must not stay in the packing queue: its stock is already back. |
| **applyOrderFulfillment** | 389 | function | 5 | Applies the real-world side effects of a placed order exactly once: decrements inventory, updates customer stats, records promo usage, and… |
| **neverFulfilled** | 612 | function | 1 | True for an online order whose stock, promo code and customer totals were left untouched, so confirming it by hand must do it. |
| claimAndFulfillPaidOrder | 628 | function | 1 | The claim + fulfillment half of finalizePaidOrder, on a caller-owned connection. |
| **finalizePaidOrder** | 662 | function | 2 | Promotes an online order from "pending_payment" to a real order once payment is confirmed. |

### lib/shop/order-totals.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **computeOrderTotals** | 6 | function | 3 | Single formula for order money so the admin builder and the storefront checkout cannot drift (H7). |

### lib/shop/stock-ledger.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **recordStockMovement** | 9 | function | 8 |  |

### scripts/recompute-orders-count.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 29 | function | 1 | Same connection conventions as scripts/db-setup.mjs. |
| productIdArg | 60 | function | 1 |  |
| realCountSql | 70 | function | 1 | Real purchase count per product, as a correlated subquery — the same predicate as lib/shop/purchase-count.ts (COUNT DISTINCT order_id: one… |

## customers — Покупатели и кабинет

### app/(shop)/account/(protected)/addresses/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 9 | function | 0 |  |
| **AddressesPage** | 15 | component | 0 |  |

### app/(shop)/account/(protected)/favorites/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 7 | function | 0 |  |
| **AccountFavoritesPage** | 21 | component | 0 | Favorites inside the account area — the account nav used to point at the standalone /favorites page, which navigated the shopper out of the… |

### app/(shop)/account/(protected)/layout.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AccountLayout** | 15 | component | 0 |  |

### app/(shop)/account/(protected)/orders/[id]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| InfoRow | 19 | component | 1 |  |
| **generateMetadata** | 39 | function | 0 |  |
| **MyOrderDetailPage** | 45 | component | 0 |  |

### app/(shop)/account/(protected)/orders/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 15 | function | 0 |  |
| **MyOrdersPage** | 21 | component | 0 |  |

### app/(shop)/account/(protected)/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 14 | function | 0 |  |
| **AccountDashboardPage** | 20 | component | 0 |  |

### app/(shop)/account/(protected)/profile/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 8 | function | 0 |  |
| **AccountProfilePage** | 14 | component | 0 |  |

### app/(shop)/account/layout.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AccountRootLayout** | 8 | component | 0 |  |

### app/(shop)/favorites/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 7 | function | 0 |  |
| **FavoritesPage** | 16 | component | 0 |  |

### app/(shop)/wishlist/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **WishlistRedirectPage** | 5 | component | 0 | Legacy alias: nothing links to /wishlist anymore (the tab points to /favorites). |

### app/actions/addresses.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| mapRow | 40 | function | 1 |  |
| **getUserAddresses** | 58 | function | 2 | List the current user's saved addresses (default first, then newest). |
| **saveUserAddress** | 69 | function | 2 | Create or update an address. |
| **deleteUserAddress** | 221 | function | 2 |  |
| **setDefaultAddress** | 237 | function | 1 |  |

### app/actions/customers.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getCustomers** | 46 | function | 1 |  |
| correctedSales | 130 | function | 1 | orders_count / total_turnover only ever grow: a cancelled or refunded order stays in them. |
| isUniqueViolation | 141 | function | 2 |  |
| validate | 150 | function | 2 |  |
| cleanContacts | 205 | function | 2 |  |
| **createCustomer** | 212 | function | 1 |  |
| **updateCustomer** | 250 | function | 1 |  |
| **deleteCustomer** | 304 | function | 1 |  |
| **addCustomerTag** | 316 | function | 1 |  |
| **removeCustomerTag** | 339 | function | 1 |  |

### app/actions/favorites.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isProductId | 13 | function | 4 |  |
| **getFavoriteProducts** | 17 | function | 1 | Resolve full product data for the given favorite ids. |
| **getFavoriteIds** | 29 | function | 2 |  |
| **addFavorite** | 42 | function | 1 |  |
| **removeFavorite** | 55 | function | 1 |  |
| **getUnavailableFavoriteIds** | 66 | function | 1 | Guest favorites the list will not show: hidden or deleted since they were added. |
| **mergeFavorites** | 79 | function | 1 | Merge guest favorites (kept in localStorage) into the account on login. |

### app/actions/recently-viewed.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getRecentlyViewedProducts** | 11 | function | 2 | Resolves full product data for a "recently viewed" id list kept purely in the visitor's own localStorage (no account/DB storage — same gues… |

### app/admin/customers/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CustomersPage** | 9 | component | 0 |  |

### components/customers/customer-dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| newRow | 36 | function | 1 |  |
| **CustomerDialog** | 41 | component | 1 |  |

### components/customers/customers-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| scoreColor | 82 | function | 1 |  |
| formatMoney | 88 | function | 1 |  |
| formatDate | 94 | function | 1 |  |
| **CustomersManager** | 99 | component | 1 |  |

### components/shop/account-nav.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AccountNav** | 36 | component | 1 | Account navigation. A plain vertical list on all sizes — one full-width row per section, icon left, label on one line, chevron right (mobil… |

### components/shop/account/account-ui.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SectionHeader** | 6 | component | 6 | Unified section heading: title + optional description + optional right-side action. |
| **EmptyState** | 29 | component | 4 | Unified empty state: centered icon, title, description and an optional CTA. |

### components/shop/account/quick-links.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AccountQuickLinks** | 10 | component | 1 | Tile shortcuts to the main account sections, shown on the dashboard. |

### components/shop/account/stat-cards.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| StatCard | 9 | component | 1 |  |
| **AccountStatCards** | 45 | component | 1 | Dashboard summary cards: order count, total purchase sum, active promo codes. |

### components/shop/account/utils.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **initials** | 4 | function | 2 | Two-letter initials from a display name, falling back to the email local part. |
| **formatKyivDate** | 12 | function | 2 | Format a date in the shop's timezone (Europe/Kyiv). |
| **formatKyivDateTime** | 20 | function | 1 | Format a date+time in the shop's timezone (Europe/Kyiv). |

### components/shop/favorite-button.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FavoriteButton** | 8 | component | 2 |  |

### components/shop/favorites-grid.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FavoritesGrid** | 15 | component | 2 |  |

### components/shop/recently-viewed.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **RecentlyViewed** | 16 | component | 1 | Mounted once on the product page. |

### lib/customers/link.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **findOrCreateCustomerByPhone** | 11 | function | 3 | The customer with this phone, created when there is none. |

### lib/customers/sales.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getCustomerSales** | 14 | function | 1 | Sales of the given customers, from their linked orders. |

### lib/shop/favorites-context.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readIds | 36 | function | 2 |  |
| readGuestIds | 48 | function | 1 |  |
| **FavoritesProvider** | 50 | component | 1 |  |
| **useFavorites** | 160 | hook | 4 |  |

### lib/shop/recently-viewed.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readIds | 9 | function | 2 |  |
| **recordProductView** | 23 | function | 1 | Records a product view: moves the id to the front, dedupes, caps the list. |
| **getRecentlyViewedIds** | 36 | function | 2 | Returns recently viewed ids, most-recent-first, excluding the product currently being displayed (no point recommending the page you're on). |

## reviews — Отзывы и вопросы

### app/actions/feedback.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| attachProductNames | 30 | function | 4 |  |
| **getReviews** | 43 | function | 1 |  |
| **getPublicApprovedReviews** | 63 | function | 1 | Public, unauthenticated surface for /api/reviews (storefront/external consumers): always approved-only and never includes the reviewer's em… |
| **getReviewsStats** | 96 | function | 1 |  |
| requireExistingProduct | 111 | function | 2 |  |
| parseRating | 120 | function | 1 |  |
| **createReview** | 125 | function | 1 |  |
| **setReviewStatus** | 166 | function | 3 |  |
| **replyToReview** | 176 | function | 3 |  |
| deletePhotos | 189 | function | 2 | Photos of a customer are used by that one review only. |
| **removeReviewPhoto** | 196 | function | 1 | Takes one unsuitable photo off a review without rejecting its text. |
| **deleteReview** | 209 | function | 2 |  |
| **getQuestions** | 227 | function | 1 |  |
| **getPublicAnsweredQuestions** | 245 | function | 2 | Public, unauthenticated surface for /api/questions — always answered-only and never includes the asker's email. |
| **getQuestionsStats** | 274 | function | 1 |  |
| **createQuestion** | 288 | function | 1 |  |
| **answerQuestion** | 317 | function | 3 |  |
| **deleteQuestion** | 331 | function | 3 |  |

### app/admin/reviews/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ReviewsPage** | 14 | component | 0 |  |

### app/api/questions/[id]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PATCH** | 8 | route-handler | 0 |  |
| **DELETE** | 25 | route-handler | 0 |  |

### app/api/questions/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 7 | route-handler | 0 |  |
| **POST** | 27 | route-handler | 0 |  |

### app/api/reviews/[id]/photos/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **POST** | 18 | route-handler | 0 | One photo for a review that has just been sent and is not moderated yet. |

### app/api/reviews/[id]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PATCH** | 8 | route-handler | 0 |  |
| **DELETE** | 29 | route-handler | 0 |  |

### app/api/reviews/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 7 | route-handler | 0 |  |
| **POST** | 27 | route-handler | 0 |  |

### app/api/v1/products/[slug]/questions/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| stripToPlainText | 23 | function | 1 | Local plain-text stripper for question text (3.4.109, #7). |
| **GET** | 50 | route-handler | 0 | Public product Q&A for the store REST API v1 (Android shop app). |
| **POST** | 96 | route-handler | 0 |  |

### app/api/v1/products/[slug]/reviews/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| stripToPlainText | 28 | function | 1 | Local plain-text stripper for review bodies (3.4.109, #7). |
| parseListParams | 37 | function | 1 |  |
| **GET** | 68 | route-handler | 0 | Public review list (REST API v1, Android shop app). |
| **POST** | 111 | route-handler | 0 | Submit a review (REST API v1, Android shop app). |

### components/feedback/feedback-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tpl | 63 | function | 3 |  |
| **FeedbackManager** | 70 | component | 1 |  |
| StoreReply | 436 | component | 1 | The shop's public answer: written once, then shown with a button to correct it. |
| StatCard | 501 | component | 1 |  |
| FilterChip | 531 | component | 1 |  |
| Stars | 554 | component | 1 |  |
| StatusBadge | 567 | component | 1 |  |
| EmptyState | 574 | component | 1 |  |
| Pagination | 583 | component | 1 |  |

### components/shop/google-reviews-optin.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| estimatedDeliveryDate | 24 | function | 1 |  |
| **GoogleReviewsOptIn** | 35 | component | 2 | Renders the Google Customer Reviews opt-in on the order confirmation screen. |

### components/shop/product-questions.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductQuestions** | 22 | component | 2 |  |

### components/shop/product-reviews.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| uploadPhotos | 37 | function | 1 | One request per photo, so a bad one does not take the others down. |
| Stars | 48 | component | 1 |  |
| **ProductReviews** | 61 | component | 2 |  |

### components/shop/template-preview.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TemplatePreview** | 6 | component | 2 | Tiny wireframe of a template's home page in its own colours and shapes. |
| Lines | 31 | component | 1 |  |
| Header | 41 | component | 1 |  |
| Tiles | 52 | component | 1 |  |

### lib/shop/review-photos.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **reviewUploadKey** | 6 | function | 1 | Lets the author, and nobody else, add photos to the review just written. |
| **isReviewUploadKey** | 7 | function | 1 |  |

### lib/shop/review-summary.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **summarizeReviews** | 14 | function | 2 | Review summary derived from the approved-reviews list. |

## content — Контент: страницы и статьи

### app/(shop)/[slug]/[...rest]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ShopUnknownRoute** | 4 | component | 0 | An unknown address of several parts gets the 404 inside the shop frame, like a short one. |

### app/(shop)/[slug]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| goElsewhere | 16 | function | 2 | An address without a page: its twin, a product under its old address, or a real 404. |
| **generateMetadata** | 28 | function | 0 |  |
| **InfoPage** | 58 | component | 0 |  |

### app/(shop)/articles/[slug]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 19 | function | 0 |  |
| **ArticleDetailPage** | 48 | component | 0 |  |

### app/(shop)/articles/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 14 | function | 0 |  |
| **ArticlesPage** | 26 | component | 0 |  |

### app/(shop)/p/[slug]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 12 | function | 0 |  |
| **LegalPage** | 31 | component | 0 |  |

### app/actions/articles.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| titleMatches | 40 | function | 2 |  |
| listArticleCategories | 45 | function | 3 |  |
| **getArticleCategories** | 49 | function | 1 |  |
| **getArticles** | 60 | function | 1 | SECURITY: this admin listing (default status 'all') had no permission check, even though it's directly reachable as a server action regardl… |
| **getArticleById** | 82 | function | 1 |  |
| **getPublicPublishedArticles** | 92 | function | 1 | Public, unauthenticated equivalents for /api/articles — always published-only, never draft content. |
| **getPublicPublishedArticleById** | 120 | function | 1 |  |
| ensureSlug | 129 | function | 2 |  |
| validate | 136 | function | 2 |  |
| **createArticle** | 176 | function | 2 |  |
| **updateArticle** | 217 | function | 2 |  |
| **toggleArticleStatus** | 270 | function | 1 |  |
| **toggleArticleFeatured** | 287 | function | 1 |  |
| **deleteArticle** | 296 | function | 2 |  |

### app/actions/pages.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| titleMatches | 40 | function | 2 |  |
| **getPages** | 50 | function | 1 | SECURITY: this admin listing (default status 'all') had no permission check, even though it's directly reachable as a server action regardl… |
| **getPageById** | 68 | function | 1 |  |
| **getPublicPublishedPages** | 76 | function | 1 | Public, unauthenticated equivalents for /api/pages — always published-only, never draft content. |
| **getPublicPublishedPageById** | 96 | function | 1 |  |
| ensureSlug | 105 | function | 2 |  |
| validate | 114 | function | 2 |  |
| **createPage** | 146 | function | 2 |  |
| **updatePage** | 179 | function | 2 |  |
| **togglePageStatus** | 224 | function | 1 |  |
| **deletePage** | 241 | function | 2 |  |

### app/admin/articles/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ArticlesPage** | 9 | component | 0 |  |

### app/admin/pages/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PagesPage** | 9 | component | 0 |  |

### app/api/articles/[id]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 9 | route-handler | 0 |  |
| **PUT** | 20 | route-handler | 0 |  |
| **DELETE** | 37 | route-handler | 0 |  |

### app/api/articles/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 10 | route-handler | 0 |  |
| **POST** | 46 | route-handler | 0 |  |

### app/api/pages/[id]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 9 | route-handler | 0 |  |
| **PUT** | 20 | route-handler | 0 |  |
| **DELETE** | 37 | route-handler | 0 |  |

### app/api/pages/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 9 | route-handler | 0 |  |
| **POST** | 32 | route-handler | 0 |  |

### components/articles/article-editor-dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ArticleEditorDialog** | 55 | component | 1 |  |

### components/articles/articles-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ArticlesManager** | 68 | component | 1 |  |

### components/pages/page-editor-dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PageEditorDialog** | 51 | component | 1 |  |

### components/pages/pages-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PagesManager** | 63 | component | 1 |  |

### components/shop/article-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ArticleCard** | 8 | component | 3 |  |

### lib/shop/articles.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getPublishedArticleCategories** | 25 | function | 1 | Categories that have at least one published article, with counts. |
| **getPublishedArticles** | 40 | function | 2 |  |
| **getArticleBySlug** | 89 | function | 2 | cache(): the page and its metadata share one read, so a visit is one view. |
| **getRelatedArticles** | 131 | function | 1 |  |

### lib/shop/pages.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| demoRu | 36 | function | 1 |  |
| **getPublishedLegalPages** | 44 | function | 1 |  |
| **getMenuPages** | 59 | function | 1 | Pages with "Show in menu" on. |
| **getPageBySlug** | 77 | function | 4 |  |
| firstPublished | 104 | function | 2 |  |
| **twinPage** | 113 | function | 1 | Address of the contacts, returns or delivery page of this shop, null when it has none. |
| **pageTwinOf** | 118 | function | 1 | For an address without a page: the same page under the address this shop has it at. |

### scripts/seed-articles.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| main | 242 | function | 1 |  |

## media — Файлы и изображения

### app/actions/media.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| assertPicturePermission | 13 | function | 1 | The library also opens from the picture field of a category and of a modal window. |
| **getMedia** | 20 | function | 3 |  |
| **updateMediaAlt** | 26 | function | 1 |  |
| **deleteMedia** | 41 | function | 1 |  |
| **backfillMediaAction** | 60 | function | 1 |  |

### app/actions/storage.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **testStorageConnection** | 24 | function | 1 | Test the S3 settings currently in the form (before saving). |
| **getLocalPhotosInfo** | 36 | function | 1 |  |
| **migrateLocalPhotosToS3** | 59 | function | 1 | One chunk of the photo migration. |
| rewritePhotoUrls | 113 | function | 1 | Points every stored photo address at the bucket, in any text or JSON column: photos also live inside descriptions, article texts and old or… |
| referencedPhotoNames | 150 | function | 1 | File names mentioned anywhere in the database, in any column of any table: photos also live inside descriptions, article texts and old orde… |
| unusedLocalPhotos | 174 | function | 2 |  |
| isUsedPhoto | 183 | function | 1 |  |
| **getUnusedLocalPhotosInfo** | 190 | function | 1 |  |
| **deleteUnusedLocalPhotos** | 211 | function | 1 | Delete local photo files that nothing in the database references, one chunk per call. |

### app/admin/media/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **MediaPage** | 7 | component | 0 |  |

### app/api/admin/upload/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| mayUpload | 14 | function | 1 |  |
| loadSharp | 22 | function | 1 |  |
| **POST** | 31 | route-handler | 0 |  |

### app/api/media/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 11 | route-handler | 0 | Same-origin image proxy for Prom.ua photos used in JSON-LD, Open Graph and the Google Merchant feed. |

### app/uploads/[...path]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 12 | route-handler | 0 |  |

### app/uploads/[...path]/serve-local.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| resolveSafe | 22 | function | 1 |  |
| **serveLocalUpload** | 31 | function | 1 |  |

### components/media/media-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **MediaManager** | 17 | component | 1 |  |

### components/media/media-picker.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **MediaPickerButton** | 21 | component | 2 | "From library" button + picker dialog; calls onPick with the photo URL. |

### lib/api/blob-url.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isOwnBlobUrl** | 10 | function | 3 | True only for URLs that actually live in this project's Vercel Blob store. |

### lib/api/image-kind.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **mimeForImageKind** | 24 | function | 2 |  |
| **extForImageKind** | 28 | function | 1 |  |
| **detectImageKind** | 36 | function | 3 | Magic-byte sniff. Returns null when the buffer is not a recognised still image — HTML/SVG/PDF prefixed with a fake Content-Type must not pa… |

### lib/api/proxy-image.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **fetchAllowedImage** | 24 | function | 2 | Fetch an allow-listed image for `/api/media` (and email). |
| **proxyImageResponse** | 99 | function | 2 | Shared GET handler for the image-proxy routes (/api/media, /api/email-image). |

### lib/media.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **registerMedia** | 21 | function | 1 | Register an uploaded photo (no-op when the URL is already known). |
| **listMedia** | 28 | function | 1 |  |
| **backfillMedia** | 56 | function | 1 | Pull existing product/category photo URLs into the library so shops that uploaded photos before the library existed see them all. |
| **isMediaInUse** | 84 | function | 1 | Whether anything in the shop still shows this photo. |

### lib/shop/own-image-url.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isPromCdn | 4 | function | 2 |  |
| proxyPromPath | 9 | function | 4 |  |
| **isProxiedMedia** | 26 | function | 36 | True when `&lt;Image>` must skip the optimizer: a query string on `/api/media`, or a host it does not know. |
| **cardThumbUrl** | 42 | function | 1 | The 400px copy stored next to an imported photo, on the local disk or in the S3 bucket (which has no optimizer, so a card would load the or… |
| **storefrontMediaUrl** | 52 | function | 5 | Serve Prom.ua photos from our origin so JSON-LD / Merchant Center / OG don't advertise a marketplace CDN. |
| **promMediaPath** | 68 | function | 3 | Listing/gallery `&lt;Image>` src. |
| **promMediaPathList** | 74 | function | 1 |  |
| **galleryMediaPath** | 79 | function | 5 | Product page gallery — 1000px Prom derivative, same-origin proxy. |
| **galleryMediaPathList** | 85 | function | 2 |  |
| **rewritePromHtmlImages** | 95 | function | 1 | Prom import leaves raw `&lt;img src="https://images.prom.ua/...">` in product HTML. |

### lib/storage.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generatedFileName** | 25 | function | 1 |  |
| **isS3Configured** | 29 | function | 7 |  |
| **storagePublicBase** | 33 | function | 4 |  |
| **s3ObjectUrl** | 38 | function | 3 | Public URL for an object key in the configured bucket. |
| **s3KeyFromUrl** | 43 | function | 3 | Object key for a URL previously produced by this driver, or null. |
| s3Client | 51 | function | 8 |  |
| **getStorageSettings** | 66 | function | 8 |  |
| **putImage** | 76 | function | 2 | Store an already-validated image body and return its public URL. |
| **putImageNamed** | 81 | function | 2 | putImage with a caller-chosen file name (Prom import thumbnail pairs). |
| **findStoredImage** | 120 | function | 1 | URL of a photo with this file name when the current storage already has it. |
| **readStoredImage** | 140 | function | 2 | Bytes of a photo from the local disk or the configured bucket, or null. |
| **deleteImage** | 157 | function | 3 | Delete an image previously stored by putImage(). |
| **testS3Connection** | 184 | function | 1 | Verify S3 credentials with a head-bucket + tiny put/delete round-trip. |
| **listLocalPhotos** | 203 | function | 4 | Photo files currently on the local disk (for the migration tool). |
| **deleteLocalPhoto** | 219 | function | 1 | Delete one photo file from the local disk by bare file name. |
| **copyLocalPhotoToS3** | 230 | function | 1 | Upload one local file to the configured S3 bucket under the same name. |
| backupBucket | 257 | function | 1 | Off-site copies go to their own bucket (BACKUP_S3_BUCKET) with the photo storage credentials. |
| listKeys | 269 | function | 1 |  |
| **uploadBackupOffsite** | 287 | function | 1 | Uploads the finished dump and any local photo the bucket does not have yet, then removes the dumps `staleDumps` picks. |

### scripts/migrate-images-to-blob.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isBlob | 14 | function | 1 |  |
| migrateUrl | 21 | function | 1 |  |

## catalog — Каталог и товары

### app/(shop)/catalog/loading.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| Skeleton | 1 | component | 1 |  |
| **CatalogLoading** | 6 | component | 0 | Loading skeleton for the catalog page. |

### app/(shop)/catalog/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 16 | function | 0 |  |
| parseParams | 58 | function | 1 |  |
| **CatalogPage** | 79 | component | 0 |  |

### app/(shop)/category/[slug]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| loadCategory | 20 | function | 2 |  |
| **generateMetadata** | 22 | function | 0 |  |
| **CategoryPage** | 71 | component | 0 |  |

### app/(shop)/product/[slug]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| loadProduct | 50 | function | 2 | Deduped per request: generateMetadata and the page share a single DB read. |
| plainText | 52 | function | 2 |  |
| buildUniqueSeoDescription | 63 | function | 2 | Builds a unique SEO description from structured product data when the admin-written description is empty. |
| resolveLegacyNumericSlug | 100 | function | 1 | Old links were `/product/&lt;numeric id>` — keep them working by resolving to the current slug instead of 404ing bookmarks/backlinks/indexed s… |
| **generateMetadata** | 109 | function | 0 |  |
| **ProductPage** | 150 | component | 0 |  |

### app/actions/admin-search.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **adminSearch** | 14 | function | 1 | Ctrl+K global search: products by name/SKU, orders by number/customer. |
| **activeOrdersState** | 56 | function | 1 | Orders staff can work on, for the new-order sound in the open admin: their number and the newest one, as a cancellation can hide a new orde… |

### app/actions/catalog.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **loadMoreProducts** | 14 | function | 1 | Server action used by the client-side "show more" list to fetch the next page of products. |

### app/actions/categories.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getCategories** | 19 | function | 4 | SECURITY: no permission check — reachable directly as a server action regardless of which page imports it, exposing hidden/invisible catego… |
| validate | 48 | function | 2 |  |
| lockCategoryTree | 70 | function | 3 | Tree edits run one at a time: two parallel moves could form a cycle, a parallel delete an orphan. |
| assertParentExists | 74 | function | 2 |  |
| generateUniqueCategorySlug | 86 | function | 2 | Unique category slug (fix 4): the old bare `slugify` let two categories share one slug. |
| **createCategory** | 108 | function | 1 |  |
| getCategoryAncestorIds | 141 | function | 2 | Ids of the category's parent, grandparent, … |
| unlinkFormerParents | 162 | function | 1 | The product form links a product to its category and to every parent of it. |
| getCategoryDescendantIds | 196 | function | 2 | All descendant category ids (children, grandchildren, …) via visited-set BFS. |
| **updateCategory** | 216 | function | 1 |  |
| **deleteCategory** | 272 | function | 1 |  |
| **toggleCategoryVisibility** | 295 | function | 1 |  |

### app/actions/groups.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| assertCanReadGroups | 22 | function | 3 | The product form shows them too, and the "Manager" role has no access to the section itself. |
| **getGroups** | 30 | function | 3 | SECURITY: these three reads had no permission check — reachable directly as server actions regardless of which page imports them. |
| **getSiteGroups** | 47 | function | 2 |  |
| **getMarketplaceCategories** | 52 | function | 2 |  |
| validate | 66 | function | 2 |  |
| generateUniqueGroupSlug | 86 | function | 2 | Unique group slug (fix 3): the old bare `slugify` let two groups share one slug. |
| **createGroup** | 108 | function | 1 |  |
| **updateGroup** | 129 | function | 1 |  |
| **deleteGroup** | 174 | function | 1 |  |
| **toggleGroupActive** | 211 | function | 1 |  |

### app/actions/import.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getImportTasks** | 32 | function | 1 |  |
| **deleteImportTask** | 41 | function | 1 |  |
| updateImportedProduct | 62 | function | 1 | Updates one product and journals the stock change. |
| mergeErrorLog | 108 | function | 1 | The log of the earlier batches plus the new lines, 50 at most. |
| **runImport** | 113 | function | 1 |  |

### app/actions/products.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getProducts** | 57 | function | 1 |  |
| **getProduct** | 134 | function | 2 |  |
| validateProduct | 224 | function | 2 |  |
| cleanOptions | 295 | function | 2 | Clean/validate the option axes, dropping empty names and values. |
| cleanVariants | 311 | function | 4 | Keep only variants whose options match the defined axes and have a valid non-negative price. |
| toProductRow | 330 | function | 3 |  |
| resolveStock | 403 | function | 1 | The form submits the stock it was opened with, so units sold meanwhile would come back on save. |
| syncRelations | 450 | function | 3 |  |
| skuConflictError | 552 | function | 2 |  |
| **createProduct** | 557 | function | 1 |  |
| **updateProduct** | 601 | function | 1 |  |
| **softDeleteProducts** | 673 | function | 1 |  |
| **setProductsVisibility** | 693 | function | 2 |  |
| **bulkSetProductCharacteristics** | 712 | function | 1 | Bulk brand + characteristics: upsert the given name→value pairs for every selected product. |
| withSuffix | 774 | function | 1 | Appends a suffix without exceeding the column length. |
| **duplicateProduct** | 778 | function | 1 |  |
| **getTrashedProducts** | 867 | function | 1 | SECURITY: was missing the same 'trash' permission check that guards restoreProducts/permanentlyDeleteProducts/emptyTrash below. |
| **restoreProducts** | 876 | function | 1 |  |
| deleteTrashed | 888 | function | 2 | Deletes products that are in the trash (all of them, or the given ids) with their links. |
| **permanentlyDeleteProducts** | 906 | function | 1 |  |
| **getLowStockProducts** | 922 | function | 1 | Business alert: visible products that are running out of stock. |
| **emptyTrash** | 949 | function | 1 |  |
| uniqueIds | 961 | function | 9 |  |
| splitVariantProducts | 968 | function | 5 | BUGFIX: products with variants_enabled derive price/quantity from the variant matrix (MIN/SUM) — writing the aggregates directly desyncs th… |
| **updateProductPrice** | 986 | function | 2 | Inline price edit from the products table (single product, no variant matrix). |
| **updateProductStock** | 1011 | function | 2 | Inline stock edit from the products table (single product, absolute value). |
| **bulkSetProductPrice** | 1073 | function | 1 |  |
| **bulkSetProductDiscount** | 1107 | function | 1 | Bulk discount: percent 1-99 sets old_price = current price (kept if a higher old price already exists) and price = base * (1 - percent/100)… |
| **bulkAdjustProductStock** | 1151 | function | 1 |  |
| **bulkSetProductCategory** | 1218 | function | 1 |  |
| **getStockMovements** | 1239 | function | 1 |  |

### app/admin/categories/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CategoriesPage** | 7 | component | 0 |  |

### app/admin/groups/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GroupsPage** | 7 | component | 0 |  |

### app/admin/import/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ImportPage** | 9 | component | 0 |  |

### app/admin/products/[id]/edit/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **EditProductPage** | 13 | component | 0 |  |

### app/admin/products/new/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NewProductPage** | 8 | component | 0 |  |

### app/admin/products/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductsPage** | 18 | component | 0 |  |

### app/admin/trash/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TrashPage** | 7 | component | 0 |  |

### app/api/admin/products/export/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 10 | route-handler | 0 |  |

### app/api/search/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 7 | route-handler | 0 |  |

### app/api/v1/categories/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 14 | route-handler | 0 | Public category list for the store REST API v1 (Android shop app). |

### app/api/v1/products/[slug]/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 18 | route-handler | 0 | Public product detail for the store REST API v1 (Android shop app). |

### app/api/v1/products/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 26 | route-handler | 0 | Public catalog list for the store REST API v1 (Android shop app). |

### components/admin/demo-catalog-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DemoCatalogCard** | 22 | component | 1 |  |

### components/admin/global-search.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GlobalSearch** | 14 | component | 1 | Ctrl+K (Cmd+K) search across admin sections, products and orders. |

### components/categories-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CategoriesManager** | 86 | component | 1 |  |

### components/groups-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GroupsManager** | 72 | component | 1 |  |

### components/import-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tpl | 42 | function | 3 |  |
| parseXML | 49 | function | 1 |  |
| statusConfig | 61 | function | 1 |  |
| PromImportCard | 80 | component | 1 | Import an entire Prom.ua shop by URL: scrapes every product (photos, descriptions, categories, characteristics) straight from the public st… |
| RozetkaImportCard | 213 | component | 1 | Import a Rozetka seller's goods by URL — same polled-batch shape as Prom. |
| **ImportManager** | 343 | component | 1 |  |

### components/products/category-cascader.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CategoryCascader** | 24 | component | 1 | Cascading category picker: the admin drills down level by level (root -> child -> ... |

### components/products/image-uploader.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| uploadToBlob | 16 | function | 2 | Removing a photo from a form only drops the link: the form may not be saved and other products may use the file. |
| **ImageUploader** | 30 | component | 4 |  |
| **reorderItems** | 132 | function | 1 | Pure reorder helper for the gallery drag-and-drop: moves the item at `from` to position `to`, shifting the rest. |
| **ImageGalleryUploader** | 140 | component | 1 |  |

### components/products/inline-edit-cell.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **parsePriceInput** | 15 | function | 2 | Parse a localized price input: strips spaces, accepts a comma as the decimal separator. |
| **parseStockInput** | 21 | function | 1 | Parse a stock quantity input: integer, truncates any decimal part. |
| **InlineEditCell** | 49 | component | 1 | Click-to-edit table cell: renders `display` as a button, swaps to a numeric input on click. |

### components/products/product-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductForm** | 124 | component | 2 |  |

### components/products/product-variants-editor.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| labelFor | 32 | function | 1 |  |
| OptionValuesInput | 39 | component | 1 | Keeps the text as typed: rebuilt from the values it lost every comma and space. |
| **ProductVariantsEditor** | 69 | component | 1 |  |

### components/products/products-table.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatPrice | 100 | function | 1 |  |
| **ProductsTable** | 107 | component | 1 |  |

### components/products/stock-history.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StockHistory** | 23 | component | 1 |  |

### components/shop/catalog-categories-mobile.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CatalogCategoriesMobile** | 25 | component | 1 | Mobile-only catalog view: a searchable, collapsible directory of top-level categories with their subcategories. |

### components/shop/catalog-toolbar.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CatalogToolbar** | 24 | component | 1 |  |

### components/shop/catalog-view.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CatalogView** | 14 | component | 2 | Filters and goods of the catalog and of a category, laid out as chosen in the constructor. |

### components/shop/category-mega-menu.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **CategoryMegaMenu** | 25 | component | 2 | Desktop category dropdown, zhuk.ua style: a "Каталог" trigger opens a two-pane panel — a fixed-width vertical list of all top-level categor… |

### components/shop/infinite-products.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **InfiniteProducts** | 24 | component | 2 | Renders a product grid with a "Show more" button. |

### components/shop/product-card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductCard** | 26 | component | 8 |  |

### components/shop/product-description.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductDescription** | 5 | component | 1 | Server only: the HTML cleaner must not travel to the browser with every product page. |

### components/shop/product-dimensions.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductDimensions** | 9 | component | 1 | A piece of furniture as a box with its sizes, and whether it fits the free place of the customer. |
| Box | 65 | component | 1 | Proportions follow the real piece; very flat or long ones are kept readable. |

### components/shop/product-gallery.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductGallery** | 24 | component | 1 |  |
| Lightbox | 302 | component | 1 |  |

### components/shop/product-purchase-panel.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **variantLabel** | 35 | function | 1 |  |
| matchVariant | 42 | function | 1 | Finds the variant matching every selected axis, if fully chosen. |
| **ProductPurchasePanel** | 67 | component | 1 |  |

### components/shop/product-sticky-buy-bar.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductStickyBuyBar** | 29 | component | 1 | Desktop-only sticky buy bar (hidden lg:flex). |

### components/shop/product-tabs.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProductTabs** | 18 | component | 1 |  |

### components/shop/product-variant-selector.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| valueHasStock | 17 | function | 1 | Returns true if choosing `value` for `optionName` can still lead to at least one in-stock variant, given the other currently selected axes. |
| **ProductVariantSelector** | 37 | component | 2 |  |

### components/shop/search-box.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| fetcher | 31 | function | 1 |  |
| **SearchBox** | 37 | component | 3 |  |

### components/shop/use-catalog-view.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| subscribe | 6 | function | 1 |  |
| **useCatalogView** | 15 | hook | 2 | The visitor's own choice when the owner allows one. |

### components/trash-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TrashManager** | 47 | component | 1 |  |

### lib/csv.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **csvCell** | 10 | function | 1 | Escape a value for CSV: wrap in quotes and double any inner quotes. |

### lib/import-csv.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **decodeFeedFile** | 32 | function | 1 | Text of an uploaded price list. |
| **feedItemRow** | 47 | function | 1 | One product of an XML price list; understands our tags and the YML ones Prom exports. |
| **parseCSV** | 113 | function | 1 |  |
| **parseFeedNumber** | 200 | function | 1 | Number from a price list: "1 299,50", "1299.5", "1.299,50" and "1,299.50". |
| **isImportActive** | 212 | function | 2 | An import that still works, or stopped so recently that it may be continued by an open page. |

### lib/product-slug.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **withSlugRetry** | 26 | function | 16 | Runs `attempt(slug)`; on a unique-violation retries with an incremented numeric suffix (base-2, base-3, ...). |
| **generateUniqueSlug** | 65 | function | 6 | Generates the human-readable `/product/&lt;slug>` URL segment from the product name, disambiguating same-name products with a numeric suffix (… |

### lib/products/bulk-characteristics.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizeBulkCharacteristics** | 26 | function | 1 | Normalize raw drawer input into a clean upsert list. |
| **planCharacteristicUpserts** | 52 | function | 1 | Plan per-product upserts: match updates against existing characteristics case-insensitively by name. |

### lib/products/match-variants.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **matchVariants** | 4 | function | 3 | For each incoming variant, the stored row it updates: by options, then by SKU, each row once. |

### lib/products/sku-conflict.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **findSkuConflict** | 20 | function | 2 | A SKU the form adds that another product already has. |

### lib/products/variant-matrix.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| buildCombinations | 5 | function | 2 | Cartesian product of every axis's values: one entry per combination. |
| **sameOptions** | 15 | function | 3 |  |
| overlaps | 21 | function | 1 | Agrees on every axis both have, and they have at least one in common. |
| **generateVariants** | 31 | function | 1 | Rebuilds the matrix after the axes changed, keeping what was typed. |
| **variantProblem** | 58 | function | 1 | Why saving would silently lose variants: the server drops such rows. |

### lib/products/variant-sku-match.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **variantSkuMatches** | 9 | function | 5 | The product has a variant whose SKU matches the ILIKE pattern (escaped with escapeLikeWildcards). |

### lib/shop/backfill-product-sizes.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| run | 102 | function | 1 |  |
| **ensureProductSizesBackfill** | 115 | function | 1 |  |

### lib/shop/catalog-paging.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizeCatalogPaging** | 10 | function | 2 |  |

### lib/shop/catalog-search.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **catalogSearchQuery** | 10 | function | 2 | Split a shopper query into AND-tokens. |
| **searchTokens** | 14 | function | 3 |  |
| **facetLabel** | 98 | function | 1 |  |
| **isFacetKey** | 108 | function | 1 |  |
| escapeFacet | 114 | function | 1 | Values may hold the separators themselves ("2,5 кВт"). |
| unescapeFacet | 115 | function | 1 |  |
| **parseCharFilters** | 118 | function | 3 | URL form: `Розмір:29-33,34-37;Бренд:Bosch` (values comma-separated per name). |
| **serializeCharFilters** | 145 | function | 1 |  |

### lib/shop/catalog-view.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readCatalogView** | 6 | function | 1 |  |
| **rememberCatalogView** | 11 | function | 1 |  |

### lib/shop/category-aliases.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| foldCategoryName | 11 | function | 3 |  |
| **categoryNameCandidates** | 22 | function | 2 |  |
| **categoryNamesMatch** | 29 | function | 2 |  |
| **findAliasedCategory** | 36 | function | 2 | First sibling whose Ukrainian (or Russian) name aliases `nameUk`. |

### lib/shop/category-trail.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **categoryTrail** | 4 | function | 2 | The way to a category from the top, itself included; empty for one the shop does not show. |
| **productTrail** | 14 | function | 1 | A product often lies in a category and in its parent: the longest way says the most. |

### lib/shop/hero-products.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| kind | 4 | function | 1 | "Кабель USB-C 1 м" and "Кабель Lightning" look the same on the first screen. |
| **pickHeroProducts** | 13 | function | 1 | Products for the first screen: never the same photo twice, and different kinds of goods first, so a shop whose best sellers are ten cables… |

### lib/shop/product-path.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **extractProductSlug** | 6 | function | 1 | Extracts the product slug from a storefront path recorded in analytics, e.g. |

### lib/shop/purchase-count.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **realPurchaseCountSql** | 52 | function | 1 | Correlated subquery for the storefront product select: the real purchase count for the product of the current `products` row. |
| **getRealOrdersCount** | 61 | function | 1 | Real purchase count for one product (admin product form cross-check). |

### lib/slug.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **slugify** | 3 | function | 5 |  |

### lib/unique-slug.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ensureUniqueSlug** | 7 | function | 6 | Generate a unique slug, appending -1, -2... |
| **validateTitle** | 24 | function | 2 | Shared title-required validation for articles and pages. |

### lib/xlsx.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| crc32 | 18 | function | 1 |  |
| zipStore | 24 | function | 1 |  |
| xmlEscape | 66 | function | 1 |  |
| columnName | 76 | function | 1 |  |
| **buildXlsx** | 92 | function | 1 |  |

### scripts/seed-100-products.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 6 | function | 1 |  |
| rnd | 23 | function | 4 |  |
| pick | 27 | function | 1 |  |
| shuffle | 28 | function | 1 |  |
| buildOptions | 76 | function | 1 |  |
| combos | 94 | function | 1 | Cartesian product of option values -> variant combos. |
| main | 98 | function | 1 |  |

## settings — Настройки магазина

### app/actions/settings-store.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getStoreSettings** | 62 | function | 0 | Admin-only: full settings including real secrets (SMTP password, DKIM key, Telegram bot token, Google OAuth client secret). |
| **getPublicStoreSettings** | 74 | function | 4 | Public, unauthenticated projection for storefront pages (cart, checkout, one-click buy) and GET /api/v1/store. |
| keepSecret | 83 | function | 1 |  |
| writeStoreSettings | 88 | function | 1 |  |
| validateStoreSettingsInput | 255 | function | 1 | Shape guard for updateStoreSettings input (3.4.109, P3): the old code merged arbitrary admin-supplied JSON into the settings row with no va… |
| **updateStoreSettings** | 292 | function | 3 |  |
| **clearSiteCache** | 362 | function | 1 | Admin "Clear cache" button (Настройки → Система). |
| **getGoogleAuthEnabled** | 384 | function | 3 | Whether the "Sign in with Google" button should be shown on the storefront. |
| **sendTestEmail** | 396 | function | 1 | Sends a test email using the current SMTP settings. |

### app/actions/settings.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| validateMethodConfig | 25 | function | 2 | Delivery/payment method config comes from an admin form, but these actions are reachable directly — validate the shape before it hits the J… |
| **getDeliveryMethods** | 51 | function | 1 | SECURITY: was missing any permission check even though it returns the full `config` column, including the live Nova Poshta apiKey. |
| **updateDeliveryMethod** | 73 | function | 3 |  |
| getNovaPoshtaKey | 142 | function | 2 |  |
| **npSearchCities** | 151 | function | 1 |  |
| **npSearchWarehouses** | 171 | function | 1 |  |
| **getPaymentMethods** | 205 | function | 1 | SECURITY: same gap as getDeliveryMethods() above — was missing a permission check despite returning `config` (bank IBAN/EDRPOU for the "pay… |
| getActivePaymentMethodCodes | 211 | function | 1 | Methods a shopper can really pick: online payment needs a live gateway. |
| **updatePaymentMethod** | 220 | function | 2 |  |

### app/admin/settings/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SettingsPage** | 7 | component | 0 |  |

### app/api/v1/store/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 21 | route-handler | 0 | GET /api/v1/store — public store meta for the Android shop app. |

### components/settings/ads-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdsSection** | 65 | component | 1 |  |
| MerchantFeedFields | 155 | component | 1 |  |
| MerchantFeedUrl | 193 | component | 1 |  |

### components/settings/branding-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BrandingSection** | 64 | component | 1 |  |

### components/settings/contacts-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ContactsSection** | 64 | component | 1 |  |

### components/settings/design-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DesignSection** | 66 | component | 1 |  |
| TemplateGroup | 206 | component | 1 | One group of template cards (niche or base) with mini storefront previews. |

### components/settings/email-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **EmailSection** | 66 | component | 1 |  |

### components/settings/general-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GeneralSection** | 63 | component | 1 |  |

### components/settings/google-auth-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GoogleAuthSection** | 64 | component | 1 |  |

### components/settings/homepage-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **HomepageSection** | 18 | component | 1 |  |

### components/settings/image-field.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ImageField** | 13 | component | 3 |  |

### components/settings/notifications-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NotificationsSection** | 12 | component | 1 |  |

### components/settings/secret-clear.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SecretClear** | 9 | component | 8 | Under a secret field: erases the stored value on the next save. |

### components/settings/seo-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SeoSection** | 64 | component | 1 |  |

### components/settings/settings-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| getSectionGroups | 79 | function | 1 | 15 tabs grouped under six headings so a setting is found by meaning, not by scanning a flat list. |
| secretStored | 131 | function | 1 |  |
| **withoutSecrets** | 136 | function | 1 | What the form shows after a save. |
| **SettingsManager** | 150 | component | 1 |  |

### components/settings/settings-types.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getWeekDays** | 12 | function | 1 |  |
| **getWidgetChannels** | 24 | function | 1 |  |

### components/settings/social-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SocialSection** | 64 | component | 1 |  |

### components/settings/storage-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| formatBytes | 29 | function | 1 |  |
| **StorageSection** | 36 | component | 1 |  |

### components/settings/system-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SystemSection** | 63 | component | 1 |  |

### components/settings/widget-tab.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **WidgetSection** | 64 | component | 1 |  |

### lib/store-settings-normalize.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| asRecord | 431 | function | 7 |  |
| asString | 438 | function | 5 |  |
| asStringOrNull | 442 | function | 1 |  |
| asBool | 448 | function | 3 |  |
| col | 453 | function | 1 |  |
| mergeObject | 459 | function | 1 |  |
| emptySlide | 479 | function | 1 |  |
| **mergeHomeHero** | 488 | function | 1 |  |
| **mergeHomeBenefits** | 521 | function | 1 |  |
| **mergeContact** | 538 | function | 1 |  |
| **normalizeAdsSpend** | 577 | function | 2 | Normalizes the manual ad-spend setting ({ entries: [...] }) written by saveCampaignSpend. |
| mergeSocial | 603 | function | 1 |  |
| **stripSecrets** | 619 | function | 3 |  |
| **projectPublicStoreSettings** | 650 | function | 1 | Public allowlist projection of store settings — the ONLY shape that may leave the server unauthenticated (public pages, GET /api/v1/store,… |
| **clampReminders** | 754 | function | 2 | A number field left empty in the form must not turn into "remind at once". |
| **normalizeStoreSettingsRow** | 769 | function | 3 | Map a live DB row (snake_case from `SELECT *` or camelCase from drizzle) onto DEFAULTS. |

### lib/store-settings.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| ensureStorefrontCacheColumn | 85 | function | 1 |  |
| **readSettingsRow** | 98 | function | 2 |  |
| **getStoreSettingsInternal** | 111 | function | 70 | Full settings including real secrets (SMTP password, DKIM key, Telegram bot token, Google OAuth client secret). |
| **getStoreSettingsOrNull** | 140 | function | 4 | Settings read that distinguishes "no row yet" (fresh store → DEFAULTS, indexable) from "row unreadable" (DB error → null). |

## system — Система: логи, обновления

### app/actions/admin-logs.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getAdminLogs** | 26 | function | 2 | Read the audit log (admin "Логи" tab). |
| **clearAdminLogs** | 83 | function | 1 | Clear logs older than N days (or all when days = 0). |

### app/actions/error-logs.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getErrorLogs** | 19 | function | 2 |  |
| **getErrorLogTags** | 58 | function | 1 |  |
| **setErrorLogResolved** | 66 | function | 1 |  |
| **clearResolvedErrorLogs** | 76 | function | 1 |  |

### app/actions/system-update.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **triggerSelfUpdate** | 22 | function | 1 | Triggers a self-update: asks the `updater` sidecar container (see docker-compose.yml + scripts/updater.py) to `docker compose pull && up -d… |

### app/admin/error-logs/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ErrorLogsPage** | 8 | component | 0 |  |

### app/admin/logs/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminLogsPage** | 7 | component | 0 |  |

### app/admin/updates/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| fetchLatestRelease | 14 | function | 1 |  |
| **UpdatesPage** | 31 | component | 0 |  |

### app/api/health/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GET** | 14 | route-handler | 0 | Health check for hosting platforms / uptime monitors. |

### components/admin-logs/logs-viewer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tpl | 32 | function | 1 |  |
| actionLabels | 39 | function | 1 |  |
| entityLabels | 51 | function | 1 |  |
| formatDate | 80 | function | 1 |  |
| **LogsViewer** | 93 | component | 1 |  |

### components/error-logs/error-logs-viewer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tpl | 36 | function | 1 |  |
| formatDate | 43 | function | 1 |  |
| **ErrorLogsViewer** | 55 | component | 1 |  |

### components/updates/db-schema-panel.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DbSchemaPanel** | 16 | component | 1 |  |

### components/updates/updates-panel.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **UpdatesPanel** | 15 | component | 1 |  |

### lib/audit-log.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **fillAuditTemplate** | 30 | function | 15 | Fills `{{name}}`-style placeholders in an audit-log dictionary string, e.g. |
| **auditLog** | 38 | function | 27 | Fire-and-forget audit logging for the admin center. |
| writeAuditLog | 42 | function | 1 |  |
| **auditBy** | 82 | function | 40 | auditLog() for the common case: the acting admin is known and the message comes from the `auditLog` dictionary section in that admin's lang… |

### lib/server-errors.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| persistErrorLog | 30 | function | 1 | Persist the error to the error_logs table for the admin Error Logs tab. |
| safeTag | 80 | function | 1 |  |
| safeText | 84 | function | 1 |  |
| safeContext | 90 | function | 1 |  |
| describeError | 117 | function | 1 | Class name plus machine code ("error 23505", "TypeError", "Error ECONNREFUSED"). |
| escapeHtml | 129 | function | 1 |  |
| **reportError** | 139 | function | 55 | Reports operational failures without logging exception messages or stacks, which may contain credentials, customer data, or request payload… |
| writeReport | 143 | function | 1 |  |

### lib/version.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizeVersion** | 8 | function | 1 |  |
| parseParts | 12 | function | 1 |  |
| **isNewerVersion** | 22 | function | 1 | true if `latest` is a strictly newer version than `current`. |

## storefront — Витрина: общее

### app/(shop)/layout.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateViewport** | 60 | function | 0 | The bar of the browser in the colour of the template. |
| **ShopLayout** | 65 | component | 0 |  |

### app/(shop)/not-found.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ShopNotFound** | 4 | component | 0 | A missing product, category or page keeps the header, the search and the footer. |

### app/(shop)/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 91 | function | 0 |  |
| **HomePage** | 102 | component | 0 |  |

### app/api/photo/route.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| make | 15 | function | 1 |  |
| **GET** | 34 | route-handler | 0 | A photo of the shop without its empty margins, fitted to a frame: a room fills it, goods on white lose the background. |

### app/error.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isRuPath | 8 | function | 1 |  |
| **ErrorPage** | 35 | component | 0 |  |

### app/global-error.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **GlobalError** | 6 | component | 0 |  |

### app/layout.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 28 | function | 0 |  |
| **RootLayout** | 113 | component | 0 |  |

### app/not-found.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 4 | function | 0 |  |
| **NotFound** | 12 | component | 0 |  |

### components/shop/addresses-manager.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AddressesManager** | 48 | component | 1 | `methods`: codes of the delivery methods the shop has switched on. |

### components/shop/after-locale.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **hasChosenLocale** | 8 | function | 2 |  |
| **localeChosen** | 9 | function | 1 |  |
| **AfterLocale** | 17 | component | 1 | Windows and prize buttons wait until the language is known. |

### components/shop/contact-widget.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| ChatPanel | 16 | component | 1 |  |
| ViberIcon | 19 | component | 1 | Brand glyphs (lucide has no brand icons). |
| TelegramIcon | 28 | component | 1 |  |
| WhatsAppIcon | 36 | component | 1 |  |
| **ContactWidgetButton** | 82 | component | 1 |  |

### components/shop/copy-requisites.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| parseLines | 10 | function | 1 |  |
| **CopyRequisites** | 22 | component | 4 |  |

### components/shop/footer-section.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FooterSection** | 12 | component | 1 | Collapsible footer column. |

### components/shop/frequently-bought-together.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **calcBundleTotal** | 16 | function | 1 | Pure helper — total price of the selected bundle items. |
| needsChoice | 25 | function | 1 |  |
| **FrequentlyBoughtTogether** | 37 | component | 1 | "Frequently bought together" bundle builder (Amazon-style): the current product plus real co-purchase add-ons, each toggleable. |

### components/shop/header-logo.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readTone | 10 | function | 1 |  |
| **HeaderLogo** | 25 | component | 1 | The shop's logo. Dark paint on a dark header (or light on a light one) gets a plate, see `data-tone` in shop-styles.css. |

### components/shop/home-hero-carousel.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **HomeHeroCarousel** | 13 | component | 3 |  |

### components/shop/home-hero.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **HomeHero** | 55 | component | 1 | Home page first screen. The template picks a composition (template-layouts), the art direction paints it. |
| headlineFit | 92 | function | 1 | A long title from the settings gets a smaller size, so the buttons stay on the first screen. |
| Headline | 99 | component | 7 |  |
| HeroCopy | 108 | component | 9 | Badge, headline, text and buttons; the same block in most layouts. |
| Field | 120 | component | 8 | Painted surface of a layout; its colours and shape come from the art direction. |
| heroTiles | 133 | function | 12 | Photos of a layout: the owner's picture first when there is one. |
| Ticker | 138 | component | 1 |  |
| HeroActions | 153 | component | 7 |  |
| Shot | 169 | component | 12 | Photo tile: the owner's hero image, or a product with a link to it. |
| SplitHero | 225 | component | 1 | Magazine spread: text on the left, a framed photo on a tinted page. |
| PanelHero | 251 | component | 1 | Rounded pastel panel with a photo bubble. |
| SquareTrio | 274 | component | 2 | One large square and two small ones that add up to the same height. |
| BentoHero | 289 | component | 1 | Bento grid: one text block and square product tiles. |
| PosterHero | 307 | component | 1 | Poster: huge headline on a dark field and a slanted photo. |
| MarketHero | 333 | component | 1 | Marketplace: category list, banner and two product tiles in one row. |
| ArchesHero | 397 | component | 1 | Calm composition with arched photos. |
| TypeHero | 422 | component | 1 | Large type and thin rules, photos in a strict grid. |
| StageHero | 440 | component | 1 | Centred text above three photos, the middle one is the star. |
| Figure | 457 | component | 1 | Photo with the name and price under it. |
| LineupHero | 473 | component | 1 | Headline across the page, a shelf of products right under it. |
| MosaicHero | 499 | component | 1 | Text next to a staggered block of four photos. |
| RoomHero | 517 | component | 1 | A room over most of the screen, the text beside it; on a phone the photo goes edge to edge. |
| ShowcaseHero | 542 | component | 1 | One product presented large on the left, its price tag inside the text. |
| categoryPath | 570 | function | 2 |  |
| CategoryThumb | 572 | component | 2 |  |
| IndexHero | 582 | component | 1 | Contents page: the categories themselves are the first screen. |
| FinderHero | 605 | component | 1 | Search first: for shops where people come with a name or a part number. |
| FanHero | 647 | component | 1 | A hand of three cards next to the text. |

### components/shop/json-ld.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **JsonLd** | 5 | component | 8 | Renders a JSON-LD structured-data script for search engines. |

### components/shop/loading-image.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **LoadingImage** | 31 | component | 3 | next/image with a visible loading state. |

### components/shop/locale-modal.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| localeFromBrowser | 13 | function | 1 |  |
| **LocaleModal** | 24 | component | 1 |  |

### components/shop/mobile-bottom-nav.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **MobileBottomNav** | 35 | component | 1 | Fixed bottom navigation bar for mobile (Prom.ua style): Home, Catalog, Cart, Favorites and Account. |

### components/shop/not-found-message.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NotFoundMessage** | 9 | component | 2 | "404" with two ways out: inside the shop frame, or alone for other addresses. |

### components/shop/photo-fill.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PhotoFillProvider** | 14 | component | 1 |  |
| **photoShape** | 19 | function | 2 | How the photo sits in its tile; both are width to height. |
| hasWhiteSheet | 26 | function | 1 |  |
| **ShopPhoto** | 64 | component | 5 | Photo of goods. In the card layout "room" it comes from /api/photo: a room fills the tile to its edges, goods on white have a clear backgro… |

### components/shop/profile-form.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ProfileForm** | 34 | component | 1 |  |
| SectionHead | 470 | component | 1 |  |
| Field | 497 | component | 1 |  |
| StepLabel | 517 | component | 1 |  |
| LockedNote | 525 | component | 1 |  |
| Banner | 534 | component | 1 |  |

### components/shop/session-expired-redirect.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SessionExpiredRedirect** | 11 | component | 1 | Client-side redirect used as a safety net when a session cookie is present but the session is invalid/expired. |

### components/shop/site-footer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| InstagramIcon | 19 | component | 1 | Brand glyphs (lucide has no brand icons in this version). |
| TelegramIcon | 28 | component | 1 |  |
| ViberIcon | 35 | component | 1 |  |
| TikTokIcon | 42 | component | 1 |  |
| **formatWorkingHours** | 57 | function | 3 | Groups consecutive days with identical hours into ranges, e.g. |
| **SiteFooter** | 87 | component | 1 |  |

### components/shop/site-header.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **HeaderActions** | 38 | component | 2 | Favorites, account and cart buttons of the desktop header. |
| **menuLinks** | 118 | function | 2 | Standard links of the main menu, or the owner's own. |
| **menuHref** | 128 | function | 2 | The owner may link to another site: that address takes no language prefix. |
| **SiteHeader** | 130 | component | 1 |  |

### components/shop/styled-header.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StyledHeader** | 19 | component | 1 | Storefront header of every template except classic (see SiteHeader); the arrangements are described in lib/shop/template-layouts.ts. |

### lib/shop/action-failed.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **actionFailed** | 5 | function | 6 | For `.catch()` on a server action or a sign-in call: a dropped connection rejects the promise, and the form would keep its spinner for good. |
| **authCallFailed** | 8 | function | 4 | The same for the Better Auth client, which answers with `{ error }`. |

### lib/shop/ads-item-id.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **adsItemId** | 5 | function | 3 | One id of a product for Google: the feed of Merchant Center and every event of the shop must name it alike, or remarketing cannot find the… |

### lib/shop/after-login.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **afterLoginPath** | 5 | function | 2 | Where a sign-in leads: the page that asked for it, back to the checkout, otherwise the account. |
| **googleLoginFailed** | 12 | function | 1 | Google sent the visitor back without signing them in. |

### lib/shop/arcade/bright-games.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| shaft | 136 | function | 1 |  |
| placeFlower | 159 | function | 1 |  |
| **tailSpots** | 164 | function | 1 | Where the i-th flower of the tail is: a fixed way behind the bee along its path. |
| insect | 247 | function | 1 |  |
| wall | 286 | function | 1 |  |
| serve | 291 | function | 1 |  |
| fly | 367 | function | 1 |  |

### lib/shop/arcade/core.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **byLevel** | 52 | function | 8 |  |
| **between** | 54 | function | 3 |  |
| **clamp** | 55 | function | 5 |  |
| **near** | 56 | function | 3 |  |
| **starsOf** | 59 | function | 3 |  |
| **isOver** | 63 | function | 1 |  |
| **sweep** | 68 | function | 2 | Keeps what `keep` returns true for, in place. |
| **hurt** | 75 | function | 2 | A hit costs a life once, then the player blinks and cannot be hit for a while. |
| **blink** | 83 | function | 2 |  |

### lib/shop/arcade/winter-games.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| tree | 118 | function | 1 |  |
| rock | 138 | function | 1 |  |
| flyer | 257 | function | 1 |  |
| **matches** | 341 | function | 2 | Every cell that is part of a row of three or more. |
| beside | 359 | function | 2 |  |
| **hasMove** | 362 | function | 2 |  |
| **freshKinds** | 375 | function | 1 | A board without ready rows but with a move to make. |
| swap | 389 | function | 2 |  |
| at | 397 | function | 1 |  |
| pick | 488 | function | 1 |  |
| drop | 508 | function | 1 |  |
| cut | 636 | function | 1 | Did the last stroke of the finger go through the rocket? |
| skyline | 645 | function | 1 |  |

### lib/shop/browser-keys.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **moveOldKeys** | 15 | function | 1 | Moves a cart and favourites kept under the old names, so an update empties nobody's cart. |

### lib/shop/cache.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **revalidateStorefront** | 11 | function | 35 | Bust the storefront read caches (catalog lists, popular/discount rails, product pages, category tree). |

### lib/shop/combine-discounts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **cents** | 7 | function | 5 | Sums of prices drift off the exact cent (148.77 + 73.55 + … = 299.99999999999994), and a limit of 300 then refuses an order of exactly 300. |
| **combineDiscounts** | 17 | function | 2 | How a promo code and an automatic promotion add up on one order. |

### lib/shop/contact-links.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isUrl | 3 | function | 4 |  |
| internationalDigits | 6 | function | 3 | Digits with the country code: messengers do not open the local form (067…). |
| **whatsappHref** | 10 | function | 1 |  |
| **viberHref** | 17 | function | 2 |  |
| **telegramHref** | 24 | function | 2 |  |
| profileHref | 34 | function | 1 |  |
| **socialHrefs** | 50 | function | 2 | Working links of the social networks that are switched on and filled in. |

### lib/shop/delivery-price.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **parseMoneyField** | 9 | function | 2 | "80", "80,50" → a number; empty → null; anything else → undefined. |
| **deliveryPriceOf** | 16 | function | 4 | Takes the whole method, so public routes never touch its `config` (it holds API keys). |
| **quoteDelivery** | 22 | function | 2 | What the buyer pays for delivery when the goods cost `goodsTotal` after discounts. |

### lib/shop/dimensions.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SIZE_SIDES** | 17 | function | 4 |  |
| **sideLabel** | 18 | function | 3 |  |
| **sideOfFacet** | 21 | function | 5 | The facet and its side: the filter is always called by the Ukrainian name. |
| toCm | 29 | function | 1 |  |
| unitOf | 36 | function | 1 |  |
| numbers | 37 | function | 1 |  |
| **productDimensions** | 39 | function | 2 |  |
| **sizeRange** | 75 | function | 2 | A wardrobe of exactly 80 cm fits where 80 cm is free: it belongs to "60–80". |
| **fits** | 81 | function | 1 | Free space against the piece; only the sides known on both ends are compared. |

### lib/shop/format.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| numberLocale | 8 | function | 1 |  |
| **formatPrice** | 12 | function | 29 |  |
| **saleUnit** | 24 | function | 2 | The unit of a product when it is not sold by the piece: "м²", "пара". |
| **formatProductPrice** | 33 | function | 11 | The price of a product as the shopper sees it before choosing: "від 1 200 ₴" when it is only the lowest one, "350 ₴ / м²" when it is not fo… |

### lib/shop/hero-inherited.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **heroTexts** | 21 | function | 2 | First screen without the constructor: the settings, then the template, then the same for all. |
| **heroInherited** | 34 | function | 1 | The same for the fields of the constructor; the classic template opens with the first slide. |

### lib/shop/hero-text.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **heroText** | 14 | function | 1 | The owner's hero text, or `fallback` when the field is empty or holds an old canned one. |

### lib/shop/home-hero-slides.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **defaultHeroSlides** | 20 | function | 1 |  |
| slideLink | 109 | function | 1 | A page of the shop in the visitor's language or a full address; anything else is a typing mistake. |
| **resolveHeroSlides** | 116 | function | 2 | Overlay admin-edited slide copy/images on the built-in carousel. |

### lib/shop/home-layout.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **homeSectionOrder** | 31 | function | 1 |  |
| **homeRowSize** | 41 | function | 1 | Cards per product row block: always a multiple of the grid columns. |
| **endCategories** | 49 | function | 1 | Tiles of a shop that sells one kind of goods: "Sofas" and "Beds" say more than the "Goods for home" above them. |
| **unseenFirst** | 56 | function | 1 | Goods the visitor has not met above; the others only fill a short row. |
| **balancedColumns** | 74 | function | 1 | Desktop column count that leaves the category tiles without a ragged last row: the widest option that divides the count, otherwise the one… |

### lib/shop/last-submit.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readLastSubmit** | 5 | function | 1 |  |
| **saveLastSubmit** | 13 | function | 2 |  |

### lib/shop/list-memory.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| here | 11 | function | 3 |  |
| **rememberList** | 19 | function | 1 |  |
| **recallList** | 27 | function | 1 | What the list held when the visitor left it; undefined on a fresh visit. |
| **listShown** | 34 | function | 1 | The page is on the screen: the next visit to the same address is a new one. |

### lib/shop/pending-order.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **savePendingOrder** | 9 | function | 1 |  |
| **takePendingOrder** | 18 | function | 1 | What the paid order was made from, once; null for any other order. |

### lib/shop/phone-owner.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **phoneTakenByOther** | 6 | function | 4 | The phone number is the stable customer identifier: it must be unique across accounts. |

### lib/shop/phone.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| nationalPart | 5 | function | 1 | The 9 digits after +380. They never start with 0: that is the 0 of the local form (067…) typed after the prefix, or a number that is not co… |
| **normalizeUaPhone** | 11 | function | 22 | Ukrainian phone normalization to +380XXXXXXXXX. |
| uaNationalDigits | 21 | function | 1 | National 9-digit subscriber number, if the input looks like a UA number in progress. |
| **formatUaPhoneInput** | 36 | function | 5 | Live input mask for Ukrainian mobiles: +380 XX XXX XX XX. |
| **formatUaPhoneDisplay** | 46 | function | 0 |  |

### lib/shop/photo-cutout.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| readRaw | 16 | function | 1 |  |
| trimClear | 28 | function | 1 | Cuts off rows and columns where nothing is visible, and `rim` more where something was cut: the last pixels are half clear. |
| darkest | 56 | function | 2 |  |
| isBackground | 61 | function | 1 | White, light grey or already clear. |
| edgePixels | 67 | function | 1 |  |
| clearWhite | 79 | function | 1 | Goods on a white sheet: most of the edge is white. |
| **preparePhoto** | 163 | function | 2 | Photo without empty margins; `cutout` says that its background is clear. |
| **frameOf** | 172 | function | 1 | The frame the big photo of a product page should have. |
| plainSides | 177 | function | 1 | Studio wall or floor: along both sides that will be continued the colour changes slowly. |
| wholeInFrame | 191 | function | 1 | The whole photo in a frame of another shape: a plain background goes on, a room lies on a blurred copy of itself. |
| **fitToFrame** | 207 | function | 1 | A room fills the frame to its edges; goods cut out of white lie whole in the middle. |

### lib/shop/photo-frame.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isPhotoFit** | 7 | function | 1 |  |
| **nearestFrame** | 12 | function | 1 | The frame that cuts the least of a photo with these proportions. |
| **framedPhotoUrl** | 21 | function | 2 | Address of the photo fitted to a frame, or null for a file the shop does not keep itself. |

### lib/shop/photo-source.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readShopPhoto** | 10 | function | 3 | Bytes of a photo kept by the shop: on its disk, in its bucket or in Vercel Blob. |
| measure | 17 | function | 1 | A failure throws, so it is not remembered. |
| **photoFrame** | 28 | function | 1 | Shape of the big photo on the product page, so that it is neither cut much nor framed by empty stripes. |
| **sharePhoto** | 33 | function | 2 | Picture of a product link in a messenger; null for a photo that lies on somebody else's site. |

### lib/shop/preorder-lines.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **shopPreorderDays** | 7 | function | 4 | The term for products without their own one: Конструктор → Товар зсередини. |
| **markPreorderLines** | 17 | function | 3 | Remembers in the order which lines are made to order and for how long (0 = no term was promised). |

### lib/shop/preorder.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **preorderTerm** | 9 | function | 7 | Whole days within the limit; anything else = the term is not set. |
| **preorderTermText** | 15 | function | 2 | "до 14 днів"; empty without a term. |
| **preorderLabel** | 24 | function | 7 | "Передзамовлення, до 14 днів"; without a term just the word. |
| **cartLineNote** | 34 | function | 3 | The part of the line above the stock is made to order. |
| **orderLineDetails** | 43 | function | 4 | Name of an ordered line with its variant and preorder mark, for letters and the bot. |

### lib/shop/promises.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **hasNovaPoshta** | 12 | function | 4 |  |
| **deliveryPromise** | 25 | function | 1 |  |
| **paymentPromise** | 33 | function | 1 |  |
| **shopBenefits** | 56 | function | 2 |  |
| **honestSlides** | 70 | function | 1 | Built-in slides about Nova Poshta or about paying on delivery leave when the shop does not offer it. |

### lib/shop/purchase-limit.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **purchaseLimit** | 4 | function | 3 | How many can go into the cart: a preorder product sells beyond its stock, as checkout does. |

### lib/shop/queries.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| cachedQuery | 56 | function | 20 |  |
| likePattern | 68 | function | 3 | LIKE pattern; `%`/`_` in the query are treated as literals. |
| tsQueryText | 83 | function | 2 | Strip websearch_to_tsquery operators from the query. |
| **prefixTsQuery** | 93 | function | 2 | to_tsquery text that matches words by their beginning, so results appear while the shopper is still typing ("крос" finds "Кросівки"). |
| legacyProductSearchCondition | 108 | function | 1 | Name, SKU, barcode, option JSON, and Prom characteristics — the legacy ILIKE matcher, kept verbatim for short queries (&lt;3 chars) where full… |
| **productSearchCondition** | 138 | function | 1 | Product search: full-text over products.search_vector (websearch_to_tsquery('simple', q), ranked with ts_rank() — see searchRelevanceOrder)… |
| characteristicFilterCondition | 171 | function | 1 |  |
| **searchRelevanceOrder** | 203 | function | 1 | Relevance ordering for search results. |
| **isChoiceAxis** | 334 | function | 6 |  |
| sizesFromOptions | 338 | function | 1 |  |
| sizesFromCharacteristics | 343 | function | 1 |  |
| sizesFromVariantRows | 355 | function | 1 |  |
| uniqueSizes | 367 | function | 1 |  |
| purchasableVariants | 382 | function | 1 | A preorder product sells every variant at zero stock, as checkout does. |
| applySizeFallbacks | 388 | function | 2 | Listing cards only look at `sizes` / `variantsEnabled`. |
| withListingSizes | 410 | function | 8 |  |
| toStringArray | 439 | function | 1 |  |
| toOptions | 452 | function | 1 |  |
| toShopProduct | 472 | function | 10 |  |
| **listingNeedsSizeChoice** | 542 | function | 1 | Slims a product down to what a listing card actually renders. |
| **toListingCard** | 550 | function | 5 |  |
| buildProductSelect | 564 | function | 10 |  |
| **getCatalogProducts** | 656 | function | 10 |  |
| catalogConditions | 661 | function | 4 | Everything the shopper filtered by; null conditions mean nothing can match. |
| _getCatalogProducts | 741 | function | 1 |  |
| filterParams | 810 | function | 2 | Min/max price across the products the price filter actually applies to (same visibility + category scope as getCatalogProducts, minus the p… |
| **getPriceBounds** | 814 | function | 2 |  |
| **getCatalogFacets** | 821 | function | 2 |  |
| _getCatalogFacets | 830 | function | 1 | A facet with a chosen value is counted without its own filter: with it, only the chosen value was left in the list and a second one could n… |
| countFacets | 852 | function | 1 |  |
| readDimensions | 858 | function | 2 | Sizes of every product that names them; the ways of writing them are read in lib/shop/dimensions.ts. |
| hasSizes | 870 | function | 1 | Ranges of one side are alternatives, different sides must all match. |
| countSizeFacets | 876 | function | 1 |  |
| countCatalogFacets | 887 | function | 1 |  |
| _getPriceBounds | 930 | function | 1 |  |
| **getPopularProducts** | 944 | function | 1 |  |
| _getPopularProducts | 948 | function | 1 |  |
| **getProductsByIds** | 970 | function | 4 | Fetch a set of visible products by id, preserving the given id order (used by the favorites page which orders by most-recently-added). |
| hasChoiceOptions | 989 | function | 2 | True when a variant still has at least one purchasable choice axis. |
| mapVariantRow | 993 | function | 3 |  |
| **getFeedProducts** | 1016 | function | 1 | Bulk data for the Google Merchant Center feed (app/feed/google-merchant.xml). |
| **getDiscountedProducts** | 1073 | function | 1 |  |
| _getDiscountedProducts | 1081 | function | 1 |  |
| **getProductById** | 1104 | function | 0 |  |
| **getProductBySlug** | 1114 | function | 7 | The product detail page (`/product/[slug]`) resolves by the human-readable slug now — see db/migrate.sql for how existing products got one. |
| **getProductSlugById** | 1130 | function | 1 | Resolves a legacy numeric `/product/&lt;id>` link to its current slug, purely so the page can 301-redirect old bookmarks/backlinks/indexed URL… |
| **getProductSlugMap** | 1146 | function | 6 | Batch slug lookup for building `/product/&lt;slug>` links out of contexts that only carry productId (order confirmation pages, order emails/Te… |
| _getProductByWhere | 1160 | function | 2 |  |
| **getRelatedProducts** | 1198 | function | 1 |  |
| **getFrequentlyBoughtTogether** | 1220 | function | 1 | "Frequently bought together" — real co-purchase data, not category similarity: counts how often each other product appeared in the same ord… |
| _getFrequentlyBoughtTogether | 1228 | function | 1 |  |
| _getRelatedProducts | 1265 | function | 1 |  |
| **getApprovedReviews** | 1332 | function | 2 |  |
| **getReviewSummary** | 1349 | function | 2 | Rating over every approved review; the list above holds only the newest ones. |
| **getAnsweredQuestions** | 1359 | function | 1 |  |
| **getShopCategories** | 1373 | function | 10 |  |
| _getShopCategories | 1377 | function | 1 |  |
| **getCategoryAndDescendantIds** | 1500 | function | 1 | Returns [categoryId, ...all descendant category ids] — the category tree is flat (just parentId) so this walks it in app code (BFS) rather… |
| _getCategoryAndDescendantIds | 1508 | function | 1 |  |
| **getCategoryById** | 1535 | function | 1 |  |
| **getCategoryBySlug** | 1556 | function | 1 | Lookup a visible category by its URL slug (preferred public identifier). |
| **getCategoryBySlugOrId** | 1580 | function | 2 | Resolve a category route param: try slug first, fall back to numeric id so old /category/123 links keep working. |
| **getSitemapProducts** | 1588 | function | 1 | Minimal product rows for building the sitemap (id + last modified). |
| **getSitemapCategories** | 1599 | function | 1 | Minimal visible category rows for the sitemap. |
| **getSitemapArticles** | 1608 | function | 1 | Published article slugs for the sitemap. |
| **getSitemapPages** | 1617 | function | 1 | Published static page slugs for the sitemap. |
| **getActiveDeliveryMethods** | 1625 | function | 10 |  |
| **getActivePaymentMethods** | 1638 | function | 7 |  |
| **getActiveGateways** | 1651 | function | 5 |  |
| **getOfferedMethods** | 1668 | function | 2 | What a buyer can really choose: paying online needs a gateway too. |
| **getProductPromotionDeadline** | 1680 | function | 1 | The currently-active automatic "Акція" (type: 'discount') promotion targeting this product (all products / this specific product / a group… |
| toActivePromotion | 1774 | function | 2 |  |
| activeAutoDiscountWhere | 1796 | function | 3 | An automatic promotion that is live right now: active, started, not ended (an endsAt of null means open-ended). |
| _getActiveAutoDiscounts | 1808 | function | 6 |  |
| **isPromotionLiveNow** | 1821 | function | 3 | Whether a promotion is live at `now`: started and not yet ended (an endsAt of null means open-ended). |
| **filterLivePromotions** | 1828 | function | 1 | Drop promotions that are no longer live at `now` (stale cached entries). |
| **getActivePromotions** | 1833 | function | 2 | All currently-active automatic discounts, soonest-ending first. |
| **getSoonestEndingPromotion** | 1841 | function | 1 | The active automatic discount with the soonest future deadline, if any. |
| resolvePromoTargetProductIds | 1856 | function | 3 | Product IDs a set of active auto-discounts can apply to. |
| **attachPromoBadges** | 1880 | function | 8 | Attaches honest promo badges to listing products (see the honesty rule above). |
| wholesaleRule | 1931 | function | 2 |  |
| **getPromotionToAnnounce** | 1936 | function | 1 | The campaign to announce: the soonest-ending one that has something to buy. |
| **getPromotionProducts** | 1948 | function | 3 | Up to `limit` visible products under one promotion (for the /promotions page). |
| **getDealOfTheDay** | 1981 | function | 1 | "Товар дня": one product under the biggest active discount that has a real deadline. |
| _getDealOfTheDay | 1985 | function | 1 |  |
| findDealProduct | 2003 | function | 1 |  |

### lib/shop/reserved-slugs.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **isReservedPageSlug** | 18 | function | 1 |  |

### lib/shop/row-id.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **toRowId** | 6 | function | 3 | The row id in an old `/product/123` or `/category/123` address, or null. |

### lib/shop/storefront-ttl.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **getStorefrontQueryTtl** | 13 | function | 1 | Catalog/product `unstable_cache` TTL. |

### lib/shop/template-copy.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **templateHeroCopy** | 494 | function | 1 |  |

### lib/shop/template-fonts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| ownFont | 80 | function | 3 | "own:3v" of the constructor: a file of design_fonts, see lib/design/fonts.ts. |
| family | 81 | function | 1 |  |
| look | 86 | function | 1 | A file with one weight is shown as it was drawn; one with all of them carries a bold headline. |
| ownFontFace | 90 | function | 1 |  |
| **templateFontCss** | 102 | function | 1 | CSS that hands the template fonts to &lt;body>, so dialogs, the cart drawer and the mobile bar (portals outside the shop wrapper) use them too. |

### lib/shop/template-layouts.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **templateLayout** | 101 | function | 2 | Null for classic, which has its own header, banner and card. |

### lib/shop/templates.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TEMPLATE_IDS** | 833 | function | 1 |  |
| **isTemplateId** | 835 | function | 1 |  |
| **getTemplate** | 840 | function | 14 | Resolve a template preset by id, falling back to "classic". |
| **isDarkTemplate** | 845 | function | 1 | Dark palettes switch Tailwind's `dark:` colours on (see globals.css). |

### lib/shop/tone.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **toneOf** | 4 | function | 1 | Tone of RGBA pixels. Null for a picture with its own background and for paint that is seen on any colour. |

### lib/shop/white-sheet.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **onWhiteSheet** | 2 | function | 1 | Goods on a white sheet: most of the edge of these RGBA pixels is white. |

## admin — Админка: каркас

### app/admin/[...slug]/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminUnknownRoute** | 4 | component | 0 | Unknown /admin/... paths render the admin 404 inside the sidebar layout. |

### app/admin/layout.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **generateMetadata** | 15 | function | 0 |  |
| firstAllowedPath | 25 | function | 1 | First admin section the user is allowed to open (their "home" in the admin). |
| **AdminLayout** | 34 | component | 0 |  |

### app/admin/not-found.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminNotFound** | 10 | component | 0 | Rendered inside the admin layout (with the sidebar) when notFound() is thrown in an admin route — e.g. |

### app/admin/page.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| money | 32 | function | 1 |  |
| dash | 37 | function | 1 |  |
| **DashboardPage** | 41 | component | 0 |  |
| FunnelRow | 387 | component | 1 |  |

### components/admin-header.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminHeader** | 21 | component | 1 | Thin top bar shown above every admin page. |

### components/admin-shell.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AdminShell** | 16 | component | 1 | Client shell for the admin area: holds the mobile navigation drawer state. |

### components/admin-sidebar.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| loadCollapsed | 32 | function | 1 |  |
| **AdminSidebar** | 49 | component | 1 |  |

### components/admin/bulk-action-drawer.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **BulkActionDrawer** | 22 | component | 2 | Confirmation drawer for bulk operations on admin list pages. |

### components/admin/column-toggle.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **useColumnVisibility** | 22 | hook | 1 | Persisted column visibility for admin tables (localStorage-backed). |
| **ColumnToggle** | 43 | component | 1 | Dropdown panel with per-column checkboxes. |

### components/admin/filter-preset-bar.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **FilterPresetBar** | 27 | component | 2 | Quick-apply filter preset bar: built-in presets (defined by the page) plus user-saved presets persisted in localStorage. |

### components/admin/new-order-alert.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **NewOrderAlert** | 14 | component | 1 | Polls for new orders while the admin is open; on a new order plays a short sound and shows a toast linking to the orders list. |

### components/admin/page-numbers.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **visiblePages** | 4 | function | 1 | Pages for a pager: the first, the last and those around the current one. |
| **PageNumbers** | 11 | component | 2 | Page buttons with "…" in place of the skipped ones. |

### components/admin/use-admin-hotkeys.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **useAdminHotkeys** | 12 | hook | 2 | Global keyboard shortcuts for admin list pages: `/` focuses search, `n` opens the "new item" page, `Escape` triggers the page's escape hand… |

### components/store-mark.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **StoreMark** | 19 | component | 2 | The square sign of the shop (admin menu, search field of a phone): its favicon, a square logo, or the first letter of the name. |

### lib/admin/admin-themes.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ADMIN_THEME_IDS** | 131 | function | 1 |  |
| **isAdminThemeId** | 133 | function | 0 |  |
| **getAdminTheme** | 138 | function | 1 | Resolve an admin theme by id, falling back to "teal". |

### lib/admin/column-visibility.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **resolveVisibleColumns** | 14 | function | 1 | Resolve the effective visible column list. |
| **toggleColumn** | 25 | function | 1 | Toggle a column id inside a visible list, preserving display order. |

### lib/admin/filter-presets.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isValidPreset | 23 | function | 1 |  |
| **parseFilterPresets** | 35 | function | 2 | Parse saved presets from a raw stored string. |
| **loadFilterPresets** | 47 | function | 0 | Load saved presets for a storage key. |
| **persistFilterPresets** | 55 | function | 0 | Persist presets for a storage key. |
| **addFilterPreset** | 71 | function | 1 | Append a new preset. Returns the updated list; returns the original list unchanged when the name is blank. |
| **removeFilterPreset** | 83 | function | 1 | Remove a preset by id. Returns the updated list. |

### lib/admin/hotkeys.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| isEditableTarget | 26 | function | 1 |  |
| **resolveAdminHotkey** | 38 | function | 1 | Map a keydown to an admin hotkey, or null when the keystroke must be left alone (modifier combos, typing inside a form field). |

### lib/admin/local-storage-store.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **createLocalStorageStore** | 27 | function | 2 |  |

## ui — UI-кит

### components/ui/alert-dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **AlertDialogOverlay** | 15 | component | 2 |  |
| **AlertDialogContent** | 30 | component | 16 |  |
| **AlertDialogHeader** | 48 | component | 16 |  |
| **AlertDialogFooter** | 62 | component | 16 |  |
| **AlertDialogTitle** | 76 | component | 16 |  |
| **AlertDialogDescription** | 88 | component | 16 |  |
| **AlertDialogAction** | 101 | component | 16 |  |
| **AlertDialogCancel** | 113 | component | 16 |  |

### components/ui/badge.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Badge** | 30 | component | 39 |  |

### components/ui/button.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Button** | 42 | component | 129 |  |

### components/ui/card.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Card** | 5 | component | 23 |  |
| **CardHeader** | 20 | component | 13 |  |
| **CardTitle** | 32 | component | 13 |  |
| **CardDescription** | 47 | component | 5 |  |
| **CardContent** | 59 | component | 14 |  |
| **CardFooter** | 67 | component | 1 |  |

### components/ui/dialog.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DialogOverlay** | 17 | component | 2 |  |
| **DialogContent** | 32 | component | 25 |  |
| **DialogHeader** | 56 | component | 19 |  |
| **DialogFooter** | 70 | component | 11 |  |
| **DialogTitle** | 84 | component | 26 |  |
| **DialogDescription** | 99 | component | 16 |  |

### components/ui/dropdown-menu.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **DropdownMenuSubTrigger** | 21 | component | 1 |  |
| **DropdownMenuSubContent** | 43 | component | 1 |  |
| **DropdownMenuContent** | 59 | component | 11 |  |
| **DropdownMenuItem** | 77 | component | 10 |  |
| **DropdownMenuCheckboxItem** | 98 | component | 1 |  |
| **DropdownMenuRadioItem** | 122 | component | 1 |  |
| **DropdownMenuLabel** | 144 | component | 3 |  |
| **DropdownMenuSeparator** | 162 | component | 8 |  |
| **DropdownMenuShortcut** | 174 | component | 1 |  |

### components/ui/input.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Input** | 5 | component | 87 |  |

### components/ui/label.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Label** | 13 | component | 67 |  |

### components/ui/popover.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **PopoverContent** | 12 | component | 2 |  |

### components/ui/radio-group.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **RadioGroup** | 9 | component | 2 |  |
| **RadioGroupItem** | 23 | component | 2 |  |

### components/ui/select.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SelectTrigger** | 15 | component | 25 |  |
| **SelectScrollUpButton** | 35 | component | 2 |  |
| **SelectScrollDownButton** | 52 | component | 2 |  |
| **SelectContent** | 70 | component | 25 |  |
| **SelectLabel** | 102 | component | 1 |  |
| **SelectItem** | 114 | component | 25 |  |
| **SelectSeparator** | 137 | component | 1 |  |

### components/ui/sheet.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **SheetOverlay** | 18 | component | 2 |  |
| **SheetContent** | 56 | component | 4 |  |
| **SheetHeader** | 77 | component | 4 |  |
| **SheetFooter** | 91 | component | 3 |  |
| **SheetTitle** | 105 | component | 4 |  |
| **SheetDescription** | 117 | component | 2 |  |

### components/ui/sonner.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Toaster** | 15 | component | 1 |  |

### components/ui/switch.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Switch** | 8 | component | 39 |  |

### components/ui/table.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Table** | 5 | component | 14 |  |
| **TableHeader** | 19 | component | 14 |  |
| **TableBody** | 27 | component | 14 |  |
| **TableFooter** | 39 | component | 1 |  |
| **TableRow** | 54 | component | 15 |  |
| **TableHead** | 69 | component | 14 |  |
| **TableCell** | 84 | component | 14 |  |
| **TableCaption** | 96 | component | 1 |  |

### components/ui/tabs.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **TabsList** | 10 | component | 13 |  |
| **TabsTrigger** | 25 | component | 13 |  |
| **TabsContent** | 40 | component | 8 |  |

### components/ui/textarea.tsx

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **Textarea** | 5 | component | 24 |  |

## devops — Сборка, деплой, скрипты

### scripts/ai-map-find.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| lines | 17 | function | 1 |  |
| list | 29 | function | 4 |  |
| row | 35 | function | 4 |  |
| showFn | 37 | function | 1 |  |
| showFile | 49 | function | 1 |  |
| showTable | 62 | function | 1 |  |
| showRoute | 72 | function | 1 |  |
| envUsers | 86 | function | 1 |  |

### scripts/ai-map-modules.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **moduleOf** | 44 | function | 1 |  |

### scripts/ai-map.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| rel | 24 | function | 1 |  |
| byText | 26 | function | 2 | Plain code-unit order: the generated files must not depend on the locale. |
| uniq | 27 | function | 4 |  |
| cut | 28 | function | 2 |  |
| flat | 29 | function | 3 |  |
| codeFiles | 42 | function | 2 |  |
| isTest | 43 | function | 2 |  |
| parseSchema | 48 | function | 1 | ---------- database schema from SQL ---------- A live database is schema.sql followed by migrate.sql (scripts/db-setup.mjs applies both), a… |
| program | 89 | function | 1 |  |
| lineOf | 96 | function | 1 |  |
| docOf | 98 | function | 1 |  |
| cleanComment | 110 | function | 2 |  |
| isFn | 133 | function | 2 |  |
| innerFn | 135 | function | 1 | Unwraps cache(fn), memo(fn), forwardRef(fn) so wrapped functions are indexed too. |
| hasMod | 142 | function | 1 |  |
| kindOf | 144 | function | 1 |  |
| resolve | 238 | function | 2 | ---------- pass 2: relations ---------- |
| resolveBinding | 246 | function | 1 | `const { x } = await import('…')`: x is a local binding, follow it to the module export. |
| scanSql | 255 | function | 1 |  |
| drizzleUse | 262 | function | 1 | Classifies how a Drizzle table identifier is used, from its syntactic position. |
| reach | 362 | function | 2 | Guards and table access reached through same-file helpers or named callees, depth-limited. |
| sameFile | 372 | function | 2 |  |
| serverSide | 373 | function | 1 |  |
| compact | 419 | function | 3 | ---------- serialise ---------- |
| fnOut | 425 | function | 2 |  |
| fileOut | 434 | function | 3 |  |
| jsonl | 471 | function | 1 |  |
| live | 478 | function | 1 |  |
| md | 479 | function | 1 |  |
| link | 480 | function | 1 |  |
| top | 481 | function | 1 |  |
| orphan | 565 | function | 1 |  |

### scripts/e2e-bootstrap.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 12 | function | 1 |  |
| newId | 56 | function | 1 |  |
| main | 60 | function | 1 |  |

### scripts/keep-build-files.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **keepBuildFiles** | 19 | function | 1 | @param {string} current the `.next/static` the server is about to serve @param {string} store a folder that outlives the container |

### scripts/live-engine-check.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| fetchRes | 8 | function | 1 |  |
| check | 17 | function | 1 |  |

### scripts/seed-demo-content.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 6 | function | 1 |  |
| rnd | 23 | function | 3 |  |
| pick | 27 | function | 1 |  |
| rint | 28 | function | 2 |  |
| daysAgo | 29 | function | 1 |  |
| main | 123 | function | 1 |  |

### scripts/seed-galleries.mjs

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| trimQueryJunk | 6 | function | 1 |  |
| main | 39 | function | 1 |  |

## shared — Общие утилиты

### lib/action-failure.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **actionFailure** | 9 | function | 2 | `silent`: the server did not answer or a proxy answered in its place (502 while the shop restarts), so the same call may work in a minute. |

### lib/admin-toast.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **setToastLocale** | 10 | function | 1 | Called by the admin locale provider, so toasts follow the language switcher. |
| inLocale | 15 | function | 1 |  |

### lib/api/helpers.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **ok** | 4 | function | 43 |  |
| **fail** | 8 | function | 35 |  |
| **parsePositiveInt** | 13 | function | 28 | Positive integer path/query id. |
| **parsePage** | 22 | function | 11 | Safe list page. Infinity / NaN / negatives become fallback (default 1). |
| **normDays** | 34 | function | 18 | Clamp a dashboard `days` window. |
| **normLimit** | 40 | function | 7 | Clamp a dashboard `limit` (1..100). |
| **sanitizeSearch** | 46 | function | 24 | Strip NUL / other C0 controls so Postgres LIKE/ilike cannot 500. |
| **escapeLikeWildcards** | 55 | function | 13 | Escape LIKE wildcards so a literal `%` or `_` in the search term can't turn into "match everything". |
| **ilikeEscaped** | 63 | function | 9 | ILIKE with an explicit ESCAPE clause — pair with escapeLikeWildcards() so user-typed `%`/`_` stay literal. |
| **phoneMatches** | 71 | function | 2 | Matches a phone however it is typed: "050 123-45-67" finds +380501234567. |
| **normPageParams** | 85 | function | 11 | Normalize page/pageSize for list actions. |
| **parseListParams** | 98 | function | 4 |  |
| parseJson | 127 | function | 1 | PostgreSQL text holds no zero characters: one sent on purpose turned every answer into a 500. |
| **readJson** | 140 | function | 20 | Parse a JSON body without using Request.json(). |
| concatBytes | 182 | function | 1 |  |

### lib/api/last-page.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **redirectPastLastPage** | 8 | function | 9 | Sends an admin list opened past its end to its last page. |

### lib/api/localized.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **failFor** | 6 | function | 14 | fail() with the message in the language the app asked for (?locale= or x-locale). |

### lib/api/shop-redirect.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **redirectInShop** | 6 | function | 2 | Sends the browser to a page of the shop. |
| **redirectToReturnPage** | 11 | function | 4 | The return page of a payment; `/checkout/return` finds the order itself when no number came. |

### lib/browser-storage.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **readStored** | 7 | function | 3 |  |
| **writeStored** | 15 | function | 2 |  |

### lib/build-file-path.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **buildFilePath** | 2 | function | 1 | Address of a build file as Next spells it: `app/(shop)/product/%5Bslug%5D/page-1.js`. |

### lib/cache/single-flight.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **singleFlight** | 10 | function | 1 |  |

### lib/copy-text.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **copyText** | 5 | function | 9 | Puts text on the clipboard, throws when the browser refuses. |

### lib/deleted-files.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **markFileDeleted** | 8 | function | 1 |  |
| **isFileDeleted** | 12 | function | 1 |  |

### lib/hooks/use-admin-transition.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **useAdminTransition** | 14 | hook | 57 | useTransition for admin actions. |

### lib/hooks/use-client-only.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| subscribeNoop | 7 | function | 2 | There's nothing to subscribe to here — these values never change after hydration — so the subscribe function is a no-op. |
| **useIsClient** | 22 | hook | 3 | True only once the component has actually mounted on the client. |
| **useClientOrigin** | 31 | hook | 2 | `window.location.origin` on the client, `fallback` during SSR / before hydration. |

### lib/hooks/use-hide-on-scroll.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **useHideOnScroll** | 9 | hook | 2 | Hides a floating button while the visitor scrolls down so it never covers content (e.g. |

### lib/html-entities.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **decodeHtmlEntities** | 6 | function | 7 | Decode the HTML entities that show up in Prom.ua titles / product names (`&#x27;`, `&#39;`, `&amp;`, …) without pulling in a full entity li… |
| fromCode | 19 | function | 1 |  |

### lib/import-characteristics.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **replaceCharacteristics** | 11 | function | 2 | Puts the characteristics an import brought in place of the old ones. |

### lib/import-loop.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| wait | 5 | function | 1 |  |
| **runImportLoop** | 11 | function | 2 | Runs an import batch by batch until it is done. |

### lib/keep-alive.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **keepAlive** | 9 | function | 10 | Keeps a fire-and-forget promise running past the response. |

### lib/pem.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **normalizePem** | 5 | function | 1 | Rebuilds the line breaks of a PEM key. |

### lib/secure-cookies.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **secureCookies** | 5 | function | 5 | Whether cookies may carry "secure". |

### lib/stale-version.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **openFreshCopy** | 9 | function | 4 | A plain reload is not enough behind Cloudflare with a "cache everything" rule: it returns the same old page. |
| **mayReload** | 16 | function | 2 | True once per ten minutes, so that a page which stays broken does not reload forever. |
| **isMissingScript** | 27 | function | 2 | The page asks for a script of a build that is no longer on the server. |
| **recoverFromMissingScript** | 32 | function | 2 | For error pages: whatever was on the screen is gone already, so nobody is asked. |

### lib/text.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **stripTrailingChars** | 3 | function | 6 |  |
| **stripLeadingChars** | 9 | function | 1 |  |
| **stripEdgeDashes** | 15 | function | 4 |  |
| **stripTrailingSlashes** | 19 | function | 5 |  |
| **slugify** | 33 | function | 2 | URL slug with Cyrillic transliteration. |
| **looksLikeEmail** | 46 | function | 11 |  |
| **trimQueryJunk** | 62 | function | 1 |  |
| **stripTags** | 66 | function | 2 |  |
| **stripScriptAndStyle** | 78 | function | 1 | Drop `&lt;script>` / `&lt;style>` blocks (tags + body) without a backtracking regex. |
| **escapeHtml** | 106 | function | 3 | For Telegram messages and letters built as HTML. |
| **cutText** | 111 | function | 3 | At most `max` characters with «…» at the end. |

### lib/tracking-codes.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **searchConsoleCode** | 2 | function | 1 | What the owner pastes for Search Console: the code itself or the whole meta tag. |

### lib/utils.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **cn** | 4 | function | 155 |  |

### lib/uuid.ts

| Функция | Строка | Вид | Вызовов | Описание |
|---|--:|---|--:|---|
| **newUuid** | 5 | function | 5 | A random UUID v4 in the browser. |
