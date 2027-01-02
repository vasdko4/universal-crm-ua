/** Address of a build file as Next spells it: `app/(shop)/product/%5Bslug%5D/page-1.js`. */
export function buildFilePath(pathname: string): string {
  if (!pathname.startsWith('/_next/static/')) return pathname
  return pathname.replace(/%28/g, '(').replace(/%29/g, ')').replace(/%5b|\[/gi, '%5B').replace(/%5d|\]/gi, '%5D')
}
