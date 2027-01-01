import { cleanValues, defaultValue, inDates, type Field, type Option, type Text, type Values } from '@/lib/design/fields'
import { HOME_SECTION_ORDER, homeSectionOrder, type HomeSectionId } from '@/lib/shop/home-layout'
import type { HeroLayout } from '@/lib/shop/template-layouts'
import type { TemplateStyle } from '@/lib/shop/templates'

/** Blocks of the home page the constructor can add. */

/** Ready-made sections of the home page: each of them can appear once. */
export type BuiltinType = 'hero' | HomeSectionId
export type BlockType =
  | BuiltinType
  | 'products' | 'chosenCategories' | 'recent'
  | 'banner' | 'tiles' | 'slider' | 'media' | 'gallery' | 'video' | 'logos'
  | 'text' | 'features' | 'steps' | 'stats' | 'ticker' | 'countdown' | 'cta' | 'spacer'
  | 'faq' | 'reviews' | 'articles' | 'contacts' | 'html'
  | 'content'

export type Block = {
  id: string
  type: BlockType
  hidden: boolean
  look: Values
  values: Values
  items: Values[]
}

export type BlockGroup = 'shop' | 'media' | 'text' | 'trust'
export type BlockDef = {
  label: Text
  about: Text
  group: BlockGroup
  builtin?: boolean
  /** What is missing when the block has nothing to show. */
  needs?: Text
  /** Exists on every page but the home one: the page itself, blocks go around it. */
  page?: boolean
  fields: readonly Field[]
  /** Repeated part: slides, questions, pictures. */
  item?: { label: Text; max: number; fields: readonly Field[] }
}

export const MAX_BLOCKS = 40

const TITLE: Field = { key: 'title', kind: 'text', label: ['Заголовок', 'Заголовок'], max: 160 }
const OWN_TITLE: Field = { ...TITLE, hint: ['Порожньо: стандартний заголовок', 'Пусто: стандартный заголовок'] } as Field
const LEAD: Field = { key: 'text', kind: 'text', label: ['Текст', 'Текст'], max: 2000, lines: 4 }
const IMAGE: Field = { key: 'image', kind: 'image', label: ['Фото', 'Фото'] }
const LINK: Field = { key: 'link', kind: 'link', label: ['Посилання', 'Ссылка'] }
const BUTTON: Field[] = [
  { key: 'button', kind: 'text', label: ['Текст кнопки', 'Текст кнопки'], max: 60 },
  { key: 'link', kind: 'link', label: ['Куди веде кнопка', 'Куда ведёт кнопка'] },
]
const count = (def: number, max: number, asis = false): Field => ({
  key: 'count', kind: 'number', label: ['Скільки показати', 'Сколько показать'], min: asis ? def : 1, max, def, asis,
})
const columns = (def: number, max = 6): Field => ({
  key: 'columns', kind: 'number', label: ['Колонок на комп’ютері', 'Колонок на компьютере'], min: 1, max, def,
})
/** Puts the usual choice of a block first: the first option is the default. */
const startingWith = (first: string, options: readonly Option[]) => [...options].sort((a, b) => Number(b[0] === first) - Number(a[0] === first))
const view = (first: 'grid' | 'scroll'): Field => ({
  key: 'view', kind: 'select', label: ['Вигляд', 'Вид'],
  options: startingWith(first, [['grid', ['Сітка', 'Сетка']], ['scroll', ['Рядок із прокручуванням', 'Строка с прокруткой']]]),
})
const ratio = (first: string): Field => ({
  key: 'ratio', kind: 'select', label: ['Форма фото', 'Форма фото'],
  options: startingWith(first, [
    ['3/2', ['Горизонтальна', 'Горизонтальная']], ['1/1', ['Квадрат', 'Квадрат']], ['3/4', ['Вертикальна', 'Вертикальная']], ['16/9', ['Широка', 'Широкая']],
  ]),
})
const ICONS: readonly Option[] = [
  ['truck', ['Доставка', 'Доставка']], ['shield', ['Гарантія', 'Гарантия']], ['card', ['Оплата', 'Оплата']],
  ['headphones', ['Підтримка', 'Поддержка']], ['gift', ['Подарунок', 'Подарок']], ['star', ['Зірка', 'Звезда']],
  ['heart', ['Сердечко', 'Сердечко']], ['leaf', ['Листок', 'Листок']], ['clock', ['Годинник', 'Часы']],
  ['refresh', ['Повернення', 'Возврат']], ['percent', ['Знижка', 'Скидка']], ['map', ['Місце', 'Место']],
  ['award', ['Нагорода', 'Награда']], ['package', ['Посилка', 'Посылка']], ['wrench', ['Сервіс', 'Сервис']],
  ['zap', ['Швидкість', 'Скорость']], ['smile', ['Усмішка', 'Улыбка']], ['check', ['Галочка', 'Галочка']],
]

