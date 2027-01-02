/**
 * Sends the browser to a page of the shop. The address is relative on purpose: in the
 * container `req.url` holds the server's own 0.0.0.0:3000, and shoppers coming back
 * from a payment page were sent there instead of the shop.
 */
export function redirectInShop(path: string): Response {
  return new Response(null, { status: 303, headers: { Location: path } })
}

/** The return page of a payment; `/checkout/return` finds the order itself when no number came. */
export const redirectToReturnPage = (orderReference: string | null) =>
  redirectInShop(`/checkout/return${orderReference ? `?orderReference=${encodeURIComponent(orderReference)}` : ''}`)
