'use client'

import { useState } from 'react'
import { playGame } from '@/app/actions/festive'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { FestiveArt } from '@/components/shop/festive-art'
import type { GameProps } from '@/components/shop/games/parts'
import { EggGame, GiftsGame, IcecreamGame, PumpkinsGame, SunflowerGame } from '@/components/shop/games/motion-games'
import { BouquetGame, HeartsGame, SchoolGame, SnowballsGame, StockingGame } from '@/components/shop/games/quick-games'
import { PrizeResult } from '@/components/shop/prize-result'
import type { Locale } from '@/lib/i18n/config'
import { GAMES, type GameId, type PublicGame } from '@/lib/shop/festive-games'
import type { TemplateStyle } from '@/lib/shop/templates'
import type { WheelPrize } from '@/lib/shop/wheel'

const BOARDS: Record<GameId, React.ComponentType<GameProps>> = {
  stocking: StockingGame,
  snowballs: SnowballsGame,
  gifts: GiftsGame,
  hearts: HeartsGame,
  bouquet: BouquetGame,
  egg: EggGame,
  icecream: IcecreamGame,
  sunflower: SunflowerGame,
  school: SchoolGame,
  pumpkins: PumpkinsGame,
}

const STRINGS: Record<Locale, Record<
  'play' | 'bonus' | 'again' | 'later' | 'lost' | 'lostText' | 'wait' | 'retry' | 'trial' | 'trialText' | 'limit' | 'closed' | 'error', string
>> = {
  uk: {
    play: 'Грати',
    bonus: 'За перемогу — бонус до замовлення.',
    again: 'Спробувати ще',
    later: 'Не зараз',
    lost: 'Майже вийшло',
    lostText: 'Спробуйте ще раз: кількість спроб не обмежена.',
    wait: 'Дивимось, що ви виграли…',
    retry: 'Отримати приз',
    trial: 'Перемога!',
    trialText: 'Це пробна гра. Покупець побачить тут свій приз.',
    limit: 'Забагато призів за сьогодні. Спробуйте завтра.',
    closed: 'Гру вже завершено.',
    error: 'Не вдалося отримати приз. Спробуйте ще раз.',
  },
  ru: {
    play: 'Играть',
    bonus: 'За победу — бонус к заказу.',
    again: 'Попробовать ещё',
    later: 'Не сейчас',
    lost: 'Почти получилось',
    lostText: 'Попробуйте ещё раз: число попыток не ограничено.',
    wait: 'Смотрим, что вы выиграли…',
    retry: 'Получить приз',
    trial: 'Победа!',
    trialText: 'Это пробная игра. Покупатель увидит здесь свой приз.',
    limit: 'Слишком много призов за сегодня. Попробуйте завтра.',
    closed: 'Игра уже завершена.',
    error: 'Не удалось получить приз. Попробуйте ещё раз.',
  },
}

type Phase = 'start' | 'play' | 'lost' | 'won' | 'done'

/** A holiday game: rules, the round, then the prize drawn by the server. */
export function GameWindow({ game, style, locale, saved, trial = false, onPrize, onClose }: {
  game: Pick<PublicGame, 'id' | 'level' | 'title' | 'text'>
  style: TemplateStyle
  locale: Locale
  saved: WheelPrize | null
  /** Admin preview: the round is real, no prize is drawn. */
  trial?: boolean
  onPrize: (prize: WheelPrize) => void
  onClose: () => void
}) {
  const t = STRINGS[locale]
  const info = GAMES[game.id]
  const Board = BOARDS[game.id]
  const [phase, setPhase] = useState<Phase>(saved ? 'done' : 'start')
  const [round, setRound] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ prize: WheelPrize; repeated: boolean } | null>(saved && { prize: saved, repeated: true })

  const start = () => {
    setError(null)
    setRound((n) => n + 1)
    setPhase('play')
  }
  const claim = async () => {
    setPhase('won')
    setError(null)
    if (trial) return
    const res = await playGame(game.id, locale).catch(() => null)
    if (!res?.ok) return setError(res ? t[res.reason] : t.error)
    onPrize(res.prize)
    setResult({ prize: res.prize, repeated: res.repeated })
    setPhase('done')
  }

  const heading = {
    start: { title: game.title || info.title[locale], text: `${game.text || info.text[locale]} ${game.text ? '' : t.bonus}` },
    play: { title: info.name[locale], text: game.text || info.text[locale] },
    lost: { title: t.lost, text: t.lostText },
    won: trial ? { title: t.trial, text: t.trialText } : { title: t.trial, text: error ?? t.wait },
    done: { title: '', text: '' },
  }[phase]

  return (
    <div className="tpl-wheel tpl-game" data-wheel-style={style} data-phase={phase} data-game={game.id}>
      <div className="tpl-wheel-stage">
        <div className="tpl-game-stage">
          {phase === 'play' ? (
            <Board key={round} level={game.level} locale={locale} onEnd={(won) => (won ? claim() : setPhase('lost'))} />
          ) : (
            <FestiveArt name={phase === 'done' && result?.prize.promo ? 'gift' : info.icon} className="tpl-game-cover" />
          )}
        </div>
      </div>
      {phase === 'done' && result ? (
        <PrizeResult prize={result.prize} repeated={result.repeated} locale={locale} onLeave={onClose} />
      ) : (
        <div className="tpl-wheel-copy">
          <DialogTitle className="tpl-wheel-title">{heading.title}</DialogTitle>
          <DialogDescription className="tpl-wheel-text" role={error ? 'alert' : undefined}>
            {heading.text}
          </DialogDescription>
          {phase === 'start' && (
            <button type="button" onClick={start} className="tpl-wheel-spin">
              {t.play}
            </button>
          )}
          {(phase === 'lost' || (phase === 'won' && trial)) && (
            <button type="button" onClick={start} className="tpl-wheel-spin">
              {t.again}
            </button>
          )}
          {phase === 'won' && error && (
            <button type="button" onClick={claim} className="tpl-wheel-spin">
              {t.retry}
            </button>
          )}
          {(phase === 'start' || phase === 'lost') && (
            <button type="button" onClick={onClose} className="tpl-wheel-later">
              {t.later}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
