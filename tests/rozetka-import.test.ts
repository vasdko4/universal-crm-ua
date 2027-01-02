import { describe, expect, it } from 'vitest'
import {
  availabilityFromApi,
  availabilityFromText,
  isAllowedRozetkaUrl,
  isRozetkaSellerGoodsUrl,
  listingPageUrls,
  parseCharacteristics,
  parseGalleryImages,
  parseListingHtml,
  parsePriceText,
  parseProductApiCharacteristics,
  parseProductApiDescription,
  parseProductApiMain,
  parseProductHtml,
  parseSearchApiResponse,
  rozetkaSku,
  sanitizeRozetkaUrl,
  sellerIdFromUrl,
} from '@/lib/rozetka-import/scraper'
import { buildAllowedImageUrl } from '@/lib/api/safe-image-url'

// Fixtures built from the live kraftdm (Крафт-Дім) seller page checked
// 2027-01-01: names, prices, availability labels and content CDN images
// are the real ones; markup shape follows Rozetka's public pages.
const LISTING_HTML = `
<div class="goods-tile">
  <a class="goods-tile__picture" href="https://rozetka.com.ua/ua/649133879/p649133879/">
    <img src="https://content1.rozetka.com.ua/goods/images/big_tile/702121307.jpg" alt="Диван Лотос 250×100">
  </a>
  <a class="goods-tile__heading" href="/ua/649133879/p649133879/">Диван Лотос 250×100</a>
  <div class="goods-tile__price--old">35 499₴</div>
  <div class="goods-tile__price-value">33 000₴</div>
  <div>Є в наявності</div>
</div>
<div class="goods-tile">
  <a href="/ua/649200001/p649200001/">Кухонний куточок Смак 170×130 см</a>
  <div class="goods-tile__price--old">18 950₴</div>
  <div class="goods-tile__price-value">16 788₴</div>
  <div>Передзамовлення</div>
</div>
<a href="/ua/seller/kraftdm/goods/page=2/">2</a>
<a href="/ua/help/">Допомога</a>`

const PRODUCT_HTML = `<!DOCTYPE html><html><head>
<title>Диван Лотос 250×100 — прямий розкладний світло-бежевий диван велюр – купити онлайн на ROZETKA</title>
<meta name="description" content="Диван Лотос 250×100 у магазині Крафт-Дім">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
{"@type":"ListItem","position":1,"name":"Головна"},
{"@type":"ListItem","position":2,"name":"Меблі"},
{"@type":"ListItem","position":3,"name":"Дивани"},
{"@type":"ListItem","position":4,"name":"Диван Лотос 250×100"}]}</script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product",
"name":"Диван Лотос 250×100 — прямий розкладний світло-бежевий диван велюр з каретною стяжкою, спальне місце 140×190, механізм Дельфін",
"description":"Диван «Лотос» — світло-бежевий, розмір 250×100 см.\\nМеханізм трансформації «Дельфін».",
"sku":"649133879",
"brand":{"@type":"Brand","name":"Крафт-Дім"},
"image":["https://content1.rozetka.com.ua/goods/images/big/702121307.jpg"],
"offers":{"@type":"Offer","price":33000,"priceCurrency":"UAH","availability":"https://schema.org/InStock"}}</script>
</head><body>
<h1>Диван Лотос 250×100</h1>
<div class="product-prices__small">35 499₴</div>
<div class="product-prices__big">33 000₴</div>
<div>Є в наявності</div>
<div>Код: 649133879</div>
<img src="https://content1.rozetka.com.ua/goods/images/big_tile/702121307.jpg">
<img src="https://content2.rozetka.com.ua/goods/images/big_tile/702121308.jpg">
<dl>
<dt>Тип</dt><dd>Прямий диван</dd>
<dt>Механізм трансформації</dt><dd>Дельфін</dd>
<dt>Ширина, см</dt><dd>250</dd>
</dl>
</body></html>`

const PREORDER_HTML = `<!DOCTYPE html><html><head>
<title>Кухонний куточок Смак 170×130 см – купити онлайн на ROZETKA</title>
<script type="application/ld+json">{"@type":"Product","name":"Кухонний куточок Смак 170×130 см бежевий",
"offers":{"@type":"Offer","price":"16788","availability":"https://schema.org/PreOrder"}}</script>
</head><body><h1>Кухонний куточок Смак</h1>
<div class="product-prices__small">18 950₴</div>
<div>Передзамовлення</div></body></html>`

