// Keeps the styles and scripts of earlier versions next to the current ones.
//
// An update replaces the whole image, so the files of the version before are
// gone at once. A page saved earlier by a CDN (Cloudflare "cache everything")
// or left open in a tab still asks for them: without its styles the shop looks
// broken until that copy expires. The names carry a hash of the content, so
// files of different versions never clash.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, utimesSync } from 'node:fs'
import { join } from 'node:path'

const DAY = 86_400_000
/** Date of a returned file: after a restart of the same container it must not pass for a current one. */
const RETURNED = 1

/**
 * @param {string} current the `.next/static` the server is about to serve
 * @param {string} store   a folder that outlives the container
 */
export function keepBuildFiles(current, store, { days = 14, now = Date.now() } = {}) {
  const files = (dir) =>
    existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)) : []
  // What came with the image is used now, whatever its date says.
  const fresh = files(current).filter((f) => statSync(f).mtimeMs > RETURNED * 1000)
  mkdirSync(store, { recursive: true })
  for (const from of fresh) {
    const to = join(store, from.slice(current.length))
    cpSync(from, to)
    utimesSync(to, now / 1000, now / 1000)
  }
  let returned = 0
  for (const from of files(store)) {
    const to = join(current, from.slice(store.length))
    if (now - statSync(from).mtimeMs > days * DAY) rmSync(from)
    else if (!existsSync(to)) {
      cpSync(from, to)
      utimesSync(to, RETURNED, RETURNED)
      returned++
    }
  }
  return returned
}
