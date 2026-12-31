'use client'

import { useState } from 'react'
import { playGame } from '@/app/actions/festive'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { FestiveArt } from '@/components/shop/festive-art'
import { ArcadeBoard } from '@/components/shop/games/arcade-board'
import { EggGame, IcecreamGame, PumpkinsGame, SunflowerGame } from '@/components/shop/games/motion-games'
import { Stars, type GameProps } from '@/components/shop/games/parts'
import { PrizeResult } from '@/components/shop/prize-result'
import type { Locale } from '@/lib/i18n/config'
import { GAMES, type GameId, type PublicGame } from '@/lib/shop/festive-games'
import { bee, breakout, cupid } from '@/lib/shop/arcade/bright-games'
import type { Arcade } from '@/lib/shop/arcade/core'
import { baubles, fireworks, sled, sleigh } from '@/lib/shop/arcade/winter-games'
import type { TemplateStyle } from '@/lib/shop/templates'
import type { WheelPrize } from '@/lib/shop/wheel'

const BOARDS: Partial<Record<GameId, React.ComponentType<GameProps>>> = {
  egg: EggGame,
  icecream: IcecreamGame,
  sunflower: SunflowerGame,
  pumpkins: PumpkinsGame,
}

const ARCADES: Partial<Record<GameId, Arcade>> = { sled, sleigh, baubles, fireworks, cupid, bee, breakout } as unknown as Partial<Record<GameId, Arcade>>

function Round({ id, ...props }: GameProps & { id: GameId }) {
  const Board = BOARDS[id]
  if (Board) return <Board {...props} />
  const game = ARCADES[id]
  return game ? <ArcadeBoard game={game} label={GAMES[id].name[props.locale]} {...props} /> : null
}

const STRINGS: Record<Locale, Record<
  'play' | 'again' | 'later' | 'lost' | 'lostText' | 'wait' | 'claim' | 'more' | 'won' | 'best' | 'better' | 'low' | 'trialText' | 'limit' | 'closed' | 'error', string
>> = {
  uk: {
    play: 'Грати',
    again: 'Спробувати ще',
    later: 'Не зараз',
    lost: 'Майже вийшло',
    lostText: 'Спробуйте ще раз: кількість спроб не обмежена.',
    wait: 'Дивимось, що ви виграли…',
    claim: 'Забрати приз',
    more: 'Грати заради більшого',
    won: 'Чудово!',
    best: 'Найкращий результат: доступні всі призи.',
    better: 'Заберіть приз зараз або зіграйте ще й наберіть більше зірок. Приз можна забрати один раз.',
    low: 'За цей результат призу немає. Наберіть більше зірок.',
    trialText: 'Це пробна гра. Покупець побачить тут свій приз.',
    limit: 'Забагато призів за сьогодні. Спробуйте завтра.',
    closed: 'Гру вже завершено.',
    error: 'Не вдалося отримати приз. Спробуйте ще раз.',
  },
  ru: {
    play: 'Играть',
    again: 'Попробовать ещё',
    later: 'Не сейчас',
    lost: 'Почти получилось',
    lostText: 'Попробуйте ещё раз: число попыток не ограничено.',
    wait: 'Смотрим, что вы выиграли…',
    claim: 'Забрать приз',
    more: 'Играть ради большего',
    won: 'Отлично!',
    best: 'Лучший результат: доступны все призы.',
    better: 'Заберите приз сейчас или сыграйте ещё и наберите больше звёзд. Приз можно забрать один раз.',
    low: 'За этот результат приза нет. Наберите больше звёзд.',
    trialText: 'Это пробная игра. Покупатель увидит здесь свой приз.',
    limit: 'Слишком много призов за сегодня. Попробуйте завтра.',
    closed: 'Игра уже завершена.',
    error: 'Не удалось получить приз. Попробуйте ещё раз.',
  },
}

