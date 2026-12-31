import type { ArtName } from '@/lib/shop/festive-art'

/** Small drawings for the holiday effects and games. No client code: usable anywhere. */

const petals = (count: number, shape: React.ReactNode) =>
  Array.from({ length: count }, (_, i) => (
    <g key={i} transform={`rotate(${(360 / count) * i} 16 16)`}>
      {shape}
    </g>
  ))

const ribbon = (light: string, dark: string) => (
  <>
    <path d="M9 4q9 3 5 9t6 9q3 3 1 7l-5-2q1-3-2-6-7-6-3-11 2-3-3-4z" fill={light} />
    <path d="M14 13q-2 4 2 7l4 2q-6-4-3-10z" fill={dark} />
  </>
)

const ART: Record<ArtName, React.ReactNode> = {
  flake: (
    <g stroke="var(--fx-ice, #8fc1e8)" strokeWidth="1.8" strokeLinecap="round" fill="none">
      {petals(6, <path d="M16 16V3M16 8l-3.4-2.6M16 8l3.4-2.6M16 12l-2.6-2M16 12l2.6-2" />)}
    </g>
  ),
  flakesoft: (
    <>
      <circle cx="16" cy="16" r="9" fill="var(--fx-ice, #8fc1e8)" opacity="0.45" />
      <circle cx="16" cy="16" r="5" fill="var(--fx-ice, #8fc1e8)" />
    </>
  ),
  star: <path d="M16 3l3.8 8.4 9.2 1-6.9 6.2 2 9L16 23l-8.1 4.6 2-9L3 12.4l9.2-1z" fill="#f2b632" />,
  boot: (
    <>
      <path d="M10 9h10v10l6 3.6q3 2 2 6.4H10z" fill="#c8202f" />
      <path d="M10 26h18v3H10z" fill="#8f1420" />
      <rect x="8" y="4" width="14" height="6.5" rx="3.2" fill="#fff" stroke="#d9c9c9" strokeWidth="0.8" />
      <path d="M13 13v8" stroke="#e8646f" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  bell: (
    <>
      <path d="M16 5q8 1 8 11v5l3 4H5l3-4v-5q0-10 8-11z" fill="#eeb12f" />
      <path d="M5 25h22v-1.5L25.5 21h-19L5 23.5z" fill="#c98a12" />
      <circle cx="16" cy="27.5" r="2.8" fill="#8d5e08" />
      <circle cx="16" cy="4" r="2" fill="none" stroke="#c98a12" strokeWidth="1.5" />
    </>
  ),
  ball: (
    <>
      <circle cx="16" cy="18.5" r="10.5" fill="#c8202f" />
      <path d="M6 16q10 5 20 0v4.5q-10 5-20 0z" fill="#f2c14e" />
      <rect x="13" y="5" width="6" height="4" rx="1" fill="#b98518" />
      <circle cx="12" cy="13.5" r="1.8" fill="#fff" opacity="0.7" />
    </>
  ),
  confetti: (
    <>
      <rect x="6" y="6" width="7" height="4" rx="1" fill="#e2445c" transform="rotate(25 9 8)" />
      <rect x="19" y="10" width="7" height="4" rx="1" fill="#2f8fd8" transform="rotate(-30 22 12)" />
      <circle cx="11" cy="21" r="2.5" fill="#f2b632" />
      <rect x="19" y="21" width="7" height="4" rx="1" fill="#33a06f" transform="rotate(60 22 23)" />
    </>
  ),
  gift: (
    <>
      <rect x="5" y="13" width="22" height="15" rx="1.5" fill="#d8283a" />
      <rect x="3.5" y="9" width="25" height="6" rx="1.5" fill="#ef4a5a" />
      <path d="M14 9h4v19h-4z" fill="#f7cf57" />
      <path d="M16 9q-8 0-8-4 1-3 4-2 3 1 4 6 1-5 4-6 3-1 4 2 0 4-8 4z" fill="none" stroke="#e5ae22" strokeWidth="2" />
    </>
  ),
  icicle: (
    <>
      <path d="M9 3h14l-3 13-4 13-4-13z" fill="#8ecbf2" />
      <path d="M13 3h4l-1 24-2-11z" fill="#d6effd" />
    </>
  ),
  snowman: (
    <>
      <circle cx="16" cy="22.5" r="7.5" fill="#fff" stroke="#a9c6dc" strokeWidth="1" />
      <circle cx="16" cy="12.5" r="5.5" fill="#fff" stroke="#a9c6dc" strokeWidth="1" />
      <path d="M11 8h10M12.5 8V3h7v5z" fill="#27364a" stroke="#27364a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="14" cy="11.8" r="0.9" fill="#27364a" />
      <circle cx="18" cy="11.8" r="0.9" fill="#27364a" />
      <path d="M16 13l5 1.2-5 1z" fill="#ef7c22" />
      <path d="M11.5 17q4.5 2.5 9 0" stroke="#d8283a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="16" cy="22" r="0.9" fill="#27364a" />
      <circle cx="16" cy="25.5" r="0.9" fill="#27364a" />
    </>
  ),
  heart: <path d="M16 28Q3 19 3 11.5 3 5 9 5q4.5 0 7 4 2.5-4 7-4 6 0 6 6.5Q29 19 16 28z" fill="#e2395a" />,
  heartline: (
    <path d="M16 26Q5 18 5 11.5 5 7 9.5 7q4 0 6.5 4.5Q18.5 7 22.5 7 27 7 27 11.5 27 18 16 26z" fill="none" stroke="#e8718a" strokeWidth="2.2" />
  ),
  tulip: (
    <>
      <path d="M16 17v13M16 28q-7-1-8-9 7 1 8 9zM16 28q7-2 8-8-7 0-8 8z" stroke="#3c8d4a" strokeWidth="1.8" fill="#4fa85d" />
      <path d="M8 5l4 3 4-5 4 5 4-3q2 14-8 14T8 5z" fill="#e4497a" />
      <path d="M12 8l4-5 4 5q0 8-4 11-4-3-4-11z" fill="#f47ba0" />
    </>
  ),
  daisy: (
    <>
      {petals(9, <ellipse cx="16" cy="7.5" rx="3" ry="5.5" fill="#fff" stroke="#c9ced8" strokeWidth="0.7" />)}
      <circle cx="16" cy="16" r="4.5" fill="#f2b632" />
    </>
  ),
  rose: (
    <>
      <path d="M16 18v12M16 27q-6 0-8-6 7 0 8 6z" stroke="#3c8d4a" strokeWidth="1.8" fill="#4fa85d" />
      <circle cx="16" cy="11" r="8.5" fill="#c9203a" />
      <path d="M9 12q2 6 9 6 6-2 5.5-8M11 9q4-6 9-2 3 5-3 7-5 0-4-4 3-3 5 0" stroke="#7f0f22" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </>
  ),
  iris: (
    <>
      <path d="M16 18v12M16 29q6-3 6-9-6 2-6 9z" stroke="#3c8d4a" strokeWidth="1.8" fill="#4fa85d" />
      <path d="M16 13q-10-3-11 3 3 6 11 1 8 5 11-1-1-6-11-3z" fill="#5a4bc4" />
      <path d="M16 3q-6 5-3 11h6q3-6-3-11z" fill="#8576e6" />
      <path d="M14.5 13h3l-1.5 5z" fill="#f2c14e" />
    </>
  ),
  petal: (
    <>
      <path d="M16 4q12 6 6 17-3 6-6 7-3-1-6-7Q4 10 16 4z" fill="#f4a6bf" />
      <path d="M16 8q2 9 0 18" stroke="#e27c9d" strokeWidth="1.3" fill="none" />
    </>
  ),
  egg: (
    <>
      <path d="M16 3q9 6 9 16 0 10-9 10T7 19Q7 9 16 3z" fill="#c8202f" />
      <path d="M8 14l2.7 3 2.7-3 2.6 3 2.7-3 2.6 3 2.7-3 .8 3.5-2 4.5H8.5L7 17.5z" fill="#f7cf57" />
      <path d="M8.5 23h15" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16" cy="9" r="2" fill="#fff" />
    </>
  ),
  butterfly: (
    <>
      <path d="M15 15Q6 3 3 9q-1 7 12 8zM17 15q9-12 12-6 1 7-12 8z" fill="#ee9b2d" />
      <path d="M15 17Q5 18 7 25q5 4 8-7zM17 17q10 1 8 8-5 4-8-7z" fill="#d96a3a" />
      <path d="M16 11v13M16 11l-3-5M16 11l3-5" stroke="#3b2a22" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  bubble: (
    <>
      <circle cx="16" cy="16" r="11" fill="#7cc7e8" opacity="0.22" />
      <circle cx="16" cy="16" r="11" fill="none" stroke="#6fb9dc" strokeWidth="1.3" />
      <path d="M9 14q1-5 6-6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  reindeer: (
    <>
      <path d="M9 12L5 8M9 12L8 5M9 12L4 13M23 12l4-4M23 12l1-7M23 12l5 1" stroke="#7a4a22" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M8 15l-5 1 4 3zM24 15l5 1-4 3z" fill="#9a683f" />
      <path d="M16 9q9 0 8 9-1 11-8 11T8 18q-1-9 8-9z" fill="#a8744a" />
      <path d="M16 19q6 0 5 5-1 5-5 5t-5-5q-1-5 5-5z" fill="#e3c3a0" />
      <circle cx="12.5" cy="16" r="1.4" fill="#2c2320" />
      <circle cx="19.5" cy="16" r="1.4" fill="#2c2320" />
      <circle cx="16" cy="21.5" r="2.8" fill="#e5262f" />
    </>
  ),
  firework: (
    <>
      <g strokeWidth="2" strokeLinecap="round">
        {petals(4, <path d="M16 11V4" stroke="#ff5d6c" />)}
        <g transform="rotate(45 16 16)">{petals(4, <path d="M16 11V5" stroke="#f2b632" />)}</g>
        <g transform="rotate(22.5 16 16)">{petals(8, <circle cx="16" cy="3.5" r="1.3" fill="#3f9fe0" />)}</g>
      </g>
      <circle cx="16" cy="16" r="2.6" fill="#f2b632" />
    </>
  ),
  sled: (
    <>
      <path d="M3 25h21q5 0 5-5" stroke="#b07a2a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M8 20v5M20 20v5" stroke="#b07a2a" strokeWidth="2.2" />
      <path d="M4 15h22l-2 5H6z" fill="#c8202f" />
      <rect x="8" y="7" width="8" height="8" rx="1" fill="#2f6fb3" />
      <path d="M11 7h2v8h-2z" fill="#f2c14e" />
      <circle cx="20" cy="11.5" r="3.5" fill="#33a06f" />
    </>
  ),
  icecream: (
    <>
      <path d="M9 16h14l-7 14z" fill="#d99a4e" />
      <path d="M12 16l6 9M20 16l-6 9" stroke="#b3752c" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="5.5" fill="#f79bb4" />
      <circle cx="20" cy="12" r="5.5" fill="#8ad1b2" />
      <circle cx="16" cy="7.5" r="5.5" fill="#fbe3a6" />
    </>
  ),
  sunflower: (
    <>
      {petals(14, <path d="M16 1.5q3.5 5 0 10-3.5-5 0-10z" fill="#f7c325" />)}
      <circle cx="16" cy="16" r="7" fill="#6d3f18" />
      <circle cx="16" cy="16" r="4" fill="#4a2a10" />
    </>
  ),
  ribbonblue: ribbon('#2a72d4', '#1a4f9c'),
  ribbonyellow: ribbon('#f8cf2c', '#d3a50e'),
  pencil: (
    <g transform="rotate(40 16 16)">
      <path d="M12 7h8v16l-4 7-4-7z" fill="#f2b632" />
      <path d="M12 23h8l-4 7z" fill="#f4dcb8" />
      <path d="M14.7 27.7h2.6L16 30z" fill="#2c3440" />
      <path d="M12 7h8V5q0-3-4-3t-4 3z" fill="#ec7a8b" />
      <path d="M12 7h8v2h-8z" fill="#9aa6b5" />
    </g>
  ),
  book: (
    <>
      <path d="M4 7q7-2 12 2 5-4 12-2v18q-7-2-12 2-5-4-12-2z" fill="#3f7fc4" />
      <path d="M6.5 9q5-1 9.5 2.5Q20.5 8 25.5 9v13.5q-5-1-9.5 2.5-4.5-3.5-9.5-2.5z" fill="#fff" />
      <path d="M16 11.5V25M9 13l4 1.3M9 17l4 1.3M23 13l-4 1.3M23 17l-4 1.3" stroke="#a7b7c9" strokeWidth="1.2" />
    </>
  ),
  mapleleaf: (
    <>
      <path d="M16 2l3 6 4-2-1 7 7-1-3 4 3 3-8 3 1 4-6-1-6 1 1-4-8-3 3-3-3-4 7 1-1-7 4 2z" fill="#d9572b" />
      <path d="M16 8v22M16 19l6-5M16 19l-6-5" stroke="#9c3412" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </>
  ),
  oakleaf: (
    <>
      <path d="M16 2q5 1 4 5 5 0 3 5 4 2 1 5 1 5-4 5l-4 4-4-4q-5 0-4-5-3-3 1-5-2-5 3-5-1-4 4-5z" fill="#c78a2c" />
      <path d="M16 6v24M16 14l4-3M16 14l-4-3M16 20l4-3M16 20l-4-3" stroke="#8a5a13" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </>
  ),
  birchleaf: (
    <>
      <path d="M16 3q12 9 7 17-3 5-7 5t-7-5Q4 12 16 3z" fill="#edc13a" />
      <path d="M16 7v23M16 15l5-3M16 15l-5-3M16 20l5-3M16 20l-5-3" stroke="#b58a12" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </>
  ),
  pumpkin: (
    <>
      <path d="M15 8q-1-4 3-5l1 2q-2 1-1 3z" fill="#4f7f35" />
      <ellipse cx="10" cy="18.5" rx="7" ry="9" fill="#dd6a13" />
      <ellipse cx="22" cy="18.5" rx="7" ry="9" fill="#dd6a13" />
      <ellipse cx="16" cy="18.5" rx="7" ry="10" fill="#f28424" />
      <path d="M9 17l3-4 3 4zM17 17l3-4 3 4z" fill="#38200a" />
      <path d="M8 20.5l3 1.5 1.5-1 2 2 1.5-1.5 1.5 1.5 2-2 1.5 1 3-1.5q-2 6-8 6t-8-6z" fill="#38200a" />
    </>
  ),
  ghost: (
    <>
      <path d="M7 28V14q0-10 9-10t9 10v14l-3-3-3 3-3-3-3 3-3-3z" fill="#f3f1fb" stroke="#a89fca" strokeWidth="1.2" />
      <ellipse cx="13" cy="13" rx="1.5" ry="2.2" fill="#2c2340" />
      <ellipse cx="19" cy="13" rx="1.5" ry="2.2" fill="#2c2340" />
      <ellipse cx="16" cy="18.5" rx="1.8" ry="2.3" fill="#2c2340" />
    </>
  ),
  bat: (
    <path d="M16 12l-1.5-3-1 3Q9 7 2 9q3 2 3 6 3-1 5 2 2-1 3 1l3 5 3-5q1-2 3-1 2-3 5-2 0-4 3-6-7-2-11.5 3l-1-3z" fill="#5b4a86" />
  ),
  tag: (
    <>
      <path d="M4 5h12l13 13-11 11L4 16z" fill="#e0312f" />
      <circle cx="9.5" cy="10.5" r="2.3" fill="#fff" />
      <path d="M14 21l7-3" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  percent: (
    <>
      <circle cx="16" cy="16" r="13" fill="#f2b632" />
      <path d="M11 22L21 10" stroke="#3a2a04" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="11.5" cy="12" r="2.2" fill="none" stroke="#3a2a04" strokeWidth="2" />
      <circle cx="20.5" cy="20" r="2.2" fill="none" stroke="#3a2a04" strokeWidth="2" />
    </>
  ),
  ring: (
    <>
      <circle cx="16" cy="20" r="8" fill="none" stroke="#dca52a" strokeWidth="3" />
      <path d="M11 6h10l3 3-8 7-8-7z" fill="#7cc7e8" />
      <path d="M8 9h16M13 9l3 7 3-7-2-3h-2z" stroke="#3f94bb" strokeWidth="1" fill="none" />
    </>
  ),
  letter: (
    <>
      <rect x="3" y="7" width="26" height="19" rx="2" fill="#fbeef1" stroke="#d58a9b" strokeWidth="1.2" />
      <path d="M4 8l12 10L28 8" fill="none" stroke="#d58a9b" strokeWidth="1.5" />
      <path d="M16 22q-5-3-5-6 0-2.5 2.5-2.5 1.7 0 2.5 1.7.8-1.7 2.5-1.7Q21 13.5 21 16q0 3-5 6z" fill="#e2395a" />
    </>
  ),
}

export function FestiveArt({ name, className }: { name: ArtName; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      {ART[name]}
    </svg>
  )
}
