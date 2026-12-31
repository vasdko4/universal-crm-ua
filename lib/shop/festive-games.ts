import type { ArtName } from '@/lib/shop/festive-art'
import { cleanMonthDay, inPeriod, kyivToday, periodOf, type Occasion } from '@/lib/shop/festive-calendar'
import type { Level } from '@/lib/shop/arcade/core'
import type { Locale } from '@/lib/i18n/config'
import { normalizeWheel, segmentLabel, type PublicWheel, type WheelConfig, type WheelPromo, type WheelSegment } from '@/lib/shop/wheel'

/** Holiday mini-games: a won round draws a prize the same way as the discount wheel. */

export const GAME_IDS = [
  'sleigh', 'baubles', 'fireworks', 'sled', 'cupid', 'bee', 'egg', 'icecream', 'sunflower', 'breakout', 'pumpkins',
] as const
export type GameId = (typeof GAME_IDS)[number]

export type GameLevel = Level
export const GAME_LEVELS = ['easy', 'normal', 'hard'] as const

/** Prizes, texts and showing work like the wheel's. Empty from/to = the holiday's own dates. */
export type GameConfig = WheelConfig & { from: string; to: string; level: GameLevel }

/** What can be won for one, two and three stars. */
export type PrizeLadder = { stars: number; labels: string[] }[]

export type PublicGame = Omit<PublicWheel, 'segments'> & { id: GameId; level: GameLevel; ladder: PrizeLadder }

type GameInfo = {
  occasion: Occasion
  icon: ArtName
  name: Record<Locale, string>
  title: Record<Locale, string>
  text: Record<Locale, string>
}

