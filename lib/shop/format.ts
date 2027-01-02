// Pure formatting helpers usable from both server and client components.
const CURRENCY_SYMBOLS: Record<string, string> = {
  UAH: '₴',
  USD: '$',
  EUR: '€',
}

function numberLocale(locale?: string): string {
  return locale === 'ru' || locale === 'ru-RU' ? 'ru-RU' : 'uk-UA'
}

export function formatPrice(value: number, currency = 'UAH', locale: string = 'uk'): string {
  // Kopecks are shown when there are any: the order is charged with them.
  const cents = Math.round(value * 100)
  const digits = cents % 100 === 0 ? 0 : 2
  const withSpaces = (cents / 100)
    .toLocaleString(numberLocale(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace(/\u00a0/g, ' ')
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency ?? '₴'
  return `${withSpaces} ${symbol}`
}

/** The price of a product as the shopper sees it before choosing: "від 1 200 ₴" when it is only the lowest one. */
export function formatProductPrice(
  product: { price: number; currency: string; priceFrom?: boolean },
  locale: string = 'uk',
  quantity = 1,
): string {
  const price = formatPrice(product.price * quantity, product.currency, locale)
  return product.priceFrom ? `${locale === 'ru' ? 'от' : 'від'} ${price}` : price
}
