/** Preview of the draft inside the constructor; shared by the proxy, the shop and the editor. */

export const PREVIEW_PARAM = 'design-preview'
/**
 * Every opening has a value of its own. With one address for all, a CDN with a
 * "cache everything" rule gave the editor an old page and strangers the draft.
 * Not crypto.randomUUID: a shop opened by IP has no secure context.
 */
export const previewUrl = (path: string) => `${path}?${PREVIEW_PARAM}=${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
export const isPreviewValue = (value: string | null) => value !== null && /^[\w-]{1,40}$/.test(value)
export const PREVIEW_HEADER = 'x-design-preview'

/** Messages between the editor and the page in its frame (same origin only). */
export type ToPreview = { type: 'design:refresh' } | { type: 'design:select'; id: string | null }
export type FromPreview = { type: 'design:ready' } | { type: 'design:pick'; id: string } | { type: 'design:empty'; ids: string[] }
