import { SEASONAL_THEME } from './config'
import { PineSprig } from './PineSprig'

const ICICLES = Array.from({ length: 56 }, (_, index) => {
  const x = index * 26
  const depth = 7 + ((index * 11) % 13)
  return `M${x} 0 L${x + 7} ${depth} L${x + 14} 0`
}).join(' ')

/** Frosted fringe + pine accents for the top edge of a full-width section. */
export function WinterSectionEdge() {
  if (!SEASONAL_THEME.enabled) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-10 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-x-0 top-0 h-5 w-full" viewBox="0 0 1440 26" preserveAspectRatio="none">
        <path d={ICICLES} fill="#DCE9F7" fillOpacity="0.28" />
        <path d="M0 0h1440v1.5H0Z" fill="#DCE9F7" fillOpacity="0.22" />
      </svg>
      <PineSprig className="absolute -top-1 left-3 hidden h-9 w-28 opacity-60 lg:block" />
      <PineSprig className="absolute -top-1 right-3 hidden h-9 w-28 -scale-x-100 opacity-60 lg:block" />
    </div>
  )
}
