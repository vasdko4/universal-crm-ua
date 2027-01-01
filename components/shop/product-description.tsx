import sanitizeHtml from 'sanitize-html'
import { RICH_TEXT_SANITIZE_OPTIONS } from '@/lib/shop/sanitize'

/** Server only: the HTML cleaner must not travel to the browser with every product page. */
export function ProductDescription({ html }: { html: string }) {
  return (
    <div
      className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground [&_a]:text-primary [&_a]:underline [&_li]:my-1 [&_p]:my-3 [&_strong]:font-semibold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html, RICH_TEXT_SANITIZE_OPTIONS) }}
    />
  )
}
