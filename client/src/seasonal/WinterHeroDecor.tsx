import { SEASONAL_THEME } from './config'
import { DecoratedTree } from './DecoratedTree'
import { Snowman } from './Snowman'

/**
 * Decorative winter scenery for the homepage hero. Purely painted layers:
 * pointer-events-none, behind the hero content, hidden on narrow screens where
 * space is tight.
 */
export function WinterHeroDecor() {
  if (!SEASONAL_THEME.enabled || !SEASONAL_THEME.hero.enabled) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(186,214,240,0.10),transparent_68%)] blur-2xl" />
      <div className="absolute -right-20 top-10 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(255,48,48,0.10),transparent_70%)] blur-2xl" />

      {/* Snow accumulation along the bottom edge */}
      <svg
        className="absolute inset-x-0 bottom-0 h-20 w-full sm:h-24"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="hero-snow-bank" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#DCE9F7" stopOpacity="0.10" />
            <stop offset="1" stopColor="#DCE9F7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 66c150-32 300 22 470-2s290-38 470-12 300 42 500 16v52H0Z"
          fill="url(#hero-snow-bank)"
        />
        <path
          d="M0 90c190-18 350 14 540 4s330-30 520-12 250 16 380 6v32H0Z"
          fill="#DCE9F7"
          fillOpacity="0.035"
        />
      </svg>

      {/* Pine silhouettes in the distance */}
      <svg
        viewBox="0 0 300 240"
        className="absolute -bottom-24 -left-8 hidden h-56 w-72 opacity-80 lg:block"
      >
        <defs>
          <linearGradient id="hero-pine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1C5A41" stopOpacity="0.9" />
            <stop offset="1" stopColor="#05170F" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="hero-pine-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2F8FF" stopOpacity="0.55" />
            <stop offset="1" stopColor="#F2F8FF" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <rect x="212" y="176" width="7" height="46" rx="3" fill="#2B1A12" opacity="0.9" />
        <path d="M215 58 262 186h-94Z" fill="url(#hero-pine)" />
        <path d="M215 110 252 186h-74Z" fill="url(#hero-pine)" />
        <path d="M215 58 240 104h-50Z" fill="url(#hero-pine-snow)" />
        <path d="M215 132 236 172h-42Z" fill="url(#hero-pine-snow)" opacity="0.8" />

        <rect x="96" y="190" width="8" height="42" rx="4" fill="#2B1A12" opacity="0.9" />
        <path d="M100 44 160 200H40Z" fill="url(#hero-pine)" />
        <path d="M100 108 146 200H54Z" fill="url(#hero-pine)" />
        <path d="M100 44 131 104H69Z" fill="url(#hero-pine-snow)" />
        <path d="M100 134 127 184H73Z" fill="url(#hero-pine-snow)" opacity="0.75" />

        {[
          { x: 88, y: 96, c: '#FFD37A' },
          { x: 118, y: 118, c: '#FF4646' },
          { x: 104, y: 152, c: '#FFD37A' },
          { x: 76, y: 164, c: '#EAF3FF' },
          { x: 232, y: 120, c: '#FFD37A' },
          { x: 205, y: 146, c: '#FF4646' },
        ].map((light, index) => (
          <circle
            key={`${light.x}-${light.y}`}
            cx={light.x}
            cy={light.y}
            r="2.1"
            fill={light.c}
            className="seasonal-hero-light"
            style={{ animationDelay: `${index * 0.6}s` }}
          />
        ))}
      </svg>

      {/* Decorated tree and wrapped presents, bottom-left */}
      <div className="absolute -bottom-2 left-0 hidden items-end lg:flex">
        <DecoratedTree className="-ml-4 h-32 w-24 shrink-0 drop-shadow-[0_18px_30px_rgba(0,0,0,0.55)]" />
        <div className="flex items-end gap-2 pb-0 pl-0.5">
          <GiftBox className="h-9 w-9" color="#8E1116" ribbon="rgba(236,244,252,0.75)" />
          <GiftBox className="h-12 w-11" color="#12131A" ribbon="rgba(216,169,74,0.85)" />
          <GiftBox className="h-7 w-8" color="#E8EEF6" ribbon="rgba(160,22,28,0.9)" />
        </div>
      </div>

      {/* Small snowman under the gallery, bottom-right */}
      <Snowman className="absolute bottom-0 right-[13rem] hidden h-20 w-16 drop-shadow-[0_16px_24px_rgba(0,0,0,0.5)] lg:block" />

      {/* Hanging ornaments */}
      <div className="absolute right-2 top-0 hidden items-start gap-6 lg:flex xl:right-6">
        {[
          { line: 62, size: 20, color: '#B6161B', delay: '0s' },
          { line: 34, size: 14, color: '#D8E0EC', delay: '1.2s' },
          { line: 84, size: 16, color: '#C79A4E', delay: '2.4s' },
        ].map((ornament, index) => (
          <div key={index} className="seasonal-ornament flex flex-col items-center" style={{ animationDelay: ornament.delay }}>
            <span className="h-16 w-px bg-gradient-to-b from-transparent via-white/25 to-white/10" style={{ height: ornament.line }} />
            <span
              className="rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
              style={{
                width: ornament.size,
                height: ornament.size,
                background: `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.85), ${ornament.color} 62%, rgba(0,0,0,0.55))`,
                boxShadow: `0 0 14px -4px ${ornament.color}`,
              }}
            />
          </div>
        ))}
      </div>

      {/* Gift cluster, bottom-right */}
      <div className="absolute bottom-6 right-8 hidden items-end gap-2.5 lg:flex">
        <GiftBox className="h-10 w-10" color="#8E1116" ribbon="rgba(228,238,250,0.65)" />
        <GiftBox className="h-14 w-12" color="#123A2A" ribbon="rgba(240,196,110,0.7)" />
        <GiftBox className="h-8 w-9" color="#7C0E12" ribbon="rgba(228,238,250,0.55)" />
      </div>

      {/* Winter sparkles */}
      <span className="seasonal-sparkle absolute left-[62%] top-24 hidden h-1 w-1 rounded-full bg-white/70 md:block" />
      <span className="seasonal-sparkle absolute left-[74%] top-1/2 hidden h-1.5 w-1.5 rounded-full bg-sky-100/60 md:block" style={{ animationDelay: '1.6s' }} />
      <span className="seasonal-sparkle absolute left-[8%] top-[46%] hidden h-1 w-1 rounded-full bg-white/60 lg:block" style={{ animationDelay: '3.1s' }} />
    </div>
  )
}

