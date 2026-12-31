import type { ArtName } from '@/lib/shop/festive-art'
import { cleanMonthDay, inPeriod, kyivToday, periodOf, type Occasion } from '@/lib/shop/festive-calendar'
import type { Locale } from '@/lib/i18n/config'
import { normalizeWheel, type PublicWheel, type WheelConfig } from '@/lib/shop/wheel'

/** Holiday mini-games: a won round draws a prize the same way as the discount wheel. */

export const GAME_IDS = [
  'stocking', 'snowballs', 'gifts', 'hearts', 'bouquet', 'egg', 'icecream', 'sunflower', 'school', 'pumpkins',
] as const
export type GameId = (typeof GAME_IDS)[number]

export type GameLevel = 'easy' | 'normal' | 'hard'
export const GAME_LEVELS = ['easy', 'normal', 'hard'] as const

/** Prizes, texts and showing work like the wheel's. Empty from/to = the holiday's own dates. */
export type GameConfig = WheelConfig & { from: string; to: string; level: GameLevel }

export type PublicGame = Omit<PublicWheel, 'segments'> & { id: GameId; level: GameLevel }

type GameInfo = {
  occasion: Occasion
  icon: ArtName
  name: Record<Locale, string>
  title: Record<Locale, string>
  text: Record<Locale, string>
}

export const GAMES: Record<GameId, GameInfo> = {
  stocking: {
    occasion: 'nicholas',
    icon: 'boot',
    name: { uk: 'Чобіток Миколая', ru: 'Сапожок Николая' },
    title: { uk: 'Що сховав Миколай?', ru: 'Что спрятал Николай?' },
    text: { uk: 'Подарунок лежить в одному з чобітків. Стежте, де він, поки вони міняються місцями.', ru: 'Подарок лежит в одном из сапожков. Следите, где он, пока они меняются местами.' },
  },
  snowballs: {
    occasion: 'winter',
    icon: 'snowman',
    name: { uk: 'Сніжки', ru: 'Снежки' },
    title: { uk: 'Влучте у сніговиків', ru: 'Попадите в снеговиков' },
    text: { uk: 'Сніговики визирають із заметів. Влучте в них, поки не сховалися.', ru: 'Снеговики выглядывают из сугробов. Попадите в них, пока не спрятались.' },
  },
  gifts: {
    occasion: 'newyear',
    icon: 'gift',
    name: { uk: 'Мішок подарунків', ru: 'Мешок подарков' },
    title: { uk: 'Зловіть подарунки', ru: 'Поймайте подарки' },
    text: { uk: 'Ведіть мішок пальцем, мишкою або стрілками. Бурульки забирають подарунок.', ru: 'Ведите мешок пальцем, мышкой или стрелками. Сосульки отнимают подарок.' },
  },
  hearts: {
    occasion: 'valentine',
    icon: 'heart',
    name: { uk: 'Знайди пару', ru: 'Найди пару' },
    title: { uk: 'Кожному потрібна пара', ru: 'Каждому нужна пара' },
    text: { uk: 'Відкривайте картки по дві й знайдіть усі пари, доки є спроби.', ru: 'Открывайте карточки по две и найдите все пары, пока есть попытки.' },
  },
  bouquet: {
    occasion: 'women',
    icon: 'tulip',
    name: { uk: 'Букет по пам’яті', ru: 'Букет по памяти' },
    title: { uk: 'Зберіть букет по пам’яті', ru: 'Соберите букет по памяти' },
    text: { uk: 'Подивіться, у якому порядку спалахують квіти, і повторіть.', ru: 'Посмотрите, в каком порядке загораются цветы, и повторите.' },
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
  school: {
    occasion: 'school',
    icon: 'pencil',
    name: { uk: 'Усна лічба', ru: 'Устный счёт' },
    title: { uk: 'П’ять прикладів на п’ятірку', ru: 'Пять примеров на пятёрку' },
    text: { uk: 'Розв’яжіть п’ять прикладів. Помилитися можна один раз.', ru: 'Решите пять примеров. Ошибиться можно один раз.' },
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
