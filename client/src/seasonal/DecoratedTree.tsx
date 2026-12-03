import { useId } from 'react'

const BAUBLES = [
  { x: 80, y: 66, r: 4.6, c: 'red' },
  { x: 64, y: 80, r: 3.8, c: 'gold' },
  { x: 96, y: 82, r: 4.2, c: 'silver' },
  { x: 58, y: 118, r: 5, c: 'red' },
  { x: 100, y: 122, r: 4.4, c: 'gold' },
  { x: 80, y: 132, r: 4.8, c: 'silver' },
  { x: 44, y: 176, r: 5.2, c: 'red' },
  { x: 116, y: 178, r: 4.6, c: 'gold' },
  { x: 70, y: 186, r: 4.8, c: 'silver' },
  { x: 94, y: 170, r: 4.2, c: 'red' },
] as const

const LIGHTS = [
  [72, 74],
  [90, 90],
  [66, 106],
  [104, 110],
  [56, 136],
  [86, 146],
  [120, 156],
  [50, 158],
  [74, 164],
] as const

/** Layered fir with snow, warm lights, red/gold/silver baubles and a star. */
export function DecoratedTree({ className }: { className?: string }) {
  const raw = useId()
  const id = `tree-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ref = (name: string) => `url(#${id}-${name})`

  return (
    <svg viewBox="0 0 160 220" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fir`} x1="0" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor="#2B7C57" />
          <stop offset="0.5" stopColor="#16543C" />
          <stop offset="1" stopColor="#051B13" />
        </linearGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4FAFF" stopOpacity="0.85" />
          <stop offset="1" stopColor="#F4FAFF" stopOpacity="0.12" />
        </linearGradient>
        <radialGradient id={`${id}-red`} cx="0.35" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#FFC7C2" />
          <stop offset="0.45" stopColor="#E0262F" />
          <stop offset="1" stopColor="#7A0B12" />
        </radialGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#FFF3CF" />
          <stop offset="0.5" stopColor="#E3B863" />
          <stop offset="1" stopColor="#8A6420" />
        </radialGradient>
        <radialGradient id={`${id}-silver`} cx="0.35" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor="#DCE7F3" />
          <stop offset="1" stopColor="#7E8FA3" />
        </radialGradient>
        <linearGradient id={`${id}-star`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF7DA" />
          <stop offset="1" stopColor="#E2AE4E" />
        </linearGradient>
      </defs>

      <ellipse cx="80" cy="212" rx="54" ry="6" fill="#000" opacity="0.45" />
      <rect x="74" y="188" width="12" height="26" rx="3" fill="#3A2418" />

      {/* Tiers */}
      <path d="M80 16 106 86 92 82 102 100 86 95 96 116 64 116 74 95 58 100 68 82 54 86Z" fill={ref('fir')} />
      <path d="M80 54 122 146 108 141 118 160 100 155 110 176 50 176 60 155 42 160 52 141 38 146Z" fill={ref('fir')} />
      <path d="M80 100 138 198 124 193 132 210 110 205 116 218 44 218 50 205 28 210 36 193 22 198Z" fill={ref('fir')} />

      {/* Snow caps */}
      <path d="M80 16 94 56 66 56Z" fill={ref('snow')} opacity="0.9" />
      <path d="M80 54 104 114 56 114Z" fill={ref('snow')} opacity="0.55" />
      <path d="M80 100 116 176 44 176Z" fill={ref('snow')} opacity="0.32" />
      <path d="M38 146c14-7 28-4 42 3s28 7 42-1v7c-14 7-28 5-42-2s-28-4-42 2Z" fill="#F4FAFF" opacity="0.18" />
      <path d="M22 198c16-8 30-5 46 2s30 8 46-1v6c-16 8-30 6-46-1s-30-4-46 3Z" fill="#F4FAFF" opacity="0.12" />

      {/* Garland */}
      <path d="M40 150c12 9 26 10 40 4s26-4 38 4" fill="none" stroke="#E3B863" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M28 202c14 10 30 11 46 4s32-5 46 4" fill="none" stroke="#E3B863" strokeOpacity="0.32" strokeWidth="1.2" />

      {/* Star */}
      <path
        d="M80 2 85.2 13.4 97 14.8 88.2 23.2 90.4 35 80 29.2 69.6 35 71.8 23.2 63 14.8 74.8 13.4Z"
        fill={ref('star')}
      />
      <circle cx="80" cy="19" r="14" fill="#FFE7A8" opacity="0.16" />

      {/* Baubles */}
      {BAUBLES.map((bauble, index) => (
        <g key={`${bauble.x}-${bauble.y}`}>
          <circle cx={bauble.x} cy={bauble.y} r={bauble.r} fill={ref(bauble.c)} />
          <circle cx={bauble.x - bauble.r * 0.3} cy={bauble.y - bauble.r * 0.35} r={bauble.r * 0.28} fill="#fff" opacity="0.75" />
          <rect x={bauble.x - 1} y={bauble.y - bauble.r - 2} width="2" height="2.4" rx="1" fill="#C9D5E3" opacity="0.6" />
          {index % 3 === 0 ? <circle cx={bauble.x} cy={bauble.y} r={bauble.r + 3} fill={ref(bauble.c)} opacity="0.18" /> : null}
        </g>
      ))}

      {/* Warm lights */}
      {LIGHTS.map(([x, y], index) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="4.5" fill="#FFD98A" opacity="0.18" className="seasonal-hero-light" style={{ animationDelay: `${index * 0.55}s` }} />
          <circle cx={x} cy={y} r="1.7" fill="#FFEFC4" className="seasonal-hero-light" style={{ animationDelay: `${index * 0.55}s` }} />
        </g>
      ))}
    </svg>
  )
}
