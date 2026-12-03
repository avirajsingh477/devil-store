import { useId } from 'react'

/** Small frosted pine branch with a pine cone, used as an edge accent. */
export function PineSprig({ className }: { className?: string }) {
  const raw = useId()
  const id = `sprig-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg viewBox="0 0 150 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-needle`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0C2A20" />
          <stop offset="0.55" stopColor="#1E5C42" />
          <stop offset="1" stopColor="#2E7A58" />
        </linearGradient>
        <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6B4527" />
          <stop offset="1" stopColor="#2A1A0F" />
        </linearGradient>
      </defs>

      <path d="M2 40C34 34 62 30 96 28s40-2 52-4" fill="none" stroke={`url(#${id}-needle)`} strokeWidth="2.4" strokeLinecap="round" />

      {[
        'M18 37 10 26', 'M24 37 16 22', 'M32 36 26 20', 'M40 35 34 19',
        'M48 34 44 18', 'M56 33 54 17', 'M64 32 64 16', 'M72 31 74 15',
        'M80 30 84 15', 'M88 29 94 15', 'M96 28 104 16', 'M104 27 114 17',
        'M112 26 122 18', 'M120 25 130 19', 'M128 24 138 20',
        'M20 38 24 45', 'M34 36 38 44', 'M48 34 52 43', 'M62 32 66 42',
        'M76 30 80 40', 'M90 29 94 38', 'M104 27 108 35',
      ].map((d) => (
        <path key={d} d={d} stroke={`url(#${id}-needle)`} strokeWidth="2" strokeLinecap="round" fill="none" />
      ))}

      {/* Pine cone */}
      <g transform="translate(120 24) rotate(18)">
        <ellipse cx="0" cy="0" rx="7" ry="10" fill={`url(#${id}-cone)`} />
        <path d="M-6-4H6M-7 0H7M-6 4H6" stroke="#8A5C34" strokeWidth="1" opacity="0.6" />
      </g>

      {/* Snow + berries */}
      <path d="M26 34c6-2 10-1 14 2M58 31c6-2 11-1 15 2M94 26c5-1 9 0 12 2" stroke="#F2F8FF" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="42" cy="30" r="2.4" fill="#C4202A" />
      <circle cx="78" cy="25" r="2" fill="#C4202A" />
      <circle cx="108" cy="22" r="1.8" fill="#C4202A" />
      <circle cx="30" cy="24" r="1" fill="#fff" opacity="0.8" />
      <circle cx="86" cy="18" r="1" fill="#fff" opacity="0.7" />
    </svg>
  )
}
