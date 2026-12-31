/** Hero texts older versions saved into the settings by themselves; the shop owner never wrote them. */
const CANNED = new Set([
  'Преміум електроніка',
  'Премиум электроника',
  'Техніка, яка працює на вас',
  'Техника, которая работает на вас',
  'Перейти до каталогу',
  'Перейти в каталог',
  'Смартфони, навушники, аудіо та аксесуари від перевірених брендів. Доставка по всій Україні та гарантія на кожен товар.',
  'Смартфоны, наушники, аудио и аксессуары от проверенных брендов. Доставка по всей Украине и гарантия на каждый товар.',
])

/** The owner's hero text, or `fallback` when the field is empty or holds an old canned one. */
export function heroText(value: string | undefined, fallback: string): string {
  const text = value?.trim()
  return !text || CANNED.has(text) ? fallback : text
}
