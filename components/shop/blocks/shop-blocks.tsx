import { ShopPhoto } from '@/components/shop/photo-fill'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { ProductCard } from '@/components/shop/product-card'
import { Photo, Section, type BlockProps } from '@/components/shop/blocks/parts'
import { RecentProducts } from '@/components/shop/blocks/recent-products'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { getCatalogProducts, getProductsByIds, getShopCategories, toListingCard, type CatalogParams, type ShopProduct } from '@/lib/shop/queries'
import { cn } from '@/lib/utils'

const MORE: Record<Locale, string> = { uk: 'Дивитися всі', ru: 'Смотреть все' }

/** Source of a product block → catalog query and the page with the same goods. */
const SOURCES: Record<string, { params: CatalogParams; page: string }> = {
  new: { params: { sort: 'new' }, page: 'sort=new' },
  category: { params: {}, page: '' },
  popular: { params: { popularOnly: true }, page: 'popular=1' },
  discount: { params: { discountOnly: true }, page: 'discount=1' },
  cheap: { params: { sort: 'price_asc' }, page: 'sort=price_asc' },
  expensive: { params: { sort: 'price_desc' }, page: 'sort=price_desc' },
}

export function ProductRow({ items, scroll }: { items: ShopProduct[]; scroll: boolean }) {
  return (
    <div className={scroll ? 'blk-scroll blk-scroll-products' : 'product-grid'}>
      {items.map((p) => <ProductCard key={p.id} product={toListingCard(p)} />)}
    </div>
  )
}

export async function ProductsBlock({ v, locale }: BlockProps) {
  const title = v.text('title')
  const scroll = v.str('view') === 'scroll'
  if (v.str('source') === 'picked') {
    const items = await getProductsByIds(v.ids('products'), locale)
    return items.length > 0 && <Section title={title}><ProductRow items={items} scroll={scroll} /></Section>
  }
  const source = SOURCES[v.str('source')] ?? SOURCES.new
  const categoryId = v.num('category') || undefined
  const [{ items }, categories] = await Promise.all([
    getCatalogProducts({ sort: 'popular', ...source.params, categoryId, page: 1, perPage: v.num('count'), locale, hideOutOfStock: true }),
    categoryId ? getShopCategories(locale) : [],
  ])
  if (items.length === 0) return null
  const slug = categories.find((c) => c.id === categoryId)?.slug
  const href = `${slug ? `/category/${slug}` : '/catalog'}${source.page ? `?${source.page}` : ''}`
  return (
    <Section
      title={title}
      link={
        <Link href={localizedPath(href, locale)} aria-label={`${MORE[locale]}: ${title}`} className="tpl-head-link flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          {MORE[locale]} <ArrowRight className="size-4" />
        </Link>
      }
    >
      <ProductRow items={items} scroll={scroll} />
    </Section>
  )
}

export async function ChosenCategoriesBlock({ v, locale }: BlockProps) {
  const all = await getShopCategories(locale)
  const chosen = v.ids('categories').flatMap((id) => all.filter((c) => c.id === id && c.slug))
  if (chosen.length === 0) return null
  return (
    <Section title={v.text('title')}>
      <div className={cn(v.str('view') === 'scroll' ? 'blk-scroll' : 'blk-grid blk-grid-phone2')} style={{ '--blk-cols': v.num('columns') } as React.CSSProperties}>
        {chosen.map((c) => (
          <Link key={c.id} href={localizedPath(`/category/${c.slug}`, locale)} className="blk-card group overflow-hidden">
            <span className="blk-cat-photo relative block aspect-[4/3] bg-white">
              {c.image ? (
                <ShopPhoto frame="4x3" src={c.image} alt="" fill sizes="(max-width: 1024px) 50vw, 320px" unoptimized={isProxiedMedia(c.image)} className="object-cover" />
              ) : (
                <span className="flex h-full items-center justify-center text-4xl font-bold text-neutral-400">{c.name.charAt(0).toUpperCase()}</span>
              )}
            </span>
            <span className="block p-3 text-sm font-semibold text-foreground group-hover:text-primary">{c.name}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

const RECENT: Record<Locale, string> = { uk: 'Ви переглядали', ru: 'Вы смотрели' }

export function RecentBlock({ v, locale }: BlockProps) {
  return <RecentProducts title={v.text('title') || RECENT[locale]} count={v.num('count')} />
}
