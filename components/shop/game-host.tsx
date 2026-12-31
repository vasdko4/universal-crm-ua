'use client'

import dynamic from 'next/dynamic'
import { FestiveArt } from '@/components/shop/festive-art'
import { PrizeHost } from '@/components/shop/prize-host'
import { useI18n } from '@/lib/i18n/client'
import { GAME_IDS, GAMES, type PublicGame } from '@/lib/shop/festive-games'
import type { TemplateStyle } from '@/lib/shop/templates'

const GameWindow = dynamic(() => import('@/components/shop/game-window').then((m) => m.GameWindow), { ssr: false })

/** Holiday game of today on the storefront. */
export function GameHost({ game, style }: { game: PublicGame; style: TemplateStyle }) {
  const { locale } = useI18n()
  const info = GAMES[game.id]
  return (
    <PrizeHost
      key={game.id}
      game={game.id}
      adId={-1 - GAME_IDS.indexOf(game.id)}
      showing={game}
      style={style}
      icon={<FestiveArt name={info.icon} className="size-8" />}
      labels={{ play: info.name[locale], prize: 'Ваш приз' }}
      testId="festive-game"
    >
      {(host) => <GameWindow game={game} style={style} locale={locale} {...host} />}
    </PrizeHost>
  )
}
