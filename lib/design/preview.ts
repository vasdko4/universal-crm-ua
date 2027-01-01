/** Preview of the draft inside the constructor; shared by the proxy, the shop and the editor. */

export const PREVIEW_PARAM = 'design-preview'
export const PREVIEW_HEADER = 'x-design-preview'

/** Messages between the editor and the page in its frame (same origin only). */
export type ToPreview = { type: 'design:refresh' } | { type: 'design:select'; id: string | null }
export type FromPreview = { type: 'design:ready' } | { type: 'design:pick'; id: string } | { type: 'design:empty'; ids: string[] }
