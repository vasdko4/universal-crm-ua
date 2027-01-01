import { NotFoundMessage } from '@/components/shop/not-found-message'
import { getServerDictionary } from '@/lib/i18n/server'

export async function generateMetadata() {
  const { dict } = await getServerDictionary()
  return {
    title: dict.notFoundPage.title,
    robots: { index: false, follow: true },
  }
}

export default function NotFound() {
  return (
    <main>
      <NotFoundMessage className="min-h-svh bg-muted/30" />
    </main>
  )
}