describe('sanitizeRozetkaUrl', () => {
  it('rebuilds Rozetka URLs from host literals', () => {
    expect(sanitizeRozetkaUrl('https://rozetka.com.ua/ua/seller/kraftdm/goods/')).toBe(
      'https://rozetka.com.ua/ua/seller/kraftdm/goods/',
    )
    expect(sanitizeRozetkaUrl('https://www.rozetka.com.ua/seller/kraftdm/goods/')).toBe(
      'https://www.rozetka.com.ua/seller/kraftdm/goods/',
    )
  })
  it('rejects other hosts, protocols, credentials and ports', () => {
    expect(sanitizeRozetkaUrl('https://rozetka.com.ua.evil.example/ua/seller/x/goods/')).toBeNull()
    expect(sanitizeRozetkaUrl('http://rozetka.com.ua/ua/seller/x/goods/')).toBeNull()
    expect(sanitizeRozetkaUrl('https://user:pass@rozetka.com.ua/ua/seller/x/goods/')).toBeNull()
    expect(sanitizeRozetkaUrl('https://rozetka.com.ua:8080/ua/seller/x/goods/')).toBeNull()
    expect(isAllowedRozetkaUrl('https://example.com')).toBe(false)
  })
})

describe('isRozetkaSellerGoodsUrl', () => {
  it('accepts uk and ru seller goods pages only', () => {
    expect(isRozetkaSellerGoodsUrl('https://rozetka.com.ua/ua/seller/kraftdm/goods/')).toBe(true)
    expect(isRozetkaSellerGoodsUrl('https://rozetka.com.ua/seller/kraftdm/goods/')).toBe(true)
    expect(isRozetkaSellerGoodsUrl('https://rozetka.com.ua/ua/649133879/p649133879/')).toBe(false)
    expect(isRozetkaSellerGoodsUrl('https://rozetka.com.ua/ua/seller/kraftdm/')).toBe(false)
  })
})

describe('parseListingHtml', () => {
  it('collects deduped product ids and paths', () => {
    expect(parseListingHtml(LISTING_HTML)).toEqual([
      { id: 649133879, path: '/ua/649133879/p649133879/' },
      { id: 649200001, path: '/ua/649200001/p649200001/' },
    ])
  })
  it('builds both pagination shapes', () => {
    expect(listingPageUrls('https://rozetka.com.ua/ua/seller/kraftdm/goods/', 2)).toEqual([
      'https://rozetka.com.ua/ua/seller/kraftdm/goods/page=2/',
      'https://rozetka.com.ua/ua/seller/kraftdm/goods/?page=2',
    ])
  })
})

describe('parseProductHtml', () => {
  it('keeps the description after an apostrophe', () => {
    const page = (tag: string) => parseProductHtml(`<head>${tag}</head><h1>М'яч</h1>`, 1)?.metaDescriptionUk
    expect(page(`<meta name="description" content="М'яч футбольний, п'ять розмірів">`)).toBe("М'яч футбольний, п'ять розмірів")
    expect(page(`<meta name='description' content='Стіл "Лофт"'>`)).toBe('Стіл "Лофт"')
  })
  it('parses JSON-LD, old price, gallery, breadcrumbs, characteristics', () => {
    const p = parseProductHtml(PRODUCT_HTML, 649133879)
    expect(p).not.toBeNull()
    expect(p!.rozetkaId).toBe(649133879)
    expect(p!.name).toContain('Диван Лотос 250×100')
    expect(p!.price).toBe(33000)
    expect(p!.oldPrice).toBe(35499)
    expect(p!.availability).toBe('in_stock')
    expect(p!.brand).toBe('Крафт-Дім')
    expect(p!.categories).toEqual(['Меблі', 'Дивани'])
    expect(p!.images).toEqual([
      'https://content1.rozetka.com.ua/goods/images/big/702121307.jpg',
      'https://content2.rozetka.com.ua/goods/images/big/702121308.jpg',
    ])
    expect(p!.attributesUk).toContainEqual({ name: 'Механізм трансформації', value: 'Дельфін' })
    expect(p!.description).toContain('<p>')
  })

  it('maps preorder availability', () => {
    const p = parseProductHtml(PREORDER_HTML, 649200001)
    expect(p!.availability).toBe('preorder')
    expect(p!.price).toBe(16788)
    expect(p!.oldPrice).toBe(18950)
  })

  it('falls back to HTML prices without JSON-LD', () => {
    const html = `<html><head><title>Крісло Лотос – купити</title></head><body>
      <h1>Крісло Лотос 120×90 см</h1>
      <div class="product-prices__small">18 500₴</div>
      <div class="product-prices__big">16 000₴</div>
      <div>Є в наявності</div><div>Код: 649300002</div></body></html>`
    const p = parseProductHtml(html, 649300002)
    expect(p!.price).toBe(16000)
    expect(p!.oldPrice).toBe(18500)
    expect(p!.availability).toBe('in_stock')
  })
})

