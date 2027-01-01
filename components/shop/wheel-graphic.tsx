import type { CSSProperties } from 'react'
import {
  Armchair, Bike, BookOpen, Cherry, Coffee, Cog, Cpu, Crown, Droplets, Dumbbell, Fish, Flower2, Footprints,
  Gamepad2, Gauge, Gem, Gift, Glasses, Hammer, Headphones, Heart, Lamp, Leaf, Palette, PawPrint, Pencil, Pill,
  Pizza, Shirt, ShoppingBag, Smartphone, Snowflake, Sparkles, SprayCan, Sprout, Store, ToyBrick, TreePine,
  WashingMachine, Waves, type LucideIcon,
} from 'lucide-react'
import {
  segmentTone,
  WHEEL_HUBS,
  WHEEL_POINTERS,
  type WheelHub,
  type WheelIcon,
  type WheelLook,
  type WheelPointer,
  type WheelRim,
} from '@/lib/shop/wheel-looks'
import { labelLines } from '@/lib/shop/wheel'
import type { TemplateStyle } from '@/lib/shop/templates'

export const WHEEL_ICONS: Record<WheelIcon, LucideIcon> = {
  gift: Gift, coffee: Coffee, cpu: Cpu, crown: Crown, store: Store, bag: ShoppingBag, snowflake: Snowflake,
  cherry: Cherry, waves: Waves, tree: TreePine, leaf: Leaf, sparkles: Sparkles, shirt: Shirt, phone: Smartphone,
  cog: Cog, pizza: Pizza, footprints: Footprints, pill: Pill, dumbbell: Dumbbell, toy: ToyBrick, spray: SprayCan,
  tea: Coffee, book: BookOpen, drop: Droplets, lamp: Lamp, armchair: Armchair, hammer: Hammer, paw: PawPrint,
  flower: Flower2, gem: Gem, heart: Heart, sprout: Sprout, gamepad: Gamepad2, pencil: Pencil, palette: Palette,
  washer: WashingMachine, gauge: Gauge, bike: Bike, headphones: Headphones, glasses: Glasses, fish: Fish,
}

const R = 100

/** Point on a circle, clockwise from the top; rounded so server and browser agree. */
function at(radius: number, degrees: number): [number, number] {
  const a = ((degrees - 90) * Math.PI) / 180
  return [Number((radius * Math.cos(a)).toFixed(2)), Number((radius * Math.sin(a)).toFixed(2))]
}

const around = (count: number) => Array.from({ length: count }, (_, i) => (i * 360) / count)

function slice(index: number, count: number): string {
  const step = 360 / count
  const [x1, y1] = at(R, index * step)
  const [x2, y2] = at(R, (index + 1) * step)
  return `M0 0L${x1} ${y1}A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${x2} ${y2}Z`
}

function Dots({ count, radius, size, fill }: { count: number; radius: number; size: number; fill: string }) {
  return around(count).map((deg) => {
    const [cx, cy] = at(radius, deg)
    return <circle key={deg} cx={cx} cy={cy} r={size} fill={fill} />
  })
}

const line = 'var(--primary)'
const pop = 'var(--pop, var(--accent))'

const RIMS: Record<WheelRim, () => React.ReactNode> = {
  line: () => (
    <g fill="none" stroke={line}>
      <circle r="103" strokeWidth="1.2" />
      <circle r="109" strokeWidth="0.7" />
    </g>
  ),
  solid: () => (
    <>
      <circle r="111" fill={line} />
      <circle r="103" fill="var(--card)" />
    </>
  ),
  bulbs: () => (
    <>
      <circle r="112" fill="var(--deep, var(--foreground))" />
      <g className="tpl-wheel-bulbs">
        <Dots count={24} radius={106.5} size={2.6} fill={pop} />
      </g>
    </>
  ),
  beads: () => (
    <>
      <circle r="102" fill="none" stroke={line} strokeWidth="1" />
      <Dots count={48} radius={108} size={1.9} fill={line} />
    </>
  ),
  ticks: () => (
    <g stroke={line}>
      <circle r="102" fill="none" strokeWidth="1.4" />
      {around(60).map((deg, i) => {
        const [x1, y1] = at(104.5, deg)
        const [x2, y2] = at(i % 5 ? 108 : 112, deg)
        return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={i % 5 ? 0.9 : 2} />
      })}
    </g>
  ),
  dash: () => (
    <>
      <circle r="111" fill="var(--secondary)" />
      <circle r="106" fill="none" stroke={line} strokeWidth="1.8" strokeDasharray="6 4.32" strokeLinecap="round" />
    </>
  ),
  petals: () => (
    <>
      <Dots count={20} radius={100} size={12} fill={pop} />
      <circle r="102" fill="var(--card)" />
    </>
  ),
  gear: () => (
    <g fill="var(--deep, var(--foreground))">
      {around(24).map((deg) => (
        <rect key={deg} x="-6" y="-114" width="12" height="16" rx="1.5" transform={`rotate(${deg})`} />
      ))}
      <circle r="106" />
    </g>
  ),
}

