'use server'

import { count, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { festiveSettings, wheelSpins } from '@/lib/db/schema'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { auditLog } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import type { Locale } from '@/lib/i18n/config'
import { normalizeEffects, publicEffect, type EffectsConfig, type PublicEffect } from '@/lib/shop/festive-effects'
import { GAME_IDS, GAMES, gamesToday, isGameId, normalizeGame, prizeLadder, type GameConfig, type GameId, type PublicGame } from '@/lib/shop/festive-games'
import { drawLimited, drawPrize, promoOptions, promosOf, type PromoOption, type SpinResult } from '@/lib/shop/prize-draw'
import { liveSegments } from '@/lib/shop/wheel'

type Games = Record<GameId, GameConfig>

async function readFestive(): Promise<{ effects: EffectsConfig; games: Games }> {
  const rows = await db.select().from(festiveSettings)
  const stored = new Map(rows.map((r) => [r.id, r.config]))
  return {
    effects: normalizeEffects(stored.get('effects')),
    games: Object.fromEntries(GAME_IDS.map((id) => [id, normalizeGame(stored.get(id))])) as Games,
  }
}

/** Decoration and game for today; null where nothing is switched on. No codes, no chances. */
export async function getPublicFestive(locale: Locale): Promise<{ effect: PublicEffect | null; game: PublicGame | null }> {
  const now = new Date()
  const { effects, games } = await readFestive()
  let game: PublicGame | null = null
  for (const id of gamesToday(games, now)) {
    const g = games[id]
    // A game whose codes have all run out gives way to the next one.
    const promos = await promosOf(g)
    const live = liveSegments(g.segments, promos, now)
    if (!live.length) continue
    game = {
      id,
      level: g.level,
      ladder: prizeLadder(live, promos, locale),
      title: (locale === 'ru' && g.titleRu) || g.titleUk,
      text: (locale === 'ru' && g.textRu) || g.textUk,
      targetPages: g.targetPages,
      autoOpen: g.autoOpen,
      delaySeconds: g.delaySeconds,
      repeatDays: g.repeatDays,
    }
    break
  }
  return { effect: publicEffect(effects, now), game }
}

/** Called after a won round: the prize is drawn here, the round itself runs in the browser. */
export async function playGame(id: GameId, locale: Locale, stars: number): Promise<SpinResult> {
  if (await drawLimited()) return { ok: false, reason: 'limit' }
  if (!isGameId(id)) return { ok: false, reason: 'closed' }
  const { games } = await readFestive()
  // Dates are checked again: a page may stay open past the holiday.
  if (!gamesToday(games, new Date()).includes(id)) return { ok: false, reason: 'closed' }
  return drawPrize(id, games[id], locale === 'ru' ? 'ru' : 'uk', stars === 3 || stars === 2 ? stars : 1)
}

export type FestiveAdminData = {
  effects: EffectsConfig
  games: Games
  promos: PromoOption[]
  /** Prizes drawn: game → segment → times. */
  plays: Partial<Record<GameId, Record<string, number>>>
}

export async function getFestiveAdmin(): Promise<FestiveAdminData> {
  await assertPermission('modal_ads')
  const [settings, promos, rows] = await Promise.all([
    readFestive(),
    promoOptions(),
    db
      .select({ game: wheelSpins.game, id: wheelSpins.segmentId, value: count() })
      .from(wheelSpins)
      .groupBy(wheelSpins.game, wheelSpins.segmentId),
  ])
  const plays: FestiveAdminData['plays'] = {}
  for (const { game, id, value } of rows) {
    if (isGameId(game)) (plays[game] ??= {})[id] = value
  }
  return { ...settings, promos, plays }
}

type SaveResult = { success: true } | { success: false; error: string }

async function store(id: string, config: EffectsConfig | GameConfig) {
  const values = { config, updatedAt: new Date() }
  await db.insert(festiveSettings).values({ id, ...values }).onConflictDoUpdate({ target: festiveSettings.id, set: values })
  revalidatePath('/admin/modal-ads/festive')
}

export async function saveEffects(input: EffectsConfig): Promise<SaveResult> {
  const user = await assertWritePermission('modal_ads')
  const config = normalizeEffects(input)
  const t = getAdminDictionary(user.locale).festive
  await store('effects', config)
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'update', entity: 'modal_ad',
    details: `${t.effects}: ${config.enabled ? t.stateOn : t.stateOff}`,
  })
  return { success: true }
}

export async function saveGame(id: GameId, input: GameConfig): Promise<SaveResult> {
  const user = await assertWritePermission('modal_ads')
  const dict = getAdminDictionary(user.locale)
  if (!isGameId(id)) return { success: false, error: dict.wheel.saveError }
  const config = normalizeGame(input)
  if (config.isActive) {
    if (config.segments.length < 2) return { success: false, error: dict.festive.errorFewPrizes }
    if (!liveSegments(config.segments, await promosOf(config)).length) return { success: false, error: dict.wheel.errorNoPrize }
  }
  await store(id, config)
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'update', entity: 'modal_ad',
    details: `${GAMES[id].name[user.locale === 'ru' ? 'ru' : 'uk']}: ${config.isActive ? dict.festive.stateOn : dict.festive.stateOff}`,
  })
  return { success: true }
}
