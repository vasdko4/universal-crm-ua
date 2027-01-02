/**
 * Whether cookies may carry "secure". Not by NODE_ENV: a shop opened by IP runs in production
 * without https, and the browser drops such a cookie without a word.
 */
export function secureCookies(): boolean {
  return (process.env.BETTER_AUTH_URL ?? '').startsWith('https://') || Boolean(process.env.VERCEL)
}