export const GAMES: Record<GameId, GameInfo> = {
  sleigh: {
    occasion: 'nicholas',
    icon: 'reindeer',
    name: { uk: 'Нічний політ', ru: 'Ночной полёт' },
    title: { uk: 'Політ над дахами', ru: 'Полёт над крышами' },
    text: { uk: 'Натискайте, щоб злітати. Збирайте подарунки й не зачепіть димарі та бурульки.', ru: 'Нажимайте, чтобы взлетать. Собирайте подарки и не заденьте трубы и сосульки.' },
  },
  baubles: {
    occasion: 'christmas',
    icon: 'ball',
    name: { uk: 'Три в ряд', ru: 'Три в ряд' },
    title: { uk: 'Ялинкові прикраси: три в ряд', ru: 'Ёлочные игрушки: три в ряд' },
    text: { uk: 'Міняйте місцями сусідні іграшки. Ланцюжки множать бали, чотири в ряд додають час.', ru: 'Меняйте местами соседние игрушки. Цепочки умножают очки, четыре в ряд добавляют время.' },
  },
  fireworks: {
    occasion: 'newyear',
    icon: 'firework',
    name: { uk: 'Салют', ru: 'Салют' },
    title: { uk: 'Запустіть новорічний салют', ru: 'Запустите новогодний салют' },
    text: { uk: 'Проводьте по ракетах, щоб вони спалахнули. Кілька поспіль — комбо. Чорні бомби не чіпайте.', ru: 'Проводите по ракетам, чтобы они вспыхнули. Несколько подряд — комбо. Чёрные бомбы не трогайте.' },
  },
  sled: {
    occasion: 'winter',
    icon: 'sled',
    name: { uk: 'Гонка на санях', ru: 'Гонка на санях' },
    title: { uk: 'Гонка з гори на санях', ru: 'Гонка с горы на санях' },
    text: { uk: 'Кермуйте пальцем, мишкою або стрілками. Оминайте ялинки й каміння, зірка дає прискорення і захист.', ru: 'Рулите пальцем, мышкой или стрелками. Объезжайте ёлки и камни, звезда даёт ускорение и защиту.' },
  },
  cupid: {
    occasion: 'valentine',
    icon: 'heart',
    name: { uk: 'Стріли Купідона', ru: 'Стрелы Купидона' },
    title: { uk: 'Влучте в самі серця', ru: 'Попадите в самые сердца' },
    text: { uk: 'Цільтеся й тримайте, щоб стріляти. Кілька сердець однією стрілою — більше балів. Хмари не чіпайте.', ru: 'Цельтесь и держите, чтобы стрелять. Несколько сердец одной стрелой — больше очков. Тучи не трогайте.' },
  },
  bee: {
    occasion: 'women',
    icon: 'tulip',
    name: { uk: 'Бджілка', ru: 'Пчёлка' },
    title: { uk: 'Зберіть букет для весни', ru: 'Соберите букет для весны' },
    text: { uk: 'Ведіть бджілку до квітів: швидко зірвана дає два бали. Бережіться ос і власного букета.', ru: 'Ведите пчёлку к цветам: быстро сорванный даёт два очка. Берегитесь ос и собственного букета.' },
  },
  egg: {
    occasion: 'easter',
    icon: 'egg',
    name: { uk: 'Писанка', ru: 'Писанка' },
    title: { uk: 'Зітріть фарбу з писанки', ru: 'Сотрите краску с писанки' },
    text: { uk: 'Під фарбою схований приз. Стирайте пальцем або мишкою.', ru: 'Под краской спрятан приз. Стирайте пальцем или мышкой.' },
  },
  icecream: {
    occasion: 'summer',
    icon: 'icecream',
    name: { uk: 'Вежа з морозива', ru: 'Башня из мороженого' },
    title: { uk: 'Складіть вежу з морозива', ru: 'Сложите башню из мороженого' },
    text: { uk: 'Кулька їздить угорі. Відпустіть її точно над ріжком.', ru: 'Шарик ездит вверху. Отпустите его точно над рожком.' },
  },
  sunflower: {
    occasion: 'independence',
    icon: 'sunflower',
    name: { uk: 'Соняшник-пазл', ru: 'Подсолнух-пазл' },
    title: { uk: 'Складіть соняшник', ru: 'Соберите подсолнух' },
    text: { uk: 'Натисніть дві частини, щоб поміняти їх місцями.', ru: 'Нажмите две части, чтобы поменять их местами.' },
  },
  breakout: {
    occasion: 'school',
    icon: 'book',
    name: { uk: 'Велика перерва', ru: 'Большая перемена' },
    title: { uk: 'Розбийте шкільну дошку', ru: 'Разбейте школьную доску' },
    text: { uk: 'Відбивайте м’яч лінійкою. Що більше цеглинок поспіль, то більше балів. Ловіть олівці й книжки.', ru: 'Отбивайте мяч линейкой. Чем больше кирпичиков подряд, тем больше очков. Ловите карандаши и книги.' },
  },
  pumpkins: {
    occasion: 'halloween',
    icon: 'pumpkin',
    name: { uk: 'Гарбузи в темряві', ru: 'Тыквы в темноте' },
    title: { uk: 'Знайдіть гарбузи в темряві', ru: 'Найдите тыквы в темноте' },
    text: { uk: 'Водіть ліхтариком і натискайте на гарбузи. Привиди крадуть час.', ru: 'Водите фонариком и нажимайте на тыквы. Привидения крадут время.' },
  },
}

export const isGameId = (value: unknown): value is GameId => (GAME_IDS as readonly unknown[]).includes(value)

export function normalizeGame(raw: unknown): GameConfig {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const from = cleanMonthDay(v.from)
  const to = cleanMonthDay(v.to)
  const both = Boolean(from && to)
  return {
    ...normalizeWheel(raw),
    from: both ? from : '',
    to: both ? to : '',
    level: GAME_LEVELS.find((l) => l === v.level) ?? 'normal',
  }
}

/** Games switched on whose dates include today, holidays before seasons. */
export function gamesToday(configs: Partial<Record<GameId, GameConfig>>, now: Date): GameId[] {
  const { year, day } = kyivToday(now)
  const on = GAME_IDS.filter((id) => {
    const config = configs[id]
    return config?.isActive && inPeriod(day, periodOf(GAMES[id].occasion, config, year))
  })
  const season = (id: GameId) => ['winter', 'spring', 'summer', 'autumn'].includes(GAMES[id].occasion)
  return [...on.filter((id) => !season(id)), ...on.filter(season)]
}

/** Prizes by stars for the game window: labels only, no codes, no chances. */
export function prizeLadder(segments: WheelSegment[], promos: WheelPromo[], locale: Locale): PrizeLadder {
  return [1, 2, 3].flatMap((stars) => {
    const own = segments.filter((s) => s.promotionId !== null && (s.stars ?? 1) === stars)
    const labels = [...new Set(own.map((s) => segmentLabel(s, promos.find((p) => p.id === s.promotionId), locale)))]
    return labels.length ? [{ stars, labels }] : []
  })
}
