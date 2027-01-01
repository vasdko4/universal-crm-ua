import { partsOf, type Field, type Option, type Text, type Values } from '@/lib/design/fields'

/** What a page of the shop shows besides its blocks. The same for every template. */

const ASIS = ['', ['Як зараз', 'Как сейчас']] as const satisfies Option
const hide = (key: string, uk: string, ru: string): Field => ({ key, kind: 'switch', label: [`Сховати ${uk}`, `Скрыть ${ru}`] })

const PRODUCT_TABS: readonly Option[] = [
  ['description', ['Опис', 'Описание']], ['specs', ['Характеристики', 'Характеристики']],
  ['reviews', ['Відгуки', 'Отзывы']], ['questions', ['Питання', 'Вопросы']],
]
const PRODUCT_PARTS: readonly Option[] = [
  ['info', ['Опис, характеристики, відгуки', 'Описание, характеристики, отзывы']], ['bought', ['Разом купують', 'Вместе покупают']],
  ['related', ['Схожі товари', 'Похожие товары']], ['recent', ['Ви переглядали', 'Вы смотрели']],
]

const PRODUCT: Field[] = [
  {
    key: 'pdGallery', kind: 'select', label: ['Фото товару', 'Фото товара'], hint: ['На телефоні завжди гортання', 'На телефоне всегда листание'],
    options: [ASIS, ['bottom', ['Мініатюри під фото', 'Миниатюры под фото']], ['none', ['Без мініатюр', 'Без миниатюр']], ['grid', ['Усі фото плиткою', 'Все фото плиткой']]],
  },
  {
    key: 'pdPhoto', kind: 'select', label: ['Місце під фото', 'Место под фото'],
    options: [ASIS, ['wide', ['Більше', 'Больше']], ['narrow', ['Менше', 'Меньше']], ['right', ['Фото праворуч', 'Фото справа']]],
  },
  { key: 'pdParts', kind: 'parts', label: ['Частини сторінки під товаром', 'Части страницы под товаром'], options: PRODUCT_PARTS },
  { key: 'pdTabs', kind: 'parts', label: ['Опис, характеристики, відгуки', 'Описание, характеристики, отзывы'], options: PRODUCT_TABS },
  {
    key: 'pdView', kind: 'select', label: ['Як їх показати', 'Как их показать'],
    options: [['', ['Вкладки', 'Вкладки']], ['open', ['Одне під одним', 'Одно под другим']], ['fold', ['Розгортаються', 'Раскрываются']]],
  },
  { key: 'pdNote', kind: 'text', label: ['Текст під кнопкою купівлі', 'Текст под кнопкой покупки'], max: 300, lines: 3 },
  {
    key: 'pdSizes', kind: 'switch', label: ['Схема розмірів і «Чи поміститься?»', 'Схема размеров и «Поместится ли?»'],
    hint: ['Для меблів. Розміри беруться з характеристик: ширина, висота, глибина', 'Для мебели. Размеры берутся из характеристик: ширина, высота, глубина'],
  },
  {
    key: 'pdPreorderDays', kind: 'number', label: ['Термін передзамовлення, днів', 'Срок предзаказа, дней'], min: 0, max: 365, def: 0,
    hint: ['Для товарів під замовлення без власного терміну. 0: термін не показувати', 'Для товаров под заказ без своего срока. 0: срок не показывать'],
  },
  hide('pdNoOneClick', '«Купити в 1 клік»', '«Купить в 1 клик»'),
  hide('pdNoSku', 'артикул', 'артикул'),
  hide('pdNoSold', 'кількість покупок', 'число покупок'),
  hide('pdNoTrust', 'доставку, оплату та гарантію', 'доставку, оплату и гарантию'),
  hide('pdNoPay', 'значки оплати й доставки', 'значки оплаты и доставки'),
]

