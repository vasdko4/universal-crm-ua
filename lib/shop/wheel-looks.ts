import type { Locale } from '@/lib/i18n/config'
import type { TemplateId, TemplateStyle } from '@/lib/shop/templates'

/**
 * How the discount wheel looks in each storefront template. Colours and fonts
 * come from the template palette; the art direction sets the window, pointer
 * and hub (`[data-style]` in shop-styles.css and POINTERS / HUBS below); the
 * template itself picks the rim, the colouring, the emblem and the headline.
 * Templates of one art direction never share both rim and colouring (tested).
 */

export type WheelRim = 'line' | 'solid' | 'bulbs' | 'beads' | 'ticks' | 'dash' | 'petals' | 'gear'
/** Order of palette colours around the wheel. */
export type WheelPaint = 'duo' | 'pop' | 'trio' | 'deep' | 'night' | 'paper'
export type WheelPointer = 'drop' | 'needle' | 'chevron' | 'flag' | 'leaf' | 'wedge' | 'bar'
export type WheelHub = 'circle' | 'ring' | 'hexagon' | 'square'

/** Emblems and their names in the admin, [uk, ru]. */
export const WHEEL_ICON_NAMES = {
  gift: ['Подарунок', 'Подарок'],
  coffee: ['Кава', 'Кофе'],
  cpu: ['Процесор', 'Процессор'],
  crown: ['Корона', 'Корона'],
  store: ['Магазин', 'Магазин'],
  bag: ['Сумка', 'Сумка'],
  snowflake: ['Сніжинка', 'Снежинка'],
  cherry: ['Вишня', 'Вишня'],
  waves: ['Хвилі', 'Волны'],
  tree: ['Ялинка', 'Ёлка'],
  leaf: ['Листок', 'Листок'],
  sparkles: ['Блиск', 'Блеск'],
  shirt: ['Футболка', 'Футболка'],
  phone: ['Телефон', 'Телефон'],
  cog: ['Шестерня', 'Шестерня'],
  pizza: ['Піца', 'Пицца'],
  footprints: ['Сліди', 'Следы'],
  pill: ['Пігулка', 'Таблетка'],
  dumbbell: ['Гантель', 'Гантель'],
  toy: ['Іграшка', 'Игрушка'],
  spray: ['Спрей', 'Спрей'],
  tea: ['Чай', 'Чай'],
  book: ['Книга', 'Книга'],
  drop: ['Краплі', 'Капли'],
  lamp: ['Лампа', 'Лампа'],
  armchair: ['Крісло', 'Кресло'],
  hammer: ['Молоток', 'Молоток'],
  paw: ['Лапка', 'Лапка'],
  flower: ['Квітка', 'Цветок'],
  gem: ['Камінь', 'Камень'],
  heart: ['Серце', 'Сердце'],
  sprout: ['Паросток', 'Росток'],
  gamepad: ['Геймпад', 'Геймпад'],
  pencil: ['Олівець', 'Карандаш'],
  palette: ['Палітра', 'Палитра'],
  washer: ['Пральна машина', 'Стиральная машина'],
  gauge: ['Спідометр', 'Спидометр'],
  bike: ['Велосипед', 'Велосипед'],
  headphones: ['Навушники', 'Наушники'],
  glasses: ['Окуляри', 'Очки'],
  fish: ['Риба', 'Рыба'],
} as const satisfies Record<string, readonly [string, string]>
export type WheelIcon = keyof typeof WHEEL_ICON_NAMES

export type WheelLook = {
  rim: WheelRim
  paint: WheelPaint
  icon: WheelIcon
  title: Record<Locale, string>
  /** Chosen in the constructor; otherwise the art direction decides. */
  hub?: WheelHub
  pointer?: WheelPointer
  colors?: Tone[]
}

const look = (rim: WheelRim, paint: WheelPaint, icon: WheelIcon, uk: string, ru: string): WheelLook => ({
  rim,
  paint,
  icon,
  // A dash never starts a line.
  title: { uk: uk.replaceAll(' —', '\u00a0—'), ru: ru.replaceAll(' —', '\u00a0—') },
})

