import type { CSSProperties, ReactNode } from 'react'
import type { TemplatePreset, TemplateStyle } from '@/lib/shop/templates'

/** Tiny wireframe of a template's home page in its own colours and shapes. */
export function TemplatePreview({ template }: { template: TemplatePreset }) {
  const { bg, card, primary, accent } = template.swatches
  const vars = {
    '--p-bg': bg,
    '--p-card': card,
    '--p-main': primary,
    '--p-pop': accent,
    '--p-soft': `color-mix(in oklab, ${primary} 14%, ${bg})`,
    '--p-photo': `color-mix(in oklab, ${primary} 30%, ${bg})`,
    '--p-r': `calc(${template.radius} / 2.5)`,
  } as CSSProperties
  const Wireframe = WIREFRAMES[template.style]
  return (
    <div
      aria-hidden="true"
      style={vars}
      className="flex aspect-[16/11] w-full flex-col gap-1.5 overflow-hidden rounded-lg border border-border bg-(--p-bg) p-2"
    >
      <Wireframe />
    </div>
  )
}

const photo = 'rounded-(--p-r) bg-(--p-photo)'

function Lines({ center = false, big = false }: { center?: boolean; big?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-1 flex-col justify-center gap-1 ${center ? 'items-center' : 'items-start'}`}>
      <span className={`w-4/5 rounded-xs bg-(--p-main) ${big ? 'h-2.5' : 'h-1.5'}`} />
      <span className={`w-3/5 rounded-xs bg-(--p-main) ${big ? 'h-2.5' : 'h-1.5'}`} />
      <span className="mt-1 h-2 w-7 rounded-(--p-r) bg-(--p-pop)" />
    </div>
  )
}

function Header({ center = false, solid = false }: { center?: boolean; solid?: boolean }) {
  return (
    <div
      className={`-mx-2 -mt-2 flex h-3.5 shrink-0 items-center gap-1.5 px-2 ${center ? 'justify-center' : ''} ${solid ? 'bg-(--p-main)' : 'bg-(--p-card)'}`}
    >
      <span className={`h-1 w-7 rounded-full ${solid ? 'bg-(--p-bg)' : 'bg-(--p-main)'}`} />
      {!center && <span className="ml-auto h-1.5 w-10 rounded-full bg-(--p-soft)" />}
    </div>
  )
}

function Tiles({ count, className = '' }: { count: number; className?: string }) {
  return (
    <div className="flex h-1/4 shrink-0 justify-between gap-1">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`flex-1 ${photo} ${className}`} />
      ))}
    </div>
  )
}

const WIREFRAMES: Record<TemplateStyle, () => ReactNode> = {
  classic: () => (
    <>
      <Header />
      <div className="flex flex-1 rounded-(--p-r) bg-(--p-photo) p-2">
        <Lines />
      </div>
      <Tiles count={5} />
    </>
  ),
  editorial: () => (
    <>
      <Header center />
      <div className="-mx-2 -mt-1.5 flex flex-1 pl-2">
        <Lines />
        <span className="w-1/2 bg-(--p-photo)" />
      </div>
      <Tiles count={3} />
    </>
  ),
  soft: () => (
    <>
      <Header />
      <div className="flex flex-1 items-center gap-2 rounded-xl bg-(--p-soft) px-2.5">
        <Lines />
        <span className="aspect-square h-4/5 rounded-full bg-(--p-photo)" />
      </div>
      <div className="flex h-1/5 shrink-0 justify-around">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="aspect-square h-full rounded-full bg-(--p-photo)" />
        ))}
      </div>
    </>
  ),
  tech: () => (
    <>
      <Header />
      <div className="grid flex-1 grid-cols-4 grid-rows-2 gap-1">
        <div className="col-span-2 row-span-2 flex rounded-(--p-r) bg-(--p-soft) p-1.5">
          <Lines />
        </div>
        <span className={`row-span-2 ${photo}`} />
        <span className={photo} />
        <span className={photo} />
      </div>
      <Tiles count={4} />
    </>
  ),
  bold: () => (
    <>
      <div className="-mx-2 -mt-2 flex flex-1 bg-(--p-soft) pl-2">
        <Lines big />
        <span className="w-1/2 bg-(--p-photo) [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]" />
      </div>
      <span className="-mx-2 -mt-1.5 h-2 shrink-0 bg-(--p-pop)" />
      <Tiles count={4} />
    </>
  ),
  market: () => (
    <>
      <Header solid />
      <div className="flex flex-1 gap-1">
        <div className="flex w-1/5 flex-col justify-around rounded-(--p-r) bg-(--p-card) px-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-0.5 w-full bg-(--p-photo)" />
          ))}
        </div>
        <div className="flex flex-1 rounded-(--p-r) bg-(--p-soft) p-1.5">
          <Lines />
        </div>
        <div className="flex w-1/5 flex-col gap-1">
          <span className={`flex-1 ${photo}`} />
          <span className={`flex-1 ${photo}`} />
        </div>
      </div>
      <Tiles count={6} />
    </>
  ),
  natural: () => (
    <>
      <Header center />
      <div className="-mx-2 -mt-1.5 flex flex-1 items-end gap-1.5 bg-(--p-soft) px-2">
        <div className="flex h-full flex-1">
          <Lines />
        </div>
        <span className="h-[88%] w-1/4 rounded-t-full bg-(--p-photo)" />
        <span className="h-3/5 w-1/6 rounded-t-full bg-(--p-photo)" />
      </div>
      <Tiles count={4} className="rounded-t-full" />
    </>
  ),
  minimal: () => (
    <>
      <Header />
      <span className="h-2.5 w-3/5 shrink-0 bg-(--p-main)" />
      <span className="h-px w-full shrink-0 bg-(--p-main)" />
      <div className="flex flex-1 gap-1.5">
        <span className={`w-1/3 ${photo}`} />
        <span className={`flex-1 ${photo}`} />
      </div>
      <Tiles count={4} />
    </>
  ),
}