describe('helpers', () => {
  it('parses prices and availability labels', () => {
    expect(parsePriceText('33 000₴')).toBe(33000)
    expect(parsePriceText('16 788,50 ₴')).toBe(16788.5)
    expect(availabilityFromText('Є в наявності')).toBe('in_stock')
    expect(availabilityFromText('Передзамовлення')).toBe('preorder')
    expect(availabilityFromText('Немає в наявності')).toBe('out_of_stock')
    expect(rozetkaSku(649133879)).toBe('RZ-649133879')
  })
  it('upgrades gallery tiles to big images and dedupes', () => {
    expect(parseGalleryImages(LISTING_HTML)).toEqual([
      'https://content1.rozetka.com.ua/goods/images/big/702121307.jpg',
    ])
    expect(parseCharacteristics(PRODUCT_HTML)).toHaveLength(3)
  })
  it('allows Rozetka content CDN in the image allowlist', () => {
    expect(
      buildAllowedImageUrl('https://content1.rozetka.com.ua/goods/images/big/702121307.jpg'),
    ).toBe('https://content1.rozetka.com.ua/goods/images/big/702121307.jpg')
    expect(buildAllowedImageUrl('https://content9.rozetka.com.ua/goods/images/big/1.jpg')).toBeNull()
  })
})

// JSON API fixtures from live responses 2027-01-01 (seller kraftdm,
// product 649133879): search ids-only goods, product-api get-main /
// description / characteristic in ua and ru (lang query parameter).
const SEARCH_API = {
  data: {
    quantities: { goods_quantity_found: 41, goods_quantity_total_found: 41 },
    pagination: { page_size: 60, shown_page: 1, total_pages: 1 },
    goods: [{ id: 649133879, relevance: null }, { id: 649133885, relevance: null }],
  },
}

const MAIN_UK = {
  data: {
    id: 649133879,
    title: 'Диван Лотос 250×100 — прямий розкладний світло-бежевий диван велюр',
    price: 33000,
    old_price: 35499,
    href: 'https://rozetka.com.ua/ua/649133879/p649133879/',
    sell_status: 'available',
    status: 'active',
    seller_id: 297584,
    isPreorder: false,
    brand_name: null,
    breadcrumbs: [
      { id: 2394287, title: 'Товари для дому' },
      { id: 152458, title: 'Меблі' },
      { id: 4627575, title: 'Дивани' },
    ],
    images: [
      { id: 1, original: { url: 'https://content1.rozetka.com.ua/goods/images/original/702121307.jpg' } },
      { id: 2, original: { url: 'https://content2.rozetka.com.ua/goods/images/original/702121308.jpg' } },
    ],
  },
}

const MAIN_RU = {
  data: {
    ...MAIN_UK.data,
    title: 'Диван Лотос 250×100 — прямой раскладной светло-бежевый диван велюр',
    href: 'https://rozetka.com.ua/649133879/p649133879/',
    breadcrumbs: [
      { id: 2394287, title: 'Товары для дома' },
      { id: 152458, title: 'Мебель' },
      { id: 4627575, title: 'Диваны' },
    ],
  },
}