export const WHEEL_LOOKS: Record<TemplateId, WheelLook> = {
  classic: look('solid', 'duo', 'gift', 'Крутніть колесо — отримайте знижку', 'Крутите колесо — получите скидку'),
  // soft
  warm: look('beads', 'trio', 'coffee', 'Крутніть і зігрійтеся знижкою', 'Крутите и согрейтесь скидкой'),
  berry: look('petals', 'duo', 'cherry', 'Крутніть — знижка вже достигла', 'Крутите — скидка уже созрела'),
  mint: look('solid', 'pop', 'leaf', 'Крутніть і підхопіть свіжу знижку', 'Крутите и поймайте свежую скидку'),
  toys: look('bulbs', 'trio', 'toy', 'Крутніть чарівне колесо', 'Крутите волшебное колесо'),
  pets: look('dash', 'pop', 'paw', 'Крутніть — смаколик для вашого улюбленця', 'Крутите — угощение для вашего питомца'),
  gifts: look('bulbs', 'pop', 'gift', 'Крутніть і розгорніть свій подарунок', 'Крутите и откройте свой подарок'),
  hobby: look('beads', 'duo', 'palette', 'Крутніть — знижка на нову ідею', 'Крутите — скидка на новую идею'),
  // editorial
  elegant: look('line', 'deep', 'crown', 'Ваш привілей чекає', 'Ваша привилегия ждёт'),
  boutique: look('line', 'paper', 'bag', 'Комплімент від бутіка', 'Комплимент от бутика'),
  cosmetics: look('beads', 'paper', 'sparkles', 'Крутніть і засяйте', 'Крутите и сияйте'),
  fashion: look('ticks', 'duo', 'shirt', 'Знижка вам до лиця', 'Скидка вам к лицу'),
  flowers: look('petals', 'trio', 'flower', 'Крутніть — знижка розквітне', 'Крутите — скидка расцветёт'),
  jewelry: look('beads', 'duo', 'gem', 'Рідкісна знахідка — ваша знижка', 'Редкая находка — ваша скидка'),
  // tech
  'dark-tech': look('ticks', 'night', 'cpu', 'Запустіть генератор знижок', 'Запустите генератор скидок'),
  electronics: look('solid', 'pop', 'phone', 'Увімкніть свою знижку', 'Включите свою скидку'),
  gaming: look('bulbs', 'pop', 'gamepad', 'Крутніть — випаде лут', 'Крутите — выпадет лут'),
  music: look('line', 'night', 'headphones', 'Поставте платівку на знижку', 'Поставьте пластинку на скидку'),
  // market
  marketplace: look('bulbs', 'pop', 'store', 'Крутніть колесо вигоди', 'Крутите колесо выгоды'),
  ocean: look('dash', 'duo', 'waves', 'Крутніть — упіймайте хвилю знижок', 'Крутите — поймайте волну скидок'),
  autoparts: look('gear', 'deep', 'cog', 'Крутніть — знижка підійде точно', 'Крутите — скидка подойдёт точно'),
  food: look('petals', 'trio', 'pizza', 'Крутніть — знижка гаряча', 'Крутите — скидка горячая'),
  pharmacy: look('line', 'duo', 'pill', 'Крутніть — вигода без рецепта', 'Крутите — выгода без рецепта'),
  plumbing: look('solid', 'duo', 'drop', 'Відкрутіть кран зі знижками', 'Откройте кран со скидками'),
  tools: look('ticks', 'pop', 'hammer', 'Крутніть — знижка під рукою', 'Крутите — скидка под рукой'),
  appliances: look('beads', 'deep', 'washer', 'Увімкніть режим «Знижка»', 'Включите режим «Скидка»'),
  // natural
  forest: look('dash', 'duo', 'tree', 'Знайдіть знижку в лісі', 'Найдите скидку в лесу'),
  tea: look('line', 'trio', 'tea', 'Заваріть собі знижку', 'Заварите себе скидку'),
  home: look('beads', 'trio', 'lamp', 'Крутніть — знижка для затишку', 'Крутите — скидка для уюта'),
  furniture: look('line', 'paper', 'armchair', 'Знижка, що пасує вашому дому', 'Скидка, которая подходит вашему дому'),
  garden: look('petals', 'duo', 'sprout', 'Виростіть свою знижку', 'Вырастите свою скидку'),
  fishing: look('dash', 'pop', 'fish', 'Крутніть котушку — знижка клює', 'Крутите катушку — скидка клюёт'),
  // bold
  sneakers: look('solid', 'pop', 'footprints', 'Крути. Взувай. Економ.', 'Крути. Обувай. Экономь.'),
  sport: look('ticks', 'duo', 'dumbbell', 'Один підхід — і знижка твоя', 'Один подход — и скидка твоя'),
  autochem: look('bulbs', 'duo', 'spray', 'Знижка до блиску', 'Скидка до блеска'),
  moto: look('gear', 'night', 'gauge', 'Крути на максимум', 'Крути на максимум'),
  bikes: look('dash', 'trio', 'bike', 'Крути педалі — лови знижку', 'Крути педали — лови скидку'),
  // minimal
  nordic: look('line', 'paper', 'snowflake', 'Просто знижка', 'Просто скидка'),
  books: look('dash', 'paper', 'book', 'Розділ перший: ваша знижка', 'Глава первая: ваша скидка'),
  stationery: look('ticks', 'trio', 'pencil', 'Впишіть знижку в план', 'Впишите скидку в план'),
  optics: look('beads', 'duo', 'glasses', 'Роздивіться свою знижку', 'Рассмотрите свою скидку'),
}