const POINTER_SHAPES: Record<WheelPointer, string> = {
  drop: 'M0 -84C-5 -97 -12 -103 -12 -112A12 12 0 0 1 12 -112C12 -103 5 -97 0 -84Z',
  needle: 'M0 -78L-3.2 -114L0 -122L3.2 -114Z',
  chevron: 'M0 -86L-13 -108L-13 -122L0 -102L13 -122L13 -108Z',
  flag: 'M0 -86L-11 -102V-122H11V-102Z',
  leaf: 'M0 -84C-14 -98 -12 -114 0 -123C12 -114 14 -98 0 -84Z',
  wedge: 'M0 -80L-18 -123H18Z',
  bar: 'M-1.6 -82H1.6V-123H-1.6Z',
}

const HUB_SHAPES: Record<WheelHub, React.ReactNode> = {
  circle: <circle r="21" />,
  ring: (
    <>
      <circle r="21" />
      <circle r="17.5" fill="none" stroke="var(--border)" />
    </>
  ),
  hexagon: <path d="M0 -23L20 -11.5V11.5L0 23L-20 11.5V-11.5Z" />,
  square: <rect x="-17" y="-17" width="34" height="34" transform="rotate(45)" />,
}

/** Label along the radius of its segment, two lines when it is long. */
function Label({ text, angle, count, fill }: { text: string; angle: number; count: number; fill: string }) {
  const lines = labelLines(text)
  const longest = Math.max(...lines.map((l) => l.length), 5)
  const size = Math.min(count > 8 ? 9 : 11.5, 62 / (longest * 0.6))
  return (
    <text
      transform={`rotate(${angle - 90})`}
      x="61"
      textAnchor="middle"
      fill={fill}
      fontSize={size.toFixed(1)}
      className="tpl-wheel-label"
    >
      {lines.map((l, i) => (
        <tspan key={l + i} x="61" dy={i ? '1.05em' : lines.length > 1 ? '-0.18em' : '0.35em'}>
          {l}
        </tspan>
      ))}
    </text>
  )
}

export function WheelGraphic({
  labels,
  look,
  style,
  angle = 0,
  spinMs = 0,
}: {
  labels: string[]
  look: WheelLook
  style: TemplateStyle
  angle?: number
  spinMs?: number
}) {
  const Icon = WHEEL_ICONS[look.icon]
  const count = labels.length
  const turning: CSSProperties = {
    transform: `rotate(${angle}deg)`,
    transition: spinMs ? `transform ${spinMs}ms cubic-bezier(0.12, 0.72, 0.08, 1)` : undefined,
  }
  return (
    <svg viewBox="-124 -126 248 250" aria-hidden="true" className="tpl-wheel-svg block h-auto w-full overflow-visible">
      {RIMS[look.rim]()}
      <g style={turning}>
        {labels.map((label, i) => {
          const tone = segmentTone(look.paint, i, count, look.colors)
          return (
            <g key={i}>
              <path d={slice(i, count)} fill={tone.fill} stroke="var(--border)" strokeWidth="0.6" />
              <Label text={label} angle={((i + 0.5) * 360) / count} count={count} fill={tone.text} />
            </g>
          )
        })}
        <circle r={R} fill="none" stroke="var(--primary)" strokeWidth="1" />
      </g>
      <g fill="var(--card)" stroke="var(--primary)" strokeWidth="1.6">
        {HUB_SHAPES[look.hub ?? WHEEL_HUBS[style]]}
      </g>
      <Icon x="-11" y="-11" width="22" height="22" color="var(--card-foreground)" strokeWidth={1.75} />
      <path
        d={POINTER_SHAPES[look.pointer ?? WHEEL_POINTERS[style]]}
        fill="var(--card-foreground)"
        stroke="var(--card)"
        strokeWidth="2"
        strokeLinejoin="round"
        paintOrder="stroke"
      />
    </svg>
  )
}
