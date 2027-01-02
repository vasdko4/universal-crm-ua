/** Kept apart from app-icon.ts: every page needs the address, only one route draws the picture. */
export const ICON_SIZES = [192, 512] as const

/** Address of the picture the phone puts on its home screen. `of` changes it together with the favicon. */
export const appIconUrl = (size: number, of: string, maskable = false) =>
  `/api/app-icon?size=${size}${maskable ? '&maskable=1' : ''}&v=${[...of].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36)}`