export const BLOCK_DEFS: Record<BlockType, BlockDef> = {
  hero: {
    label: ['Перший екран', 'Первый экран'], group: 'shop', builtin: true,
    about: ['Великий банер шаблону. Порожнє поле: текст із налаштувань', 'Большой баннер шаблона. Пустое поле: текст из настроек'],
    fields: [
      { key: 'badge', kind: 'text', label: ['Напис над заголовком', 'Надпись над заголовком'], max: 60 },
      { ...TITLE, hint: ['У «Класичному» заголовок або фото заміняють слайди з налаштувань', 'В «Классическом» заголовок или фото заменяют слайды из настроек'] } as Field,
      { ...LEAD, max: 300, lines: 3 } as Field,
      ...BUTTON,
      { ...IMAGE, hint: ['Замість фото першого товару', 'Вместо фото первого товара'] } as Field,
      { key: 'products', kind: 'products', label: ['Товари на першому екрані', 'Товары на первом экране'], hint: ['Порожньо: підбираються самі. Досить чотирьох', 'Пусто: подбираются сами. Достаточно четырёх'] },
      { key: 'noDiscounts', kind: 'switch', label: ['Сховати кнопку «Знижки»', 'Скрыть кнопку «Скидки»'] },
    ],
  },
  categories: {
    needs: ['Потрібні головні категорії з товарами', 'Нужны главные категории с товарами'],
    label: ['Категорії', 'Категории'], about: ['Плитки головних категорій', 'Плитки главных категорий'], group: 'shop', builtin: true,
    fields: [OWN_TITLE, count(0, 12, true)],
  },
  benefits: {
    label: ['Переваги магазину', 'Преимущества магазина'], group: 'trust', builtin: true, fields: [],
    about: ['Чотири картки. Тексти: Налаштування → Головна сторінка', 'Четыре карточки. Тексты: Настройки → Главная страница'],
  },
  popular: {
    needs: ['Позначте товари як «Популярний» у картці товару', 'Отметьте товары как «Популярный» в карточке товара'],
    label: ['Популярні товари', 'Популярные товары'], about: ['Товари з позначкою «Популярний»', 'Товары с отметкой «Популярный»'], group: 'shop', builtin: true,
    fields: [OWN_TITLE, count(0, 24, true)],
  },
  discounts: {
    needs: ['Потрібні товари, у яких вказано стару ціну', 'Нужны товары, у которых указана старая цена'],
    label: ['Знижки', 'Скидки'], about: ['Товари зі старою ціною', 'Товары со старой ценой'], group: 'shop', builtin: true,
    fields: [OWN_TITLE, count(0, 24, true)],
  },
  deal: {
    needs: ['Створіть в «Акціях» автоматичну знижку з датою завершення', 'Создайте в «Акциях» автоматическую скидку с датой окончания'],
    label: ['Товар дня', 'Товар дня'], about: ['Видно, коли діє автоматична знижка з датою', 'Виден, когда действует автоматическая скидка с датой'], group: 'shop', builtin: true,
    fields: [OWN_TITLE],
  },
  spotlight: {
    label: ['У центрі уваги', 'В центре внимания'], about: ['Один товар великим планом', 'Один товар крупным планом'], group: 'shop', builtin: true,
    fields: [OWN_TITLE],
  },
  all: {
    label: ['Усі товари', 'Все товары'], about: ['Каталог із кнопкою «Показати ще»', 'Каталог с кнопкой «Показать ещё»'], group: 'shop', builtin: true,
    fields: [OWN_TITLE],
  },

  products: {
    needs: ['За цими умовами немає товарів', 'По этим условиям нет товаров'],
    label: ['Добірка товарів', 'Подборка товаров'], about: ['З категорії, новинки, знижки або вибрані вручну', 'Из категории, новинки, скидки или выбранные вручную'], group: 'shop',
    fields: [
      TITLE,
      {
        key: 'source', kind: 'select', label: ['Звідки товари', 'Откуда товары'],
        options: [
          ['new', ['Новинки', 'Новинки']], ['category', ['З категорії', 'Из категории']], ['picked', ['Вибрати вручну', 'Выбрать вручную']],
          ['popular', ['Популярні', 'Популярные']], ['discount', ['Зі знижкою', 'Со скидкой']],
          ['cheap', ['Спершу дешевші', 'Сначала дешевле']], ['expensive', ['Спершу дорожчі', 'Сначала дороже']],
        ],
      },
      { key: 'products', kind: 'products', label: ['Товари', 'Товары'], when: (v) => v.source === 'picked' },
      { key: 'category', kind: 'category', label: ['Категорія', 'Категория'], when: (v) => v.source !== 'picked', hint: ['Порожньо: весь каталог', 'Пусто: весь каталог'] },
      { ...count(8, 24), when: (v) => v.source !== 'picked' } as Field,
      view('grid'),
    ],
  },
  chosenCategories: {
    needs: ['Позначте категорії в налаштуваннях блоку', 'Отметьте категории в настройках блока'],
    label: ['Вибрані категорії', 'Выбранные категории'], about: ['Лише ті, що ви позначите', 'Только те, что вы отметите'], group: 'shop',
    fields: [TITLE, { key: 'categories', kind: 'categories', label: ['Категорії', 'Категории'] }, columns(4), view('grid')],
  },
  recent: {
    needs: ['З’являється в покупця, який уже відкривав товари', 'Появляется у покупателя, который уже открывал товары'],
    label: ['Ви переглядали', 'Вы смотрели'], about: ['Товари, які покупець уже відкривав', 'Товары, которые покупатель уже открывал'], group: 'shop',
    fields: [OWN_TITLE, count(5, 10)],
  },

  banner: {
    label: ['Банер', 'Баннер'], about: ['Фото на всю ширину з текстом і кнопкою', 'Фото на всю ширину с текстом и кнопкой'], group: 'media',
    fields: [
      IMAGE,
      { key: 'mobileImage', kind: 'image', label: ['Фото для телефона', 'Фото для телефона'], hint: ['Порожньо: те саме фото', 'Пусто: то же фото'] },
      { key: 'eyebrow', kind: 'text', label: ['Надпис над заголовком', 'Надпись над заголовком'], max: 60 },
      TITLE, { ...LEAD, max: 400, lines: 3 } as Field, ...BUTTON,
      {
        key: 'height', kind: 'select', label: ['Висота', 'Высота'],
        options: [['m', ['Середня', 'Средняя']], ['s', ['Низька', 'Низкая']], ['l', ['Висока', 'Высокая']]],
      },
      {
        key: 'place', kind: 'select', label: ['Де текст', 'Где текст'],
        options: [['left', ['Ліворуч', 'Слева']], ['center', ['По центру', 'По центру']], ['right', ['Праворуч', 'Справа']]],
      },
      { key: 'shade', kind: 'number', label: ['Затемнення фото', 'Затемнение фото'], min: 0, max: 90, step: 5, def: 45, unit: '%' },
    ],
  },
  tiles: {
    label: ['Плитки-банери', 'Плитки-баннеры'], about: ['Кілька фото з підписами та посиланнями', 'Несколько фото с подписями и ссылками'], group: 'media',
    fields: [TITLE, columns(3, 4), ratio('3/2'), { key: 'shade', kind: 'number', label: ['Затемнення фото', 'Затемнение фото'], min: 0, max: 90, step: 5, def: 40, unit: '%' }],
    item: { label: ['Плитка', 'Плитка'], max: 12, fields: [IMAGE, { ...TITLE, max: 80 } as Field, { ...LEAD, max: 160, lines: 2 } as Field, LINK] },
  },
  slider: {
    label: ['Слайдер', 'Слайдер'], about: ['Банери, що змінюються самі', 'Баннеры, которые меняются сами'], group: 'media',
    fields: [],
    item: {
      label: ['Слайд', 'Слайд'], max: 8,
      fields: [IMAGE, { key: 'eyebrow', kind: 'text', label: ['Надпис над заголовком', 'Надпись над заголовком'], max: 60 }, TITLE, { ...LEAD, max: 300, lines: 2 } as Field, ...BUTTON],
    },
  },
  media: {
    label: ['Фото і текст', 'Фото и текст'], about: ['Фото збоку, текст і кнопка поруч', 'Фото сбоку, текст и кнопка рядом'], group: 'media',
    fields: [
      IMAGE, { key: 'eyebrow', kind: 'text', label: ['Надпис над заголовком', 'Надпись над заголовком'], max: 60 }, TITLE, LEAD, ...BUTTON, ratio('3/2'),
      { key: 'right', kind: 'switch', label: ['Фото праворуч', 'Фото справа'] },
    ],
  },
  gallery: {
    needs: ['Додайте фото в налаштуваннях блоку', 'Добавьте фото в настройках блока'],
    label: ['Галерея', 'Галерея'], about: ['Сітка фото: роботи, магазин, клієнти', 'Сетка фото: работы, магазин, клиенты'], group: 'media',
    fields: [TITLE, columns(4), ratio('1/1'), view('grid')],
    item: { label: ['Фото', 'Фото'], max: 24, fields: [IMAGE, { key: 'caption', kind: 'text', label: ['Підпис', 'Подпись'], max: 120 }, LINK] },
  },
  video: {
    label: ['Відео YouTube', 'Видео YouTube'], about: ['Завантажується лише після натискання', 'Загружается только после нажатия'], group: 'media',
    fields: [
      TITLE, { ...LEAD, max: 600 } as Field,
      { key: 'url', kind: 'plain', label: ['Посилання на відео', 'Ссылка на видео'], max: 300 },
      { key: 'image', kind: 'image', label: ['Обкладинка', 'Обложка'] },
    ],
  },
  logos: {
    needs: ['Додайте логотипи в налаштуваннях блоку', 'Добавьте логотипы в настройках блока'],
    label: ['Логотипи брендів', 'Логотипы брендов'], about: ['Рядок логотипів із посиланнями', 'Строка логотипов со ссылками'], group: 'media',
    fields: [
      TITLE,
      { key: 'moving', kind: 'switch', label: ['Рухомий рядок', 'Движущаяся строка'] },
      { key: 'gray', kind: 'switch', def: true, label: ['Сірі, колір під час наведення', 'Серые, цвет при наведении'] },
    ],
    item: { label: ['Логотип', 'Логотип'], max: 24, fields: [IMAGE, { key: 'caption', kind: 'text', label: ['Назва', 'Название'], max: 80 }, LINK] },
  },

  text: {
    label: ['Текст', 'Текст'], about: ['Заголовок, абзаци та списки', 'Заголовок, абзацы и списки'], group: 'text',
    fields: [
      TITLE,
      { ...LEAD, max: 5000, lines: 10, hint: ['Порожній рядок: новий абзац. Рядок із «- »: пункт списку. **Жирний**', 'Пустая строка: новый абзац. Строка с «- »: пункт списка. **Жирный**'] } as Field,
      ...BUTTON,
    ],
  },
  features: {
    label: ['Картки з іконками', 'Карточки с иконками'], about: ['Свої переваги, скільки потрібно', 'Свои преимущества, сколько нужно'], group: 'trust',
    fields: [TITLE, columns(4)],
    item: {
      label: ['Картка', 'Карточка'], max: 12,
      fields: [{ key: 'icon', kind: 'select', label: ['Іконка', 'Иконка'], options: ICONS }, { ...TITLE, max: 80 } as Field, { ...LEAD, max: 300, lines: 2 } as Field, LINK],
    },
  },
  steps: {
    label: ['Кроки', 'Шаги'], about: ['Наприклад, як зробити замовлення', 'Например, как сделать заказ'], group: 'text',
    fields: [TITLE, columns(4)],
    item: { label: ['Крок', 'Шаг'], max: 8, fields: [{ ...TITLE, max: 80 } as Field, { ...LEAD, max: 300, lines: 2 } as Field] },
  },
  stats: {
    label: ['Цифри', 'Цифры'], about: ['Великі числа з підписами', 'Крупные числа с подписями'], group: 'trust',
    fields: [TITLE, columns(4)],
    item: {
      label: ['Число', 'Число'], max: 8,
      fields: [{ key: 'number', kind: 'plain', label: ['Число', 'Число'], max: 20 }, { key: 'caption', kind: 'text', label: ['Підпис', 'Подпись'], max: 100 }],
    },
  },
  ticker: {
    label: ['Рядок, що біжить', 'Бегущая строка'], about: ['Короткі фрази по колу', 'Короткие фразы по кругу'], group: 'text',
    fields: [
      {
        key: 'speed', kind: 'select', label: ['Швидкість', 'Скорость'],
        options: [['30', ['Звичайна', 'Обычная']], ['50', ['Повільно', 'Медленно']], ['16', ['Швидко', 'Быстро']]],
      },
      { key: 'big', kind: 'switch', label: ['Великі літери та розмір', 'Крупный текст'] },
    ],
    item: { label: ['Фраза', 'Фраза'], max: 12, fields: [{ ...TITLE, label: ['Текст', 'Текст'], max: 80 } as Field] },
  },
  countdown: {
    needs: ['Вкажіть дату, яка ще не минула', 'Укажите дату, которая ещё не прошла'],
    label: ['Таймер акції', 'Таймер акции'], about: ['Зникає, коли час вийшов', 'Исчезает, когда время вышло'], group: 'text',
    fields: [TITLE, { ...LEAD, max: 300, lines: 2 } as Field, { key: 'until', kind: 'date', label: ['До кінця дня', 'До конца дня'] }, ...BUTTON],
  },
  cta: {
    label: ['Заклик із кнопкою', 'Призыв с кнопкой'], about: ['Смуга з текстом і двома кнопками', 'Полоса с текстом и двумя кнопками'], group: 'text',
    fields: [
      TITLE, { ...LEAD, max: 400, lines: 2 } as Field, ...BUTTON,
      { key: 'button2', kind: 'text', label: ['Друга кнопка', 'Вторая кнопка'], max: 60 },
      { key: 'link2', kind: 'link', label: ['Куди веде друга', 'Куда ведёт вторая'] },
    ],
  },
  spacer: {
    label: ['Відступ або лінія', 'Отступ или линия'], about: ['Порожнє місце між блоками', 'Пустое место между блоками'], group: 'text',
    fields: [
      { key: 'size', kind: 'number', label: ['Висота', 'Высота'], min: 0, max: 160, step: 8, def: 40, unit: 'px' },
      { key: 'line', kind: 'switch', label: ['Лінія посередині', 'Линия посередине'] },
    ],
  },

  faq: {
    label: ['Питання та відповіді', 'Вопросы и ответы'], about: ['Розгортаються, видно пошуковикам', 'Раскрываются, видны поисковикам'], group: 'trust',
    fields: [TITLE],
    item: { label: ['Питання', 'Вопрос'], max: 20, fields: [{ ...TITLE, label: ['Питання', 'Вопрос'] } as Field, { ...LEAD, label: ['Відповідь', 'Ответ'], lines: 3 } as Field] },
  },
  reviews: {
    needs: ['Потрібні схвалені відгуки про товари', 'Нужны одобренные отзывы о товарах'],
    label: ['Відгуки покупців', 'Отзывы покупателей'], about: ['Справжні схвалені відгуки про товари', 'Настоящие одобренные отзывы о товарах'], group: 'trust',
    fields: [OWN_TITLE, count(6, 12), { key: 'best', kind: 'switch', def: true, label: ['Лише 4–5 зірок', 'Только 4–5 звёзд'] }, view('scroll')],
  },
  articles: {
    needs: ['Потрібна хоча б одна опублікована стаття', 'Нужна хотя бы одна опубликованная статья'],
    label: ['Статті', 'Статьи'], about: ['Останні опубліковані', 'Последние опубликованные'], group: 'text',
    fields: [OWN_TITLE, count(3, 9)],
  },
  contacts: {
    label: ['Контакти', 'Контакты'], about: ['Телефони, адреса та графік із налаштувань', 'Телефоны, адрес и график из настроек'], group: 'trust',
    fields: [OWN_TITLE, LEAD, { key: 'map', kind: 'link', label: ['Посилання на карту', 'Ссылка на карту'] }],
  },
  html: {
    label: ['Свій HTML', 'Свой HTML'], about: ['Розмітка, таблиці, посилання. Скрипти прибираються', 'Разметка, таблицы, ссылки. Скрипты убираются'], group: 'text',
    fields: [
      TITLE,
      {
        key: 'html', kind: 'text', label: ['HTML', 'HTML'], max: 20_000, lines: 12, code: true,
        hint: ['Класи оформлюйте у вкладці «Код»', 'Классы оформляйте во вкладке «Код»'],
      },
    ],
  },
  content: {
    label: ['Вміст сторінки', 'Содержимое страницы'], about: ['Сама сторінка: блоки стають над нею або під нею', 'Сама страница: блоки встают над ней или под ней'],
    group: 'shop', builtin: true, page: true, fields: [],
  },
}