export const WHEEL_POINTERS: Record<TemplateStyle, WheelPointer> = {
  classic: 'drop',
  editorial: 'needle',
  soft: 'drop',
  tech: 'chevron',
  market: 'flag',
  natural: 'leaf',
  bold: 'wedge',
  minimal: 'bar',
}

export const WHEEL_HUBS: Record<TemplateStyle, WheelHub> = {
  classic: 'circle',
  editorial: 'ring',
  soft: 'circle',
  tech: 'hexagon',
  market: 'circle',
  natural: 'ring',
  bold: 'square',
  minimal: 'ring',
}

type Tone = { fill: string; text: string }

const PRIMARY: Tone = { fill: 'var(--primary)', text: 'var(--primary-foreground)' }
const POP: Tone = { fill: 'var(--pop, var(--accent))', text: 'var(--pop-foreground, var(--accent-foreground))' }
const DEEP: Tone = { fill: 'var(--deep, var(--foreground))', text: 'var(--deep-foreground, var(--background))' }
const SOFT: Tone = { fill: 'var(--secondary)', text: 'var(--secondary-foreground)' }
const CARD: Tone = { fill: 'var(--card)', text: 'var(--card-foreground)' }

const PAINTS: Record<WheelPaint, { cycle: Tone[]; spare: Tone }> = {
  duo: { cycle: [PRIMARY, CARD], spare: SOFT },
  pop: { cycle: [PRIMARY, POP], spare: CARD },
  trio: { cycle: [PRIMARY, SOFT, POP], spare: CARD },
  deep: { cycle: [DEEP, SOFT], spare: POP },
  night: { cycle: [DEEP, PRIMARY], spare: SOFT },
  paper: { cycle: [CARD, SOFT], spare: PRIMARY },
}

/** Colour of a segment; the last one never repeats the colour of the first. */
export function segmentTone(paint: WheelPaint, index: number, count: number, colors?: Tone[]): Tone {
  // One own colour takes turns with the card, like the template does.
  const own = colors && { cycle: colors.length > 1 ? colors : [...colors, CARD], spare: colors.length > 1 ? CARD : SOFT }
  const { cycle, spare } = own ?? PAINTS[paint]
  const closesOnItself = index === count - 1 && index % cycle.length === 0
  return closesOnItself ? spare : cycle[index % cycle.length]
}
