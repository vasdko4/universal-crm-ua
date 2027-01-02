'use client'

import { copyText } from '@/lib/copy-text'
import { useState } from 'react'
import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { PrizeBurst } from '@/components/shop/prize-burst'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { formatPrice } from '@/lib/shop/format'
import type { WheelPrize } from '@/lib/shop/wheel'

const STRINGS: Record<Locale, Record<
  'won' | 'lost' | 'lostText' | 'repeated' | 'code' | 'copy' | 'copied' | 'howTo' | 'from' | 'until' | 'shop' | 'ended', string
>> = {
  uk: {
    won: 'Ваш приз',
    lost: 'Цього разу без призу',
    lostText: 'Дякуємо, що спробували! Загляньте до каталогу — там теж є вигідні пропозиції.',
    repeated: 'Ви вже грали. Ось ваш результат.',
    code: 'Промокод',
    copy: 'Скопіювати',
    copied: 'Скопійовано',
    howTo: 'Код уже чекає у полі «Промокод» під час оформлення замовлення.',
    from: 'Для замовлень від',
    until: 'Діє до',
    shop: 'До каталогу',
    ended: 'Цей промокод уже не діє.',
  },
  ru: {
    won: 'Ваш приз',
    lost: 'В этот раз без приза',
    lostText: 'Спасибо, что попробовали! Загляните в каталог — там тоже есть выгодные предложения.',
    repeated: 'Вы уже играли. Вот ваш результат.',
    code: 'Промокод',
    copy: 'Скопировать',
    copied: 'Скопировано',
    howTo: 'Код уже ждёт в поле «Промокод» при оформлении заказа.',
    from: 'Для заказов от',
    until: 'Действует до',
    shop: 'В каталог',
    ended: 'Этот промокод уже не действует.',
  },
}

/** Result of the wheel or a game: the code with its conditions, or a kind word. */
export function PrizeResult({ prize, locale, repeated, onLeave }: {
  prize: WheelPrize; locale: Locale; repeated: boolean; onLeave: () => void
}) {
  const t = STRINGS[locale]
  const [copied, setCopied] = useState(false)
  const isPrize = prize.promo
  const copy = async () => {
    try {
      await copyText(prize.code ?? '')
      setCopied(true)
    } catch {
      // The code is on screen and can be selected by hand.
    }
  }
  return (
    <div className="tpl-wheel-copy" aria-live="polite">
      <DialogTitle className="tpl-wheel-title">{isPrize ? t.won : t.lost}</DialogTitle>
      {isPrize && <p className="tpl-wheel-prize">{prize.label}</p>}
      <DialogDescription className="tpl-wheel-text">
        {repeated ? t.repeated : isPrize ? t.howTo : t.lostText}
      </DialogDescription>
      {prize.code && (
        <div className="tpl-wheel-code">
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">{t.code}</span>
            <span className="block break-all text-lg font-semibold tracking-wider">{prize.code}</span>
          </span>
          <button type="button" onClick={copy} className="tpl-wheel-copybtn">
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? t.copied : t.copy}
          </button>
        </div>
      )}
      {isPrize && !prize.code && <p className="tpl-wheel-note">{t.ended}</p>}
      {(prize.minOrderAmount || prize.endsAt) && (
        <p className="tpl-wheel-note">
          {[
            prize.minOrderAmount && `${t.from} ${formatPrice(prize.minOrderAmount, 'UAH', locale)}`,
            prize.endsAt &&
              `${t.until} ${new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'uk-UA', { day: 'numeric', month: 'long', timeZone: 'Europe/Kyiv' }).format(new Date(prize.endsAt))}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      <Link href={localizedPath('/catalog', locale)} onClick={onLeave} className="tpl-wheel-spin">
        {t.shop}
      </Link>
      {isPrize && !repeated && <PrizeBurst />}
    </div>
  )
}