export const BLOCK_GROUPS: readonly (readonly [BlockGroup, Text])[] = [
  ['shop', ['Товари', 'Товары']],
  ['media', ['Фото і відео', 'Фото и видео']],
  ['text', ['Тексти й заклики', 'Тексты и призывы']],
  ['trust', ['Довіра', 'Доверие']],
]

/** Settings every block has. */
export const LOOK_FIELDS: readonly Field[] = [
  {
    key: 'bg', kind: 'select', label: ['Фон', 'Фон'],
    options: [
      ['', ['Без фону', 'Без фона']], ['soft', ['Світлий відтінок', 'Светлый оттенок']], ['card', ['Як картка', 'Как карточка']],
      ['primary', ['Основний колір', 'Основной цвет']], ['deep', ['Темний', 'Тёмный']], ['custom', ['Свій колір', 'Свой цвет']], ['photo', ['Фото', 'Фото']],
    ],
  },
  { key: 'bgImage', kind: 'image', label: ['Фото фону', 'Фото фона'], when: (v) => v.bg === 'photo' },
  { key: 'bgShade', kind: 'number', label: ['Затемнення фото', 'Затемнение фото'], min: 40, max: 90, step: 5, def: 60, unit: '%', when: (v) => v.bg === 'photo' },
  { key: 'bgColor', kind: 'color', label: ['Колір фону', 'Цвет фона'], when: (v) => v.bg === 'custom' },
  { key: 'boxed', kind: 'switch', label: ['Фон картою, а не на всю ширину', 'Фон карточкой, а не на всю ширину'], when: (v) => Boolean(v.bg) },
  {
    key: 'pad', kind: 'select', label: ['Відступи зверху та знизу', 'Отступы сверху и снизу'],
    options: [['', ['Як у шаблоні', 'Как в шаблоне']], ['none', ['Без відступів', 'Без отступов']], ['s', ['Малі', 'Маленькие']], ['l', ['Великі', 'Большие']], ['xl', ['Дуже великі', 'Очень большие']]],
  },
  {
    key: 'width', kind: 'select', label: ['Ширина вмісту', 'Ширина содержимого'],
    options: [['', ['Як у сайту', 'Как у сайта']], ['narrow', ['Вузька', 'Узкая']], ['full', ['На весь екран', 'На весь экран']]],
  },
  {
    key: 'padMobile', kind: 'select', label: ['Відступи на телефоні', 'Отступы на телефоне'],
    options: [['', ['Як на комп’ютері', 'Как на компьютере']], ['none', ['Без відступів', 'Без отступов']], ['s', ['Малі', 'Маленькие']], ['l', ['Великі', 'Большие']]],
  },
  {
    key: 'colsMobile', kind: 'select', label: ['Колонок на телефоні', 'Колонок на телефоне'],
    options: [['', ['Як у блоку', 'Как у блока']], ['1', ['Одна', 'Одна']], ['2', ['Дві', 'Две']]],
  },
  {
    key: 'colsTablet', kind: 'select', label: ['Колонок на планшеті', 'Колонок на планшете'],
    options: [['', ['Як у блоку', 'Как у блока']], ['1', ['Одна', 'Одна']], ['2', ['Дві', 'Две']], ['3', ['Три', 'Три']], ['4', ['Чотири', 'Четыре']]],
  },
  { key: 'center', kind: 'switch', label: ['Заголовок по центру', 'Заголовок по центру'] },
  {
    key: 'titleSize', kind: 'select', label: ['Розмір заголовка', 'Размер заголовка'],
    options: [['', ['Як у шаблоні', 'Как в шаблоне']], ['s', ['Менший', 'Меньше']], ['l', ['Більший', 'Больше']], ['xl', ['Дуже великий', 'Очень большой']]],
  },
  {
    key: 'device', kind: 'select', label: ['Де показувати', 'Где показывать'],
    options: [['', ['Усюди', 'Везде']], ['desktop', ['Лише комп’ютер', 'Только компьютер']], ['mobile', ['Лише телефон', 'Только телефон']]],
  },
  { key: 'from', kind: 'date', label: ['Показувати з', 'Показывать с'] },
  { key: 'to', kind: 'date', label: ['Показувати до', 'Показывать до'] },
  {
    key: 'anchor', kind: 'plain', label: ['Якір для меню', 'Якорь для меню'], max: 40, pattern: /^[a-z][\w-]*$/i,
    hint: ['Латиницею, наприклад faq. Посилання: /#faq', 'Латиницей, например faq. Ссылка: /#faq'],
  },
]

