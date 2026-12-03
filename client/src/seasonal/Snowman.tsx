import { useId } from 'react'

/** Snowman with a red scarf, top hat and twig arms. Decorative and small. */
export function Snowman({ className }: { className?: string }) {
  const raw = useId()
  const id = `snowman-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const snow = `url(#${id}-snow)`

  return (
    <svg viewBox="0 0 120 170" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-snow`} cx="0.34" cy="0.26" r="0.85">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#E9F1FA" />
          <stop offset="1" stopColor="#A9BDD4" />
        </radialGradient>
        <linearGradient id={`${id}-hat`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A2B33" />
          <stop offset="1" stopColor="#0B0C10" />
        </linearGradient>
        <linearGradient id={`${id}-scarf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E23A3F" />
          <stop offset="1" stopColor="#8E0F17" />
        </linearGradient>
      </defs>

      <ellipse cx="62" cy="162" rx="40" ry="6" fill="#000" opacity="0.4" />

      {/* Stick arms */}
      <path d="M30 104 12 92M30 104 10 108M30 104 18 112" stroke="#5C3A22" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M90 104 108 92M90 104 110 108M90 104 102 112" stroke="#5C3A22" strokeWidth="3" strokeLinecap="round" fill="none" />

      {/* Body */}
      <circle cx="60" cy="134" r="32" fill={snow} />
      <circle cx="60" cy="100" r="24" fill={snow} />
      <circle cx="60" cy="60" r="21" fill={snow} />

      {/* Buttons */}
      <circle cx="60" cy="94" r="2.4" fill="#1B1C21" />
      <circle cx="60" cy="106" r="2.4" fill="#1B1C21" />
      <circle cx="60" cy="128" r="2.6" fill="#1B1C21" />
      <circle cx="60" cy="142" r="2.6" fill="#1B1C21" />

      {/* Face */}
      <circle cx="52" cy="55" r="2.5" fill="#1B1C21" />
      <circle cx="68" cy="55" r="2.5" fill="#1B1C21" />
      <path d="M78 60 92 64 78 68Z" fill="#F08A2E" />
      <circle cx="55" cy="68" r="1.3" fill="#1B1C21" opacity="0.85" />
      <circle cx="60" cy="70" r="1.3" fill="#1B1C21" opacity="0.85" />
      <circle cx="65" cy="68" r="1.3" fill="#1B1C21" opacity="0.85" />

      {/* Scarf */}
      <path d="M38 76c14 7 30 7 44 0l2 8c-16 8-32 8-48 0Z" fill={`url(#${id}-scarf)`} />
      <path d="M74 82c6 5 9 14 6 22l-8-3c3-7 1-12-3-16Z" fill={`url(#${id}-scarf)`} />
      <path d="M40 78c4 4 6 9 6 14l-7 2c0-5-1-9-3-12Z" fill="#B01B23" opacity="0.75" />

      {/* Hat */}
      <g transform="rotate(-5 60 34)">
        <ellipse cx="60" cy="38" rx="24" ry="5.4" fill={`url(#${id}-hat)`} />
        <rect x="43" y="15" width="34" height="22" rx="5" fill={`url(#${id}-hat)`} />
        <rect x="43" y="29" width="34" height="6" fill="#C0242C" />
        <rect x="45" y="17" width="4" height="16" rx="2" fill="#fff" opacity="0.12" />
      </g>

      {/* Snow dusting */}
      <circle cx="46" cy="53" r="1.6" fill="#fff" opacity="0.85" />
      <circle cx="84" cy="74" r="1.4" fill="#fff" opacity="0.8" />
      <circle cx="36" cy="120" r="1.8" fill="#fff" opacity="0.7" />
    </svg>
  )
}