function GiftBox({ className, color, ribbon }: { className?: string; color: string; ribbon: string }) {
  return (
    <div
      className={`relative rounded-[3px] shadow-[0_8px_18px_-10px_rgba(0,0,0,0.9)] ${className ?? ''}`}
      style={{
        background: `linear-gradient(155deg, ${color}, rgba(0,0,0,0.85))`,
        border: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2" style={{ background: ribbon, opacity: 0.78 }} />
      <span className="absolute inset-x-0 top-[38%] h-[3px]" style={{ background: ribbon, opacity: 0.58 }} />
      <span className="pointer-events-none absolute inset-0 rounded-[3px] bg-[linear-gradient(140deg,rgba(255,255,255,0.14),transparent_45%)]" />
      <svg viewBox="0 0 40 22" className="absolute -top-[7px] left-1/2 h-[9px] w-[26px] -translate-x-1/2">
        <path d="M20 18C13 18 4 13 4 7 4 3.5 7.5 1.5 10 4c3 3 7 8.5 10 14Z" fill={ribbon} opacity="0.95" />
        <path d="M20 18c7 0 16-5 16-11 0-3.5-3.5-5.5-6-3-3 3-7 8.5-10 14Z" fill={ribbon} opacity="0.95" />
        <circle cx="20" cy="16" r="3.1" fill={ribbon} />
      </svg>
    </div>
  )
}
