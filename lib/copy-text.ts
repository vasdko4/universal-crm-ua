/**
 * Puts text on the clipboard, throws when the browser refuses. `navigator.clipboard` exists only on
 * https: in a shop opened by IP the old command of the browser does it.
 */
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard) return navigator.clipboard.writeText(text)
  const from = document.activeElement
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.style.cssText = 'position:fixed;top:0;opacity:0'
  // Next to the button: a dialog takes the focus back from everything outside it.
  ;(from?.parentElement ?? document.body).append(area)
  area.select()
  const done = document.execCommand('copy')
  area.remove()
  if (from instanceof HTMLElement) from.focus()
  if (!done) throw new Error('The browser did not copy the text')
}
