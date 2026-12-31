/**
 * For `.catch()` on a server action or a sign-in call: a dropped connection
 * rejects the promise, and the form would keep its spinner for good.
 */
export const actionFailed = () => ({ success: false as const, error: undefined })

/** The same for the Better Auth client, which answers with `{ error }`. */
export const authCallFailed = () => ({ error: { status: 0, message: undefined } })
