import { Fragment, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Block } from '@/lib/design/blocks'
import type { Reader } from '@/lib/design/fields'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { cn } from '@/lib/utils'

/** What a block component gets. */
export type BlockProps = { v: Reader; items: Reader[]; locale: Locale; block: Block }

/** A page of the shop in the language of the visitor, or an outside address in a new tab. */
export function SmartLink({ href, locale, className, children, label }: { href: string; locale: Locale; className?: string; children: ReactNode; label?: string }) {
  if (href.startsWith('/')) {
    return <Link href={localizedPath(href, locale)} className={className} aria-label={label}>{children}</Link>
  }
  const outside = /^https?:/.test(href)
  return (
    <a href={href} className={className} aria-label={label} {...(outside ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  )
}

/** Wraps the content in a link only when the owner gave an address. */
export function MaybeLink({ href, locale, className, children, label }: Parameters<typeof SmartLink>[0]) {
  if (!href) return <div className={className}>{children}</div>
  return <SmartLink href={href} locale={locale} className={className} label={label}>{children}</SmartLink>
}

export function BlockButton({ v, locale, quiet = false, text = 'button', link = 'link' }: { v: Reader; locale: Locale; quiet?: boolean; text?: string; link?: string }) {
  const label = v.text(text)
  const href = v.str(link)
  if (!label || !href) return null
  return (
    <SmartLink href={href} locale={locale} className={cn('blk-btn', quiet && 'blk-btn-quiet')}>
      {label} {!quiet && <ArrowRight className="size-4" aria-hidden="true" />}
    </SmartLink>
  )
}

/** Section of the page with the heading of the template. */
export function Section({ title, link, linkLabel, className, children }: { title?: string; link?: ReactNode; linkLabel?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn('tpl-section blk-in mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8', className)} aria-label={title || linkLabel}>
      {title && (
        <div className="tpl-head mb-4 flex items-center justify-between lg:mb-5">
          <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">{title}</h2>
          {link}
        </div>
      )}
      {children}
    </section>
  )
}

export function Photo({ src, alt = '', sizes, className, priority = false }: { src: string; alt?: string; sizes: string; className?: string; priority?: boolean }) {
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={isProxiedMedia(src)} className={cn('object-cover', className)} />
}

const bold = (line: string) =>
  line.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))

/** Paragraphs, "- " lists and **bold**: plain text in, no HTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return (
    <div className={cn('blk-rich', className)}>
      {parts.map((part, i) => {
        const lines = part.split('\n').map((l) => l.trim())
        if (lines.every((l) => l.startsWith('- '))) {
          return <ul key={i}>{lines.map((l, n) => <li key={n}>{bold(l.slice(2))}</li>)}</ul>
        }
        return (
          <p key={i}>
            {lines.map((l, n) => (
              <Fragment key={n}>{n > 0 && <br />}{bold(l)}</Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}