const ID = /^[a-z0-9]{1,20}$/
export const isBlockType = (v: unknown): v is BlockType => typeof v === 'string' && Object.hasOwn(BLOCK_DEFS, v)
const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})

/** Not crypto.randomUUID: a shop opened by IP has no secure context. */
export const newId = () => Math.random().toString(36).slice(2, 10) || 'b0'

export const emptyItem = (type: BlockType): Values => cleanValues(BLOCK_DEFS[type].item?.fields ?? [], {})

export function newBlock(type: BlockType, values: Values = {}, items: Values[] = []): Block {
  return normalizeBlock({ id: newId(), type, values, items })!
}

function normalizeBlock(raw: unknown): Block | null {
  const b = record(raw)
  if (!isBlockType(b.type)) return null
  const def = BLOCK_DEFS[b.type]
  const { item } = def
  return {
    id: typeof b.id === 'string' && ID.test(b.id) ? b.id : newId(),
    type: b.type,
    hidden: b.hidden === true,
    look: cleanValues(LOOK_FIELDS, b.look),
    values: cleanValues(def.fields, b.values),
    items: item && Array.isArray(b.items) ? b.items.slice(0, item.max).map((i) => cleanValues(item.fields, i)) : [],
  }
}

/** The home page, an ordinary one, or a page where nothing may lead the buyer away from the order. */
export type PageKind = 'home' | 'page' | 'quiet'
const QUIET: readonly BlockType[] = ['content', 'text', 'features', 'steps', 'stats', 'faq', 'reviews', 'logos', 'contacts', 'spacer']

