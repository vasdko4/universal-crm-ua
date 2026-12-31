/**
 * One-click demo catalog for a fresh store: a few categories and products
 * (SKU prefix DEMO-) so the owner can see the storefront, checkout and
 * feeds working before adding real goods. Removal deletes exactly the
 * DEMO- rows and the demo categories when they are empty.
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
