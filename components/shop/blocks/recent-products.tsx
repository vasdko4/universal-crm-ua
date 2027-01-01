'use client'

import { useEffect, useState } from 'react'
import { getRecentlyViewedProducts } from '@/app/actions/recently-viewed'
import { Section } from '@/components/shop/blocks/parts'
import { ProductCard } from '@/components/shop/product-card'
import { getRecentlyViewedIds } from '@/lib/shop/recently-viewed'
import type { ShopProduct } from '@/lib/shop/queries'

/** The history lives in the browser, so a new visitor simply does not see the block. */
export function RecentProducts({ title, count }: { title: string; count: number }) {
  const [items, setItems] = useState<ShopProduct[]>([])

  useEffect(() => {
    const ids = getRecentlyViewedIds().slice(0, count)
    if (ids.length === 0) return
    let gone = false
    getRecentlyViewedProducts(ids)
      .then((list) => !gone && setItems(list))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [count])

  if (items.length === 0) return null
  return (
    <Section title={title}>
      <div className="product-grid">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </Section>
  )
}
