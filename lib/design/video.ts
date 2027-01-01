/** Video id from any form of a YouTube address; null for everything else. */
export function youtubeId(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m)\./, '')
  const [, first, second] = url.pathname.split('/')
  let id: string | null | undefined = null
  if (host === 'youtu.be') id = first
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = ['shorts', 'embed', 'live'].includes(first) ? second : url.searchParams.get('v')
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null
}
