/**
 * One-click demo catalog for a fresh store: a few categories and products
 * (SKU prefix DEMO-) so the owner can see the storefront, checkout and
 * feeds working before adding real goods. Removal (lib/demo-cleanup.ts)
 * deletes only rows nobody has edited, and demo categories left empty.
 */
export const DEMO_CATEGORIES = [
  { nameUk: 'Демо: Електроніка', nameRu: 'Демо: Электроника', slug: 'demo-elektronika' },
  { nameUk: 'Демо: Для дому', nameRu: 'Демо: Для дома', slug: 'demo-dlia-domu' },
] as const

export const DEMO_PRODUCTS = [
  {
    sku: 'DEMO-001',
    categorySlug: 'demo-elektronika',
    nameUk: 'Демо: Навушники бездротові',
    nameRu: 'Демо: Наушники беспроводные',
    descriptionUk: '<p>Демонстраційний товар. Видаліть демо-каталог в адмінці, коли будете готові додати свої товари.</p>',
    descriptionRu: '<p>Демонстрационный товар. Удалите демо-каталог в админке, когда будете готовы добавить свои товары.</p>',
    price: 1299,
    oldPrice: 1599,
    quantity: 25,
  },
  {
    sku: 'DEMO-002',
    categorySlug: 'demo-elektronika',
    nameUk: 'Демо: Кабель USB-C 1 м',
    nameRu: 'Демо: Кабель USB-C 1 м',
    descriptionUk: '<p>Демонстраційний товар.</p>',
    descriptionRu: '<p>Демонстрационный товар.</p>',
    price: 249,
    oldPrice: null,
    quantity: 100,
  },
  {
    sku: 'DEMO-003',
    categorySlug: 'demo-elektronika',
    nameUk: 'Демо: Зарядний пристрій 20 Вт',
    nameRu: 'Демо: Зарядное устройство 20 Вт',
    descriptionUk: '<p>Демонстраційний товар.</p>',
    descriptionRu: '<p>Демонстрационный товар.</p>',
    price: 549,
    oldPrice: null,
    quantity: 40,
  },
  {
    sku: 'DEMO-004',
    categorySlug: 'demo-dlia-domu',
    nameUk: 'Демо: Настільна лампа',
    nameRu: 'Демо: Настольная лампа',
    descriptionUk: '<p>Демонстраційний товар.</p>',
    descriptionRu: '<p>Демонстрационный товар.</p>',
    price: 899,
    oldPrice: 1099,
    quantity: 15,
  },
  {
    sku: 'DEMO-005',
    categorySlug: 'demo-dlia-domu',
    nameUk: 'Демо: Термочашка 450 мл',
    nameRu: 'Демо: Термокружка 450 мл',
    descriptionUk: '<p>Демонстраційний товар.</p>',
    descriptionRu: '<p>Демонстрационный товар.</p>',
    price: 399,
    oldPrice: null,
    quantity: 60,
  },
  {
    sku: 'DEMO-006',
    categorySlug: 'demo-dlia-domu',
    nameUk: 'Демо: Плед флісовий',
    nameRu: 'Демо: Плед флисовый',
    descriptionUk: '<p>Демонстраційний товар.</p>',
    descriptionRu: '<p>Демонстрационный товар.</p>',
    price: 649,
    oldPrice: null,
    quantity: 30,
  },
] as const

export function demoProductSlug(sku: string): string {
  return `demo-${sku.replace(/^DEMO-/i, '').toLowerCase()}`
}

export const DEMO_SLUGS = DEMO_PRODUCTS.map((p) => demoProductSlug(p.sku))

/** Products of the demo version in the setup wizard (db/seed.sql). */
export const SEED_PRODUCTS = [
  { sku: 'APP-2023-001', nameUk: 'Бездротові навушники AirPods Pro 2', price: 9999 },
  { sku: 'IPH15P-128', nameUk: 'Смартфон iPhone 15 Pro 128GB', price: 44999 },
  { sku: 'CASE-15P-SIL', nameUk: 'Чохол для iPhone 15 Pro силіконовий', price: 599 },
  { sku: 'JBL-CH5', nameUk: 'Портативна колонка JBL Charge 5', price: 5499 },
  { sku: 'LOG-G502', nameUk: 'Ігрова мишка Logitech G502', price: 2299 },
  { sku: 'KEY-K2', nameUk: 'Клавіатура механічна Keychron K2', price: 3799 },
] as const

export const SEED_CATEGORIES = [
  { slug: 'electronics', nameUk: 'Електроніка' },
  { slug: 'accessories', nameUk: 'Аксесуари' },
  { slug: 'audio', nameUk: 'Аудіо' },
  { slug: 'peripherals', nameUk: 'Компьютерна периферія' },
] as const

/** Sample orders of the same file. */
export const SEED_ORDER_NUMBERS = ['414717676', '414641295', '414607663', '414562711', '373647870', '221503280']

/** Pictures shipped only for demo goods and articles; nothing in the code shows them. */
export const DEMO_IMAGES = [
  '/images/articles/aerogryl-vs-duhovka.png',
  '/images/articles/choose-laptop.png',
  '/images/articles/gaming-headsets.png',
  '/images/articles/kavovarka-guide.png',
  '/images/articles/keyboard-care.png',
  '/images/articles/nova-poshta-delivery.png',
  '/images/articles/pylosos-bez-mishka.png',
  '/images/articles/smartwatch-guide.png',
  '/images/articles/summer-novelties.png',
  '/images/articles/top-smartphones.png',
  '/images/articles/wireless-charging.png',
  '/images/articles/wireless-headphones.png',
  '/images/categories/auto-moto.png',
  '/images/categories/electrical.png',
  '/images/categories/home-garden.png',
  '/images/categories/tech-electronics.png',
  '/images/test-payment-1uah.png',
  '/products/airpods-case-open.png',
  '/products/airpods-pro-2.png',
  '/products/charger-gan.png',
  '/products/gaming-headset.png',
  '/products/iphone-15-pro.png',
  '/products/iphone-case.png',
  '/products/jbl-charge-5.png',
  '/products/keychron-k2.png',
  '/products/laptop-keyboard.png',
  '/products/laptop-pro.png',
  '/products/logitech-g502.png',
  '/products/monitor.png',
  '/products/phone-1.png',
  '/products/phone-2.png',
  '/products/phone-3.png',
  '/products/phone-back.png',
  '/products/powerbank.png',
  '/products/smartwatch-side.png',
  '/products/smartwatch.png',
  '/products/sneaker-1.png',
  '/products/sneaker-2.png',
  '/products/sneaker-3.png',
  '/products/tablet-back.png',
  '/products/tablet-pen.png',
  '/products/tablet-side.png',
  '/products/tablet.png',
  '/products/tshirt-1.png',
  '/products/tshirt-2.png',
  '/products/tshirt-3.png',
  '/products/webcam.png',
]
