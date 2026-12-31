export type TemplateId =
  | 'classic'
  | 'warm'
  | 'dark-tech'
  | 'elegant'
  | 'marketplace'
  | 'boutique'
  | 'nordic'
  | 'berry'
  | 'ocean'
  | 'forest'
  | 'mint'
  | 'cosmetics'
  | 'fashion'
  | 'electronics'
  | 'autoparts'
  | 'food'
  | 'sneakers'
  | 'pharmacy'
  | 'sport'
  | 'toys'
  | 'autochem'
  | 'tea'
  | 'books'
  | 'plumbing'
  | 'home'
  | 'furniture'
  | 'tools'
  | 'pets'
  | 'flowers'
  | 'jewelry'
  | 'gifts'
  | 'garden'
  | 'gaming'
  | 'stationery'
  | 'hobby'
  | 'appliances'
  | 'moto'
  | 'bikes'
  | 'music'
  | 'optics'
  | 'fishing'

/**
 * Art direction of the storefront. It decides the header, first screen,
 * category tiles, product card, section order and footer; the template on top
 * of it adds the palette, fonts and niche copy.
 *  - classic: the default storefront
 *  - editorial: magazine look, serif headlines, tall photos
 *  - soft: rounded, friendly, category bubbles
 *  - tech: dark bento blocks
 *  - bold: poster headlines, ticker
 *  - market: dense marketplace with a category list next to the banner
 *  - natural: calm, arches, earthy tones
 *  - minimal: thin lines and large type
 * Styles live in app/(shop)/shop-styles.css under [data-style="..."].
 */
export type TemplateStyle =
  | 'classic'
  | 'editorial'
  | 'soft'
  | 'tech'
  | 'bold'
  | 'market'
  | 'natural'
  | 'minimal'

/** Keys of lib/shop/template-fonts.ts. */
export type TemplateFont =
  | 'bitter'
  | 'comfortaa'
  | 'cormorant'
  | 'golos'
  | 'jost'
  | 'literata'
  | 'lora'
  | 'manrope'
  | 'nunito'
  | 'onest'
  | 'oswald'
  | 'playfair'
  | 'rubik'
  | 'russo'
  | 'tenor'
  | 'unbounded'

export type TemplatePreset = {
  id: TemplateId
  name: string
  nameRu: string
  description: string
  descriptionRu: string
  /** Preview swatches (CSS colors) shown on the selection card. */
  swatches: { bg: string; card: string; primary: string; accent: string }
  radius: string
  style: TemplateStyle
  /** Omitted for classic, which keeps the default site font. */
  fonts?: { display: TemplateFont; text: TemplateFont }
  /** Premium templates get a badge in the admin selector. */
  premium?: boolean
  /** Niche templates are grouped separately in the admin selector. */
  niche?: boolean
}