const hasBanner = (v: Values) => Boolean(v.ctBanner)
const CATALOG: Field[] = [
  {
    key: 'ctFilters', kind: 'select', label: ['Фільтри на комп’ютері', 'Фильтры на компьютере'],
    options: [['', ['Над товарами', 'Над товарами']], ['side', ['Збоку ліворуч', 'Сбоку слева']]],
  },
  {
    key: 'ctView', kind: 'select', label: ['Товари', 'Товары'],
    options: [['', ['Сітка', 'Сетка']], ['list', ['Список', 'Список']]],
  },
  { key: 'ctSwitch', kind: 'switch', label: ['Покупець може перемкнути сітку і список', 'Покупатель может переключить сетку и список'] },
  {
    key: 'ctFurniture', kind: 'switch', label: ['Фільтри для меблів', 'Фильтры для мебели'],
    hint: ['Ширина, висота, глибина, оббивка, фасад, механізм тощо з характеристик товарів', 'Ширина, высота, глубина, обивка, фасад, механизм и т. д. из характеристик товаров'],
  },
  hide('ctNoChips', 'рядок категорій над товарами', 'строку категорий над товарами'),
  { key: 'ctBanner', kind: 'image', label: ['Банер між товарами', 'Баннер между товарами'] },
  { key: 'ctBannerTitle', kind: 'text', label: ['Напис на банері', 'Надпись на баннере'], max: 80, when: hasBanner },
  { key: 'ctBannerText', kind: 'text', label: ['Дрібний текст', 'Мелкий текст'], max: 160, when: hasBanner },
  { key: 'ctBannerLink', kind: 'link', label: ['Куди веде банер', 'Куда ведёт баннер'], when: hasBanner },
  {
    key: 'ctBannerSize', kind: 'select', label: ['Розмір банера', 'Размер баннера'], when: hasBanner,
    options: [['row', ['На всю ширину', 'На всю ширину']], ['card', ['Як картка товару', 'Как карточка товара']]],
  },
  { key: 'ctBannerAfter', kind: 'number', label: ['Після скількох товарів', 'После скольких товаров'], min: 1, max: 24, def: 8, when: hasBanner },
  { key: 'ctBannerAgain', kind: 'switch', label: ['Повторювати через стільки ж', 'Повторять через столько же'], when: hasBanner },
  {
    key: 'ctBannerCats', kind: 'categories', label: ['Лише в цих категоріях', 'Только в этих категориях'], when: hasBanner,
    hint: ['Нічого не вибрано: усюди', 'Ничего не выбрано: везде'],
  },
]

const CHECKOUT: Field[] = [
  { key: 'coDelivery', kind: 'text', label: ['Текст біля доставки', 'Текст у доставки'], max: 300, lines: 2 },
  { key: 'coPayment', kind: 'text', label: ['Текст біля оплати', 'Текст у оплаты'], max: 300, lines: 2 },
  {
    key: 'coTrust', kind: 'text', label: ['Три фрази під кнопкою замовлення', 'Три фразы под кнопкой заказа'], max: 200, lines: 3,
    hint: ['Кожна з нового рядка. Порожньо: стандартні', 'Каждая с новой строки. Пусто: стандартные'],
  },
  {
    key: 'coServices', kind: 'text', label: ['Послуги, які покупець може відмітити', 'Услуги, которые покупатель может отметить'], max: 400, lines: 4,
    hint: ['Кожна з нового рядка, до шести. Наприклад: Збірка. Вибране прийде в коментарі до замовлення', 'Каждая с новой строки, до шести. Например: Сборка. Выбранное придёт в комментарии к заказу'],
  },
  hide('coNoTrust', 'ці фрази', 'эти фразы'),
]

const ACCOUNT: Field[] = [
  { key: 'acText', kind: 'text', label: ['Фраза під вітанням', 'Фраза под приветствием'], max: 200, hint: ['Замість адреси пошти', 'Вместо адреса почты'] },
]

const letters = (v: Values) => v.ltOn === true
const LETTERS: Field[] = [
  { key: 'ltOn', kind: 'switch', label: ['Листи у кольорах магазину', 'Письма в цветах магазина'] },
  { key: 'ltColor', kind: 'color', label: ['Колір кнопок', 'Цвет кнопок'], hint: ['Порожньо: основний колір шаблону', 'Пусто: основной цвет шаблона'], when: letters },
  { key: 'ltHead', kind: 'switch', label: ['Кольорова шапка листа', 'Цветная шапка письма'], when: letters },
  { key: 'ltLogo', kind: 'image', label: ['Логотип для листів', 'Логотип для писем'], hint: ['Порожньо: логотип магазину', 'Пусто: логотип магазина'], when: letters },
  { key: 'ltFooter', kind: 'text', label: ['Текст унизу листа', 'Текст внизу письма'], max: 300, lines: 2, when: letters },
]

/** `pages`: where the editor offers the group; letters have no page and stand on their own tab. */
export const SHOP_GROUPS: readonly { id: string; label: Text; pages: readonly string[]; fields: readonly Field[] }[] = [
  { id: 'product', label: ['Товар зсередини', 'Товар изнутри'], pages: ['product'], fields: PRODUCT },
  { id: 'catalog', label: ['Фільтри, список, банер', 'Фильтры, список, баннер'], pages: ['catalog', 'category'], fields: CATALOG },
  { id: 'checkout', label: ['Тексти оформлення', 'Тексты оформления'], pages: ['checkout'], fields: CHECKOUT },
  { id: 'account', label: ['Кабінет', 'Кабинет'], pages: ['account'], fields: ACCOUNT },
  { id: 'letters', label: ['Листи покупцям', 'Письма покупателям'], pages: [], fields: LETTERS },
]
export const SHOP_FIELDS: readonly Field[] = SHOP_GROUPS.flatMap((g) => g.fields)

/** Banner of the catalog in the statistics of blocks. */
export const CATALOG_BANNER = 'ctbanner'

const shown = (options: readonly Option[], value: unknown) => partsOf(options, value).filter((p) => !p.hidden).map((p) => p.id)
export const productParts = (shop: Values) => shown(PRODUCT_PARTS, shop.pdParts)
export const productTabs = (shop: Values) => shown(PRODUCT_TABS, shop.pdTabs)
