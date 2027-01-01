import { notFound } from 'next/navigation'

/** An unknown address of several parts gets the 404 inside the shop frame, like a short one. */
export default function ShopUnknownRoute() {
  notFound()
}