export const TEMPLATES: TemplatePreset[] = [
  {
    id: 'classic',
    name: 'Класичний',
    nameRu: 'Классический',
    description: 'Світлий, бірюзовий акцент, помірні скруглення. Універсальний вигляд.',
    descriptionRu: 'Светлый, бирюзовый акцент, умеренные скругления. Универсальный вид.',
    swatches: {
      bg: 'oklch(0.985 0.002 90)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.48 0.11 190)',
      accent: 'oklch(0.94 0.02 190)',
    },
    radius: '0.5rem',
    style: 'classic',
  },
  {
    id: 'warm',
    name: 'Теплий',
    nameRu: 'Тёплый',
    description: 'Сонячна палітра й округлі форми. Привітний універсальний магазин.',
    descriptionRu: 'Солнечная палитра и округлые формы. Приветливый универсальный магазин.',
    swatches: {
      bg: 'oklch(0.985 0.014 80)',
      card: 'oklch(1 0.003 80)',
      primary: 'oklch(0.56 0.16 40)',
      accent: 'oklch(0.84 0.12 80)',
    },
    radius: '1.25rem',
    style: 'soft',
    fonts: { display: 'nunito', text: 'nunito' },
  },
  {
    id: 'dark-tech',
    name: 'Dark Tech',
    nameRu: 'Dark Tech',
    description: 'Нічна тема й блоки-бенто. Для техніки та ПЗ.',
    descriptionRu: 'Ночная тема и блоки-бенто. Для техники и софта.',
    swatches: {
      bg: 'oklch(0.17 0.02 262)',
      card: 'oklch(0.215 0.024 262)',
      primary: 'oklch(0.72 0.14 245)',
      accent: 'oklch(0.8 0.12 200)',
    },
    radius: '0.5rem',
    style: 'tech',
    fonts: { display: 'manrope', text: 'manrope' },
  },
  {
    id: 'elegant',
    name: 'Елегантний',
    nameRu: 'Элегантный',
    description: 'Журнальна верстка, антиква й золото. Для преміальних магазинів.',
    descriptionRu: 'Журнальная вёрстка, антиква и золото. Для премиальных магазинов.',
    swatches: {
      bg: 'oklch(0.975 0.006 85)',
      card: 'oklch(0.993 0.003 85)',
      primary: 'oklch(0.27 0.015 60)',
      accent: 'oklch(0.68 0.1 80)',
    },
    radius: '0rem',
    style: 'editorial',
    fonts: { display: 'playfair', text: 'manrope' },
  },
  {
    id: 'marketplace',
    name: 'Маркетплейс',
    nameRu: 'Маркетплейс',
    description: 'Кольорова шапка, список категорій і щільна сітка. Для великого асортименту.',
    descriptionRu: 'Цветная шапка, список категорий и плотная сетка. Для большого ассортимента.',
    swatches: {
      bg: 'oklch(0.968 0.005 265)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.5 0.21 266)',
      accent: 'oklch(0.82 0.17 75)',
    },
    radius: '0.75rem',
    style: 'market',
    fonts: { display: 'golos', text: 'golos' },
    premium: true,
  },
  {
    id: 'boutique',
    name: 'Бутік',
    nameRu: 'Бутик',
    description: 'Глибокий зелений, крем і тонка антиква. Для бутіків і декору.',
    descriptionRu: 'Глубокий зелёный, крем и тонкая антиква. Для бутиков и декора.',
    swatches: {
      bg: 'oklch(0.965 0.012 95)',
      card: 'oklch(0.985 0.008 95)',
      primary: 'oklch(0.36 0.06 160)',
      accent: 'oklch(0.8 0.08 80)',
    },
    radius: '0rem',
    style: 'editorial',
    fonts: { display: 'cormorant', text: 'jost' },
    premium: true,
  },
  {
    id: 'nordic',
    name: 'Мінімал',
    nameRu: 'Минимал',
    description: 'Чорне на білому, тонкі лінії та велика типографіка.',
    descriptionRu: 'Чёрное на белом, тонкие линии и крупная типографика.',
    swatches: {
      bg: 'oklch(0.99 0 0)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.16 0 0)',
      accent: 'oklch(0.16 0 0)',
    },
    radius: '0rem',
    style: 'minimal',
    fonts: { display: 'jost', text: 'jost' },
    premium: true,
  },
  {
    id: 'berry',
    name: 'Ягідний',
    nameRu: 'Ягодный',
    description: 'Соковитий ягідний колір і м’які картки. Для аксесуарів і гаджетів.',
    descriptionRu: 'Сочный ягодный цвет и мягкие карточки. Для аксессуаров и гаджетов.',
    swatches: {
      bg: 'oklch(0.982 0.008 345)',
      card: 'oklch(1 0.002 345)',
      primary: 'oklch(0.51 0.2 352)',
      accent: 'oklch(0.8 0.11 320)',
    },
    radius: '1.25rem',
    style: 'soft',
    fonts: { display: 'rubik', text: 'rubik' },
  },
  {
    id: 'ocean',
    name: 'Океан',
    nameRu: 'Океан',
    description: 'Морські тони та округлі блоки. Для магазинів з широким каталогом.',
    descriptionRu: 'Морские тона и округлые блоки. Для магазинов с широким каталогом.',
    swatches: {
      bg: 'oklch(0.972 0.009 215)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.47 0.1 228)',
      accent: 'oklch(0.78 0.14 45)',
    },
    radius: '1rem',
    style: 'market',
    fonts: { display: 'onest', text: 'onest' },
    premium: true,
  },
  {
    id: 'forest',
    name: 'Ліс',
    nameRu: 'Лес',
    description: 'Темна хвоя, мох і бурштин. Для еко-товарів і відпочинку.',
    descriptionRu: 'Тёмная хвоя, мох и янтарь. Для эко-товаров и отдыха.',
    swatches: {
      bg: 'oklch(0.2 0.022 155)',
      card: 'oklch(0.245 0.026 155)',
      primary: 'oklch(0.8 0.1 130)',
      accent: 'oklch(0.8 0.1 75)',
    },
    radius: '1rem',
    style: 'natural',
    fonts: { display: 'lora', text: 'manrope' },
    premium: true,
  },
  {
    id: 'mint',
    name: 'Мʼята',
    nameRu: 'Мята',
    description: 'М’ятна свіжість і кораловий акцент. Легкий сучасний магазин.',
    descriptionRu: 'Мятная свежесть и коралловый акцент. Лёгкий современный магазин.',
    swatches: {
      bg: 'oklch(0.985 0.01 170)',
      card: 'oklch(1 0.003 170)',
      primary: 'oklch(0.47 0.09 175)',
      accent: 'oklch(0.8 0.12 40)',
    },
    radius: '1.5rem',
    style: 'soft',
    fonts: { display: 'comfortaa', text: 'nunito' },
  },

  /* ============================================================
     Niche storefront themes — ready-made designs per shop niche.
     ============================================================ */

  {
    id: 'cosmetics',
    name: 'Косметика',
    nameRu: 'Косметика',
    description: 'Пудрові тони, м’які форми й тонка антиква. Для косметики та догляду.',
    descriptionRu: 'Пудровые тона, мягкие формы и тонкая антиква. Для косметики и ухода.',
    swatches: {
      bg: 'oklch(0.98 0.01 25)',
      card: 'oklch(0.997 0.003 25)',
      primary: 'oklch(0.5 0.1 12)',
      accent: 'oklch(0.83 0.07 35)',
    },
    radius: '1.25rem',
    style: 'editorial',
    fonts: { display: 'cormorant', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'fashion',
    name: 'Одяг',
    nameRu: 'Одежда',
    description: 'Модний журнал: високі фото, багато повітря, чорний і теракота.',
    descriptionRu: 'Модный журнал: высокие фото, много воздуха, чёрный и терракота.',
    swatches: {
      bg: 'oklch(0.985 0.003 70)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.19 0.008 50)',
      accent: 'oklch(0.56 0.15 38)',
    },
    radius: '0rem',
    style: 'editorial',
    fonts: { display: 'tenor', text: 'jost' },
    niche: true,
    premium: true,
  },
  {
    id: 'electronics',
    name: 'Електроніка',
    nameRu: 'Электроника',
    description: 'Неонова бірюза на темному, сучасні широкі заголовки. Для електроніки.',
    descriptionRu: 'Неоновая бирюза на тёмном, современные широкие заголовки. Для электроники.',
    swatches: {
      bg: 'oklch(0.165 0.018 240)',
      card: 'oklch(0.21 0.022 240)',
      primary: 'oklch(0.8 0.13 205)',
      accent: 'oklch(0.72 0.17 300)',
    },
    radius: '0.875rem',
    style: 'tech',
    fonts: { display: 'unbounded', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'autoparts',
    name: 'Автозапчастини та шини',
    nameRu: 'Автозапчасти и шины',
    description: 'Графітова шапка й червоний акцент, щільна сітка. Для автозапчастин.',
    descriptionRu: 'Графитовая шапка и красный акцент, плотная сетка. Для автозапчастей.',
    swatches: {
      bg: 'oklch(0.955 0.003 250)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.53 0.19 30)',
      accent: 'oklch(0.86 0.16 88)',
    },
    radius: '0.25rem',
    style: 'market',
    fonts: { display: 'russo', text: 'golos' },
    niche: true,
    premium: true,
  },
  {
    id: 'food',
    name: 'Їжа',
    nameRu: 'Еда',
    description: 'Свіжа зелень і жовтий, великі зручні кнопки. Для продуктів.',
    descriptionRu: 'Свежая зелень и жёлтый, большие удобные кнопки. Для продуктов.',
    swatches: {
      bg: 'oklch(0.98 0.012 110)',
      card: 'oklch(1 0.001 110)',
      primary: 'oklch(0.46 0.12 148)',
      accent: 'oklch(0.84 0.15 80)',
    },
    radius: '1.25rem',
    style: 'market',
    fonts: { display: 'onest', text: 'onest' },
    niche: true,
    premium: true,
  },
  {
    id: 'sneakers',
    name: 'Кросівки',
    nameRu: 'Кроссовки',
    description: 'Гігантські заголовки, чорний і лайм. Для кросівок і стрітвіру.',
    descriptionRu: 'Гигантские заголовки, чёрный и лайм. Для кроссовок и стритвира.',
    swatches: {
      bg: 'oklch(0.965 0.003 100)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.17 0.005 100)',
      accent: 'oklch(0.9 0.2 122)',
    },
    radius: '0rem',
    style: 'bold',
    fonts: { display: 'oswald', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'pharmacy',
    name: 'Аптека',
    nameRu: 'Аптека',
    description: 'Світла бірюза, повітря та чіткі тексти. Для аптек і товарів здоров’я.',
    descriptionRu: 'Светлая бирюза, воздух и чёткие тексты. Для аптек и товаров здоровья.',
    swatches: {
      bg: 'oklch(0.985 0.005 180)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.46 0.085 178)',
      accent: 'oklch(0.8 0.12 30)',
    },
    radius: '1rem',
    style: 'market',
    fonts: { display: 'onest', text: 'onest' },
    niche: true,
    premium: true,
  },
  {
    id: 'sport',
    name: 'Спортивні товари',
    nameRu: 'Спортивные товары',
    description: 'Енергійний червоний на темному, плакатна подача. Для спорттоварів.',
    descriptionRu: 'Энергичный красный на тёмном, плакатная подача. Для спорттоваров.',
    swatches: {
      bg: 'oklch(0.16 0.008 20)',
      card: 'oklch(0.21 0.01 20)',
      primary: 'oklch(0.68 0.2 32)',
      accent: 'oklch(0.9 0.17 100)',
    },
    radius: '0.25rem',
    style: 'bold',
    fonts: { display: 'oswald', text: 'rubik' },
    niche: true,
    premium: true,
  },
  {
    id: 'toys',
    name: 'Дитячі іграшки',
    nameRu: 'Детские игрушки',
    description: 'Яскраві кольори, бульбашки категорій і великі кнопки. Для дитячих магазинів.',
    descriptionRu: 'Яркие цвета, пузыри категорий и большие кнопки. Для детских магазинов.',
    swatches: {
      bg: 'oklch(0.985 0.012 230)',
      card: 'oklch(1 0.002 230)',
      primary: 'oklch(0.53 0.2 264)',
      accent: 'oklch(0.87 0.16 92)',
    },
    radius: '1.75rem',
    style: 'soft',
    fonts: { display: 'comfortaa', text: 'nunito' },
    niche: true,
    premium: true,
  },
  {
    id: 'autochem',
    name: 'Автохімія',
    nameRu: 'Автохимия',
    description: 'Темний глянець і кислотний лайм. Для автохімії та детейлінгу.',
    descriptionRu: 'Тёмный глянец и кислотный лайм. Для автохимии и детейлинга.',
    swatches: {
      bg: 'oklch(0.185 0.025 245)',
      card: 'oklch(0.23 0.03 245)',
      primary: 'oklch(0.84 0.19 132)',
      accent: 'oklch(0.8 0.13 215)',
    },
    radius: '0.5rem',
    style: 'bold',
    fonts: { display: 'russo', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'tea',
    name: 'Чай',
    nameRu: 'Чай',
    description: 'Чайний лист, мед і папір. Для чаю, кави та посуду.',
    descriptionRu: 'Чайный лист, мёд и бумага. Для чая, кофе и посуды.',
    swatches: {
      bg: 'oklch(0.965 0.016 95)',
      card: 'oklch(0.99 0.007 95)',
      primary: 'oklch(0.43 0.07 135)',
      accent: 'oklch(0.74 0.1 65)',
    },
    radius: '0.75rem',
    style: 'natural',
    fonts: { display: 'lora', text: 'nunito' },
    niche: true,
    premium: true,
  },
  {
    id: 'books',
    name: 'Книжки',
    nameRu: 'Книги',
    description: 'Папір, книжкова антиква й бордо. Для книгарень.',
    descriptionRu: 'Бумага, книжная антиква и бордо. Для книжных.',
    swatches: {
      bg: 'oklch(0.968 0.014 85)',
      card: 'oklch(0.99 0.007 85)',
      primary: 'oklch(0.4 0.11 25)',
      accent: 'oklch(0.4 0.11 25)',
    },
    radius: '0.125rem',
    style: 'minimal',
    fonts: { display: 'literata', text: 'literata' },
    niche: true,
    premium: true,
  },
  {
    id: 'plumbing',
    name: 'Сантехніка',
    nameRu: 'Сантехника',
    description: 'Чистий водяний синій, технічна сітка. Для сантехніки.',
    descriptionRu: 'Чистый водный синий, техническая сетка. Для сантехники.',
    swatches: {
      bg: 'oklch(0.972 0.006 235)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.48 0.13 248)',
      accent: 'oklch(0.83 0.09 205)',
    },
    radius: '0.5rem',
    style: 'market',
    fonts: { display: 'golos', text: 'golos' },
    niche: true,
    premium: true,
  },
  {
    id: 'home',
    name: 'Все для дому',
    nameRu: 'Всё для дома',
    description: 'Глина, шавлія та лляний білий. Для товарів дому й декору.',
    descriptionRu: 'Глина, шалфей и льняной белый. Для товаров дома и декора.',
    swatches: {
      bg: 'oklch(0.973 0.01 70)',
      card: 'oklch(0.997 0.003 70)',
      primary: 'oklch(0.5 0.1 40)',
      accent: 'oklch(0.8 0.07 130)',
    },
    radius: '1.25rem',
    style: 'natural',
    fonts: { display: 'lora', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'furniture',
    name: 'Меблі',
    nameRu: 'Мебель',
    description: 'Горіх, пісок і великі фото. Для меблевих студій.',
    descriptionRu: 'Орех, песок и крупные фото. Для мебельных студий.',
    swatches: {
      bg: 'oklch(0.955 0.012 75)',
      card: 'oklch(0.985 0.006 75)',
      primary: 'oklch(0.35 0.045 50)',
      accent: 'oklch(0.7 0.1 55)',
    },
    radius: '0.125rem',
    style: 'natural',
    fonts: { display: 'playfair', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'tools',
    name: 'Інструменти',
    nameRu: 'Инструменты',
    description: 'Чорний і жовтий, чіткі блоки. Для інструментів і будматеріалів.',
    descriptionRu: 'Чёрный и жёлтый, чёткие блоки. Для инструментов и стройматериалов.',
    swatches: {
      bg: 'oklch(0.96 0.004 95)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.2 0.006 90)',
      accent: 'oklch(0.86 0.17 92)',
    },
    radius: '0.25rem',
    style: 'market',
    fonts: { display: 'rubik', text: 'rubik' },
    niche: true,
    premium: true,
  },
  {
    id: 'pets',
    name: 'Зоотовари',
    nameRu: 'Зоотовары',
    description: 'Бірюза й медовий акцент, дружні форми. Для зоомагазинів.',
    descriptionRu: 'Бирюза и медовый акцент, дружелюбные формы. Для зоомагазинов.',
    swatches: {
      bg: 'oklch(0.985 0.012 75)',
      card: 'oklch(1 0.003 75)',
      primary: 'oklch(0.48 0.1 195)',
      accent: 'oklch(0.8 0.14 65)',
    },
    radius: '1.5rem',
    style: 'soft',
    fonts: { display: 'nunito', text: 'nunito' },
    niche: true,
    premium: true,
  },
  {
    id: 'flowers',
    name: 'Квіти',
    nameRu: 'Цветы',
    description: 'Рожевий і зелень листя, округлі фото. Для квіткових студій.',
    descriptionRu: 'Розовый и зелень листвы, округлые фото. Для цветочных студий.',
    swatches: {
      bg: 'oklch(0.982 0.008 340)',
      card: 'oklch(1 0.002 340)',
      primary: 'oklch(0.5 0.15 358)',
      accent: 'oklch(0.83 0.08 350)',
    },
    radius: '1.5rem',
    style: 'editorial',
    fonts: { display: 'playfair', text: 'nunito' },
    niche: true,
    premium: true,
  },
  {
    id: 'jewelry',
    name: 'Ювелірні вироби',
    nameRu: 'Ювелирные изделия',
    description: 'Темна вітрина із золотом, як у ювелірному салоні.',
    descriptionRu: 'Тёмная витрина с золотом, как в ювелирном салоне.',
    swatches: {
      bg: 'oklch(0.17 0.012 60)',
      card: 'oklch(0.21 0.014 60)',
      primary: 'oklch(0.8 0.095 85)',
      accent: 'oklch(0.8 0.095 85)',
    },
    radius: '0rem',
    style: 'editorial',
    fonts: { display: 'cormorant', text: 'jost' },
    niche: true,
    premium: true,
  },
  {
    id: 'gifts',
    name: 'Подарунки',
    nameRu: 'Подарки',
    description: 'Святковий червоний і золото, картки-пакунки. Для подарунків.',
    descriptionRu: 'Праздничный красный и золото, карточки-подарки. Для подарков.',
    swatches: {
      bg: 'oklch(0.985 0.01 20)',
      card: 'oklch(1 0.002 20)',
      primary: 'oklch(0.53 0.2 22)',
      accent: 'oklch(0.85 0.12 85)',
    },
    radius: '1.25rem',
    style: 'soft',
    fonts: { display: 'rubik', text: 'nunito' },
    niche: true,
    premium: true,
  },
  {
    id: 'garden',
    name: 'Сад і город',
    nameRu: 'Сад и огород',
    description: 'Соковита зелень і сонце, арки з фото. Для садових центрів.',
    descriptionRu: 'Сочная зелень и солнце, арки с фото. Для садовых центров.',
    swatches: {
      bg: 'oklch(0.972 0.014 120)',
      card: 'oklch(1 0.003 120)',
      primary: 'oklch(0.45 0.1 142)',
      accent: 'oklch(0.81 0.13 80)',
    },
    radius: '1rem',
    style: 'natural',
    fonts: { display: 'bitter', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'gaming',
    name: 'Геймінг',
    nameRu: 'Гейминг',
    description: 'Фіолетовий неон і кислотно-зелений акцент. Для геймерських магазинів.',
    descriptionRu: 'Фиолетовый неон и кислотно-зелёный акцент. Для геймерских магазинов.',
    swatches: {
      bg: 'oklch(0.15 0.025 292)',
      card: 'oklch(0.2 0.032 292)',
      primary: 'oklch(0.7 0.19 305)',
      accent: 'oklch(0.86 0.19 150)',
    },
    radius: '0.25rem',
    style: 'tech',
    fonts: { display: 'unbounded', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'stationery',
    name: 'Канцелярія',
    nameRu: 'Канцелярия',
    description: 'Синє чорнило, жовтий маркер і зошитова сітка. Для канцтоварів.',
    descriptionRu: 'Синие чернила, жёлтый маркер и тетрадная сетка. Для канцтоваров.',
    swatches: {
      bg: 'oklch(0.988 0.003 95)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.46 0.19 268)',
      accent: 'oklch(0.88 0.15 95)',
    },
    radius: '0.5rem',
    style: 'minimal',
    fonts: { display: 'golos', text: 'golos' },
    niche: true,
    premium: true,
  },
  {
    id: 'hobby',
    name: 'Хобі та творчість',
    nameRu: 'Хобби и творчество',
    description: 'Фіолетовий, виразні заголовки, живі акценти. Для хобі й творчості.',
    descriptionRu: 'Фиолетовый, выразительные заголовки, живые акценты. Для хобби и творчества.',
    swatches: {
      bg: 'oklch(0.985 0.009 300)',
      card: 'oklch(1 0.002 300)',
      primary: 'oklch(0.5 0.18 295)',
      accent: 'oklch(0.83 0.13 60)',
    },
    radius: '1rem',
    style: 'soft',
    fonts: { display: 'unbounded', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'appliances',
    name: 'Побутова техніка',
    nameRu: 'Бытовая техника',
    description: 'Чистий синій і біле тло, спокійна сітка. Для побутової техніки.',
    descriptionRu: 'Чистый синий и белый фон, спокойная сетка. Для бытовой техники.',
    swatches: {
      bg: 'oklch(0.972 0.003 240)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.44 0.13 255)',
      accent: 'oklch(0.8 0.1 210)',
    },
    radius: '0.75rem',
    style: 'market',
    fonts: { display: 'manrope', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'moto',
    name: 'Мототехніка',
    nameRu: 'Мототехника',
    description: 'Асфальт і помаранчевий, жорсткі форми. Для мототоварів.',
    descriptionRu: 'Асфальт и оранжевый, жёсткие формы. Для мототоваров.',
    swatches: {
      bg: 'oklch(0.18 0.006 250)',
      card: 'oklch(0.225 0.008 250)',
      primary: 'oklch(0.72 0.18 50)',
      accent: 'oklch(0.72 0.18 50)',
    },
    radius: '0.125rem',
    style: 'bold',
    fonts: { display: 'russo', text: 'rubik' },
    niche: true,
    premium: true,
  },
  {
    id: 'bikes',
    name: 'Велосипеди',
    nameRu: 'Велосипеды',
    description: 'Свіжа зелень і лайм, динамічна подача. Для веломагазинів.',
    descriptionRu: 'Свежая зелень и лайм, динамичная подача. Для веломагазинов.',
    swatches: {
      bg: 'oklch(0.972 0.008 125)',
      card: 'oklch(1 0.001 125)',
      primary: 'oklch(0.4 0.09 152)',
      accent: 'oklch(0.88 0.18 120)',
    },
    radius: '0.75rem',
    style: 'bold',
    fonts: { display: 'rubik', text: 'rubik' },
    niche: true,
    premium: true,
  },
  {
    id: 'music',
    name: 'Музичні інструменти',
    nameRu: 'Музыкальные инструменты',
    description: 'Тепле світло сцени на чорному, афішні заголовки. Для музичних магазинів.',
    descriptionRu: 'Тёплый свет сцены на чёрном, афишные заголовки. Для музыкальных магазинов.',
    swatches: {
      bg: 'oklch(0.16 0.01 50)',
      card: 'oklch(0.205 0.013 50)',
      primary: 'oklch(0.76 0.15 65)',
      accent: 'oklch(0.66 0.19 30)',
    },
    radius: '0.125rem',
    style: 'tech',
    fonts: { display: 'oswald', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'optics',
    name: 'Оптика',
    nameRu: 'Оптика',
    description: 'Точні лінії, світло та холодний синій. Для оптики й годинників.',
    descriptionRu: 'Точные линии, свет и холодный синий. Для оптики и часов.',
    swatches: {
      bg: 'oklch(0.985 0.002 240)',
      card: 'oklch(1 0 0)',
      primary: 'oklch(0.24 0.018 245)',
      accent: 'oklch(0.5 0.14 240)',
    },
    radius: '0.25rem',
    style: 'minimal',
    fonts: { display: 'manrope', text: 'manrope' },
    niche: true,
    premium: true,
  },
  {
    id: 'fishing',
    name: 'Рибалка і туризм',
    nameRu: 'Рыбалка и туризм',
    description: 'Вода, очерет і мідь. Для риболовлі та туризму.',
    descriptionRu: 'Вода, камыш и медь. Для рыбалки и туризма.',
    swatches: {
      bg: 'oklch(0.955 0.014 125)',
      card: 'oklch(0.985 0.007 125)',
      primary: 'oklch(0.4 0.065 185)',
      accent: 'oklch(0.76 0.13 60)',
    },
    radius: '0.5rem',
    style: 'natural',
    fonts: { display: 'bitter', text: 'manrope' },
    niche: true,
    premium: true,
  },
]

export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id)

export function isTemplateId(v: string): v is TemplateId {
  return (TEMPLATE_IDS as string[]).includes(v)
}

/** Resolve a template preset by id, falling back to "classic". */
export function getTemplate(id: string): TemplatePreset {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
}

/** Dark palettes switch Tailwind's `dark:` colours on (see globals.css). */
export function isDarkTemplate(template: TemplatePreset): boolean {
  const lightness = /^oklch\(([\d.]+)/.exec(template.swatches.bg)?.[1]
  return lightness !== undefined && Number(lightness) < 0.5
}