export const fitsPage = (type: BlockType, kind: PageKind) => {
  const { builtin, page } = BLOCK_DEFS[type]
  if (kind === 'quiet') return QUIET.includes(type)
  return kind === 'home' ? !page : !builtin || Boolean(page)
}

/** Unknown blocks are dropped, ids stay unique, a ready-made section appears once. */
export function normalizeBlocks(raw: unknown, kind: PageKind = 'home'): Block[] {
  const seen = new Set<string>()
  const out: Block[] = []
  for (const item of Array.isArray(raw) ? raw : []) {
    const block = normalizeBlock(item)
    if (!block || !fitsPage(block.type, kind)) continue
    if (BLOCK_DEFS[block.type].builtin) {
      if (seen.has(block.type)) continue
      seen.add(block.type)
    }
    while (seen.has(`#${block.id}`)) block.id = newId()
    seen.add(`#${block.id}`)
    out.push(block)
    if (out.length === MAX_BLOCKS) break
  }
  return out
}

/** The home page as the template builds it. Ids equal the types, so they never change. */
export function templateBlocks(style: TemplateStyle, hero?: HeroLayout): Block[] {
  return (['hero', ...homeSectionOrder(style, hero)] as BlockType[]).map((type) => normalizeBlock({ id: type, type })!)
}

export const isShown = (block: Block, now: Date) => !block.hidden && inDates(block.look.from, block.look.to, now)

/** A block nobody restyled is printed without a wrapper, exactly as the template does it. */
export const isPlain = (block: Block) =>
  LOOK_FIELDS.every((f) => JSON.stringify(block.look[f.key]) === JSON.stringify(defaultValue(f)))

export const SECTION_TYPES: readonly HomeSectionId[] = ['spotlight', ...HOME_SECTION_ORDER.classic]
export const isSection = (type: BlockType): type is HomeSectionId => (SECTION_TYPES as readonly string[]).includes(type)
