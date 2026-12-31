'use client'

import dynamic from 'next/dynamic'
import { PrizeHost } from '@/components/shop/prize-host'
import { WHEEL_ICONS } from '@/components/shop/wheel-graphic'
import { useI18n } from '@/lib/i18n/client'
import type { TemplateStyle } from '@/lib/shop/templates'
import type { PublicWheel } from '@/lib/shop/wheel'
import type { WheelLook } from '@/lib/shop/wheel-looks'

const WheelWindow = dynamic(() => import('@/components/shop/wheel-window').then((m) => m.WheelWindow), { ssr: false })

const BUTTON = {
  uk: { play: 'Колесо знижок', prize: 'Ваш приз' },
  ru: { play: 'Колесо скидок', prize: 'Ваш приз' },
}

/** Discount wheel on the storefront. */
export function WheelHost({ wheel, look, style }: { wheel: PublicWheel; look: WheelLook; style: TemplateStyle }) {
  const { locale } = useI18n()
  const Icon = WHEEL_ICONS[look.icon]
  return (
    <PrizeHost
      game="wheel"
      adId={0}
      showing={wheel}
      style={style}
      icon={<Icon className="size-5" />}
      labels={BUTTON[locale]}
      testId="discount-wheel"
    >
      {(host) => <WheelWindow wheel={wheel} look={look} style={style} locale={locale} {...host} />}
    </PrizeHost>
  )
}
