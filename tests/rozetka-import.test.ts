import { describe, expect, it } from 'vitest'
import {
  availabilityFromText,
  isAllowedRozetkaUrl,
  isRozetkaSellerGoodsUrl,
  listingPageUrls,
  parseCharacteristics,
  parseGalleryImages,
  parseListingHtml,
  parsePriceText,
  parseProductHtml,
  rozetkaSku,
  sanitizeRozetkaUrl,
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