type Phase = 'start' | 'play' | 'lost' | 'won' | 'done'

/** A holiday game: rules, the round, then the prize drawn by the server. */
export function GameWindow({ game, style, locale, saved, trial = false, onPrize, onClose }: {
  game: Pick<PublicGame, 'id' | 'level' | 'title' | 'text' | 'ladder'>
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
  const [phase, setPhase] = useState<Phase>(saved ? 'done' : 'start')
  const [round, setRound] = useState(0)
  const [stars, setStars] = useState(0)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ prize: WheelPrize; repeated: boolean } | null>(saved && { prize: saved, repeated: true })

  const start = () => {
    setError(null)
    setRound((n) => n + 1)
    setPhase('play')
  }
  const finish = (got: number) => {
    setStars(got)
    setPhase(got ? 'won' : 'lost')
  }
  const claim = async () => {
    setAsking(true)
    setError(null)
    const res = await playGame(game.id, locale, stars).catch(() => null)
    setAsking(false)
    if (!res?.ok) return setError(res ? t[res.reason] : t.error)
    onPrize(res.prize)
    setResult({ prize: res.prize, repeated: res.repeated })
    setPhase('done')
  }

  const rules = game.text || info.text[locale]
  const hasPrize = game.ladder.some((step) => step.stars <= stars)
  const wonText = trial ? t.trialText : !hasPrize ? t.low : stars === 3 ? t.best : t.better
  const heading = {
    start: { title: game.title || info.title[locale], text: rules },
    play: { title: info.name[locale], text: rules },
    lost: { title: t.lost, text: t.lostText },
    won: { title: t.won, text: asking ? t.wait : (error ?? wonText) },
    done: { title: '', text: '' },
  }[phase]

  return (
    <div className="tpl-wheel tpl-game" data-wheel-style={style} data-phase={phase} data-game={game.id}>
      <div className="tpl-wheel-stage">
        <div className="tpl-game-stage">
          {phase === 'play' ? (
            <Round key={round} id={game.id} level={game.level} locale={locale} onEnd={finish} />
          ) : phase === 'won' ? (
            <Stars count={stars} locale={locale} className="tpl-game-result" />
          ) : (
            <FestiveArt name={phase === 'done' && result?.prize.promo ? 'gift' : info.icon} className="tpl-game-cover" />
          )}
        </div>
      </div>
      {phase === 'done' && result ? (
        <PrizeResult prize={result.prize} repeated={result.repeated} locale={locale} onLeave={onClose} />
      ) : (
        // A new step is a new block, so its lines come in again.
        <div key={phase} className="tpl-wheel-copy">
          <DialogTitle className="tpl-wheel-title">{heading.title}</DialogTitle>
          <DialogDescription className="tpl-wheel-text" role={error ? 'alert' : undefined}>
            {heading.text}
          </DialogDescription>
          {phase !== 'play' && game.ladder.length > 0 && (
            <ul className="tpl-game-ladder">
              {game.ladder.map((step) => (
                <li key={step.stars} data-on={phase === 'won' && step.stars <= stars}>
                  <Stars count={step.stars} locale={locale} />
                  <span>{step.labels.join(' · ')}</span>
                </li>
              ))}
            </ul>
          )}
          {phase === 'start' && (
            <button type="button" onClick={start} className="tpl-wheel-spin">
              {t.play}
            </button>
          )}
          {phase === 'won' && !trial && hasPrize && (
            <button type="button" onClick={claim} disabled={asking} className="tpl-wheel-spin">
              {t.claim}
            </button>
          )}
          {(phase === 'lost' || (phase === 'won' && (trial || !hasPrize))) && (
            <button type="button" onClick={start} className="tpl-wheel-spin">
              {t.again}
            </button>
          )}
          {phase === 'won' && !trial && hasPrize && stars < 3 && !asking && (
            <button type="button" onClick={start} className="tpl-wheel-later">
              {t.more}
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
