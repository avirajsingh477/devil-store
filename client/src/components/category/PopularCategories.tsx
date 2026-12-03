import { useRef, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Category } from '@/lib/types'
import { CategoryArtwork } from './CategoryArtwork'

/** Ambient tint per card, cycled in display order. Kept muted so the cards stay cinematic. */
const ACCENTS = ['168 85 247', '139 92 246', '236 72 153', '234 179 8', '239 68 68', '59 130 246']

const DEFAULT_ACCENT = '255 32 32'

/** The showcase shows the first six categories in the order the store ranks them. */
const SHOWCASE_SIZE = 6

export function PopularCategories({ categories, loading }: { categories: Category[]; loading: boolean }) {
  const reduce = useReducedMotion() === true
  const featured = categories.slice(0, SHOWCASE_SIZE)

  return (
    <section id="categories" className="category-showcase relative py-16 sm:py-20">
      <div className="container">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-7 bg-brand" aria-hidden />
              <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-ink-muted">
                Explore the store
              </p>
            </div>
            <h2 className="mt-4 font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px]">
              Popular categories<span className="text-brand">.</span>
            </h2>
            <p className="mt-3 max-w-md text-[14.5px] leading-[1.7] text-ink-muted">
              Focused collections — no endless scrolling, no filler products.
            </p>
          </div>

          <Link
            to="/shop"
            className="group/cta inline-flex h-11 w-fit shrink-0 items-center gap-3 rounded-full border border-white/10 bg-white/[0.025] pl-5 pr-2 text-[13px] font-medium text-ink-soft transition-colors duration-300 hover:border-white/20 hover:bg-white/[0.055] hover:text-ink"
          >
            All products
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06] text-ink-soft transition-colors duration-300 group-hover/cta:bg-brand group-hover/cta:text-white">
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/cta:-translate-y-px group-hover/cta:translate-x-px" />
            </span>
          </Link>
        </motion.div>

        {loading ? (
          <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <li
                key={index}
                className="h-[372px] overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#0B0B0D]"
              >
                <div className="h-[212px] bg-white/[0.025]" />
                <div className="space-y-3 p-6">
                  <div className="h-4 w-2/3 rounded bg-white/[0.05]" />
                  <div className="h-3 w-full rounded bg-white/[0.035]" />
                  <div className="h-3 w-4/5 rounded bg-white/[0.035]" />
                  <div className="mt-6 h-3 w-24 rounded bg-white/[0.04]" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {featured.map((category, index) => (
              <motion.li
                key={category.id}
                initial={reduce ? false : { opacity: 0, y: 26, scale: 0.985 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.62, delay: index * 0.055, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                <CategoryCard category={category} index={index} reduce={reduce} />
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function CategoryCard({ category, index, reduce }: { category: Category; index: number; reduce: boolean }) {
  const frameRef = useRef<HTMLDivElement | null>(null)
  const point = useRef({ x: 0, y: 0 })
  const request = useRef(0)

  const apply = () => {
    request.current = 0
    const frame = frameRef.current
    if (!frame) return
    const { x, y } = point.current
    const rect = frame.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const px = x / rect.width - 0.5
    const py = y / rect.height - 0.5

    frame.style.setProperty('--mx', `${x}px`)
    frame.style.setProperty('--my', `${y}px`)
    frame.style.setProperty('--rx', `${(-py * 4.2).toFixed(2)}deg`)
    frame.style.setProperty('--ry', `${(px * 5.4).toFixed(2)}deg`)
    frame.style.setProperty('--px', px.toFixed(3))
    frame.style.setProperty('--py', py.toFixed(3))
  }

  const onPointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
    if (reduce || event.pointerType !== 'mouse') return
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    point.current = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    if (request.current) return
    request.current = requestAnimationFrame(apply)
  }

  const reset = () => {
    if (request.current) {
      cancelAnimationFrame(request.current)
      request.current = 0
    }
    const frame = frameRef.current
    if (!frame) return
    frame.style.setProperty('--mx', '50%')
    frame.style.setProperty('--my', '36%')
    frame.style.setProperty('--rx', '0deg')
    frame.style.setProperty('--ry', '0deg')
    frame.style.setProperty('--px', '0')
    frame.style.setProperty('--py', '0')
  }

  const accent = ACCENTS[index % ACCENTS.length] ?? DEFAULT_ACCENT
  const count = category.productCount

  return (
    <Link
      to={`/category/${category.slug}`}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onBlur={reset}
      aria-label={`Browse ${category.name}${count ? `, ${count} product${count === 1 ? '' : 's'}` : ''}`}
      className="category-card group relative block h-full rounded-[20px] outline-none transition-transform duration-200 active:scale-[0.994] focus-visible:ring-2 focus-visible:ring-brand/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div
        ref={frameRef}
        style={{ '--accent': accent } as React.CSSProperties}
        className="category-card-frame relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/[0.07] bg-[#0B0B0D] shadow-[0_22px_55px_-38px_rgba(0,0,0,0.95)]"
      >
        {/* Ambient tint — one restrained wash, not a neon glow. */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(85% 58% at 50% 0%, rgb(var(--accent) / 0.17), transparent 68%)',
          }}
          aria-hidden
        />
        <div className="category-card-texture pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
          aria-hidden
        />
        <div className="category-card-spot pointer-events-none absolute inset-0" aria-hidden />
        <div className="category-card-border pointer-events-none absolute inset-0 rounded-[20px]" aria-hidden />

        {/* Artwork stage */}
        <div className="relative h-[212px] shrink-0 overflow-hidden">
          <div className="category-art-parallax absolute inset-0">
            <div
              className="category-art-float h-full w-full"
              style={{ animationDelay: `${-index * 1.2}s` }}
            >
              <CategoryArtwork index={index} />
            </div>
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B0B0D] to-transparent"
            aria-hidden
          />
        </div>

        {/* Copy */}
        <div className="relative z-10 flex flex-1 flex-col px-6 pb-6 pt-1">
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-[19px] font-semibold leading-[1.25] tracking-[-0.015em] text-ink sm:text-[20px]">
              {category.name}
            </h3>
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-ink-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-brand/60 group-hover:bg-brand group-hover:text-white group-focus-visible:-translate-y-0.5 group-focus-visible:border-brand/60 group-focus-visible:bg-brand group-focus-visible:text-white"
              aria-hidden
            >
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
            </span>
          </div>

          <p className="mt-2.5 line-clamp-2 min-h-[42px] text-[13.5px] leading-[1.6] text-ink-muted">
            {category.description ?? 'Curated digital products, verified before listing.'}
          </p>

          <div className="mt-auto flex items-center gap-2.5 pt-7">
            <span className="h-1 w-1 rounded-full bg-brand" aria-hidden />
            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-ink-faint">
              {`${count} product${count === 1 ? '' : 's'}`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
