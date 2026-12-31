/** Paper pieces flying out over a new prize; the look is in app/(shop)/popup-motion.css. */
const PIECES = Array.from({ length: 30 }, (_, i) => {
  const angle = (i * 137.5 * Math.PI) / 180
  const reach = 9 + ((i * 7) % 11)
  return {
    '--x': `${(Math.cos(angle) * reach * 1.3).toFixed(1)}rem`,
    '--y': `${(Math.sin(angle) * reach + 5).toFixed(1)}rem`,
    '--turn': `${((i * 97) % 720) - 360}deg`,
    '--wait': `${(i % 5) * 45}ms`,
  } as React.CSSProperties
})

export function PrizeBurst() {
  return (
    <span className="tpl-pop-burst" aria-hidden="true">
      {PIECES.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </span>
  )
}
