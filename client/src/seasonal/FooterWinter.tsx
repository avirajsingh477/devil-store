import { SEASONAL_THEME } from './config'
import { DecoratedTree } from './DecoratedTree'
import { PineSprig } from './PineSprig'

const FOOTER_ICICLES = Array.from({ length: 48 }, (_, index) => {
  const x = index * 30
  const depth = 5 + ((index * 13) % 11)
  return `M${x} 0 L${x + 6} ${depth} L${x + 12} 0`
}).join(' ')

/** Powdered snow, icicles, a pine sprig and one small tree at the footer edge. */
export function FooterWinter() {
  if (!SEASONAL_THEME.enabled || !SEASONAL_THEME.footer.enabled) return null

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-x-0 top-0 h-9 w-full"
        viewBox="0 0 1440 60"
        preserveAspectRatio="none"
      >
        <path
          d="M0 0h1440v16c-180 14-320-6-520 4s-360 26-540 12S140 18 0 30Z"
          fill="#DCE9F7"
          fillOpacity="0.05"
        />
        <path
          d="M0 0h1440v7c-220 9-360-3-560 3s-320 15-500 7S160 8 0 14Z"
          fill="#DCE9F7"
          fillOpacity="0.07"
        />
      </svg>

      <svg className="absolute inset-x-0 top-7 h-4 w-full" viewBox="0 0 1440 22" preserveAspectRatio="none">
        <path d={FOOTER_ICICLES} fill="#DCE9F7" fillOpacity="0.2" />
      </svg>

      <PineSprig className="absolute -top-1 left-3 hidden h-9 w-28 opacity-50 lg:block" />
      <PineSprig className="absolute -top-1 right-24 hidden h-8 w-24 -scale-x-100 opacity-45 lg:block" />

      <div className="absolute right-0 top-0 hidden min-[1400px]:block">
        <DecoratedTree className="h-24 w-16 opacity-90" />
      </div>
    </div>
  )
}
