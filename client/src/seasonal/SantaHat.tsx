import { useId } from 'react'

/**
 * Decorative Santa hat drawn in SVG and layered over (never inside) the logo.
 * The logo asset itself is untouched, so removing this component removes the hat.
 */
export function SantaHat({ className }: { className?: string }) {
  const uid = useId().replace(/[:]/g, '')
  const redId = `santa-red-${uid}`
  const furId = `santa-fur-${uid}`
  const pomId = `santa-pom-${uid}`

  return (
    <svg viewBox="0 0 72 52" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={redId} x1="14" y1="10" x2="44" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F1363D" />
          <stop offset="0.52" stopColor="#B81218" />
          <stop offset="1" stopColor="#740A0E" />
        </linearGradient>
        <linearGradient id={furId} x1="0" y1="34" x2="0" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.62" stopColor="#E7EDF6" />
          <stop offset="1" stopColor="#BAC5D5" />
        </linearGradient>
        <radialGradient id={pomId} cx="0.36" cy="0.3" r="0.82">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.66" stopColor="#E6ECF4" />
          <stop offset="1" stopColor="#B6C1D2" />
        </radialGradient>
      </defs>

      <path
        d="M13 38C14 23 23 11 36 10c9-.6 16 3 22 10-8-3-16-3-23 1-8 4-13 10-14 17Z"
        fill={`url(#${redId})`}
        stroke="rgba(0,0,0,0.28)"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path d="M14 37c1-8 4-14 9-18 1 7 5 12 11 14-8 2-14 3-20 4Z" fill="#FFFFFF" fillOpacity="0.09" />

      <rect
        x="8"
        y="34"
        width="50"
        height="11"
        rx="5.5"
        fill={`url(#${furId})`}
        stroke="rgba(0,0,0,0.16)"
        strokeWidth="0.6"
      />
      <path d="M11 37.6h44" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />

      <circle cx="58" cy="19" r="7" fill={`url(#${pomId})`} stroke="rgba(0,0,0,0.12)" strokeWidth="0.6" />
    </svg>
  )
}
