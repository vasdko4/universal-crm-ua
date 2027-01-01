import { NotFoundMessage } from '@/components/shop/not-found-message'

/** A missing product, category or page keeps the header, the search and the footer. */
export default function ShopNotFound() {
  return <NotFoundMessage className="min-h-[60vh]" />
}