const CHARS_UK = {
  data: [
    {
      group_id: 0,
      groupTitle: '',
      options: [
        { id: 96384, title: 'Тип', values: [{ title: 'Прямий диван', id: 507851 }] },
        { id: 96286, title: 'Ширина', values: [{ title: '250 см', id: 1 }] },
      ],
    },
  ],
}

const CHARS_RU = {
  data: [
    {
      group_id: 0,
      groupTitle: '',
      options: [
        { id: 96384, title: 'Тип', values: [{ title: 'Прямой диван', id: 507851 }] },
        { id: 96286, title: 'Ширина', values: [{ title: '250 см', id: 1 }] },
      ],
    },
  ],
}

describe('JSON API parsing', () => {
  it('parses search ids and pagination', () => {
    expect(parseSearchApiResponse(SEARCH_API)).toEqual({
      ids: [649133879, 649133885],
      totalPages: 1,
      found: 41,
    })
    expect(parseSearchApiResponse({ data: { goods: [], pagination: { total_pages: 0 } } }).ids).toEqual([])
  })

  it('maps get-main in both locales (ua and ru titles/categories)', () => {
    const uk = parseProductApiMain(MAIN_UK, 649133879)!
    expect(uk.name).toContain('прямий розкладний')
    expect(uk.price).toBe(33000)
    expect(uk.oldPrice).toBe(35499)
    expect(uk.availability).toBe('in_stock')
    expect(uk.sellerId).toBe(297584)
    expect(uk.categories).toEqual(['Товари для дому', 'Меблі', 'Дивани'])
    expect(uk.images).toHaveLength(2)

    const ru = parseProductApiMain(MAIN_RU, 649133879)!
    expect(ru.name).toContain('прямой раскладной')
    expect(ru.categories).toEqual(['Товары для дома', 'Мебель', 'Диваны'])
    expect(ru.price).toBe(uk.price)
  })

  it('maps preorder and out-of-stock from sell_status/isPreorder', () => {
    expect(availabilityFromApi({ sell_status: 'available', isPreorder: true })).toBe('preorder')
    expect(availabilityFromApi({ sell_status: 'available' })).toBe('in_stock')
    expect(availabilityFromApi({ sell_status: 'unavailable' })).toBe('out_of_stock')
    expect(availabilityFromApi({})).toBe('out_of_stock')
  })

  it('parses description and characteristics in both locales', () => {
    expect(parseProductApiDescription({ data: { text: '<p>Диван «Лотос»</p>' } })).toContain('Лотос')
    expect(parseProductApiDescription({ data: { text: '<p>Диван «Лотос»</p>' } })).toContain('<p>')
    expect(parseProductApiCharacteristics(CHARS_UK)).toEqual([
      { name: 'Тип', value: 'Прямий диван' },
      { name: 'Ширина', value: '250 см' },
    ])
    expect(parseProductApiCharacteristics(CHARS_RU)).toEqual([
      { name: 'Тип', value: 'Прямой диван' },
      { name: 'Ширина', value: '250 см' },
    ])
  })

  it('allows only the two JSON API hosts and reads explicit seller_id', () => {
    expect(
      sanitizeRozetkaUrl('https://search.rozetka.com.ua/ua/search/api/v6/?text=%D0%B4%D0%B8%D0%B2%D0%B0%D0%BD&seller_id=297584'),
    ).toContain('search.rozetka.com.ua')
    expect(
      sanitizeRozetkaUrl('https://product-api.rozetka.com.ua/v4/goods/get-main?goodsId=649133879&lang=ru'),
    ).toContain('product-api.rozetka.com.ua')
    expect(sanitizeRozetkaUrl('https://xl-catalog-api.rozetka.com.ua/v4/goods/getDetails')).toBeNull()
    expect(sanitizeRozetkaUrl('https://common-api.rozetka.com.ua/v2/seller/info')).toBeNull()
    expect(sellerIdFromUrl('https://rozetka.com.ua/ua/seller/kraftdm/goods/?seller_id=297584')).toBe(297584)
    expect(sellerIdFromUrl('https://rozetka.com.ua/ua/seller/kraftdm/goods/')).toBeNull()
    expect(isRozetkaSellerGoodsUrl('https://rozetka.com.ua/ua/seller/kraftdm/goods/?seller_id=297584')).toBe(true)
  })
})
