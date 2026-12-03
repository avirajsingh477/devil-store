import type { CSSProperties } from 'react'
import { SEASONAL_THEME } from './config'

const BULB_COLORS = ['#FF3030', '#3FC779', '#EAF3FF', '#F0C069']

/**
 * A single strand of bulbs hanging just beneath the sticky navbar. Rendered
 * inside the header so it travels with the navigation; never interactive.
 */
export function ChristmasLights() {
  if (!SEASONAL_THEME.enabled || !SEASONAL_THEME.lights.enabled) return null

  const count = SEASONAL_THEME.lights.count
  const bulbs = Array.from({ length: count })

  return (
    <div
      className="seasonal-lights pointer-events-none absolute inset-x-0 -bottom-2.5 z-20 h-6 select-none"
      aria-hidden="true"
    >
      <svg
        className="absolute inset-x-0 top-0 h-2 w-full"
        viewBox="0 0 1200 8"
        preserveAspectRatio="none"
      >
        <path d="M0 1.6C300 8 900 8 1200 1.6" fill="none" stroke="rgba(196,214,232,0.3)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mx-2 flex items-start justify-between sm:mx-6">
        {bulbs.map((_, index) => (
          <span
            key={index}
            className="seasonal-bulb-wrap"
            style={{ marginTop: Math.sin((index / Math.max(1, count - 1)) * Math.PI) * 7 }}
          >
            <span className="seasonal-bulb-stem" />
            <span
              className="seasonal-bulb"
              style={
                {
                  ['--bulb' as string]: BULB_COLORS[index % BULB_COLORS.length],
                  animationDelay: `${(index % 6) * 0.35}s`,
                } as CSSProperties
              }
            />
          </span>
        ))}
      </div>
    </div>
  )
}
